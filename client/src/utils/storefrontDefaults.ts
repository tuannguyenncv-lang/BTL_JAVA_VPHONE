import type {
  FloatingContactConfig,
  FooterConfig,
  HeaderConfig,
  PolicyItem,
  StoreInfo,
  StorefrontNavItem,
  StorefrontSectionsConfig,
} from '../types/cms';

export const DEFAULT_NAV_ITEMS: StorefrontNavItem[] = [
  { id: 'nav-iphone', label: 'iPhone', targetType: 'category', targetValue: 'iphone', isVisible: true },
  { id: 'nav-samsung', label: 'Samsung', targetType: 'category', targetValue: 'samsung', isVisible: true },
  { id: 'nav-android', label: 'Xiaomi & Flagship', targetType: 'category', targetValue: 'android', isVisible: true },
  { id: 'nav-accessories', label: 'Phụ kiện', targetType: 'category', targetValue: 'accessories', isVisible: true },
  { id: 'nav-news', label: 'Tin tức', targetType: 'url', targetValue: '/tin-tuc', isVisible: true },
];

export const DEFAULT_HEADER_CONFIG: HeaderConfig = {
  logoAccent: 'V',
  logoRest: 'PHONE',
  logoImage: '/logo-vphone.svg',
  cartButtonLabel: 'Giỏ hàng',
  showAdminLink: false,
  adminLinkLabel: 'Quản trị',
  navItems: DEFAULT_NAV_ITEMS,
};

export const DEFAULT_SECTIONS_CONFIG: StorefrontSectionsConfig = {
  brandsEyebrow: '02. Đối Tác Chiến Lược',
  brandsTitle: 'Thương Hiệu Phân Phối Chính Hãng',
  brandsSubtitle: 'Chọn thương hiệu để lọc nhanh bộ sưu tập flagship',
  brandsVisible: true,
  catalogEyebrow: '03. Tuyển Chọn Flagship 2026',
  catalogTitle: 'Bộ Sưu Tập Thiết Bị & Phụ Kiện',
  catalogCountSuffix: 'sản phẩm chính hãng',
  catalogAllTabLabel: 'Tất cả',
  catalogIphoneTabLabel: 'Apple iPhone',
  catalogSamsungTabLabel: 'Samsung',
  catalogAndroidTabLabel: 'Xiaomi & Flagship',
  catalogAccessoriesTabLabel: 'Phụ kiện',
  journalEyebrow: '04. Tạp Chí Công Nghệ & Đánh Giá',
  journalTitle: 'Góc Nhìn Chuyên Sâu Từ VPhone',
  journalSubtitle: 'Phân tích phần cứng, nhiếp ảnh di động & hướng dẫn bảo dưỡng',
  journalReadMoreLabel: 'Đọc bài viết',
  journalVisible: true,
};

export const DEFAULT_FOOTER_CONFIG: FooterConfig = {
  bookingButtonText: 'Đặt lịch Showroom',
  adminButtonText: 'Quản trị hệ thống',
  showAdminButton: true,
  showroomHeading: 'Hệ Thống Showroom & Bảo Hành',
  policyHeading: 'Chính Sách & Đặc Quyền',
  hoursPrefix: 'Giờ mở cửa:',
  hotlinePrefix: 'Hotline VIP:',
  emailPrefix: 'Email CSKH:',
  copyrightText: `© ${new Date().getFullYear()} VPHONE. Phân phối thiết bị Flagship & Phụ kiện Chính hãng.`,
  paymentNote: 'Hỗ trợ thanh toán COD · Chuyển khoản · Trả góp 0%',
};

export const DEFAULT_FLOATING_CONFIG: FloatingContactConfig = {
  isVisible: true,
  buttonLabel: 'Hotline / Zalo',
  dialogTitle: 'Hỗ trợ VIP 24/7',
  hotlineSubtext: 'Miễn phí cước gọi',
  bookingButtonText: 'Đặt lịch tại Showroom',
  zaloUrl: '',
};

