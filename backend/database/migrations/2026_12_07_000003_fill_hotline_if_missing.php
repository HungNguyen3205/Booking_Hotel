<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Điền hotline 0903 558855 nếu còn trống. Migration trước đọc config('hotel.property.phone'),
 * nhưng trên server cấu hình đang cache bản cũ (chưa có số) nên bị bỏ qua — ở đây ghi thẳng giá trị.
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::table('properties')->where(fn ($q) => $q->whereNull('phone')->orWhere('phone', ''))
            ->update(['phone' => '0903 558855', 'updated_at' => now()]);
    }

    public function down(): void
    {
        // Không xóa: có thể đã được chỉnh sửa qua admin.
    }
};
