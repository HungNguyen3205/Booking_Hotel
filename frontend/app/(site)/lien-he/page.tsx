import type { Metadata } from 'next';
import Image from 'next/image';
import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import { albums, amenityPhotos, sitePhotos, un } from '@/lib/glg-photos';
import { getSite } from '@/lib/site-api';
import { PageHero, Unavailable } from '@/components/site/common';
import { telHref, zaloHref } from '@/components/site/ContactDock';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'Liên hệ & vị trí',
  description: 'Địa chỉ, giờ nhận/trả phòng và thông tin liên hệ GLG HOTEL & SPA tại 1081 Ngô Quyền, Đà Nẵng.',
  alternates: { canonical: '/lien-he' },
};

export default async function ContactPage() {
  const data = await getSite();
  const PHOTOS = sitePhotos(data?.site.photos);
  const h = data?.hotel;
  const s = data?.site;
  return (
    <>
      <PageHero eyebrow="Liên hệ" title="Liên hệ & vị trí" photo={PHOTOS.congMaiLa} note="Hẹn bạn ở cổng mái lá" />
      <section className="wrap split" style={{ paddingBottom: 72 }}>
        {!data ? <Unavailable what="thông tin liên hệ" /> : (
          <div className="stack" style={{ gap: 20 }}>
            <ul className="contact-list">
              {h?.address && <li><MapPin size={18} aria-hidden /><div><strong>Địa chỉ</strong><br />{h.address}</div></li>}
              {h?.phone && <li><Phone size={18} aria-hidden /><div><strong>Điện thoại</strong><br /><a href={telHref(h.phone)}>{h.phone}</a></div></li>}
              {h?.email && <li><Mail size={18} aria-hidden /><div><strong>Email</strong><br /><a href={`mailto:${h.email}`}>{h.email}</a></div></li>}
              {h && <li><Clock size={18} aria-hidden /><div><strong>Giờ nhận / trả phòng</strong><br />Nhận phòng từ {h.check_in_time} · Trả phòng trước {h.check_out_time}</div></li>}
            </ul>
            {!h?.phone && !h?.email && <p className="small muted">Số điện thoại và email liên hệ đang được khách sạn cập nhật.</p>}
            <div className="row">
              {h?.phone && <a className="btn btn-sun" href={telHref(h.phone)}><Phone size={16} aria-hidden /> Gọi {h.phone}</a>}
              {s?.map_url && <a className="btn btn-primary" href={s.map_url} target="_blank" rel="noopener noreferrer"><MapPin size={16} aria-hidden /> Mở Google Maps</a>}
              {zaloHref(s?.zalo) && <a className="btn" href={zaloHref(s?.zalo)!} target="_blank" rel="noopener noreferrer">Nhắn Zalo</a>}
              {s?.facebook && <a className="btn" href={s.facebook} target="_blank" rel="noopener noreferrer">Facebook</a>}
            </div>
          </div>
        )}
        <div className="photo photo-arch"><Image {...un(PHOTOS.matTienPho)} src={PHOTOS.matTienPho.src} alt={PHOTOS.matTienPho.alt} fill sizes="(max-width: 960px) 100vw, 520px" /></div>
      </section>
    </>
  );
}
