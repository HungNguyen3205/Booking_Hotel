'use client';

import { useState } from 'react';
import { ExternalLink, FileText, ImagePlus, Pencil, Plus, Trash2 } from 'lucide-react';
import { Empty, ErrorState, Loading, useAction, useLoad } from '@/components/ui';
import { api, get, post, put } from '@/lib/api';
import { dateVN } from '@/lib/format';
import { formValues } from './common';
import { SaveCard, useSettings } from './settings-hotel';
import { SitePhotos } from './settings-site-photos';

type Post = { id: number; type: 'article' | 'offer'; slug: string; title: string; excerpt: string | null; body: string; cover: string | null; cover_alt: string | null;
  valid_from: string | null; valid_to: string | null; status: 'draft' | 'published'; published_at: string | null };

const AMENITY_ICONS: [string, string][] = [['spa', 'Spa'], ['coffee', 'Cà phê'], ['yoga', 'Gym · Yoga'], ['kids', 'Trẻ em'], ['wifi', 'Wi-Fi'], ['car', 'Xe · đỗ xe'], ['food', 'Ăn uống'], ['other', 'Khác']];

export function WebsiteSetup() {
  const s = useSettings();
  const posts = useLoad(() => get<Post[]>('/admin/setup/posts'), []);
  const { busy, run } = useAction();
  const [amenities, setAmenities] = useState<{ icon: string; title: string; text: string }[] | null>(null);
  const [gallery, setGallery] = useState<{ url: string; alt: string }[] | null>(null);
  const [edit, setEdit] = useState<Post | 'new' | null>(null);
  const [cover, setCover] = useState('');

  if (s.loading) return <Loading />;
  if (s.error || !s.data) return <ErrorState error={s.error} onRetry={s.reload} />;
  const site = s.data.settings.site;
  const am = amenities ?? site.amenities;
  const gal = gallery ?? site.gallery;

  async function uploadTo(cb: (url: string) => void, file: File) {
    const fd = new FormData(); fd.append('file', file);
    const r = await run(() => api<{ url: string }>('/admin/setup/media', 'POST', fd), 'Đã tải ảnh — nhập mô tả (alt)');
    if (r) cb(r.url);
  }

  return (
    <div className="mod-section">
      <SaveCard title="Nội dung trang chủ & giới thiệu" busy={busy} onSubmit={async f => {
        const body = { ...formValues(f), amenities: am, gallery: gal };
        const ok = await run(() => put('/admin/setup/settings/site', body), 'Đã lưu nội dung website');
        if (ok !== undefined) { setAmenities(null); setGallery(null); s.reload(true); }
      }} note={<p className="small muted">Chỉ đăng thông tin thực tế đã xác nhận. Bấm “Lưu” ở góc phải để áp dụng. <a href="/" target="_blank" rel="noreferrer"><ExternalLink size={12} /> Xem website</a></p>}>
        <section className="web-sec">
          <h3>Trang chủ</h3>
          <div className="web-2col">
            <label className="field"><span>Khẩu hiệu (dòng nhỏ trên tiêu đề)</span><input className="input" name="tagline" maxLength={120} defaultValue={site.tagline} /></label>
            <label className="field"><span>Tiêu đề lớn</span><input className="input" name="hero_title" maxLength={160} defaultValue={site.hero_title} /></label>
          </div>
          <label className="field"><span>Dòng mô tả dưới tiêu đề</span><input className="input" name="hero_subtitle" maxLength={300} defaultValue={site.hero_subtitle} /></label>
        </section>

        <section className="web-sec">
          <h3>Trang Giới thiệu</h3>
          <label className="field"><span>Nội dung giới thiệu</span><textarea className="textarea" rows={3} name="about" defaultValue={site.about} /></label>
        </section>

        <section className="web-sec">
          <h3>Liên kết liên hệ</h3>
          <div className="web-3col">
            <label className="field"><span>Google Maps</span><input className="input" type="url" name="map_url" placeholder="https://maps.app.goo.gl/…" defaultValue={site.map_url} /></label>
            <label className="field"><span>Zalo</span><input className="input" name="zalo" placeholder="https://zalo.me/…" defaultValue={site.zalo} /></label>
            <label className="field"><span>Facebook</span><input className="input" type="url" name="facebook" placeholder="Chưa có — để trống" defaultValue={site.facebook} /></label>
          </div>
        </section>

        <section className="web-sec">
          <div className="row-between"><h3>Tiện ích <span className="tiny muted">({am.length})</span></h3>
            <button type="button" className="btn btn-sm" onClick={() => setAmenities([...am, { icon: 'other', title: '', text: '' }])}><Plus size={14} /> Thêm tiện ích</button></div>
          {am.length > 0 && <div className="web-row web-row-head" aria-hidden><span style={{ width: 150 }}>Biểu tượng</span><span style={{ width: 220 }}>Tên</span><span>Mô tả</span><span /></div>}
          {am.map((a, i) => (
            <div key={i} className="web-row">
              <select className="select" style={{ width: 150 }} value={a.icon} aria-label="Biểu tượng" onChange={e => setAmenities(am.map((x, j) => j === i ? { ...x, icon: e.target.value } : x))}>
                {AMENITY_ICONS.map(([k, label]) => <option key={k} value={k}>{label}</option>)}</select>
              <input className="input" style={{ width: 220 }} value={a.title} required placeholder="Tên tiện ích" aria-label="Tên tiện ích" onChange={e => setAmenities(am.map((x, j) => j === i ? { ...x, title: e.target.value } : x))} />
              <input className="input grow" value={a.text} placeholder="Mô tả ngắn" aria-label="Mô tả tiện ích" onChange={e => setAmenities(am.map((x, j) => j === i ? { ...x, text: e.target.value } : x))} />
              <button type="button" className="btn btn-sm btn-ghost" title="Xóa tiện ích" aria-label={`Xóa tiện ích ${a.title}`} onClick={() => setAmenities(am.filter((_, j) => j !== i))}><Trash2 size={14} /></button>
            </div>))}
          {am.length === 0 && <p className="small muted">Chưa có tiện ích nào.</p>}
        </section>

        <section className="web-sec">
          <h3>Thư viện ảnh — mục “Ảnh khác” <span className="tiny muted">({gal.length})</span></h3>
          {gal.map((g, i) => (
            <div key={i} className="web-row">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={g.url} alt={g.alt} className="mod-thumb" />
              <input className="input" style={{ width: 240 }} value={g.url} onChange={e => setGallery(gal.map((x, j) => j === i ? { ...x, url: e.target.value } : x))} />
              <input className="input grow" value={g.alt} required placeholder="Mô tả ảnh (alt)" onChange={e => setGallery(gal.map((x, j) => j === i ? { ...x, alt: e.target.value } : x))} />
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => setGallery(gal.filter((_, j) => j !== i))}><Trash2 size={14} /></button>
            </div>))}
          <label className="btn btn-sm" style={{ width: 'fit-content' }}><ImagePlus size={14} /> Tải ảnh lên
            <input type="file" hidden accept="image/jpeg,image/png,image/webp" onChange={e => { const f = e.target.files?.[0]; if (f) uploadTo(url => setGallery([...gal, { url, alt: '' }]), f); e.target.value = ''; }} /></label>
        </section>
      </SaveCard>

      <SitePhotos saved={site.photos} onSaved={() => s.reload(true)} />

      <div className="card">
        <div className="card-head"><h2><FileText size={15} /> Bài viết & ưu đãi</h2><button className="btn btn-sm" onClick={() => { setEdit('new'); setCover(''); }}><Plus size={14} /> Viết bài</button></div>
        {edit && (
          <div className="card-pad"><form className="inline-form" onSubmit={async e => {
            e.preventDefault();
            const body = formValues(e.currentTarget);
            const ok = await run(() => edit === 'new' ? post('/admin/setup/posts', body) : put(`/admin/setup/posts/${edit.id}`, body), 'Đã lưu bài');
            if (ok !== undefined) { setEdit(null); posts.reload(true); }
          }}>
            <div className="form-grid">
              <label className="field"><span>Loại</span><select className="select" name="type" defaultValue={edit === 'new' ? 'article' : edit.type}><option value="article">Bài viết</option><option value="offer">Ưu đãi</option></select></label>
              <label className="field"><span>Tiêu đề</span><input className="input" name="title" defaultValue={edit === 'new' ? '' : edit.title} required /></label>
              <label className="field"><span>Đường dẫn (để trống tự tạo)</span><input className="input" name="slug" defaultValue={edit === 'new' ? '' : edit.slug} pattern="[a-z0-9-]+" /></label>
              <label className="field"><span>Trạng thái</span><select className="select" name="status" defaultValue={edit === 'new' ? 'draft' : edit.status}><option value="draft">Bản nháp</option><option value="published">Xuất bản</option></select></label>
              <label className="field"><span>Hiệu lực từ (ưu đãi)</span><input className="input" type="date" name="valid_from" defaultValue={edit === 'new' ? '' : edit.valid_from?.slice(0, 10) ?? ''} /></label>
              <label className="field"><span>Hiệu lực đến (ưu đãi)</span><input className="input" type="date" name="valid_to" defaultValue={edit === 'new' ? '' : edit.valid_to?.slice(0, 10) ?? ''} /></label>
            </div>
            <label className="field"><span>Tóm tắt (meta description)</span><input className="input" name="excerpt" maxLength={300} defaultValue={edit === 'new' ? '' : edit.excerpt ?? ''} /></label>
            <label className="field"><span>Nội dung (đoạn cách nhau bằng dòng trống)</span><textarea className="textarea" rows={10} name="body" required defaultValue={edit === 'new' ? '' : edit.body} /></label>
            <div className="form-grid">
              <label className="field"><span>Ảnh bìa (URL)</span><input className="input" name="cover" value={cover} onChange={e => setCover(e.target.value)} /></label>
              <label className="field"><span>Mô tả ảnh bìa (alt)</span><input className="input" name="cover_alt" required={!!cover} defaultValue={edit === 'new' ? '' : edit.cover_alt ?? ''} /></label>
            </div>
            <label className="btn btn-sm" style={{ width: 'fit-content' }}><ImagePlus size={14} /> Tải ảnh bìa
              <input type="file" hidden accept="image/jpeg,image/png,image/webp" onChange={e => { const f = e.target.files?.[0]; if (f) uploadTo(setCover, f); e.target.value = ''; }} /></label>
            <div className="row"><button className="btn btn-primary btn-sm" disabled={busy}>Lưu bài</button><button type="button" className="btn btn-ghost btn-sm" onClick={() => setEdit(null)}>Hủy</button></div>
          </form></div>
        )}
        {posts.loading ? <Loading /> : posts.error ? <ErrorState error={posts.error} onRetry={posts.reload} /> : !posts.data?.length ? <Empty title="Chưa có bài viết" /> : (
          <div className="table-wrap"><table className="table">
            <thead><tr><th>Tiêu đề</th><th>Loại</th><th>Trạng thái</th><th>Xuất bản</th><th /></tr></thead>
            <tbody>{posts.data.map(p => <tr key={p.id}>
              <td><strong>{p.title}</strong><div className="tiny muted">/{p.type === 'offer' ? 'uu-dai' : 'bai-viet'}/{p.slug}</div></td>
              <td>{p.type === 'offer' ? 'Ưu đãi' : 'Bài viết'}</td>
              <td>{p.status === 'published' ? <span className="badge b-sage">Đã xuất bản</span> : <span className="badge b-neutral">Bản nháp</span>}</td>
              <td>{dateVN(p.published_at)}</td>
              <td className="right"><button className="btn btn-sm btn-ghost" onClick={() => { setEdit(p); setCover(p.cover ?? ''); }}><Pencil size={14} /> Sửa</button></td></tr>)}</tbody>
          </table></div>
        )}
      </div>
    </div>
  );
}
