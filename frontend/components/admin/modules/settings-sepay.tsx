'use client';

import { useState } from 'react';
import { CheckCircle2, Copy, KeyRound, Trash2, XCircle } from 'lucide-react';
import { ErrorState, Loading, useAction, useLoad } from '@/components/ui';
import { get, put } from '@/lib/api';

type KeyInfo = { set: boolean; hint: string | null; source: 'admin' | 'env' | null };
type SePayInfo = { webhook_url: string; configured: boolean; api_key: KeyInfo; webhook_secret: KeyInfo };
type Field = 'api_key' | 'webhook_secret';

const FIELDS: { key: Field; label: string; mode: string }[] = [
  { key: 'webhook_secret', label: 'Secret Key', mode: 'kiểu HMAC-SHA256 (khuyến nghị)' },
  { key: 'api_key', label: 'API Key', mode: 'kiểu API Key' },
];

/**
 * Khóa webhook SePay: nhập/đổi/xóa ngay trên trang quản trị. Máy chủ lưu mã hóa và chỉ trả về 4 ký tự cuối,
 * nên ô nhập luôn trống — để trống nghĩa là giữ khóa đang dùng.
 */
export function SePaySetup({ onChanged }: { onChanged: () => void }) {
  const d = useLoad(() => get<SePayInfo>('/admin/setup/sepay'), []);
  const { busy, run } = useAction();
  const [values, setValues] = useState<Record<Field, string>>({ api_key: '', webhook_secret: '' });
  const [copied, setCopied] = useState(false);

  if (d.loading) return <div className="card"><Loading /></div>;
  if (d.error || !d.data) return <div className="card"><ErrorState error={d.error} onRetry={d.reload} /></div>;
  const info = d.data;
  const typed = FIELDS.filter(f => values[f.key].trim());
  const tooShort = typed.some(f => values[f.key].trim().length < 8);

  async function save(body: Record<string, unknown>, msg: string) {
    const ok = await run(() => put<SePayInfo>('/admin/setup/sepay', body), msg);
    if (ok !== undefined) { setValues({ api_key: '', webhook_secret: '' }); d.reload(true); onChanged(); }
  }

  return (
    <form className="card" onSubmit={e => { e.preventDefault(); save(Object.fromEntries(typed.map(f => [f.key, values[f.key].trim()])), 'Đã lưu khóa SePay'); }}>
      <div className="card-head">
        <h2><KeyRound size={15} /> SePay — tự ghi nhận chuyển khoản</h2>
        <div className="row" style={{ gap: 8 }}>
          {info.configured ? <span className="badge b-sage"><CheckCircle2 aria-hidden />Đang hoạt động</span> : <span className="badge b-amber"><XCircle aria-hidden />Chưa có khóa</span>}
          <button className="btn btn-primary btn-sm" disabled={busy || typed.length === 0 || tooShort}>Lưu khóa</button>
        </div>
      </div>
      <div className="card-pad stack">
        <div className="field">
          <span>URL webhook — dán vào my.sepay.vn → Webhooks → “Gọi đến URL”</span>
          <div className="sepay-url">
            <code>{info.webhook_url}</code>
            <button type="button" className="btn btn-sm" onClick={async () => { try { await navigator.clipboard.writeText(info.webhook_url); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* trình duyệt chặn: người dùng tự bôi đen chép */ } }}>
              <Copy size={14} /> {copied ? 'Đã chép' : 'Chép'}</button>
          </div>
        </div>
        <div className="web-2col" style={{ gridTemplateColumns: '1fr 1fr' }}>
          {FIELDS.map(f => {
            const k = info[f.key];
            return (
              <div key={f.key} className="field">
                <span>{f.label} <span className="muted" style={{ fontWeight: 400 }}>— {f.mode}</span></span>
                <div className="row" style={{ gap: 6, flexWrap: 'nowrap' }}>
                  <input className="input" type="password" autoComplete="new-password" spellCheck={false} value={values[f.key]} minLength={8} maxLength={200}
                    placeholder={k.set ? `Đang dùng ${k.hint ?? '••••'} — để trống nếu không đổi` : 'Dán khóa từ SePay'} aria-label={f.label}
                    onChange={e => setValues(v => ({ ...v, [f.key]: e.target.value }))} />
                  {k.source === 'admin' && <button type="button" className="btn btn-sm btn-ghost btn-danger" disabled={busy} title={`Xóa ${f.label}`} aria-label={`Xóa ${f.label}`}
                    onClick={() => { if (window.confirm(`Xóa ${f.label} của SePay? SePay sẽ không ghi nhận được tiền vào bằng khóa này nữa.`)) save({ clear: [f.key] }, `Đã xóa ${f.label}`); }}><Trash2 size={14} /></button>}
                </div>
                <small>{k.source === 'env' ? 'Đang dùng khóa khai báo trong tệp .env của máy chủ; nhập ở đây sẽ thay thế.' : k.set ? 'Đã lưu (mã hóa). Chỉ hiện 4 ký tự cuối.' : 'Chưa nhập.'}</small>
              </div>
            );
          })}
        </div>
        {tooShort && <p className="small" style={{ color: 'var(--red-ink)' }}>Khóa phải có ít nhất 8 ký tự.</p>}
        <p className="tiny muted">Chỉ cần nhập <strong>một</strong> khóa, đúng kiểu bảo mật đã chọn khi tạo webhook ở SePay (nhập cả hai thì SePay phải gửi đủ cả hai).
          Trong SePay: kiểu dữ liệu JSON, bật “Tự động gửi lại khi server trả lỗi”, không bật “Chỉ gửi khi có mã thanh toán”. Tiền vào có mã đặt phòng trong nội dung sẽ tự ghi thành khoản thu.</p>
      </div>
    </form>
  );
}
