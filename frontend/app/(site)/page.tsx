import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowDown, ArrowRight, Clock, MapPin } from 'lucide-react';
import { getSite, SITE_URL } from '@/lib/site-api';
import { OG_BASE, OG_IMAGE, SEO_DESCRIPTION, SEO_TITLE } from '@/lib/seo';
import { albums, amenityPhotos, sitePhotos, un, type GlgPhoto, type PhotoSet } from '@/lib/glg-photos';
import { JsonLd, Unavailable } from '@/components/site/common';
import { AmenityIcon } from '@/components/site/AmenityIcon';
import { SearchForm } from '@/components/site/SearchForm';
import { RoomPostcards } from '@/components/site/RoomPostcards';
import { CircleText, Spark, Squiggle, Sun, Wave } from '@/components/site/Ornaments';

export const revalidate = 60;

export const metadata: Metadata = {
  title: { absolute: SEO_TITLE },
  description: SEO_DESCRIPTION,
  alternates: { canonical: '/' },
  openGraph: { ...OG_BASE, url: '/', title: SEO_TITLE, description: SEO_DESCRIPTION },
};

/** "Một vòng GLG": đi từ cổng vào tới phòng — mỗi khung một hình dạng khác nhau. */
const journey = (PHOTOS: PhotoSet): { photo: GlgPhoto; shape: string; title: string; line: string }[] => [
  { photo: PHOTOS.congMaiLa, shape: 'arch', title: 'Cổng mái lá', line: 'Bảng gỗ khắc chữ, khung tre và tán cây xanh đón bạn từ vỉa hè.' },
  { photo: PHOTOS.hienNhaChim, shape: 'tilt', title: 'Hiên nhà chim', line: 'Những ngôi nhà chim gỗ đủ màu treo dưới mái lá.' },
  { photo: PHOTOS.quayThuyenKen, shape: 'wide', title: 'Quầy lễ tân hình thuyền', line: 'Một chiếc thuyền tre, bánh lái, mỏ neo và cả máy hát đĩa cổ.' },
  { photo: PHOTOS.vanLuotDoc, shape: 'tall', title: 'Check in Đà Nẵng', line: 'Ba tấm ván lướt sóng vẽ tay trên bức tường lá.' },
  { photo: PHOTOS.spaSanhMan, shape: 'blob', title: 'Phòng chờ Mộc Spa', line: 'Trần vải bố rủ, vách tre, cột vàng và ghế xanh ngọc.' },
  { photo: PHOTOS.hanhLang, shape: 'tall', title: 'Hành lang xanh', line: 'Tường xanh ngọc, cửa gỗ sẫm dẫn về phòng.' },
  { photo: PHOTOS.phongHaiGiuong, shape: 'wide', title: 'Một căn phòng màu biển', line: 'Tranh vịnh biển, gương tròn và ánh sáng từ ô cửa.' },
];

const wall = (PHOTOS: PhotoSet): { photo: GlgPhoto; cls: string }[] => [
  { photo: PHOTOS.kemY, cls: 'pw-1' },
  { photo: PHOTOS.congKidsDoc, cls: 'pw-2' },
  { photo: PHOTOS.dacSanHueDoc, cls: 'pw-3' },
  { photo: PHOTOS.matTienMocSpa, cls: 'pw-4' },
  { photo: PHOTOS.gocGheDoc, cls: 'pw-5' },
  { photo: PHOTOS.gocCayDoc, cls: 'pw-6' },
  { photo: PHOTOS.tuongVanLuot, cls: 'pw-7' },
];

const TAPE_A = ['Mộc Spa', 'Hotel · Spa · Wellness', 'GLG Kids Club', 'Check in Đà Nẵng', 'Mái lá & tre', '1081 Ngô Quyền'];
const TAPE_B = ['Sống xanh', 'An bình', 'Thịnh vượng', 'Sống xanh', 'An bình', 'Thịnh vượng'];

function Tape({ words, className }: { words: string[]; className: string }) {
  const run = [...words, ...words];
  return (
    <div className={`tape ${className}`} aria-hidden>
      <div className="tape-run">{run.map((w, i) => <span key={i}>{w}<Spark /></span>)}</div>
    </div>
  );
}

