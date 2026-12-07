<?php

use App\Services\Settings;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Link Google Maps của "GLG Hotel - Coffee & Spa" và link Zalo do khách sạn cung cấp (07/12/2026).
 * Chỉ thay khi đang trống hoặc còn là giá trị mặc định cũ, để không đè link đã chỉnh trong trang Cấu hình.
 */
return new class extends Migration
{
    private const OLD_MAP = 'https://www.google.com/maps/search/?api=1&query=1081+Ng%C3%B4+Quy%E1%BB%81n+%C4%90%C3%A0+N%E1%BA%B5ng';

    public function up(): void
    {
        $new = Settings::DEFAULTS['site'];
        foreach (DB::table('properties')->pluck('id') as $id) {
            $site = Settings::get('site', $id);
            $patch = [];
            if (in_array(trim((string) ($site['map_url'] ?? '')), ['', self::OLD_MAP], true)) $patch['map_url'] = $new['map_url'];
            if (in_array(trim((string) ($site['zalo'] ?? '')), ['', '0903558855'], true)) $patch['zalo'] = $new['zalo'];
            if ($patch) Settings::put('site', $patch, $id);
        }
    }

    public function down(): void
    {
        // Không hoàn tác: có thể đã được chỉnh sửa qua admin.
    }
};
