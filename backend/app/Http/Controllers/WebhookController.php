<?php
namespace App\Http\Controllers;

use App\Models\Booking;
use App\Models\Payment;
use App\Models\PaymentMethod;
use App\Models\WebhookEvent;
use App\Services\Audit;
use App\Services\AvailabilityService;
use App\Services\BookingService;
use App\Services\Context;
use App\Services\FolioService;
use Illuminate\Database\QueryException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

/**
 * Webhook báo có từ ngân hàng/cổng thanh toán.
 *
 * Xác thực: header X-Signature = hex(HMAC-SHA256(raw body, PAYMENT_WEBHOOK_SECRET)).
 * Định dạng body (chuẩn hóa nội bộ; bộ chuyển đổi cho từng nhà cung cấp cần được viết khi có tài liệu của họ):
 *   {"event_id": "...", "transaction_id": "...", "amount": 300000, "content": "GLGABC123 ...", "paid_at": "2026-11-19T10:00:00+07:00"}
 * Idempotent: (provider, event_id) và (provider, transaction_id) đều là khóa duy nhất — gửi lặp không tạo khoản thu lặp.
 */
class WebhookController extends Controller
{
    public function payment(Request $request, string $provider, FolioService $folios)
    {
        abort_unless(preg_match('/^[a-z0-9_-]{2,40}$/', $provider), 404);
        $secret = (string) config('hotel.payment_webhook_secret');
        abort_if($secret === '', 503, 'Webhook thanh toán chưa được cấu hình.');
        $signature = (string) $request->header('X-Signature', '');
        abort_unless(hash_equals(hash_hmac('sha256', $request->getContent(), $secret), strtolower($signature)), 401, 'Chữ ký không hợp lệ.');

        $data = $request->validate(['event_id' => 'required|string|max:120', 'transaction_id' => 'required|string|max:120',
            'amount' => 'required|integer|min:1', 'content' => 'required|string|max:500', 'paid_at' => 'nullable|date']);

        return response()->json(['result' => $this->record($provider, $data, $folios)], 200);
    }

    /**
     * SePay (sepay.vn) báo có khi tài khoản ngân hàng nhận tiền — theo tài liệu docs.sepay.vn/tich-hop-webhooks.html.
     *
     * Xác thực (chọn khi tạo webhook ở my.sepay.vn; khóa nhập ở Cấu hình → Thanh toán & tích hợp, hoặc trong backend/.env):
     *   - HMAC-SHA256: X-SePay-Signature: sha256=hex(HMAC("{timestamp}.{raw body}", SEPAY_WEBHOOK_SECRET)), X-SePay-Timestamp (lệch tối đa 5 phút)
     *   - API Key:     Authorization: Apikey SEPAY_API_KEY
     * Có khai báo khóa nào thì bắt buộc đúng khóa đó. SePay chỉ coi là thành công khi nhận HTTP 200/201 kèm {"success": true}.
     * Chống ghi trùng theo `id` giao dịch của SePay (không đổi giữa các lần gửi lại).
     */
    public function sepay(Request $request, FolioService $folios)
    {
        $keys = \App\Services\SePay::keys(Context::propertyId());
        $hmac = $keys['webhook_secret'];
        $apiKey = $keys['api_key'];
        abort_if($hmac === '' && $apiKey === '', 503, 'SePay chưa được cấu hình.');
        if ($hmac !== '') {
            $ts = (string) $request->header('X-SePay-Timestamp', '');
            $sig = strtolower((string) $request->header('X-SePay-Signature', ''));
            $expected = 'sha256='.hash_hmac('sha256', $ts.'.'.$request->getContent(), $hmac);
            abort_unless(ctype_digit($ts) && abs(time() - (int) $ts) <= 300 && hash_equals($expected, $sig), 401, 'Chữ ký SePay không hợp lệ.');
        }
        if ($apiKey !== '') {
            abort_unless(hash_equals('Apikey '.$apiKey, trim((string) $request->header('Authorization', ''))), 401, 'API Key SePay không hợp lệ.');
        }

        $d = $request->validate(['id' => 'required|integer|min:0', 'transferType' => 'required|in:in,out', 'transferAmount' => 'required|integer|min:0',
            'content' => 'nullable|string|max:1000', 'code' => 'nullable|string|max:120', 'description' => 'nullable|string|max:2000',
            'transactionDate' => 'nullable|date_format:Y-m-d H:i:s', 'referenceCode' => 'nullable|string|max:120', 'gateway' => 'nullable|string|max:120',
            'accountNumber' => 'nullable|string|max:40']);
        // Tiền ra, hoặc giao dịch "Gửi thử" của SePay (id = 0): xác nhận đã nhận nhưng không ghi sổ
        if ($d['transferType'] !== 'in' || $d['transferAmount'] < 1 || $d['id'] === 0) {
            return response()->json(['success' => true, 'result' => 'ignored'], 200);
        }
        $result = $this->record('sepay', [
            'event_id' => (string) $d['id'], 'transaction_id' => (string) $d['id'], 'amount' => $d['transferAmount'],
            // Mã SePay tách được (nếu có) đặt trước nội dung gốc để dò mã đặt phòng
            'content' => mb_substr(trim(($d['code'] ?? '').' '.($d['content'] ?? '').' '.($d['description'] ?? '')), 0, 500) ?: '(không có nội dung)',
            // Giờ SePay gửi là giờ Việt Nam
            'paid_at' => isset($d['transactionDate']) ? \Carbon\Carbon::parse($d['transactionDate'], 'Asia/Ho_Chi_Minh')->toIso8601String() : null,
            'reference' => ($d['referenceCode'] ?? '') ?: null, 'gateway' => $d['gateway'] ?? null,
        ], $folios);
        return response()->json(['success' => true, 'result' => $result], 200);
    }

