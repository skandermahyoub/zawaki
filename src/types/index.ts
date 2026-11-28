export type Lang = 'ar' | 'en' | 'id';
export type CurrencyCode = 'YER' | 'USD' | 'SAR' | 'AED' | 'OMR' | 'BHD' | 'QAR' | 'KWD' | 'IDR';

export interface LocalizedText {
  ar: string;
  en: string;
  id: string;
}

export interface ProductLocalizedContent {
  name: string;
  shortDescription: string;
  fullDescription: string;
  seoTitle?: string;
  seoDescription?: string;
}

export interface ProductVariant {
  sku: string;
  label: LocalizedText;
  priceUSD: number;
  previousPriceUSD?: number;
  stockQty: number;
  weightGrams?: number;
  volumeMl?: number;
  packaging?: LocalizedText;
}

export interface ProductAttributes {
  origin?: LocalizedText;
  oudVariety?: LocalizedText;
  fragranceFamily?: LocalizedText;
  scentProfile?: LocalizedText;
  topNotes?: LocalizedText;
  middleNotes?: LocalizedText;
  baseNotes?: LocalizedText;
  concentration?: string;
  packaging?: LocalizedText;
  usageInstructions?: LocalizedText;
  storageInstructions?: LocalizedText;
  batchNumber?: string;
}

