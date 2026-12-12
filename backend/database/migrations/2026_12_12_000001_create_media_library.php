<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;

/**
 * Thư viện ảnh & video dùng chung cho mọi chỗ chọn ảnh trong trang quản trị.
 * File vẫn nằm ở storage/app/public/media và phục vụ qua /api/media/{file}; bảng này lưu thông tin và thẻ.
 * Ảnh đã tải lên trước khi có thư viện được đưa vào bảng để không bị "mất".
 */
return new class extends Migration {
    public function up(): void
    {
        Schema::create('media', function (Blueprint $t) {
            $t->id();
            $t->string('file', 100)->unique();          // tên file trong storage/app/public/media
            $t->string('kind', 10)->index();             // image | video
            $t->string('mime', 60);
            $t->unsignedBigInteger('size')->default(0);  // byte
            $t->string('original_name', 200)->nullable();
            $t->string('alt', 300)->nullable();          // mô tả mặc định, gợi ý khi chọn ảnh
            $t->foreignId('uploaded_by')->nullable()->constrained('users')->nullOnDelete();
            $t->timestamps();
        });

        Schema::create('media_tags', function (Blueprint $t) {
            $t->id();
            $t->foreignId('media_id')->constrained('media')->cascadeOnDelete();
            $t->string('tag', 40)->index();
            $t->unique(['media_id', 'tag']);
        });

        $disk = Storage::disk('public');
        $mimes = ['jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg', 'png' => 'image/png', 'webp' => 'image/webp'];
        foreach ($disk->files('media') as $path) {
            $file = basename($path);
            $ext = strtolower(pathinfo($file, PATHINFO_EXTENSION));
            if (!isset($mimes[$ext]) || !preg_match('/^[A-Za-z0-9]{20,80}\.[a-z]+$/', $file)) continue;
            $time = date('Y-m-d H:i:s', $disk->lastModified($path));
            DB::table('media')->insert(['file' => $file, 'kind' => 'image', 'mime' => $mimes[$ext], 'size' => $disk->size($path),
                'original_name' => null, 'alt' => null, 'created_at' => $time, 'updated_at' => $time]);
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('media_tags');
        Schema::dropIfExists('media');
    }
};
