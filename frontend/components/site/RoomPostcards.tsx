import Link from 'next/link';
import { ArrowUpRight, BedDouble, Maximize, Users } from 'lucide-react';
import type { RoomType } from '@/lib/site-api';
import { money } from '@/lib/format';
import { RoomPlate } from './RoomPlate';

/**
 * Loại phòng dạng bưu thiếp: ảnh trong khung tem răng cưa, dấu bưu điện ghi giá, nghiêng so le — rê chuột thì thẳng lại.
 * Cả tấm là link thật tới trang loại phòng; nút Đặt nằm riêng.
 */
export function RoomPostcards({ rooms }: { rooms: RoomType[] }) {
  return (
    <ol className="postcards" aria-label="Loại phòng">
      {rooms.map((t, i) => (
        <li key={t.id} className="postcard" style={{ '--i': i } as React.CSSProperties}>
          <div className="postcard-stamp">
            <RoomPlate t={t} compact sizes="(max-width: 700px) 92vw, 420px" />
          </div>
          <div className="postcard-body">
            <span className="postcard-no">Nº 0{i + 1}</span>
            <h3><Link href={`/phong/${t.slug}`}>{t.name}</Link></h3>
            {t.short_description && <p>{t.short_description}</p>}
            <ul className="postcard-facts">
              <li><Maximize size={15} aria-hidden /> {t.area} m²</li>
              <li><Users size={15} aria-hidden /> {t.max_occupancy} khách</li>
              <li><BedDouble size={15} aria-hidden /> {t.bed ?? 'Giường: đang cập nhật'}</li>
            </ul>
            <div className="postcard-foot">
              <Link className="btn btn-ink btn-sm" href={`/dat-phong?room=${t.slug}`}>Đặt phòng này</Link>
              <span className="postcard-link" aria-hidden><ArrowUpRight size={18} /></span>
            </div>
          </div>
          <p className="postmark">
            <span>từ</span><strong>{money(t.base_rate)}</strong><span>/ đêm</span>
          </p>
        </li>
      ))}
    </ol>
  );
}
