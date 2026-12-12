<?php
namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Media;
use App\Models\MediaTag;
use App\Services\Audit;
use App\Services\MediaLibrary;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Thư viện ảnh & video. Mở cho người có quyền sửa nội dung có ảnh:
 * phòng (rooms.manage), dịch vụ (services.manage) hoặc website (settings.manage).
 */
class MediaController extends Controller
{
    private const PERMS = ['rooms.manage', 'services.manage', 'settings.manage'];

    private function guard(Request $request): void
    {
        $user = $request->user();
        $ok = $user && collect(self::PERMS)->contains(fn ($p) => $user->hasPermission($p));
        abort_unless($ok, 403, 'Bạn không có quyền dùng thư viện ảnh.');
    }

    public function index(Request $request)
    {
        $this->guard($request);
        $d = $request->validate([
            'kind' => 'nullable|in:image,video', 'q' => 'nullable|string|max:100',
            'tags' => 'nullable|array|max:10', 'tags.*' => 'string|max:40', 'page' => 'nullable|integer|min:1',
        ]);
        $query = Media::query()->with('tagRows:media_id,tag')->latest('id');
        if (!empty($d['kind'])) $query->where('kind', $d['kind']);
        if (!empty($d['q'])) {
            $like = '%'.addcslashes($d['q'], '%_\\').'%';
            $query->where(fn ($w) => $w->where('original_name', 'like', $like)->orWhere('alt', 'like', $like));
        }
        // Nhiều thẻ: chỉ lấy file có đủ tất cả thẻ đã chọn
        foreach (MediaLibrary::normalizeTags($d['tags'] ?? []) as $tag) {
            $query->whereHas('tagRows', fn ($w) => $w->where('tag', $tag));
        }
        $page = $query->paginate(48);
        $page->getCollection()->transform(fn (Media $m) => $this->present($m));

        $counts = Media::select('kind', DB::raw('count(*) as n'))->groupBy('kind')->pluck('n', 'kind');
        return [
            ...$page->toArray(),
            'counts' => ['all' => (int) $counts->sum(), 'image' => (int) ($counts['image'] ?? 0), 'video' => (int) ($counts['video'] ?? 0)],
            'all_tags' => MediaTag::select('tag', DB::raw('count(*) as n'))->groupBy('tag')->orderByDesc('n')->orderBy('tag')->limit(200)->get(),
            'limits' => ['image_mb' => MediaLibrary::IMAGE_MAX_KB / 1024, 'video_mb' => MediaLibrary::VIDEO_MAX_KB / 1024],
        ];
    }

    public function store(Request $request)
    {
        $this->guard($request);
        $request->validate([
            'file' => 'required|file|mimes:'.implode(',', [...MediaLibrary::IMAGE_EXT, ...MediaLibrary::VIDEO_EXT]).'|max:'.MediaLibrary::VIDEO_MAX_KB,
            'tags' => 'nullable|array|max:'.MediaLibrary::MAX_TAGS, 'tags.*' => 'string|max:40', 'alt' => 'nullable|string|max:300',
        ], [
            'file.mimes' => 'Chỉ nhận ảnh JPG, PNG, WebP hoặc video MP4, WebM.',
            'file.max' => 'File quá lớn (video tối đa '.(MediaLibrary::VIDEO_MAX_KB / 1024).'MB).',
            'file.uploaded' => 'Máy chủ từ chối file — có thể file vượt giới hạn tải lên của máy chủ.',
        ]);
        $upload = $request->file('file');
        $isVideo = in_array(strtolower((string) $upload->guessExtension()), MediaLibrary::VIDEO_EXT, true);
        if (!$isVideo && $upload->getSize() > MediaLibrary::IMAGE_MAX_KB * 1024) {
            abort(422, 'Ảnh quá lớn (tối đa '.(MediaLibrary::IMAGE_MAX_KB / 1024).'MB).');
        }
        $media = MediaLibrary::store($upload, $request->input('tags', []), $request->input('alt'));
        Audit::log('content.upload', $media, ($isVideo ? 'Tải video ' : 'Tải ảnh ').$media->file);
        return response()->json($this->present($media->load('tagRows')), 201);
    }

