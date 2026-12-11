// Ảnh thực tế tại GLG HOTEL & SPA (chụp tại khách sạn, tháng 11/2026).
// Chú thích chỉ mô tả những gì nhìn thấy trong ảnh — không gán ảnh phòng cho một loại phòng cụ thể.
// Mỗi ảnh có 2 cỡ: `<tên>.webp` (rộng 1600px) và `<tên>-sm.webp` (760px).

export type GlgPhoto = { src: string; sm: string; alt: string; note: string; custom?: boolean };

const p = (name: string, alt: string, note: string): GlgPhoto => ({
  src: `/images/glg/v2/${name}.webp`, sm: `/images/glg/v2/${name}-sm.webp`, alt, note,
});

export const PHOTOS = {
  congMaiLa: p('cong-mai-la', 'Cổng mái lá với bảng gỗ GLG Hotel Wellness, khung tre và tán cây xanh', 'Cổng mái lá'),
  loiVaoMocSpa: p('loi-vao-moc-spa', 'Lối vào Mộc Spa Massage: bảng gỗ khắc chữ, nhà chim gỗ và hình cô gái áo dài', 'Lối vào Mộc Spa'),
  matTienPho: p('mat-tien-pho', 'Mặt tiền GLG nhìn từ góc phố: tòa nhà kính phủ ô cây xanh và hàng cây dọc vỉa hè', 'Góc phố Ngô Quyền'),
  hienNhaChim: p('hien-nha-chim', 'Hiên trước với bảng gỗ GLG Hotel Wellness, nhà chim gỗ nhiều màu và hình cô gái áo dài', 'Hiên nhà chim'),
  congKids: p('cong-kids', 'Cổng khu vui chơi Kids trang trí phi hành gia, tên lửa và hàng rào tre', 'Cổng Kids'),
  bienGoDoc: p('bien-go-doc', 'Bảng gỗ GLG Hotel Wellness và các biển chỉ đường nhiều màu dưới mái lá', 'Biển gỗ chỉ đường'),
  congKidsDoc: p('cong-kids-doc', 'Cổng khu vui chơi Kids trên tường đá, phủ dây leo và hình phi hành gia', 'Khu vui chơi Kids'),
  sanhXanh: p('sanh-xanh', 'Sảnh tầng trệt sàn xanh biển với bàn ghế trắng và cầu thang trắng phía sau', 'Sảnh sàn xanh'),
  sanhCauThang: p('sanh-cau-thang', 'Sảnh tầng trệt với cầu thang trắng, bàn kính và ghế bọc nệm', 'Sảnh & cầu thang'),
  sanhCoffee: p('sanh-coffee', 'Sảnh chung sàn xanh với ghế nhung xanh, bàn kính và tranh tường GLG Kids Club', 'Góc ngồi chung'),
  khuKidsTrong: p('khu-kids-trong', 'Khu vui chơi trẻ em trong nhà với cầu trượt, nhà bóng và tranh tường GLG Kids Club', 'GLG Kids Club'),
  sanhTranhKids: p('sanh-tranh-kids', 'Sảnh với bàn ghế trắng và tranh tường vũ trụ GLG Kids Club', 'Tranh tường vũ trụ'),
  tuongVanLuot: p('tuong-van-luot', 'Tường check-in ba tấm ván lướt sóng “Check in Đà Nẵng – Biển xanh” cạnh quầy lễ tân hình thuyền', 'Ván lướt sóng chào khách'),
  vanLuotDoc: p('van-luot-doc', 'Ba tấm ván lướt sóng vẽ tay trên tường lá xanh, phía trên là bảng GLG Hotel Wellness', 'Check in Đà Nẵng'),
  gocCayDoc: p('goc-cay-doc', 'Gốc cây lớn và bồn hoa cẩm tú cầu cạnh cột vàng ở hiên', 'Góc cây ở hiên'),
  viaHeDoc: p('via-he-doc', 'Vỉa hè trước khách sạn với hàng rào tre, cây xanh và băng rôn Mộc Coffee', 'Vỉa hè trước cửa'),
  bacTamCap: p('bac-tam-cap', 'Bậc tam cấp dưới mái lá dẫn vào sảnh, hai bên là chậu cây', 'Bậc tam cấp'),
  matTienMocSpa: p('mat-tien-moc-spa', 'Mặt tiền Mộc Spa Massage với cột vàng, mái lá, nhà chim và biển chỉ đường', 'Mặt tiền Mộc Spa'),
  spaSanhMan: p('spa-sanh-man', 'Phòng chờ Mộc Spa: trần vải bố rủ, vách tre, sofa trắng và ghế xanh ngọc', 'Phòng chờ trần vải'),
  quayThuyen: p('quay-thuyen', 'Quầy tre hình chiếc thuyền với bánh lái và mỏ neo, cạnh cột vàng', 'Quầy thuyền tre'),
  spaGheXanh: p('spa-ghe-xanh', 'Góc ngồi với ghế xanh ngọc, vách tre và bảng GLG Hotel Wellness', 'Ghế xanh ngọc'),
  spaSofa: p('spa-sofa', 'Quầy Mộc Spa Massage hình thuyền tre, ghế sofa thư giãn và trần vải bố', 'Mộc Spa · Massage'),
  dacSanHueDoc: p('dac-san-hue-doc', 'Bảng Đặc sản Huế Cung Đình trên tường xanh, bàn kính chân vàng và chậu hoa', 'Đặc sản Huế'),
  quayThuyenKen: p('quay-thuyen-ken', 'Quầy lễ tân hình thuyền tre với máy hát đĩa cổ, bánh lái và mỏ neo trên nền tường xanh', 'Quầy lễ tân hình thuyền'),
  kemY: p('kem-y', 'Tủ kem Ý màu hồng và máy pha cà phê trên quầy gỗ', 'Tủ kem Ý'),
  hanhLang: p('hanh-lang', 'Hành lang tường xanh ngọc với cửa gỗ sẫm màu và cầu thang trắng', 'Hành lang xanh'),
  phongHaiGiuong: p('phong-hai-giuong', 'Phòng nghỉ hai giường, tường xanh ngọc, tranh vịnh biển và bàn trang điểm gương tròn', 'Phòng hai giường'),
  phongTranhVinh: p('phong-tranh-vinh', 'Phòng nghỉ với tranh vịnh biển, kệ gỗ tròn và tủ gỗ sẫm màu', 'Tranh vịnh biển'),
  phongGuongTron: p('phong-guong-tron', 'Phòng nghỉ một giường với gương tròn viền đen và bàn gỗ sẫm', 'Gương tròn'),
  phongHaiGiuong2: p('phong-hai-giuong-2', 'Phòng nghỉ hai giường nhìn từ góc, tường xanh ngọc và tranh treo tường', 'Phòng nghỉ'),
  phongBanGuong: p('phong-ban-guong', 'Phòng nghỉ có cửa sổ, tủ gỗ, bàn trang điểm gương tròn và tranh vịnh biển', 'Bàn gương'),
  gocGheDoc: p('goc-ghe-doc', 'Góc ngồi trong phòng: hai ghế bọc nệm, bàn tròn và kệ gỗ hình trăng khuyết', 'Góc ngồi trong phòng'),
  phongCuaSo: p('phong-cua-so', 'Phòng nghỉ nhìn ra cửa ban công rèm xanh, ghế bọc nệm và kệ gỗ tròn', 'Cửa ban công'),
  phongTam: p('phong-tam', 'Phòng tắm lát gạch kem với vòi sen, bồn rửa và gương', 'Phòng tắm'),
} satisfies Record<string, GlgPhoto>;