export const DEFAULT_POLICIES: PolicyItem[] = [
  {
    id: 'pol-warranty',
    title: 'Chính sách bảo hành 1 đổi 1',
    summary: 'Đặc quyền bảo hành VIP 12 tháng tại toàn hệ thống VPhone.',
    details: [
      'Đổi mới ngay sản phẩm tương đương nguyên seal trong 30 ngày đầu nếu phát sinh lỗi phần cứng từ nhà sản xuất.',
      'Hỗ trợ máy flagship dùng tạm tương đương trong suốt thời gian xử lý bảo hành tại trung tâm ủy quyền.',
      'Miễn phí vệ sinh, kiểm tra pin và cân chỉnh phụ kiện trọn đời sản phẩm.',
    ],
  },
  {
    id: 'pol-tradein',
    title: 'Thu cũ đổi mới (Trade-in)',
    summary: 'Định giá minh bạch trong 5 phút, trợ giá lên đời tới 3.000.000đ.',
    details: [
      'Chấp nhận thu đổi các dòng iPhone, Samsung Galaxy S/Z và Android Flagship.',
      'Quy trình kiểm tra công khai 5 bước ngay tại showroom hoặc tại nhà, không ép giá.',
      'Hỗ trợ sao lưu và chuyển toàn bộ dữ liệu an toàn trước khi bàn giao máy cũ.',
    ],
  },
  {
    id: 'pol-installment',
    title: 'Trả góp 0% lãi suất',
    summary: 'Kỳ hạn linh hoạt 6 – 12 tháng qua thẻ tín dụng hoặc duyệt hồ sơ nhanh.',
    details: [
      'Áp dụng cho toàn bộ điện thoại flagship và phụ kiện từ 3.000.000đ trở lên.',
      'Không phí chuyển đổi ẩn, duyệt hồ sơ trực tuyến trong 15 phút.',
      'Hỗ trợ thanh toán kết hợp thu cũ đổi mới và phần chênh lệch trả góp 0%.',
    ],
  },
  {
    id: 'pol-shipping',
    title: 'Vận chuyển hỏa tốc 2H',
    summary: 'Giao hàng chuyên biệt bởi nhân viên kỹ thuật VPhone.',
    details: [
      'Miễn phí giao hỏa tốc trong vòng 2 giờ tại nội thành TP.HCM và Hà Nội cho đơn từ 2.000.000đ.',
      'Khách hàng được kiểm tra số serial, tình trạng nguyên seal trước khi kích hoạt bảo hành và thanh toán.',
      'Giao hàng toàn quốc bảo hiểm 100% giá trị đơn hàng trong 24–48 giờ.',
    ],
  },
];

export type NormalizedStoreInfo = Required<StoreInfo>;

export function normalizeStoreInfo(raw?: Partial<StoreInfo> | null): NormalizedStoreInfo {
  const s = raw || {};
  return {
    brandName: s.brandName ?? 'VPHONE',
    philosophy:
      s.philosophy ??
      'VPhone theo đuổi triết lý kinh doanh minh bạch tuyệt đối: 100% sản phẩm chính hãng nguyên seal, nguồn gốc rõ ràng và dịch vụ chăm sóc khách hàng chuẩn mực 5 sao từ khoảnh khắc trải nghiệm đầu tiên.',
    showrooms:
      Array.isArray(s.showrooms) && s.showrooms.length > 0
        ? s.showrooms
        : [
            {
              name: 'VPhone Flagship — Quận 1, TP.HCM',
              address: '88 Đồng Khởi, Phường Bến Nghé, Quận 1, TP.HCM',
              phone: '1800 6868 (Nhánh 1)',
            },
            {
              name: 'VPhone Boutique — Hoàn Kiếm, Hà Nội',
              address: '26 Tràng Tiền, Quận Hoàn Kiếm, Hà Nội',
              phone: '1800 6868 (Nhánh 2)',
            },
          ],
    hours: s.hours ?? '08:30 – 21:30 (Tất cả các ngày trong tuần)',
    hotline: s.hotline ?? '1800 6868',
    zaloLabel: s.zaloLabel ?? 'Zalo Official VPhone VIP',
    email: s.email ?? 'concierge@vphone.vn',
    policies: Array.isArray(s.policies) ? s.policies : DEFAULT_POLICIES,
    headerConfig: {
      ...DEFAULT_HEADER_CONFIG,
      ...(s.headerConfig || {}),
      navItems:
        Array.isArray(s.headerConfig?.navItems) && s.headerConfig.navItems.length > 0
          ? s.headerConfig.navItems
          : DEFAULT_NAV_ITEMS,
    },
    sectionsConfig: {
      ...DEFAULT_SECTIONS_CONFIG,
      ...(s.sectionsConfig || {}),
    },
    footerConfig: {
      ...DEFAULT_FOOTER_CONFIG,
      ...(s.footerConfig || {}),
    },
    floatingConfig: {
      ...DEFAULT_FLOATING_CONFIG,
      ...(s.floatingConfig || {}),
    },
  };
}

