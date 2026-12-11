import type { Metadata } from 'next';
import Image from 'next/image';
import { Suspense } from 'react';
import { sitePhotos, un } from '@/lib/glg-photos';
import { getSite } from '@/lib/site-api';
import { BookingFlow } from '@/components/site/BookingFlow';
import { Loading } from '@/components/ui';

export const metadata: Metadata = {
  title: 'Đặt phòng trực tiếp',
  description: 'Kiểm tra phòng trống theo ngày và số khách, xem tổng tiền, chính sách và đặt phòng trực tiếp tại GLG HOTEL & SPA Đà Nẵng.',
  alternates: { canonical: '/dat-phong' },
};

export default async function BookingPage() {
  const PHOTOS = sitePhotos((await getSite())?.site.photos);
  return (
    <>
      {/* Dải ảnh thật (quầy lễ tân hình thuyền tre) làm nền; khung tìm phòng dạng "vé lưu trú" nằm đè lên mép dưới. */}
      <section className="book-hero">
        <div className="book-hero-media" aria-hidden>
          <Image {...un(PHOTOS.quayThuyenKen)} src={PHOTOS.quayThuyenKen.src} alt="" fill sizes="100vw" fetchPriority="low" />
        </div>
        <div className="wrap book-hero-text">
          <div className="eyebrow">Đặt phòng trực tiếp</div>
          <h1>Lên thuyền, <em>ghé GLG</em></h1>
          <p>Chọn ngày và số khách, xem phòng còn trống cùng giá từng đêm, rồi hoàn tất ngay trên một trang.</p>
        </div>
      </section>
      <section className="wrap book-root">
        <Suspense fallback={<Loading />}><BookingFlow /></Suspense>
      </section>
    </>
  );
}