    public function update(Request $request, int $id)
    {
        $this->guard($request);
        $d = $request->validate([
            'alt' => 'nullable|string|max:300',
            'tags' => 'nullable|array|max:'.MediaLibrary::MAX_TAGS, 'tags.*' => 'string|max:40',
        ]);
        $media = Media::findOrFail($id);
        DB::transaction(function () use ($media, $d, $request) {
            if ($request->has('alt')) $media->update(['alt' => trim((string) ($d['alt'] ?? '')) ?: null]);
            if ($request->has('tags')) MediaLibrary::syncTags($media, $d['tags'] ?? []);
        });
        return $this->present($media->fresh('tagRows'));
    }

    /** Gắn/bỏ thẻ cho nhiều file một lúc (giữ nguyên các thẻ khác của từng file). */
    public function bulkTags(Request $request)
    {
        $this->guard($request);
        $d = $request->validate([
            'ids' => 'required|array|min:1|max:500', 'ids.*' => 'integer',
            'add' => 'nullable|array|max:'.MediaLibrary::MAX_TAGS, 'add.*' => 'string|max:40',
            'remove' => 'nullable|array|max:50', 'remove.*' => 'string|max:40',
        ]);
        $add = MediaLibrary::normalizeTags($d['add'] ?? []);
        $remove = array_values(array_diff(MediaLibrary::normalizeTags($d['remove'] ?? []), $add));
        abort_if(!$add && !$remove, 422, 'Chọn ít nhất một thẻ để gắn hoặc bỏ.');
        $items = Media::with('tagRows')->whereIn('id', $d['ids'])->get();
        DB::transaction(function () use ($items, $add, $remove) {
            foreach ($items as $m) {
                $current = $m->tagRows->pluck('tag')->all();
                $next = array_values(array_diff(array_unique([...$current, ...$add]), $remove));
                if (count($next) > MediaLibrary::MAX_TAGS) {
                    abort(422, 'File “'.($m->original_name ?: $m->file).'” sẽ vượt '.MediaLibrary::MAX_TAGS.' thẻ.');
                }
                if ($remove) $m->tagRows()->whereIn('tag', $remove)->delete();
                foreach (array_diff($add, $current) as $tag) $m->tagRows()->create(['tag' => $tag]);
            }
        });
        Audit::log('content.media_tags', null, 'Gắn/bỏ thẻ cho '.$items->count().' file'
            .($add ? ' · thêm: '.implode(', ', $add) : '').($remove ? ' · bỏ: '.implode(', ', $remove) : ''));
        return Media::with('tagRows')->whereIn('id', $items->pluck('id'))->get()->map(fn (Media $m) => $this->present($m));
    }

    public function destroy(Request $request, int $id)
    {
        $this->guard($request);
        $media = Media::findOrFail($id);
        $used = MediaLibrary::usage($media->file);
        if ($used) {
            return response()->json([
                'message' => 'File đang được dùng ở: '.implode('; ', $used).'. Gỡ file khỏi các chỗ đó rồi mới xóa được.',
                'used_in' => $used,
            ], 409);
        }
        MediaLibrary::delete($media);
        Audit::log('content.media_delete', null, 'Xóa '.($media->kind === 'video' ? 'video ' : 'ảnh ').$media->file
            .($media->original_name ? " ({$media->original_name})" : ''));
        return response()->noContent();
    }

    private function present(Media $m): array
    {
        return [
            'id' => $m->id, 'url' => $m->url, 'file' => $m->file, 'kind' => $m->kind, 'mime' => $m->mime, 'size' => $m->size,
            'original_name' => $m->original_name, 'alt' => $m->alt, 'created_at' => $m->created_at?->toIso8601String(),
            'tags' => $m->tagRows->pluck('tag')->sort()->values(),
        ];
    }
}
