<?php
namespace App\Services;

use App\Models\Media;
use App\Models\Post;
use App\Models\RoomType;
use App\Models\Service;
use App\Models\Setting;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

/** Lưu file vào thư viện, chuẩn hóa thẻ và tìm nơi đang dùng một file (để không xóa nhầm ảnh đang hiển thị). */
class MediaLibrary
{
    public const IMAGE_EXT = ['jpg', 'jpeg', 'png', 'webp'];
    public const VIDEO_EXT = ['mp4', 'webm'];
    public const IMAGE_MAX_KB = 6144;    // 6MB
    public const VIDEO_MAX_KB = 51200;   // 50MB — máy chủ cần upload_max_filesize/post_max_size lớn hơn (xem backend/public/.user.ini)
    public const MAX_TAGS = 20;

    /** @param string[] $tags */
    public static function store(UploadedFile $upload, array $tags = [], ?string $alt = null): Media
    {
        $ext = strtolower($upload->guessExtension() ?: $upload->getClientOriginalExtension());
        $kind = in_array($ext, self::VIDEO_EXT, true) ? 'video' : 'image';
        $path = $upload->store('media', 'public');
        abort_unless($path, 500, 'Không lưu được file lên máy chủ.');
        $name = mb_substr(trim((string) $upload->getClientOriginalName()), 0, 200) ?: null;

        return DB::transaction(function () use ($path, $kind, $upload, $name, $alt, $tags) {
            $media = Media::create([
                'file' => basename($path), 'kind' => $kind, 'mime' => mb_substr((string) $upload->getMimeType(), 0, 60),
                'size' => (int) $upload->getSize(), 'original_name' => $name,
                'alt' => ($alt = trim((string) $alt)) !== '' ? mb_substr($alt, 0, 300) : null,
                'uploaded_by' => auth()->id(),
            ]);
            self::syncTags($media, $tags);
            return $media;
        });
    }

    /** @param string[] $tags */
    public static function syncTags(Media $media, array $tags): void
    {
        $media->tagRows()->delete();
        foreach (self::normalizeTags($tags) as $tag) $media->tagRows()->create(['tag' => $tag]);
    }

    /** Thẻ viết thường, gọn khoảng trắng, tối đa 40 ký tự, không trùng. */
    public static function normalizeTags(array $tags): array
    {
        $out = [];
        foreach ($tags as $t) {
            $t = mb_strtolower(trim(preg_replace('/\s+/u', ' ', (string) $t)));
            $t = mb_substr($t, 0, 40);
            if ($t !== '' && !in_array($t, $out, true)) $out[] = $t;
        }
        return array_slice($out, 0, self::MAX_TAGS);
    }

    /**
     * Những chỗ đang dùng file. Tên file là chuỗi ngẫu nhiên 40 ký tự nên tìm theo tên là đủ chính xác
     * (JSON lưu "\/api\/media\/..." nên không tìm theo cả đường dẫn).
     * @return string[]
     */
    public static function usage(string $file): array
    {
        $like = '%'.$file.'%';
        $where = [];
        foreach (RoomType::where('images', 'like', $like)->get(['name']) as $t) $where[] = "Ảnh loại phòng “{$t->name}”";
        foreach (Service::where('image', 'like', $like)->get(['name']) as $s) $where[] = "Ảnh dịch vụ “{$s->name}”";
        foreach (Post::where('cover', 'like', $like)->orWhere('body', 'like', $like)->get(['title']) as $p) $where[] = "Bài viết “{$p->title}”";
        foreach (Setting::where('value', 'like', $like)->get(['key']) as $s) {
            $where[] = $s->key === 'site' ? 'Nội dung website (ảnh trang, thư viện “Ảnh khác”)' : "Cấu hình “{$s->key}”";
        }
        return array_values(array_unique($where));
    }

    public static function delete(Media $media): void
    {
        Storage::disk('public')->delete('media/'.$media->file);
        $media->delete();
    }
}
