'use client';

import { Forbidden, PageHead } from '@/components/admin/shell';
import { MediaLibrary, useCanUseMedia } from '@/components/admin/media-library';

/** Thư viện ảnh & video dùng chung cho phòng, dịch vụ, website. */
export default function MediaPage() {
  const allowed = useCanUseMedia();
  if (!allowed) return <Forbidden />;
  return (
    <div className="page">
      <PageHead title="Thư viện ảnh & video" sub="Tải ảnh/video lên một lần, gắn thẻ để lọc nhanh, rồi chọn lại ở mọi chỗ cần ảnh (loại phòng, dịch vụ, website, bài viết)." />
      <div className="card card-pad"><MediaLibrary mode="manage" /></div>
    </div>
  );
}
