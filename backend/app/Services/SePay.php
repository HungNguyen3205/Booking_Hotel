<?php
namespace App\Services;

use Illuminate\Support\Facades\Crypt;
use Throwable;

/**
 * Khóa webhook SePay. Nhập ở Quản trị → Cấu hình → Thanh toán & tích hợp (lưu mã hóa trong bảng settings, khóa "sepay");
 * chưa nhập ở đó thì dùng SEPAY_API_KEY / SEPAY_WEBHOOK_SECRET trong backend/.env.
 * Nhóm "sepay" cố ý KHÔNG nằm trong Settings::DEFAULTS để không bao giờ lọt vào danh sách cấu hình trả về giao diện.
 */
class SePay
{
    public const FIELDS = ['api_key', 'webhook_secret'];

    /** @return array{api_key: string, webhook_secret: string, source: array{api_key: ?string, webhook_secret: ?string}} */
    public static function keys(?int $propertyId = null): array
    {
        $stored = Settings::get('sepay', $propertyId);
        $out = ['source' => []];
        foreach (self::FIELDS as $f) {
            $value = '';
            if (!empty($stored[$f]) && is_string($stored[$f])) {
                try {
                    $value = Crypt::decryptString($stored[$f]);
                } catch (Throwable) {
                    $value = ''; // APP_KEY đã đổi: coi như chưa nhập, cần nhập lại
                }
            }
            $out['source'][$f] = $value !== '' ? 'admin' : null;
            if ($value === '') {
                $value = (string) config("hotel.sepay.$f");
                if ($value !== '') $out['source'][$f] = 'env';
            }
            $out[$f] = $value;
        }
        return $out;
    }

    public static function configured(?int $propertyId = null): bool
    {
        $k = self::keys($propertyId);
        return $k['api_key'] !== '' || $k['webhook_secret'] !== '';
    }

    /** Lưu (mã hóa) các khóa được đưa vào; giá trị rỗng '' = xóa khóa đã nhập ở trang quản trị. */
    public static function save(array $values, ?int $propertyId = null): void
    {
        $put = [];
        foreach (self::FIELDS as $f) {
            if (!array_key_exists($f, $values)) continue;
            $put[$f] = $values[$f] === '' ? '' : Crypt::encryptString($values[$f]);
        }
        if ($put) Settings::put('sepay', $put, $propertyId);
    }

    /** Thông tin hiển thị: không bao giờ trả khóa đầy đủ, chỉ 4 ký tự cuối. */
    public static function describe(?int $propertyId = null): array
    {
        $k = self::keys($propertyId);
        $out = [];
        foreach (self::FIELDS as $f) {
            $v = $k[$f];
            $out[$f] = ['set' => $v !== '', 'hint' => $v === '' ? null : (strlen($v) >= 8 ? '••••'.substr($v, -4) : '••••'), 'source' => $k['source'][$f]];
        }
        return $out;
    }
}