export interface Product {
  id: string;
  sku: string;
  barcode?: string;
  slug: string;
  categoryId: string;
  subcategoryId?: string;
  collectionIds: string[];
  brand: string;
  translations: {
    ar: ProductLocalizedContent;
    en: ProductLocalizedContent;
    id: ProductLocalizedContent;
  };
  images: string[];
  videoUrl?: string;
  costPriceUSD: number;
  priceUSD: number;
  previousPriceUSD?: number;
  taxRate: number;
  stockQty: number;
  reservedQty: number;
  weightGrams?: number;
  volumeMl?: number;
  attributes: ProductAttributes;
  variants: ProductVariant[];
  status: 'active' | 'draft' | 'archived';
  isPublished: boolean;
  isFeatured: boolean;
  isBestSeller: boolean;
  isNewArrival: boolean;
  isDiscoveryKit?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  slug: string;
  parentId?: string;
  translations: {
    ar: { name: string; description: string };
    en: { name: string; description: string };
    id: { name: string; description: string };
  };
  imageUrl?: string;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Collection {
  id: string;
  slug: string;
  translations: {
    ar: { name: string; subtitle: string; description: string };
    en: { name: string; subtitle: string; description: string };
    id: { name: string; subtitle: string; description: string };
  };
  heroImage?: string;
  isFeatured: boolean;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export type HomepageModuleType =
  | 'hero_slider'
  | 'text_marquee'
  | 'discover_zawaki'
  | 'category_grid'
  | 'luxury_selection'
  | 'best_sellers'
  | 'new_arrivals'
  | 'featured_offers'
  | 'collections_gallery'
  | 'fragrance_story'
  | 'brand_heritage'
  | 'why_zawaki'
  | 'testimonials'
  | 'customer_reviews'
  | 'gifts_occasions'
  | 'journal_preview'
  | 'newsletter'
  | 'community'
  | 'promo_banner'
  | 'video_storytelling'
  | 'recently_viewed'
  | 'rich_text';

export interface HomepageModule {
  id: string;
  type: HomepageModuleType;
  sortOrder: number;
  enabled: boolean;
  status: 'draft' | 'published';
  translations: {
    ar: { title: string; subtitle?: string; description?: string; ctaLabel?: string };
    en: { title: string; subtitle?: string; description?: string; ctaLabel?: string };
    id: { title: string; subtitle?: string; description?: string; ctaLabel?: string };
  };
  config: {
    limit?: number;
    categoryId?: string;
    collectionId?: string;
    productIds?: string[];
    imageUrl?: string;
    videoUrl?: string;
    ctaLink?: string;
    layout?: 'grid' | 'carousel' | 'split' | 'centered';
    hideOnMobile?: boolean;
    scheduleStart?: string;
    scheduleEnd?: string;
  };
  style: {
    backgroundTone: 'ivory' | 'white' | 'deep_oud' | 'oud_brown' | 'charcoal';
    textTone: 'dark' | 'light';
    spacing: 'compact' | 'normal' | 'generous';
  };
  createdAt: string;
  updatedAt: string;
}

export interface HomepageSlide {
  id: string;
  sortOrder: number;
  enabled: boolean;
  mediaType: 'image' | 'video';
  desktopImage: string;
  mobileImage?: string;
  videoUrl?: string;
  focalPoint?: string;
  durationMs: number;
  translations: {
    ar: { kicker?: string; title: string; subtitle: string; primaryCta: string; secondaryCta?: string };
    en: { kicker?: string; title: string; subtitle: string; primaryCta: string; secondaryCta?: string };
    id: { kicker?: string; title: string; subtitle: string; primaryCta: string; secondaryCta?: string };
  };
  primaryCtaLink: string;
  secondaryCtaLink?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Announcement {
  id: string;
  category: 'brand_news' | 'special_offers' | 'new_arrivals' | 'featured' | 'shipping' | 'seasonal' | 'brand_message';
  translations: LocalizedText;
  link?: string;
  color?: string;
  speedSeconds: number;
  direction: 'left' | 'right';
  pauseOnHover: boolean;
  priority: number;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export type OrderStatus =
  | 'pending'
  | 'awaiting_payment'
  | 'payment_review'
  | 'confirmed'
  | 'processing'
  | 'packing'
  | 'ready_for_shipment'
  | 'shipped'
  | 'out_for_delivery'
  | 'delivered'
  | 'completed'
  | 'cancelled'
  | 'return_requested'
  | 'returned'
  | 'refunded';

export type PaymentStatus = 'unpaid' | 'pending_review' | 'paid' | 'rejected' | 'refunded';

export interface OrderItem {
  productId: string;
  sku: string;
  variantSku?: string;
  title: LocalizedText;
  variantLabel?: LocalizedText;
  unitPriceUSD: number;
  quantity: number;
  lineTotalUSD: number;
  imageUrl?: string;
}

export interface OrderTimelineEvent {
  status: string;
  note: string;
  actor: string;
  timestamp: string;
}

export interface CustomerAddress {
  id: string;
  label: string;
  recipientName: string;
  phone: string;
  country: string;
  city: string;
  district?: string;
  street: string;
  postalCode?: string;
  isDefault?: boolean;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  shippingAddress?: CustomerAddress;
  currency: CurrencyCode;
  exchangeRate: number;
  items: OrderItem[];
  subtotalUSD: number;
  discountUSD: number;
  taxUSD: number;
  shippingUSD: number;
  totalUSD: number;
  couponCode?: string;
  paymentMethodId: string;
  yemeniWalletId?: string;
  paymentStatus: PaymentStatus;
  paymentReference?: string;
  paymentProofUrl?: string;
  loyaltyPointsRedeemed?: number;
  loyaltyDiscountUSD?: number;
  shippingMethodId?: string;
  trackingNumber?: string;
  status: OrderStatus;
  notes?: string;
  giftMessage?: string;
  giftRecipientName?: string;
  giftSealStyle?: string;
  timeline: OrderTimelineEvent[];
  createdAt: string;
  updatedAt: string;
}

export interface CustomerPublicProfile {
  uid: string;
  displayName: string;
  preferredLanguage: Lang;
  preferredCurrency: CurrencyCode;
  loyaltyTier: 'member' | 'silver' | 'gold' | 'privilege';
  loyaltyPoints: number;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerPrivateInfo {
  uid: string;
  email: string;
  phone?: string;
  addresses?: CustomerAddress[];
  wishlistIds?: string[];
  marketingConsent?: boolean;
  notes?: string;
  updatedAt: string;
}

export interface PaymentMethod {
  id: string;
  code: 'cod' | 'bank_transfer' | 'digital_wallet' | 'online_gateway' | 'manual';
  translations: {
    ar: { name: string; description: string; instructions: string };
    en: { name: string; description: string; instructions: string };
    id: { name: string; description: string; instructions: string };
  };
  supportedCurrencies: CurrencyCode[];
  feeUSD: number;
  requiresProof: boolean;
  isActive: boolean;
  sortOrder: number;
}

export interface Wallet {
  id: string;
  name: string;
  provider: string;
  accountIdentifier: string;
  accountHolder: string;
  currency: CurrencyCode;
  openingBalance: number;
  balance: number;
  status: 'active' | 'inactive';
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BankAccount {
  id: string;
  bankName: string;
  accountHolder: string;
  accountNumber: string;
  iban?: string;
  branch?: string;
  currency: CurrencyCode;
  openingBalance: number;
  balance: number;
  instructions?: string;
  status: 'active' | 'inactive';
  createdAt: string;
  updatedAt: string;
}

export interface Account {
  id: string;
  code: string;
  name: LocalizedText;
  type: 'asset' | 'liability' | 'equity' | 'revenue' | 'expense';
  balanceUSD: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface JournalEntryLine {
  accountId: string;
  accountCode: string;
  accountName: string;
  debitUSD: number;
  creditUSD: number;
  memo?: string;
}

export interface JournalEntry {
  id: string;
  entryNumber: string;
  date: string;
  description: string;
  referenceType?: string;
  referenceId?: string;
  lines: JournalEntryLine[];
  totalDebitUSD: number;
  totalCreditUSD: number;
  status: 'posted' | 'reversed';
  createdBy: string;
  createdAt: string;
}

export interface Expense {
  id: string;
  category: string;
  description: string;
  amountUSD: number;
  currency: CurrencyCode;
  paymentAccountId: string;
  approvalStatus: 'pending' | 'approved' | 'rejected';
  date: string;
  responsibleUid: string;
  createdAt: string;
  updatedAt: string;
}

export interface Warehouse {
  id: string;
  code: string;
  name: LocalizedText;
  country: string;
  city: string;
  address: string;
  isDefault: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface InventoryMovement {
  id: string;
  productId: string;
  sku: string;
  warehouseId: string;
  type: 'in' | 'out' | 'transfer' | 'adjustment' | 'reserve' | 'release';
  quantity: number;
  batchNumber?: string;
  supplierId?: string;
  costUSD?: number;
  reason: string;
  referenceId?: string;
  createdBy: string;
  createdAt: string;
}

export interface Supplier {
  id: string;
  name: string;
  company: string;
  country: string;
  contactName: string;
  email: string;
  phone: string;
  address: string;
  currency: CurrencyCode;
  paymentTerms: string;
  balanceUSD: number;
  status: 'active' | 'inactive';
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PurchaseOrder {
  id: string;
  poNumber: string;
  supplierId: string;
  warehouseId: string;
  items: { productId: string; sku: string; name: string; quantity: number; unitCostUSD: number }[];
  totalUSD: number;
  status: 'draft' | 'requested' | 'approved' | 'ordered' | 'received' | 'cancelled';
  notes?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface Article {
  id: string;
  slug: string;
  category: string;
  translations: {
    ar: { title: string; excerpt: string; body: string; seoTitle?: string; seoDescription?: string };
    en: { title: string; excerpt: string; body: string; seoTitle?: string; seoDescription?: string };
    id: { title: string; excerpt: string; body: string; seoTitle?: string; seoDescription?: string };
  };
  featuredImage?: string;
  authorName: string;
  tags: string[];
  status: 'draft' | 'scheduled' | 'published';
  isFeatured: boolean;
  publishedAt: string;
  relatedProductIds?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Review {
  id: string;
  productId?: string;
  userId: string;
  authorName: string;
  authorRole?: string;
  rating: number;
  comment: string;
  isVerifiedPurchase: boolean;
  isFeaturedTestimonial: boolean;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  updatedAt: string;
}

export interface Campaign {
  id: string;
  code: string;
  type: 'percentage' | 'fixed' | 'free_shipping';
  value: number;
  minOrderUSD: number;
  usageLimit: number;
  usedCount: number;
  translations: {
    ar: { title: string; description: string };
    en: { title: string; description: string };
    id: { title: string; description: string };
  };
  startsAt: string;
  endsAt: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ShippingMethod {
  id: string;
  translations: {
    ar: { name: string; description: string; estimatedDays: string };
    en: { name: string; description: string; estimatedDays: string };
    id: { name: string; description: string; estimatedDays: string };
  };
  zones: string[];
  baseRateUSD: number;
  perKgRateUSD: number;
  freeOverUSD?: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LoyaltyTransaction {
  id: string;
  userId: string;
  points: number;
  type: 'earn' | 'redeem' | 'referral' | 'promo' | 'birthday';
  reason: string;
  orderId?: string;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  ticketNumber: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  category: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  subject: string;
  message: string;
  orderNumber?: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  assignedTo?: string;
  replies: { author: string; role: 'customer' | 'staff'; message: string; timestamp: string }[];
  createdAt: string;
  updatedAt: string;
}

export interface TranslationEntry {
  id: string;
  namespace: string;
  key: string;
  values: LocalizedText;
  status: 'draft' | 'approved' | 'published';
  aiSuggested?: boolean;
  updatedBy: string;
  updatedAt: string;
}

export interface CmsPage {
  id: string;
  slug: string;
  translations: {
    ar: { title: string; subtitle?: string; body: string; sections?: { heading: string; content: string }[] };
    en: { title: string; subtitle?: string; body: string; sections?: { heading: string; content: string }[] };
    id: { title: string; subtitle?: string; body: string; sections?: { heading: string; content: string }[] };
  };
  documentUrl?: string;
  status: 'draft' | 'published';
  updatedAt: string;
}

export interface NotificationRecord {
  id: string;
  userId: string;
  eventType: string;
  channel: 'in_app' | 'email' | 'whatsapp' | 'sms';
  translations: LocalizedText;
  isRead: boolean;
  enabled: boolean;
  createdAt: string;
}

export interface IntegrationRecord {
  id: string;
  provider: string;
  category: 'payment' | 'shipping' | 'messaging' | 'analytics' | 'mobile';
  status: 'not_configured' | 'configured' | 'active' | 'error';
  config: Record<string, string | boolean>;
  lastTestedAt?: string;
  errorLog?: string;
  updatedAt: string;
}

export type PermissionAction =
  | 'view'
  | 'create'
  | 'edit'
  | 'delete'
  | 'approve'
  | 'export'
  | 'publish'
  | 'financialAccess'
  | 'restrictedAccess';

export interface RoleDefinition {
  id: string;
  name: LocalizedText;
  permissions: PermissionAction[];
  modules: string[];
  createdAt: string;
}

export interface EmployeeRecord {
  id: string;
  uid?: string;
  name: string;
  email: string;
  roleId: string;
  department: string;
  status: 'active' | 'inactive';
  createdAt: string;
  updatedAt: string;
}

export interface AuditLogRecord {
  id: string;
  actorUid: string;
  actorEmail: string;
  action: string;
  resource: string;
  resourceId: string;
  summary: string;
  createdAt: string;
}

export interface PublicSettings {
  brandNameAr: string;
  brandNameEn: string;
  parentCompanyAr: string;
  parentCompanyEn: string;
  taglineAr: string;
  taglineEn: string;
  taglineId: string;
  defaultLanguage: Lang;
  defaultCurrency: CurrencyCode;
  exchangeRates: Record<CurrencyCode, number>;
  taxRate: number;
  headerMode: 'solid' | 'sticky' | 'transparent';
  announcementBarEnabled: boolean;
  contactEmail: string;
  contactPhone: string;
  whatsappNumber: string;
  cartWhatsappNumber: string;
  corporateProfileTitle: LocalizedText;
  footerConfig: {
    showNewsletter: boolean;
    copyrightAr: string;
    copyrightEn: string;
    copyrightId: string;
  };
  demoDataSeeded: boolean;
}

export type YemeniWalletProvider =
  | 'kuraimi_mfloos'
  | 'jawali'
  | 'one_cash'
  | 'cash'
  | 'floosak'
  | 'sabacash'
  | 'mobile_money'
  | 'mahfazati'
  | 'pesa'
  | 'jeeb';

export interface YemeniWallet {
  id: string;
  provider: YemeniWalletProvider;
  name: LocalizedText;
  accountIdentifier: string;
  merchantCode?: string;
  accountHolder: string;
  supportedCurrencies: CurrencyCode[];
  instructions: LocalizedText;
  isActive: boolean;
  sortOrder: number;
  feePercent?: number;
  createdAt: string;
  updatedAt: string;
}

export interface B2BQuoteItem {
  productId: string;
  sku: string;
  name: string;
  quantity: number;
  unitPriceUSD: number;
  discountedUnitPriceUSD: number;
}

export interface B2BQuote {
  id: string;
  quoteNumber: string;
  userId: string;
  companyName: string;
  contactName: string;
  email: string;
  phone: string;
  country: string;
  tier: 'silver_wholesale' | 'gold_hospitality' | 'royal_distributor';
  estimatedTotalUSD: number;
  items: B2BQuoteItem[];
  notes?: string;
  status: 'pending' | 'reviewed' | 'quoted' | 'approved' | 'declined';
  adminResponse?: string;
  createdAt: string;
  updatedAt: string;
}

export interface StockAlert {
  id: string;
  userId: string;
  productId: string;
  productSku: string;
  email: string;
  phone?: string;
  status: 'active' | 'notified';
  createdAt: string;
}

export interface CartItem {
  productId: string;
  variantSku?: string;
  quantity: number;
}
