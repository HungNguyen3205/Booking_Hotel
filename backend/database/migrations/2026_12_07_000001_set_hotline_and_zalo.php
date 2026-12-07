<?php

use App\Services\Settings;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Hotline 0903 558855 (khách sạn cung cấp 03/12/2026) cho CSDL đã có dữ liệu, kèm Zalo theo cùng số.
 * Chỉ ghi khi đang trống, để không đè giá trị đã chỉnh trong trang Cấu hình.
 */
return new class extends Migration
{
    public function up(): void
    {
        $phone = config('hotel.property.phone');
        if (!$phone) return;
        DB::table('properties')->where(fn ($q) => $q->whereNull('phone')->orWhere('phone', ''))
            ->update(['phone' => $phone, 'updated_at' => now()]);

        foreach (DB::table('properties')->pluck('id') as $id) {
            if (trim((string) (Settings::get('site', $id)['zalo'] ?? '')) === '') {
                Settings::put('site', ['zalo' => preg_replace('/\D/', '', $phone)], $id);
            }
        }
    }

    public function down(): void
    {
        // Không xóa: có thể đã được chỉnh sửa qua admin.
    }
};
