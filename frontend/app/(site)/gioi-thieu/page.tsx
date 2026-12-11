import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { getSite } from '@/lib/site-api';
import { albums, amenityPhotos, sitePhotos, un, type PhotoSet } from '@/lib/glg-photos';
import { PageHero, Paragraphs, Unavailable } from '@/components/site/common';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'Giới thiệu',
  description: 'Giới thiệu GLG HOTEL & SPA tại 1081 Ngô Quyền, Đà Nẵng — khách sạn boutique với cổng mái lá, quầy lễ tân hình thuyền tre và Mộc Spa.',
  alternates: { canonical: '/gioi-thieu' },
};

const details = (PHOTOS: PhotoSet) => [
  { photo: PHOTOS.bienGoDoc, text: 'Biển gỗ vẽ tay chỉ lối' },
  { photo: PHOTOS.quayThuyen, text: 'Quầy tre hình chiếc thuyền' },
  { photo: PHOTOS.vanLuotDoc, text: 'Ván lướt sóng chào khách' },
  { photo: PHOTOS.gocGheDoc, text: 'Kệ gỗ trăng khuyết trong phòng' },
];

export default async function AboutPage() {
  const data = await getSite();
  const PHOTOS = sitePhotos(data?.site.photos);
  const DETAILS = details(PHOTOS);
  return (
    <>
      <PageHero eyebrow="Về chúng tôi" title="Giới thiệu GLG HOTEL & SPA" intro={data?.hotel.address ?? undefined} photo={PHOTOS.congMaiLa} note="Sống xanh · An bình · Thịnh vượng" />
      <section className="wrap split" style={{ paddingBottom: 72 }}>
        <div className="prose">
          {data ? <Paragraphs text={data.site.about} /> : <Unavailable what="nội dung giới thiệu" />}
          <p><Link className="link-scribble" href="/phong">Xem các loại phòng</Link></p>
        </div>
        <div className="photo photo-arch"><Image {...un(PHOTOS.hienNhaChim)} src={PHOTOS.hienNhaChim.src} alt={PHOTOS.hienNhaChim.alt} fill sizes="(max-width: 960px) 100vw, 520px" /></div>
      </section>
      <section className="wrap about-details" aria-labelledby="about-details" style={{ paddingBottom: 96 }}>
        <h2 id="about-details" className="about-details-title"><span className="hand">Những chi tiết</span> làm bằng tay</h2>
        <div className="pwall pwall-row">
          {DETAILS.map((d, i) => (
            <figure key={d.photo.src} className={`pol pr-${i}`}>
              <div className="pol-img"><Image {...un(d.photo)} src={d.photo.sm} alt={d.photo.alt} fill sizes="(max-width: 700px) 46vw, 280px" /></div>
              <figcaption className="hand">{d.text}</figcaption>
            </figure>
          ))}
        </div>
      </section>
    </>
  );
}
