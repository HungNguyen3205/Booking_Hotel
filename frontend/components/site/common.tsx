import Image from 'next/image';
import Link from 'next/link';
import { AlertTriangle, BedDouble, Clock, ImageOff, Mail, MapPin, Maximize, MessageCircle, Phone, Users } from 'lucide-react';
import type { RoomType, SiteData } from '@/lib/site-api';
import { money } from '@/lib/format';
import { un, type GlgPhoto } from '@/lib/glg-photos';
import { RoomPlate } from './RoomPlate';
import { telHref, zaloHref } from './ContactDock';
import { SEO_DESCRIPTION } from '@/lib/seo';
import { Squiggle, Sun, Wave } from './Ornaments';

export function Footer({ site }: { site: SiteData | null }) {
  const h = site?.hotel;
  const map = site?.site.map_url?.trim();
  const zalo = zaloHref(site?.site.zalo);
  // Zalo theo số điện thoại: hiện lại đúng số (0903558855 → 0903 558855) cho dễ đọc
  const zaloNum = zalo?.match(/zalo\.me\/(\d{9,11})$/)?.[1];
  const zaloLabel = zaloNum ? (h?.phone && h.phone.replace(/\D/g, '') === zaloNum ? h.phone : zaloNum) : 'Nhắn tin';
  return (
    <footer className="site-footer">
      <Wave className="footer-wave" />
      <div className="wrap">
        <div className="footer-hello">
          <p className="hand">Hẹn gặp lại bạn ở Đà Nẵng!</p>
          <Link href="/dat-phong" className="btn btn-sun btn-lg">Đặt phòng trực tiếp</Link>
        </div>
        <div className="cols">
          <div className="stack">
            <Link href="/" className="logo"><span className="logo-mark" aria-hidden><img src="/images/glg/logo.webp" alt="" width={46} height={46} /></span>
              <span className="logo-word"><strong>GLG</strong><small>Hotel &amp; Spa</small></span></Link>
            <p className="footer-line">Sống xanh · An bình · Thịnh vượng</p>
            <p className="footer-about">{SEO_DESCRIPTION}</p>
          </div>
          <div>
            <h2>Khám phá</h2>
            <ul>
              <li><Link href="/phong">Phòng nghỉ</Link></li>
              <li><Link href="/tien-ich">Trải nghiệm &amp; dịch vụ</Link></li>
              <li><Link href="/thu-vien-anh">Thư viện ảnh</Link></li>
              <li><Link href="/uu-dai">Ưu đãi</Link></li>
              <li><Link href="/bai-viet">Bài viết</Link></li>
            </ul>
          </div>
          <div>
            <h2>Hỗ trợ</h2>
            <ul>
              <li><Link href="/dat-phong">Đặt phòng</Link></li>
              <li><Link href="/tra-cuu">Tra cứu đặt phòng</Link></li>
              <li><Link href="/chinh-sach">Chính sách đặt &amp; hủy phòng</Link></li>
              <li><Link href="/quyen-rieng-tu">Quyền riêng tư</Link></li>
              <li><Link href="/lien-he">Liên hệ &amp; vị trí</Link></li>
            </ul>
          </div>
          <div>
            <h2>Liên hệ</h2>
            <ul className="footer-contact">
              {h?.address && <li><MapPin size={16} aria-hidden />{map
                ? <a href={map} target="_blank" rel="noopener noreferrer">{h.address}<small>Chỉ đường trên Google Maps</small></a>
                : <span>{h.address}</span>}</li>}
              {h?.phone && <li><Phone size={16} aria-hidden /><a href={telHref(h.phone)}>Hotline: <strong>{h.phone}</strong></a></li>}
              {zalo && <li><MessageCircle size={16} aria-hidden /><a href={zalo} target="_blank" rel="noopener noreferrer">Zalo: <strong>{zaloLabel}</strong></a></li>}
              {h?.email && <li><Mail size={16} aria-hidden /><a href={`mailto:${h.email}`}>{h.email}</a></li>}
              {h && <li><Clock size={16} aria-hidden /><span>Nhận phòng từ {h.check_in_time}<br />Trả phòng trước {h.check_out_time}</span></li>}
            </ul>
          </div>
        </div>
        <div className="legal">
          <span>© {new Date().getFullYear()} GLG HOTEL &amp; SPA</span>
          {h?.address && <span>GLG Hotel Đà Nẵng · {h.address}</span>}
        </div>
      </div>
    </footer>
  );
}

export function Unavailable({ what = 'nội dung' }: { what?: string }) {
  return (
    <div className="state state-error" role="alert">
      <AlertTriangle size={28} aria-hidden />
      <strong>Chưa tải được {what}</strong>
      <span className="small">Hệ thống đang bận hoặc đang cập nhật. Vui lòng thử lại sau ít phút.</span>
    </div>
  );
}

export function PhotoPlaceholder({ label = 'Ảnh phòng thực tế đang được cập nhật' }: { label?: string }) {
  return <div className="photo-placeholder" role="img" aria-label={label}><div><ImageOff size={26} aria-hidden /><div>{label}</div></div></div>;
}

export function Paragraphs({ text }: { text: string | null | undefined }) {
  if (!text) return null;
  return <>{text.split(/\n{1,}/).filter(Boolean).map((p, i) => <p key={i}>{p}</p>)}</>;
}

export function capacityText(t: RoomType) {
  return `Tối đa ${t.max_adults} người lớn${t.max_children ? `, ${t.max_children} trẻ em` : ''} (tổng ${t.max_occupancy} khách)`;
}

export function RoomCard({ t, headingLevel = 3 }: { t: RoomType; headingLevel?: 2 | 3 }) {
  const H = headingLevel === 2 ? 'h2' : 'h3';
  return (
    <article className="room-card">
      <RoomPlate t={t} compact sizes="(max-width: 700px) 100vw, 380px" />
      <div className="room-card-body">
        <H><Link href={`/phong/${t.slug}`}>{t.name}</Link></H>
        <div className="facts">
          <span><Maximize size={15} aria-hidden /> {t.area} m²</span>
          <span><Users size={15} aria-hidden /> {t.max_occupancy} khách</span>
          <span><BedDouble size={15} aria-hidden /> {t.bed ?? 'Giường: đang cập nhật'}</span>
        </div>
        {t.short_description && <p className="muted small">{t.short_description}</p>}
        <p className="price">Từ <strong>{money(t.base_rate)}</strong> / đêm</p>
      </div>
    </article>
  );
}

export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />;
}

/** Tiêu đề trang con: chữ lớn, nét vẽ tay, mặt trời; có thể kèm một ảnh polaroid nghiêng bên phải. */
export function PageHero({ eyebrow, title, intro, photo, note }: { eyebrow?: string; title: string; intro?: string; photo?: GlgPhoto; note?: string }) {
  return (
    <section className={`page-hero ${photo ? 'has-photo' : ''}`}>
      <Sun className="page-hero-sun" rays={16} />
      <div className="wrap page-hero-grid">
        <div>
          {eyebrow && <div className="eyebrow">{eyebrow}</div>}
          <h1>{title}</h1>
          <Squiggle className="page-hero-squiggle" />
          {intro && <p>{intro}</p>}
        </div>
        {photo && (
          <figure className="page-hero-pol">
            <div className="pol-img"><Image {...un(photo)} src={photo.sm} alt={photo.alt} fill preload sizes="(max-width: 760px) 60vw, 300px" /></div>
            <figcaption className="hand">{note ?? photo.note}</figcaption>
          </figure>
        )}
      </div>
    </section>
  );
}
