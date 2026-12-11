import type { Metadata } from 'next';
import { getSite } from '@/lib/site-api';
import { albums, amenityPhotos, sitePhotos, un, type GlgPhoto } from '@/lib/glg-photos';
import { PageHero } from '@/components/site/common';
import { GalleryAlbum } from '@/components/site/GalleryAlbum';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'Thư viện ảnh',
  description: 'Hình ảnh thực tế của GLG HOTEL & SPA tại Đà Nẵng: cổng mái lá, quầy lễ tân hình thuyền tre, Mộc Spa, GLG Kids Club và phòng nghỉ tường xanh ngọc.',
  alternates: { canonical: '/thu-vien-anh' },
};

export default async function GalleryPage() {
  const data = await getSite();
  const PHOTOS = sitePhotos(data?.site.photos);
  const ALBUMS = albums(PHOTOS);
  // Ảnh do khách sạn quản lý trong trang quản trị — hiển thị sau các album ảnh thực tế
  const gallery = data?.site.gallery ?? [];
  const rooms = (data?.room_types ?? []).filter(t => (t.images ?? []).length > 0);
  return (
    <>
      <PageHero eyebrow="Hình ảnh" title="Thư viện ảnh" photo={PHOTOS.hienNhaChim} note="Ảnh chụp tại GLG"
        intro="Ảnh chụp thực tế tại GLG HOTEL & SPA. Bấm vào ảnh để xem lớn." />
      <div className="wrap albums" style={{ paddingBottom: 96 }}>
        {ALBUMS.map((a, i) => (
          <GalleryAlbum key={a.title} title={a.title} note={a.note} eager={i === 0}
            images={a.photos.map(p => ({ url: p.src, alt: p.alt }))} />
        ))}
        {rooms.map(t => (
          <GalleryAlbum key={t.id} title={t.name} note={`${t.area} m² · tối đa ${t.max_occupancy} khách`}
            href={`/phong/${t.slug}`} hrefLabel="Xem phòng" images={t.images ?? []} />
        ))}
        {gallery.length > 0 && <GalleryAlbum title="Ảnh khác" images={gallery} />}
      </div>
    </>
  );
}
