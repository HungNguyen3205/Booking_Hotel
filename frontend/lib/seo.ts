import type { Metadata } from 'next';

// Tiêu đề, mô tả và ảnh chia sẻ chuẩn SEO (nội dung khách sạn cung cấp 07/12/2026).
export const SITE_NAME = 'GLG Hotel Đà Nẵng';
export const SEO_TITLE = 'GLG Hotel Đà Nẵng – Tận hưởng kỳ nghỉ xanh | Hotline: 0903 558855';
export const SEO_DESCRIPTION = 'Khám phá GLG Hotel Đà Nẵng – không gian lưu trú xanh, gần gũi thiên nhiên, mang đến cảm giác thư giãn và thoải mái trong mỗi kỳ nghỉ. Lựa chọn lý tưởng cho chuyến du lịch, công tác và nghỉ dưỡng cùng gia đình.';
export const OG_IMAGE = { url: '/images/glg/og-glg-hotel.jpg', width: 1200, height: 630,
  alt: 'GLG Hotel Đà Nẵng tại 1081 Ngô Quyền — Đặt phòng ngay, SĐT 0903 558855' };

/** Phần Open Graph dùng chung. Next gộp metadata nông: trang nào khai báo openGraph riêng phải trải ...OG_BASE để không mất các trường này. */
export const OG_BASE = { siteName: SITE_NAME, locale: 'vi_VN', type: 'website', images: [OG_IMAGE] } satisfies Metadata['openGraph'];