export type PhotoKey = keyof typeof PHOTOS;
export type PhotoSet = Record<PhotoKey, GlgPhoto>;
/** Ảnh khách sạn thay trong trang quản trị (Cấu hình → Website → Ảnh trên website), theo mã vị trí. */
export type PhotoOverrides = Record<string, { url: string; alt: string; note?: string | null }>;

/** Bộ ảnh dùng trên website: ảnh gốc, vị trí nào khách sạn đã thay thì dùng ảnh đã thay. */
export function sitePhotos(overrides?: PhotoOverrides | unknown[] | null): PhotoSet {
  const out: PhotoSet = { ...PHOTOS };
  if (!overrides || Array.isArray(overrides)) return out;
  for (const key of Object.keys(PHOTOS) as PhotoKey[]) {
    const o = overrides[key];
    if (o?.url) out[key] = { src: o.url, sm: o.url, alt: o.alt || PHOTOS[key].alt, note: o.note || PHOTOS[key].note, custom: true };
  }
  return out;
}

/** Ảnh tải lên được phục vụ qua /api/media nên không đi qua bộ tối ưu ảnh của Next. */
export const un = (p: GlgPhoto) => (p.custom ? { unoptimized: true } : {});

/** Nơi ảnh xuất hiện ngoài trang Thư viện ảnh (mọi ảnh đều có trong Thư viện) — để người quản trị biết đang sửa ảnh nào. */
export const PHOTO_USAGE: Partial<Record<PhotoKey, string>> = {
  congMaiLa: 'Trang chủ (ảnh lớn mở đầu, “Một vòng GLG”) · tiêu đề trang Giới thiệu và Liên hệ · Thư viện ảnh',
  matTienPho: 'Trang chủ (thẻ liên hệ) · trang Liên hệ · Thư viện ảnh',
  hienNhaChim: 'Trang chủ (“Một vòng GLG”) · trang Giới thiệu · tiêu đề Thư viện ảnh',
  bienGoDoc: 'Tiêu đề trang Bài viết · trang Giới thiệu · Thư viện ảnh',
  congKidsDoc: 'Trang chủ (tường ảnh) · Thư viện ảnh',
  khuKidsTrong: 'Mục tiện ích Kids (Trang chủ, Tiện ích) · Thư viện ảnh',
  tuongVanLuot: 'Trang chủ (tường ảnh) · Thư viện ảnh',
  vanLuotDoc: 'Trang chủ (ảnh mở đầu, “Một vòng GLG”) · trang Giới thiệu · Thư viện ảnh',
  gocCayDoc: 'Trang chủ (tường ảnh) · Thư viện ảnh',
  matTienMocSpa: 'Trang chủ (tường ảnh) · Thư viện ảnh',
  spaSanhMan: 'Trang chủ (“Một vòng GLG”) · trang Tiện ích · Thư viện ảnh',
  quayThuyen: 'Trang Giới thiệu · Thư viện ảnh',
  spaSofa: 'Trang chủ (ảnh mở đầu, mục tiện ích Spa) · tiêu đề trang Tiện ích · Thư viện ảnh',
  dacSanHueDoc: 'Trang chủ (tường ảnh) · Thư viện ảnh',
  quayThuyenKen: 'Trang chủ (“Một vòng GLG”) · ảnh nền trang Đặt phòng · Thư viện ảnh',
  kemY: 'Trang chủ (tường ảnh, mục tiện ích Coffee) · tiêu đề trang Ưu đãi · Thư viện ảnh',
  hanhLang: 'Trang chủ (“Một vòng GLG”) · Thư viện ảnh',
  phongHaiGiuong: 'Trang chủ (“Một vòng GLG”) · Thư viện ảnh',
  phongTranhVinh: 'Trang chủ (ảnh mở đầu) · tiêu đề trang Phòng nghỉ · Thư viện ảnh',
  gocGheDoc: 'Trang chủ (tường ảnh) · trang Giới thiệu · Thư viện ảnh',
};

