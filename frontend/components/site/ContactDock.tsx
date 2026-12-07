import { MapPin, Phone } from 'lucide-react';
import type { SiteData } from '@/lib/site-api';

/** Đường dẫn Zalo: nhận cả link đầy đủ lẫn số điện thoại (0903 558855 → https://zalo.me/0903558855). */
export function zaloHref(v: string | null | undefined) {
  const s = (v ?? '').trim();
  if (!s) return null;
  if (/^https?:\/\//i.test(s)) return s;
  const digits = s.replace(/\D/g, '');
  return digits ? `https://zalo.me/${digits}` : null;
}

export const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, '')}`;

function ZaloMark() {
  return (
    <svg viewBox="0 0 48 48" width="26" height="26" aria-hidden>
      <rect width="48" height="48" rx="12" fill="#0068ff" />
      <text x="24" y="29.5" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="700" fontSize="14" fill="#fff">Zalo</text>
    </svg>
  );
}

/**
 * Nút liên hệ nhanh: Gọi điện · Zalo · Google Maps. Lấy số/đường dẫn từ cấu hình khách sạn (trang Cấu hình),
 * thiếu mục nào thì ẩn nút đó. Điện thoại: thanh dưới cùng; máy tính: cột nút tròn góc phải dưới.
 */
export function ContactDock({ data }: { data: SiteData | null }) {
  const phone = data?.hotel.phone?.trim();
  const zalo = zaloHref(data?.site.zalo);
  const map = data?.site.map_url?.trim();
  if (!phone && !zalo && !map) return null;
  return (
    <nav className="contact-dock" aria-label="Liên hệ nhanh">
      {phone && (
        <a className="cd-btn cd-call" href={telHref(phone)} aria-label={`Gọi hotline ${phone}`}>
          <span className="cd-icon"><Phone size={20} aria-hidden /></span>
          <span className="cd-label">Gọi ngay<small>{phone}</small></span>
        </a>
      )}
      {zalo && (
        <a className="cd-btn cd-zalo" href={zalo} target="_blank" rel="noopener noreferrer" aria-label="Nhắn Zalo cho khách sạn">
          <span className="cd-icon"><ZaloMark /></span>
          <span className="cd-label">Zalo<small>Nhắn tin</small></span>
        </a>
      )}
      {map && (
        <a className="cd-btn cd-map" href={map} target="_blank" rel="noopener noreferrer" aria-label="Chỉ đường trên Google Maps">
          <span className="cd-icon"><MapPin size={20} aria-hidden /></span>
          <span className="cd-label">Chỉ đường<small>Google Maps</small></span>
        </a>
      )}
    </nav>
  );
}