    /** Ghi nhận một giao dịch báo có đã chuẩn hóa. Trả về: recorded | unmatched | duplicate | duplicate_transaction. */
    private function record(string $provider, array $data, FolioService $folios): string
    {
        try {
            $event = WebhookEvent::create(['provider' => $provider, 'event_id' => $data['event_id'], 'payload' => $data]);
        } catch (QueryException $e) {
            if (app(AvailabilityService::class)->isUniqueViolation($e)) {
                return 'duplicate';
            }
            throw $e;
        }

        try {
            $result = $this->apply($provider, $data, $event, $folios);
        } catch (\Throwable $e) {
            // Ghi sổ lỗi giữa chừng: bỏ dấu "đã nhận" để lần gửi lại của nhà cung cấp được xử lý, không bị coi là trùng
            $event->delete();
            throw $e;
        }
        $event->update(['result' => $result, 'processed_at' => now()]);
        return $result;
    }

    private function apply(string $provider, array $data, WebhookEvent $event, FolioService $folios): string
    {
        return DB::transaction(function () use ($data, $provider, $event, $folios) {
            if (Payment::where('provider', $provider)->where('external_id', $data['transaction_id'])->exists()) return 'duplicate_transaction';
            $booking = null;
            $content = strtoupper($data['content']);
            preg_match_all('/GLG[A-Z0-9]{6}|(?<!\d)(?:\+?84|0)\d{8,10}[B-Z]?(?![A-Z0-9])/', $content, $m);
            foreach ($m[0] as $candidate) {
                $suffix = ctype_alpha(substr($candidate, -1)) && !str_starts_with($candidate, 'GLG') ? substr($candidate, -1) : '';
                $code = str_starts_with($candidate, 'GLG') ? $candidate : BookingService::phoneCode(rtrim($candidate, 'BCDEFGHIJKLMNOPQRSTUVWXYZ')).$suffix;
                if ($booking = Booking::where('code', $code)->lockForUpdate()->first()) break;
            }
            if (!$booking) return 'unmatched';
            Context::set($booking->property()->first() ?? Context::property());
            $method = PaymentMethod::where('type', 'bank_transfer')->where('active', true)->orderBy('sort')->value('code')
                ?? PaymentMethod::where('active', true)->orderBy('sort')->value('code');
            $folio = $folios->mainFolio($booking);
            $kind = in_array($booking->status, ['hold', 'confirmed'], true) ? 'deposit' : 'payment';
            $payment = Payment::create(['booking_id' => $booking->id, 'folio_id' => $folio->id, 'customer_id' => $booking->customer_id,
                'kind' => $kind, 'method' => $method, 'amount' => $data['amount'], 'status' => 'completed', 'provider' => $provider,
                'external_id' => $data['transaction_id'], 'reference' => $data['reference'] ?? $data['transaction_id'], 'note' => 'Webhook: '.mb_substr($data['content'], 0, 200),
                'paid_at' => isset($data['paid_at']) ? \Carbon\Carbon::parse($data['paid_at']) : now()]);
            $payment->update(['receipt_no' => 'PT-'.now()->format('ymd').'-'.str_pad((string) $payment->id, 6, '0', STR_PAD_LEFT)]);
            if ($booking->status === 'hold') {
                app(BookingService::class)->confirm($booking, 'Nhận tiền qua webhook');
            }
            Audit::log('payment.webhook', $booking, 'Nhận '.number_format($data['amount'], 0, ',', '.')."đ qua $provider", null, ['event' => $event->id]);
            return 'recorded';
        });
    }

    public function media(string $file)
    {
        abort_unless(preg_match('/^[A-Za-z0-9]{20,80}\.(jpe?g|png|webp|mp4|webm)$/', $file), 404);
        abort_unless(Storage::disk('public')->exists("media/$file"), 404);
        return response()->file(Storage::disk('public')->path("media/$file"), ['Cache-Control' => 'public, max-age=31536000, immutable']);
    }
}
