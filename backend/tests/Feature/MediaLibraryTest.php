<?php
namespace Tests\Feature;

use App\Models\Media;
use App\Models\RoomType;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

/** Thư viện ảnh & video: tải lên, lọc theo loại/thẻ, gắn thẻ, xóa (chặn khi đang dùng), quyền. */
class MediaLibraryTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('public');
    }

    private function upload(UploadedFile $file, array $tags = [])
    {
        return $this->actingAs($this->owner)->post('/api/admin/media', ['file' => $file, 'tags' => $tags], ['Accept' => 'application/json']);
    }

    public function test_upload_filter_tag_and_delete(): void
    {
        $img = $this->upload(UploadedFile::fake()->image('phong-doi.jpg', 800, 600), ['Phòng đôi', ' phòng  đôi ', 'Sảnh'])->assertCreated();
        $img->assertJsonPath('kind', 'image')->assertJsonPath('tags', ['phòng đôi', 'sảnh']);
        Storage::disk('public')->assertExists('media/'.$img->json('file'));

        $vid = $this->upload(UploadedFile::fake()->create('gioi-thieu.mp4', 2048, 'video/mp4'), ['sảnh'])->assertCreated();
        $vid->assertJsonPath('kind', 'video');
        $this->get('/api/media/'.$vid->json('file'))->assertOk();

        $list = fn (string $qs) => $this->actingAs($this->owner)->getJson('/api/admin/media'.$qs)->assertOk();
        $this->assertCount(2, $list('')->json('data'));
        $list('')->assertJsonPath('counts.image', 1)->assertJsonPath('counts.video', 1);
        $this->assertSame([$vid->json('id')], array_column($list('?kind=video')->json('data'), 'id'));
        $this->assertCount(2, $list('?tags[]=sảnh')->json('data'));
        $this->assertSame([$img->json('id')], array_column($list('?tags[]=sảnh&tags[]=phòng đôi')->json('data'), 'id'));

        $this->actingAs($this->owner)->putJson('/api/admin/media/'.$vid->json('id'), ['tags' => ['Video', 'spa'], 'alt' => 'Giới thiệu khách sạn'])
            ->assertOk()->assertJsonPath('tags', ['spa', 'video'])->assertJsonPath('alt', 'Giới thiệu khách sạn');
        $this->assertCount(1, $list('?tags[]=sảnh')->json('data'));

        $this->actingAs($this->owner)->deleteJson('/api/admin/media/'.$vid->json('id'))->assertNoContent();
        Storage::disk('public')->assertMissing('media/'.$vid->json('file'));
        $this->assertSame(0, Media::where('kind', 'video')->count());
    }

    public function test_bulk_add_and_remove_tags(): void
    {
        $a = $this->upload(UploadedFile::fake()->image('a.jpg'), ['cũ', 'giữ'])->assertCreated()->json('id');
        $b = $this->upload(UploadedFile::fake()->image('b.jpg'))->assertCreated()->json('id');
        $c = $this->upload(UploadedFile::fake()->image('c.jpg'), ['cũ'])->assertCreated()->json('id');

        $r = $this->actingAs($this->owner)->postJson('/api/admin/media/bulk-tags', ['ids' => [$a, $b], 'add' => ['Phòng Đôi', 'sảnh'], 'remove' => ['cũ']])->assertOk();
        $byId = collect($r->json())->keyBy('id');
        $this->assertSame(['giữ', 'phòng đôi', 'sảnh'], $byId[$a]['tags']);
        $this->assertSame(['phòng đôi', 'sảnh'], $byId[$b]['tags']);
        // File không được chọn giữ nguyên
        $this->assertSame(['cũ'], Media::find($c)->tagRows()->pluck('tag')->all());

        $this->actingAs($this->owner)->postJson('/api/admin/media/bulk-tags', ['ids' => [$a]])->assertStatus(422);
        $this->actingAs($this->staff('receptionist'))->postJson('/api/admin/media/bulk-tags', ['ids' => [$a], 'add' => ['x']])->assertStatus(403);
    }

    public function test_file_in_use_cannot_be_deleted(): void
    {
        $img = $this->upload(UploadedFile::fake()->image('a.png'))->assertCreated();
        $type = RoomType::firstOrFail();
        $type->update(['images' => [['url' => $img->json('url'), 'alt' => 'Phòng']]]);

        $this->actingAs($this->owner)->deleteJson('/api/admin/media/'.$img->json('id'))->assertStatus(409)
            ->assertJsonPath('used_in.0', "Ảnh loại phòng “{$type->name}”");
        Storage::disk('public')->assertExists('media/'.$img->json('file'));
    }

    public function test_rejects_other_file_types_and_unauthorised_staff(): void
    {
        $this->upload(UploadedFile::fake()->create('virus.exe', 10, 'application/octet-stream'))->assertStatus(422);
        $this->upload(UploadedFile::fake()->image('big.jpg')->size(7000))->assertStatus(422);

        $rec = $this->staff('receptionist');
        $this->actingAs($rec)->getJson('/api/admin/media')->assertStatus(403);
        $this->actingAs($rec)->post('/api/admin/media', ['file' => UploadedFile::fake()->image('x.jpg')], ['Accept' => 'application/json'])->assertStatus(403);
    }

    public function test_legacy_upload_also_lands_in_library(): void
    {
        $r = $this->actingAs($this->owner)->post('/api/admin/setup/upload', ['file' => UploadedFile::fake()->image('cu.jpg')], ['Accept' => 'application/json'])->assertOk();
        $this->assertSame(1, Media::where('file', basename($r->json('url')))->count());
    }
}
