import type { Metadata, Viewport } from 'next';
// Toàn bộ chữ: Roboto (có bộ ký tự tiếng Việt). Riêng điểm nhấn viết tay ở trang khách: Dancing Script.
import '@fontsource/roboto/vietnamese-400.css';
import '@fontsource/roboto/vietnamese-500.css';
import '@fontsource/roboto/vietnamese-600.css';
import '@fontsource/roboto/vietnamese-700.css';
import '@fontsource/roboto/vietnamese-400-italic.css';
import '@fontsource/roboto/vietnamese-500-italic.css';
import '@fontsource/roboto/latin-400.css';
import '@fontsource/roboto/latin-500.css';
import '@fontsource/roboto/latin-600.css';
import '@fontsource/roboto/latin-700.css';
import '@fontsource/roboto/latin-400-italic.css';
import '@fontsource/roboto/latin-500-italic.css';
import '@fontsource/dancing-script/vietnamese-700.css';
import '@fontsource/dancing-script/latin-700.css';
import './globals.css';
import { OG_BASE, OG_IMAGE, SEO_DESCRIPTION, SEO_TITLE, SITE_NAME } from '@/lib/seo';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/+$/, '');

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SEO_TITLE, template: `%s | ${SITE_NAME}` },
  description: SEO_DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: { ...OG_BASE, title: SEO_TITLE, description: SEO_DESCRIPTION },
  twitter: { card: 'summary_large_image', title: SEO_TITLE, description: SEO_DESCRIPTION, images: [OG_IMAGE.url] },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = { themeColor: '#0D3D48', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="vi"><body>{children}</body></html>;
}
