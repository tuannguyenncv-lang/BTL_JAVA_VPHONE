export type ProductCategory =
  | 'iphone'
  | 'samsung'
  | 'android'
  | 'accessories';

export interface ProductColor {
  name: string;
  hex: string;
  images?: string[];
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface Product {
  id: string;
  slug?: string;
  name: string;
  brand: string;
  category: ProductCategory;
  price: number;
  originalPrice?: number;
  statusNote?: string;
  image: string;
  gallery?: string[];
  storages: string[];
  colors: ProductColor[];
  description: string;
  htmlDescription?: string;
  specs: ProductSpec[];
  inStock: boolean;
  isVisible: boolean;
}

export interface BrandCategory {
  id: string;
  name: string;
  subtitle: string;
  categoryKey: ProductCategory;
  image: string;
  isVisible: boolean;
}

export interface Article {
  id: string;
  slug?: string;
  title: string;
  category: string;
  readTime: string;
  publishedAt: string;
  author: string;
  excerpt: string;
  content: string[];
  htmlContent?: string;
  image: string;
  isVisible: boolean;
}

export interface HeroConfig {
  eyebrow: string;
  title: string;
  subtitle: string;
  primaryCtaText: string;
  secondaryCtaText: string;
  image: string;
  highlights: string[];
  isVisible: boolean;
}

export interface VideoShowcaseConfig {
  sectionIndex: string;
  title: string;
  subtitle: string;
  videoUrl: string;
  thumbnailImage: string;
  duration: string;
  isVisible: boolean;
}

export interface PolicyItem {
  id: string;
  title: string;
  summary: string;
  details: string[];
}

export interface ShowroomLocation {
  name: string;
  address: string;
  phone: string;
}

export interface StoreInfo {
  brandName: string;
  philosophy: string;
  showrooms: ShowroomLocation[];
  hours: string;
  hotline: string;
  zaloLabel: string;
  email: string;
  policies: PolicyItem[];
}

export interface CartItem {
  key: string;
  productId: string;
  name: string;
  brand: string;
  image: string;
  storage: string;
  colorName: string;
  colorHex: string;
  unitPrice: number;
  quantity: number;
}

export type OrderStatus =
  | 'Chờ xác nhận'
  | 'Đã xác nhận'
  | 'Đang giao 2H'
  | 'Hoàn tất'
  | 'Đã hủy';

export type PaymentMethod = 'COD' | 'Chuyển khoản' | 'Trả góp 0%';

export interface Order {
  id: string;
  orderCode: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  paymentMethod: PaymentMethod;
  shippingMethod?: string;
  paymentStatus?: 'UNPAID' | 'PAID';
  paymentRef?: string;
  paidAt?: string;
  note?: string;
  items: CartItem[];
  subtotal: number;
  shippingFee: number;
  totalAmount: number;
  status: OrderStatus;
  createdAt: string;
}

export type AppointmentStatus = 'Chờ xác nhận' | 'Đã đặt lịch' | 'Hoàn tất';

export interface Appointment {
  id: string;
  customerName: string;
  customerPhone: string;
  showroom: string;
  productInterest: string;
  date: string;
  timeSlot: string;
  note?: string;
  status: AppointmentStatus;
  createdAt: string;
}

export interface CMSState {
  hero: HeroConfig;
  videoShowcase: VideoShowcaseConfig;
  brands: BrandCategory[];
  products: Product[];
  articles: Article[];
  orders: Order[];
  appointments: Appointment[];
  storeInfo: StoreInfo;
}

export type SortDirection = 'asc' | 'desc';

export interface AdminUser {
  username: string;
  role: 'super_admin' | 'editor';
}

export interface MediaFolder {
  id: string;
  name: string;
  parentId: string | null;
  createdAt?: string;
}

export interface MediaFile {
  id: string;
  folderId: string | null;
  name: string;
  url: string;
  mimeType: string;
  ext: string;
  sizeBytes: number;
  width: number | null;
  height: number | null;
  createdAt?: string;
}

export interface MediaBreadcrumb {
  id: string;
  name: string;
}

export interface MediaListData {
  folders: MediaFolder[];
  files: MediaFile[];
  breadcrumbs: MediaBreadcrumb[];
  allFolders: MediaFolder[];
  totalCount: number;
}

