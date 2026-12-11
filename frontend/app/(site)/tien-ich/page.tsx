import type { Metadata } from 'next';
import Image from 'next/image';
import { getSite } from '@/lib/site-api';
import { albums, amenityPhotos, sitePhotos, un, type GlgPhoto } from '@/lib/glg-photos';
import { PageHero, Unavailable } from '@/components/site/common';
import { AmenityIcon } from '@/components/site/AmenityIcon';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'Tiện ích & dịch vụ',
  description: 'Tiện ích và dịch vụ tại GLG HOTEL & SPA Đà Nẵng: Mộc Spa massage, coffee, khu đọc sách, gym, yoga, khu vui chơi trẻ em.',
  alternates: { canonical: '/tien-ich' },
};

export default async function AmenitiesPage() {
  const data = await getSite();
  const PHOTOS = sitePhotos(data?.site.photos);
  const AMENITY_PHOTOS = amenityPhotos(PHOTOS);
  const amenities = data?.site.amenities ?? [];
  return (
    <>
      <PageHero eyebrow="Tiện ích" title="Tiện ích & dịch vụ" photo={PHOTOS.spaSofa} note="Mộc Spa · Massage"
        intro="Dịch vụ phát sinh trong thời gian lưu trú được ghi vào hồ sơ thanh toán của bạn tại quầy lễ tân." />
      <section className="blobs blobs-page" aria-label="Danh sách tiện ích">
        <div className="wrap">
          {!data ? <Unavailable what="danh sách tiện ích" /> : amenities.length === 0
            ? <p className="muted">Thông tin tiện ích đang được cập nhật.</p>
            : <div className="blob-list">{amenities.map((a, i) => {
              const ph = AMENITY_PHOTOS[a.icon];
              return (
                <article key={a.title} className={`blob-item ${ph ? 'has-photo' : 'no-photo'} b-${i % 4}`}>
                  {ph ? <div className="blob-img"><Image {...un(ph)} src={ph.src} alt={ph.alt} fill sizes="(max-width: 800px) 90vw, 560px" /></div>
                    : <div className="blob-sticker" aria-hidden><AmenityIcon name={a.icon} /></div>}
                  <div className="blob-text">
                    <span className="blob-no">{String(i + 1).padStart(2, '0')}</span>
                    <h2>{a.title}</h2>
                    {a.text && <p>{a.text}</p>}
                  </div>
                </article>
              );
            })}</div>}
        </div>
      </section>
      <section className="wrap split" style={{ paddingBottom: 96 }}>
        <div className="photo photo-blob"><Image {...un(PHOTOS.spaSanhMan)} src={PHOTOS.spaSanhMan.src} alt={PHOTOS.spaSanhMan.alt} fill sizes="(max-width: 960px) 100vw, 600px" /></div>
        <div className="prose"><p className="hand" style={{ fontSize: 28 }}>Ghé Mộc Spa</p><h2>Một khoảng chậm lại</h2><p>Không gian spa và massage ngay trong khuôn viên khách sạn. Liên hệ lễ tân để biết danh mục dịch vụ và đặt lịch.</p></div>
      </section>
    </>
  );
}
