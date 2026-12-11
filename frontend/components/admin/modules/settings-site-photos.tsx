'use client';

import { useState } from 'react';
import { ImagePlus, Images, RotateCcw } from 'lucide-react';
import { useAction } from '@/components/ui';
import { api, put } from '@/lib/api';
import { PHOTOS, PHOTO_USAGE, type PhotoKey, type PhotoOverrides } from '@/lib/glg-photos';

const KEYS = Object.keys(PHOTOS) as PhotoKey[];

/**
 * Ảnh trang trí trên website (trang chủ, tiêu đề các trang, thư viện): mỗi vị trí có một ảnh gốc,
 * khách sạn có thể thay bằng ảnh của mình và sửa mô tả. Ảnh phòng theo loại phòng sửa ở Cấu hình → Phòng.
 */
export function SitePhotos({ saved, onSaved }: { saved: PhotoOverrides | unknown[] | undefined; onSaved: () => void }) {
  const initial: PhotoOverrides = saved && !Array.isArray(saved) ? saved : {};
  const [draft, setDraft] = useState<PhotoOverrides | null>(null);
  const [uploading, setUploading] = useState<string | null>(null);
  const [onlyChanged, setOnlyChanged] = useState(false);
  const { busy, run } = useAction();
  const cur = draft ?? initial;
  const changed = KEYS.filter(k => cur[k]);
  const shown = onlyChanged ? changed : KEYS;

  const set = (k: PhotoKey, patch: Partial<PhotoOverrides[string]>) =>
    setDraft({ ...cur, [k]: { url: cur[k]?.url ?? '', alt: cur[k]?.alt ?? PHOTOS[k].alt, note: cur[k]?.note ?? PHOTOS[k].note, ...patch } });
  const reset = (k: PhotoKey) => { const next = { ...cur }; delete next[k]; setDraft(next); };

  async function upload(k: PhotoKey, file: File) {
    const fd = new FormData(); fd.append('file', file);
    setUploading(k);
    const r = await run(() => api<{ url: string }>('/admin/setup/media', 'POST', fd), 'Đã tải ảnh — kiểm tra mô tả ảnh rồi bấm Lưu');
    setUploading(null);
    // Ảnh mới thì mô tả cũ không còn đúng: để trống cho người dùng nhập lại
    if (r) set(k, { url: r.url, alt: '' });
  }

  async function save() {
    const photos = Object.fromEntries(KEYS.filter(k => cur[k]?.url).map(k => [k, { url: cur[k].url, alt: cur[k].alt.trim(), note: (cur[k].note ?? '').trim() }]));
    const ok = await run(() => put('/admin/setup/settings/site', { photos }), 'Đã lưu ảnh website — trang khách cập nhật sau khoảng 1 phút');
    if (ok !== undefined) { setDraft(null); onSaved(); }
  }

  const missingAlt = changed.some(k => !cur[k].alt.trim());
  return (
    <div className="card">
      <div className="card-head">
        <h2><Images size={15} /> Ảnh trên website</h2>
        <div className="row">
          <label className="small row" style={{ gap: 6 }}><input type="checkbox" checked={onlyChanged} onChange={e => setOnlyChanged(e.target.checked)} /> Chỉ ảnh đã thay ({changed.length})</label>
          <button type="button" className="btn btn-primary btn-sm" disabled={busy || !draft || missingAlt} onClick={save}>Lưu ảnh</button>
        </div>
      </div>
      <div className="card-pad stack">
        <p className="small muted">Mỗi dòng là một vị trí ảnh trên website. Bấm “Thay ảnh” để dùng ảnh của khách sạn (JPG/PNG/WebP ≤ 6MB), sửa mô tả cho đúng với ảnh rồi bấm “Lưu ảnh”.
          Tiêu đề và câu chữ in cạnh ảnh trên trang chủ không đổi theo ảnh — nên thay bằng ảnh cùng nội dung. Ảnh của từng loại phòng sửa ở Cấu hình → Phòng.</p>
        {missingAlt && <p className="small" style={{ color: 'var(--danger, #b42318)' }}>Có ảnh mới chưa nhập mô tả — nhập mô tả ảnh trước khi lưu.</p>}
        {shown.length === 0 && <p className="small muted">Chưa thay ảnh nào.</p>}
        {shown.map(k => {
          const o = cur[k];
          const base = PHOTOS[k];
          return (
            <div key={k} className="site-photo-row">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={o?.url || base.sm} alt="" className="site-photo-thumb" loading="lazy" />
              <div className="stack-sm" style={{ minWidth: 0 }}>
                <div className="row" style={{ flexWrap: 'wrap' }}>
                  <strong className="small">{base.note}</strong>
                  {o ? <span className="badge b-sage">Đã thay</span> : <span className="badge b-neutral">Ảnh gốc</span>}
                  <span className="tiny muted">Hiển thị ở: {PHOTO_USAGE[k] ?? 'Thư viện ảnh'}</span>
                </div>
                {o ? (
                  <div className="row" style={{ flexWrap: 'wrap' }}>
                    <input className="input grow" style={{ minWidth: 240 }} value={o.alt} maxLength={300} placeholder="Mô tả ảnh (bắt buộc) — tả đúng những gì có trong ảnh"
                      aria-label={`Mô tả ảnh ${base.note}`} onChange={e => set(k, { alt: e.target.value })} />
                    <input className="input" style={{ width: 200 }} value={o.note ?? ''} maxLength={60} placeholder="Chú thích ngắn"
                      aria-label={`Chú thích ảnh ${base.note}`} onChange={e => set(k, { note: e.target.value })} />
                  </div>
                ) : <div className="tiny muted">{base.alt}</div>}
                <div className="row">
                  <label className="btn btn-sm"><ImagePlus size={14} /> {uploading === k ? 'Đang tải…' : 'Thay ảnh'}
                    <input type="file" hidden accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e => { const f = e.target.files?.[0]; if (f) upload(k, f); e.target.value = ''; }} /></label>
                  {o && <button type="button" className="btn btn-sm btn-ghost" onClick={() => reset(k)}><RotateCcw size={14} /> Dùng lại ảnh gốc</button>}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