export type AlbumDef = { title: string; note: string; photos: GlgPhoto[] };

/** Album ảnh thực tế cho trang Thư viện. */
export const albums = (PHOTOS: PhotoSet): AlbumDef[] => [
  { title: 'Lối vào & mặt tiền', note: 'Mái lá, cổng tre, nhà chim gỗ và những tấm biển vẽ tay',
    photos: [PHOTOS.congMaiLa, PHOTOS.hienNhaChim, PHOTOS.bienGoDoc, PHOTOS.matTienPho, PHOTOS.bacTamCap, PHOTOS.viaHeDoc, PHOTOS.gocCayDoc, PHOTOS.matTienMocSpa] },
  { title: 'Sảnh & quầy thuyền tre', note: 'Sàn xanh biển, cột vàng, quầy lễ tân hình chiếc thuyền',
    photos: [PHOTOS.quayThuyenKen, PHOTOS.tuongVanLuot, PHOTOS.vanLuotDoc, PHOTOS.sanhXanh, PHOTOS.sanhCauThang, PHOTOS.sanhCoffee, PHOTOS.dacSanHueDoc, PHOTOS.kemY] },
  { title: 'Mộc Spa', note: 'Trần vải bố, vách tre và những chiếc ghế xanh ngọc',
    photos: [PHOTOS.spaSofa, PHOTOS.spaSanhMan, PHOTOS.spaGheXanh, PHOTOS.quayThuyen, PHOTOS.loiVaoMocSpa] },
  { title: 'GLG Kids Club', note: 'Phi hành gia, tên lửa và khu vui chơi trong nhà',
    photos: [PHOTOS.khuKidsTrong, PHOTOS.congKids, PHOTOS.congKidsDoc, PHOTOS.sanhTranhKids] },
  { title: 'Phòng nghỉ', note: 'Ảnh thực tế các phòng — tường xanh ngọc, tranh vịnh biển, gương tròn',
    photos: [PHOTOS.phongHaiGiuong, PHOTOS.phongTranhVinh, PHOTOS.gocGheDoc, PHOTOS.phongGuongTron, PHOTOS.phongCuaSo, PHOTOS.phongBanGuong, PHOTOS.phongHaiGiuong2, PHOTOS.hanhLang, PHOTOS.phongTam] },
];

/** Ảnh minh họa cho tiện ích theo mã icon trong cài đặt; tiện ích không có ảnh thật thì hiển thị bằng chữ. */
export const amenityPhotos = (PHOTOS: PhotoSet): Record<string, GlgPhoto> => ({
  spa: PHOTOS.spaSofa,
  kids: PHOTOS.khuKidsTrong,
  coffee: PHOTOS.kemY,
});