export default async function HomePage() {
  const data = await getSite();
  const PHOTOS = sitePhotos(data?.site.photos);
  const JOURNEY = journey(PHOTOS);
  const WALL = wall(PHOTOS);
  const AMENITY_PHOTOS = amenityPhotos(PHOTOS);
  const site = data?.site;
  const hotel = data?.hotel;
  const amenities = site?.amenities ?? [];

  const jsonLd = data && {
    '@context': 'https://schema.org', '@type': 'Hotel', name: hotel!.name, alternateName: 'GLG Hotel Đà Nẵng', description: SEO_DESCRIPTION, url: SITE_URL, logo: `${SITE_URL}/images/glg/logo.png`,
    address: { '@type': 'PostalAddress', streetAddress: hotel!.address?.split(',')[0]?.trim() ?? '1081 Ngô Quyền', addressLocality: 'Đà Nẵng', addressCountry: 'VN' },
    ...(hotel!.phone && { telephone: hotel!.phone }), ...(hotel!.email && { email: hotel!.email }),
    checkinTime: hotel!.check_in_time, checkoutTime: hotel!.check_out_time, currenciesAccepted: hotel!.currency,
    image: [`${SITE_URL}${OG_IMAGE.url}`, ...(site?.gallery ?? []).map(g => `${SITE_URL}${g.url}`), `${SITE_URL}${PHOTOS.congMaiLa.src}`, `${SITE_URL}${PHOTOS.quayThuyenKen.src}`],
    ...(site?.map_url && { hasMap: site.map_url }),
  };

  return (
    <div className="home">
      {jsonLd && <JsonLd data={jsonLd} />}

      {/* ———————————— Mở màn: chữ lớn phá khung + ảnh cắt dán ———————————— */}
      <section className="h-hero" aria-labelledby="h-title">
        <Sun className="h-hero-sun" rays={22} />
        <div className="wrap h-hero-grid">
          <div className="h-hero-copy">
            <p className="hand h-hello">Xin chào từ Đà Nẵng!</p>
            <h1 id="h-title" className="h-title">
              <span className="sr-only">GLG HOTEL &amp; SPA — </span>
              <span className="ht ht-1">Sống <em className="hl-lagoon">xanh</em>,</span>
              <span className="ht ht-2"><span className="outline">an bình</span></span>
              <span className="ht ht-3">&amp; <em className="hl-sun">thịnh vượng</em>.</span>
            </h1>
            <Squiggle className="h-squiggle" />
            {site?.hero_title && <p className="h-lead">{site.hero_title}</p>}
            {site?.hero_subtitle && <p className="h-sub">{site.hero_subtitle}</p>}
            <div className="h-actions">
              <a className="btn btn-sun btn-lg" href="#tim-phong">Tìm phòng trống <ArrowDown size={17} aria-hidden /></a>
              <Link className="link-scribble" href="/phong">Xem các loại phòng</Link>
            </div>
          </div>

          <div className="h-collage">
            <figure className="cut cut-arch">
              <Image {...un(PHOTOS.congMaiLa)} src={PHOTOS.congMaiLa.src} alt={PHOTOS.congMaiLa.alt} fill preload sizes="(max-width: 900px) 70vw, 420px" />
            </figure>
            <figure className="cut cut-round">
              <Image {...un(PHOTOS.spaSofa)} src={PHOTOS.spaSofa.sm} alt={PHOTOS.spaSofa.alt} fill sizes="(max-width: 900px) 40vw, 240px" />
            </figure>
            <figure className="cut cut-polaroid">
              <div className="polaroid-img"><Image {...un(PHOTOS.vanLuotDoc)} src={PHOTOS.vanLuotDoc.sm} alt={PHOTOS.vanLuotDoc.alt} fill sizes="(max-width: 900px) 36vw, 200px" /></div>
              <figcaption className="hand">Check in Đà Nẵng!</figcaption>
            </figure>
            <figure className="cut cut-stamp">
              <div className="stamp-img"><Image {...un(PHOTOS.phongTranhVinh)} src={PHOTOS.phongTranhVinh.sm} alt={PHOTOS.phongTranhVinh.alt} fill sizes="(max-width: 900px) 34vw, 190px" /></div>
            </figure>
            <CircleText id="ct-hero" className="h-badge" text="GLG HOTEL & SPA ✺ 1081 NGÔ QUYỀN ✺ ĐÀ NẴNG ✺ ">
              <img src="/images/glg/logo.webp" alt="" width={84} height={84} />
            </CircleText>
          </div>
        </div>

        <div className="wrap h-search" id="tim-phong">
          <div className="ticket">
            <div className="ticket-stub" aria-hidden><span className="hand">Vé lưu trú</span><strong>GLG</strong><small>DAD · 1081</small></div>
            <SearchForm className="ticket-form" />
          </div>
        </div>
      </section>

      {/* ———————————— Hai dải băng chữ bắt chéo ———————————— */}
      <div className="tapes">
        <Tape words={TAPE_A} className="tape-ink" />
        <Tape words={TAPE_B} className="tape-coral" />
      </div>

      {/* ———————————— Một vòng GLG: cuộn dọc → trượt ngang ———————————— */}
      <section className="journey" aria-labelledby="journey-title">
        <div className="journey-sticky">
          <div className="wrap journey-head">
            <p className="hand">Đi một vòng nhé</p>
            <h2 id="journey-title">Từ cổng mái lá <em>tới căn phòng màu biển</em></h2>
          </div>
          <ol className="journey-track">
            {JOURNEY.map((j, i) => (
              <li key={j.title} className={`jframe jf-${j.shape}`}>
                <div className="jframe-img">
                  <Image {...un(j.photo)} src={j.photo.src} alt={j.photo.alt} fill sizes="(max-width: 700px) 80vw, 520px" />
                </div>
                <div className="jframe-cap">
                  <span className="jframe-no">{String(i + 1).padStart(2, '0')}</span>
                  <h3>{j.title}</h3>
                  <p>{j.line}</p>
                </div>
              </li>
            ))}
            <li className="jframe jf-end">
              <Link href="/thu-vien-anh" className="jframe-more">
                <Sun rays={14} />
                <span>Xem toàn bộ <em>thư viện ảnh</em></span>
                <ArrowRight size={22} aria-hidden />
              </Link>
            </li>
          </ol>
        </div>
      </section>

      {/* ———————————— Phòng nghỉ: bưu thiếp trên nền biển ———————————— */}
      <section className="rooms-sea" aria-labelledby="rooms-title">
        <Wave className="wave-top" />
        <div className="wrap">
          <div className="sea-head">
            <div>
              <p className="hand">Gửi bạn vài tấm bưu thiếp</p>
              <h2 id="rooms-title">Chọn một căn phòng <em>màu biển</em></h2>
            </div>
            <Link className="btn btn-paper" href="/phong">Tất cả loại phòng <ArrowRight size={16} aria-hidden /></Link>
          </div>
          {!data ? <Unavailable what="danh sách phòng" /> : data.room_types.length === 0
            ? <p className="sea-empty">Thông tin loại phòng đang được cập nhật.</p>
            : <RoomPostcards rooms={data.room_types} />}
          <p className="sea-note">Giá hiển thị là giá tham khảo ngày thường; giá theo từng đêm được tính khi bạn chọn ngày.</p>
        </div>
        <Wave className="wave-bottom" flip />
      </section>

      {/* ———————————— Trải nghiệm: khối ảnh hữu cơ ———————————— */}
      {amenities.length > 0 && (
        <section className="blobs" aria-labelledby="exp-title">
          <div className="wrap">
            <div className="blobs-head">
              <p className="hand">Ngay trong khuôn viên</p>
              <h2 id="exp-title">Thư giãn, <em>vui chơi</em>, nhâm nhi</h2>
              <Link className="link-scribble" href="/tien-ich">Tiện ích &amp; dịch vụ</Link>
            </div>
            <div className="blob-list">
              {amenities.map((a, i) => {
                const ph = AMENITY_PHOTOS[a.icon];
                return (
                  <article key={a.title} className={`blob-item ${ph ? 'has-photo' : 'no-photo'} b-${i % 4}`}>
                    {ph ? (
                      <div className="blob-img"><Image {...un(ph)} src={ph.src} alt={ph.alt} fill sizes="(max-width: 800px) 90vw, 560px" /></div>
                    ) : (
                      <div className="blob-sticker" aria-hidden><AmenityIcon name={a.icon} /></div>
                    )}
                    <div className="blob-text">
                      <span className="blob-no">{String(i + 1).padStart(2, '0')}</span>
                      <h3>{a.title}</h3>
                      {a.text && <p>{a.text}</p>}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ———————————— Khẩu hiệu trong logo ———————————— */}
      <section className="motto" aria-labelledby="motto-title">
        <div className="wrap motto-grid">
          <div className="motto-sun">
            <Sun rays={28} />
            <CircleText id="ct-motto" className="motto-ring" text="SỐNG XANH ✺ AN BÌNH ✺ THỊNH VƯỢNG ✺ ">
              <img src="/images/glg/logo.webp" alt="" width={120} height={120} />
            </CircleText>
          </div>
          <div className="motto-text">
            <p className="hand">Green Living Group</p>
            <h2 id="motto-title">Ba chữ trên logo, <em>khắp mọi góc nhà.</em></h2>
            <p>Mái lá và tre ở cổng, nhà chim gỗ dưới hiên, ván lướt sóng vẽ tay chào khách, quầy lễ tân là một chiếc thuyền tre — GLG được làm nên từ những chi tiết thủ công nhỏ như thế.</p>
            <Link className="link-scribble" href="/gioi-thieu">Câu chuyện GLG</Link>
          </div>
        </div>
      </section>

      {/* ———————————— Bức tường polaroid ———————————— */}
      <section className="wall" aria-labelledby="wall-title">
        <div className="wrap">
          <div className="wall-head">
            <p className="hand">Những thứ nhỏ xinh</p>
            <h2 id="wall-title">Ghim lên <em>tường</em></h2>
          </div>
          <div className="pwall">
            {WALL.map(w => (
              <figure key={w.photo.src} className={`pol ${w.cls}`}>
                <div className="pol-img"><Image {...un(w.photo)} src={w.photo.sm} alt={w.photo.alt} fill sizes="(max-width: 700px) 46vw, 260px" /></div>
                <figcaption className="hand">{w.photo.note}</figcaption>
              </figure>
            ))}
            <Link href="/thu-vien-anh" className="pol pol-cta">
              <span className="hand">còn nhiều nữa…</span>
              <strong>Thư viện ảnh</strong>
              <ArrowRight size={20} aria-hidden />
            </Link>
          </div>
        </div>
      </section>

      {/* ———————————— Bưu thiếp ghé thăm ———————————— */}
      <section className="visit" aria-labelledby="visit-title">
        <div className="wrap">
          <div className="pcard">
            <div className="pcard-msg">
              <p className="hand pcard-hi">Hẹn gặp bạn nhé,</p>
              <h2 id="visit-title">Ở <em>1081 Ngô Quyền</em>, Đà Nẵng</h2>
              <ul className="pcard-list">
                {hotel?.address && <li><MapPin size={18} aria-hidden /><span>{hotel.address}</span></li>}
                {hotel && <li><Clock size={18} aria-hidden /><span>Nhận phòng từ {hotel.check_in_time} · Trả phòng trước {hotel.check_out_time}</span></li>}
              </ul>
              <div className="row">
                {site?.map_url && <a className="btn btn-ink" href={site.map_url} target="_blank" rel="noopener noreferrer"><MapPin size={16} aria-hidden /> Mở bản đồ</a>}
                <Link className="link-scribble" href="/chinh-sach">Chính sách đặt &amp; hủy phòng</Link>
              </div>
              <p className="hand pcard-sign">— GLG Hotel &amp; Spa</p>
            </div>
            <div className="pcard-side">
              <div className="pcard-top">
                <div className="pcard-stamp"><div className="stamp-img"><Image {...un(PHOTOS.matTienPho)} src={PHOTOS.matTienPho.sm} alt={PHOTOS.matTienPho.alt} fill sizes="140px" /></div></div>
                <div className="pcard-postmark" aria-hidden><span>ĐÀ NẴNG</span><strong>GLG</strong><span>VIỆT NAM</span></div>
              </div>
              <h3>Chọn ngày cho chuyến đi</h3>
              <SearchForm className="stacked" />
              <p className="tiny">Đặt trực tiếp với khách sạn. Giá theo từng đêm được hiển thị trước khi xác nhận.</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
