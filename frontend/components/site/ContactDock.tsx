import type { SiteData } from '@/lib/site-api';

/** Đường dẫn Zalo: nhận cả link đầy đủ lẫn số điện thoại (0903 558855 → https://zalo.me/0903558855). */
export function zaloHref(v: string | null | undefined) {
  const s = (v ?? '').trim();
  if (!s) return null;
  if (/^https?:\/\//i.test(s)) return s.replace(/^http:\/\//i, 'https://');
  const digits = s.replace(/\D/g, '');
  return digits ? `https://zalo.me/${digits}` : null;
}

export const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, '')}`;

/** Ống nghe đặc trên nền xanh lá (hình ống nghe theo Material Icons, giấy phép Apache 2.0). */
function PhoneIcon() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden className="cd-svg">
      <circle cx="24" cy="24" r="24" fill="#1fa855" />
      <g transform="translate(12 12)" fill="#fff">
        <path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1C10.61 21 3 13.39 3 4c0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z" />
      </g>
    </svg>
  );
}

/** Biểu tượng Zalo: ô xanh, bong bóng chat trắng có chữ Zalo. */
function ZaloIcon() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden className="cd-svg">
      <rect width="48" height="48" rx="14" fill="#0068ff" />
      <path d="M24 10.5c-9.4 0-16.5 5.9-16.5 13.2 0 4.1 2.2 7.7 5.7 10.1l-1.3 4.9 5.6-2.6c2 .6 4.2.9 6.5.9 9.4 0 16.5-5.9 16.5-13.3S33.4 10.5 24 10.5z" fill="#fff" />
      <text x="24" y="28.4" textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight="700" fontSize="11.5" fill="#0068ff" letterSpacing="-.2">Zalo</text>
    </svg>
  );
}

/** Ghim bản đồ nhiều màu trên nền trắng (gợi Google Maps). */
function MapIcon() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden className="cd-svg">
      <circle cx="24" cy="24" r="24" fill="#fff" />
      <path d="M24 8c-6.6 0-12 5.2-12 11.7 0 3 1.2 5.3 3 8L24 40l9-12.3c1.8-2.7 3-5 3-8C36 13.2 30.6 8 24 8z" fill="#ea4335" />
      <path d="M15 27.7 24 40l9-12.3c.5-.7.9-1.4 1.3-2.1L24 19.7z" fill="#34a853" opacity=".9" />
      <path d="M24 8c-3.7 0-7 1.6-9.2 4.2l9.2 7.5z" fill="#4285f4" />
      <path d="M12 19.7c0 2.2.7 4.1 1.7 6l10.3-6z" fill="#fbbc04" />
      <circle cx="24" cy="19.7" r="4.6" fill="#fff" />
      <circle cx="24" cy="19.7" r="2.6" fill="#b31412" />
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
          <span className="cd-icon"><PhoneIcon /></span>
          <span className="cd-label">Gọi ngay<small>{phone}</small></span>
        </a>
      )}
      {zalo && (
        <a className="cd-btn cd-zalo" href={zalo} target="_blank" rel="noopener noreferrer" aria-label="Nhắn Zalo cho khách sạn">
          <span className="cd-icon"><ZaloIcon /></span>
          <span className="cd-label">Zalo<small>Nhắn tin</small></span>
        </a>
      )}
      {map && (
        <a className="cd-btn cd-map" href={map} target="_blank" rel="noopener noreferrer" aria-label="Chỉ đường trên Google Maps">
          <span className="cd-icon"><MapIcon /></span>
          <span className="cd-label">Chỉ đường<small>Google Maps</small></span>
        </a>
      )}
    </nav>
  );
}
