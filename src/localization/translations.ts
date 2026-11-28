import { Lang } from '../types';

export const LANGUAGES: { code: Lang; label: string; nativeName: string; dir: 'rtl' | 'ltr' }[] = [
  { code: 'ar', label: 'Arabic', nativeName: 'العربية', dir: 'rtl' },
  { code: 'en', label: 'English', nativeName: 'English', dir: 'ltr' },
  { code: 'id', label: 'Indonesian', nativeName: 'Bahasa Indonesia', dir: 'ltr' },
];

export const UI_DICT: Record<string, Record<Lang, string>> = {
  brandName: { ar: 'زواكي', en: 'ZAWAKI', id: 'ZAWAKI' },
  parentCompany: { ar: 'المري لتجارة العود', en: 'Al Marri Oud Trading', id: 'Al Marri Oud Trading' },
  tagline: {
    ar: 'روائح زكية .. لنفوس زكية',
    en: 'Fragrant Scents .. For Pure Souls',
    id: 'Wewangian Mulia .. Untuk Jiwa yang Murni',
  },
  navHome: { ar: 'الرئيسية', en: 'Home', id: 'Beranda' },
  navShop: { ar: 'المتجر', en: 'Shop', id: 'Belanja' },
  navCollections: { ar: 'المجموعات', en: 'Collections', id: 'Koleksi' },
  navAbout: { ar: 'عن زواكي', en: 'About ZAWAKI', id: 'Tentang ZAWAKI' },
  navJournal: { ar: 'المجلة', en: 'Journal', id: 'Jurnal' },
  navContact: { ar: 'تواصل معنا', en: 'Contact', id: 'Kontak' },
  navAccount: { ar: 'حسابي', en: 'My Account', id: 'Akun Saya' },
  navAdmin: { ar: 'الإدارة', en: 'Management', id: 'Manajemen' },
  scentFinder: { ar: 'مستكشف العطور', en: 'Scent Finder', id: 'Pencari Aroma' },
  giftConcierge: { ar: 'مستشار الهدايا', en: 'Gift Concierge', id: 'Konsultan Hadiah' },
  searchPlaceholder: {
    ar: 'ابحث عن العود، البخور، المسك أو رمز المنتج...',
    en: 'Search oud, bakhoor, musk or SKU...',
    id: 'Cari gaharu, bukhur, kasturi atau SKU...',
  },
  cart: { ar: 'سلة التسوق', en: 'Shopping Bag', id: 'Tas Belanja' },
  wishlist: { ar: 'المفضلة', en: 'Wishlist', id: 'Daftar Keinginan' },
  viewAllProducts: { ar: 'عرض جميع المنتجات', en: 'View All Products', id: 'Lihat Semua Produk' },
  addToCart: { ar: 'أضف إلى السلة', en: 'Add to Bag', id: 'Tambah ke Tas' },
  buyNow: { ar: 'اشترِ الآن', en: 'Buy Now', id: 'Beli Sekarang' },
  outOfStock: { ar: 'نفدت الكمية', en: 'Out of Stock', id: 'Stok Habis' },
  inStock: { ar: 'متوفر', en: 'In Stock', id: 'Tersedia' },
  quantity: { ar: 'الكمية', en: 'Quantity', id: 'Jumlah' },
  subtotal: { ar: 'المجموع الفرعي', en: 'Subtotal', id: 'Subtotal' },
  discount: { ar: 'الخصم', en: 'Discount', id: 'Diskon' },
  shipping: { ar: 'الشحن', en: 'Shipping', id: 'Pengiriman' },
  tax: { ar: 'الضريبة', en: 'Tax', id: 'Pajak' },
  total: { ar: 'الإجمالي', en: 'Total', id: 'Total' },
  checkout: { ar: 'إتمام الطلب', en: 'Proceed to Checkout', id: 'Lanjut ke Pembayaran' },
  applyCoupon: { ar: 'تطبيق القسيمة', en: 'Apply Coupon', id: 'Terapkan Kupon' },
  couponCode: { ar: 'رمز الخصم', en: 'Coupon Code', id: 'Kode Kupon' },
  emptyCart: {
    ar: 'سلة التسوق فارغة حالياً. استكشف روائع العود والعطور الفاخرة.',
    en: 'Your shopping bag is currently empty. Explore our rare oud and fragrances.',
    id: 'Tas belanja Anda saat ini kosong. Jelajahi gaharu dan parfum pilihan kami.',
  },
  signInGoogle: {
    ar: 'تسجيل الدخول عبر Google',
    en: 'Sign in with Google',
    id: 'Masuk dengan Google',
  },
  signOut: { ar: 'تسجيل الخروج', en: 'Sign Out', id: 'Keluar' },
  save: { ar: 'حفظ', en: 'Save', id: 'Simpan' },
  cancel: { ar: 'إلغاء', en: 'Cancel', id: 'Batal' },
  delete: { ar: 'حذف', en: 'Delete', id: 'Hapus' },
  edit: { ar: 'تعديل', en: 'Edit', id: 'Ubah' },
  create: { ar: 'إضافة جديد', en: 'Create New', id: 'Buat Baru' },
  publish: { ar: 'نشر', en: 'Publish', id: 'Publikasikan' },
  preview: { ar: 'معاينة', en: 'Preview', id: 'Pratinjau' },
  loading: { ar: 'جاري التحميل...', en: 'Loading...', id: 'Memuat...' },
  noResults: { ar: 'لا توجد نتائج مطابقة.', en: 'No matching records found.', id: 'Tidak ada data yang sesuai.' },
  downloadCorporateProfile: {
    ar: 'تحميل الملف التعريفي للشركة (PDF)',
    en: 'Download Corporate Profile (PDF)',
    id: 'Unduh Profil Perusahaan (PDF)',
  },
  specifications: { ar: 'المواصفات العطرية', en: 'Fragrance Specifications', id: 'Spesifikasi Aroma' },
  topNotes: { ar: 'مقدمة العطر', en: 'Top Notes', id: 'Nada Atas' },
  middleNotes: { ar: 'قلب العطر', en: 'Heart Notes', id: 'Nada Tengah' },
  baseNotes: { ar: 'قاعدة العطر', en: 'Base Notes', id: 'Nada Dasar' },
  origin: { ar: 'بلد المنشأ', en: 'Origin', id: 'Asal' },
  oudVariety: { ar: 'نوع العود', en: 'Oud Variety', id: 'Varietas Gaharu' },
  concentration: { ar: 'التركيز', en: 'Concentration', id: 'Konsentrasi' },
  batchNumber: { ar: 'رقم التشغيلة', en: 'Batch Number', id: 'Nomor Batch' },
  usageInstructions: { ar: 'إرشادات الاستخدام', en: 'Usage Instructions', id: 'Cara Penggunaan' },
  storageInstructions: { ar: 'إرشادات التخزين', en: 'Storage Instructions', id: 'Cara Penyimpanan' },
  reviews: { ar: 'تقييمات العملاء', en: 'Customer Reviews', id: 'Ulasan Pelanggan' },
  writeReview: { ar: 'أضف تقييمك', en: 'Write a Review', id: 'Tulis Ulasan' },
  relatedProducts: { ar: 'منتجات ذات صلة', en: 'Related Creations', id: 'Produk Terkait' },
  recentlyViewed: { ar: 'شوهدت مؤخراً', en: 'Recently Viewed', id: 'Baru Dilihat' },
  shippingInfo: { ar: 'معلومات الشحن والتوصيل', en: 'Shipping & Delivery', id: 'Informasi Pengiriman' },
  productFaqs: { ar: 'الأسئلة الشائعة', en: 'Frequently Asked Questions', id: 'Pertanyaan Umum' },
  newsletterTitle: {
    ar: 'انضم إلى قائمة زواكي الخاصة',
    en: 'Join the ZAWAKI Private Dispatch',
    id: 'Bergabung dengan Buletin Eksklusif ZAWAKI',
  },
  newsletterSubtitle: {
    ar: 'إصدارات العود النادر والخلطات الموسمية قبل طرحها للعامة.',
    en: 'Early access to rare agarwood harvests and seasonal editions.',
    id: 'Akses awal panen gaharu langka dan edisi musiman.',
  },
  subscribe: { ar: 'اشتراك', en: 'Subscribe', id: 'Berlangganan' },
  darkMode: { ar: 'الوضع الداكن', en: 'Dark Mode', id: 'Mode Gelap' },
  lightMode: { ar: 'الوضع الفاتح', en: 'Light Mode', id: 'Mode Terang' },
  demoNotice: {
    ar: 'بيانات عرض توضيحية أولية — يمكن مسحها قبل التشغيل الفعلي من إعدادات الإدارة',
    en: 'Initial Demonstration Data — Removable before production from General Settings',
    id: 'Data Demonstrasi Awal — Dapat dihapus sebelum produksi dari Pengaturan Umum',
  },
  sendCartWhatsApp: {
    ar: 'إرسال السلة عبر واتساب الطلبات',
    en: 'Send Bag via Orders WhatsApp',
    id: 'Kirim Tas via WhatsApp Pesanan',
  },
  whatsappConcierge: {
    ar: 'واتساب الطلبات',
    en: 'WhatsApp Orders',
    id: 'WhatsApp Pesanan',
  },
  navB2B: {
    ar: 'الجملة والضيافة B2B',
    en: 'Wholesale & B2B',
    id: 'Grosir & B2B',
  },
  navVerify: {
    ar: 'تحقق من الأصالة QR',
    en: 'Verify Batch QR',
    id: 'Verifikasi Batch QR',
  },
  yemeniWalletsTitle: {
    ar: 'المحافظ الرقمية اليمنية المعتمدة',
    en: 'Yemeni Digital Wallets',
    id: 'Dompet Digital Yaman',
  },
  weightCalculator: {
    ar: 'حاسبة الوزن والتولة والأوقية',
    en: 'Weight, Tola & Oqiya Calculator',
    id: 'Kalkulator Berat, Tola & Oqiya',
  },
  notifyBackInStock: {
    ar: 'أبلغني عند التوفر مجدداً',
    en: 'Notify Me When Harvest Returns',
    id: 'Kabari Saat Stok Tersedia',
  },
  redeemLoyalty: {
    ar: 'استبدال نقاط الولاء',
    en: 'Redeem Loyalty Points',
    id: 'Tukarkan Poin Loyalitas',
  },
  uploadReceipt: {
    ar: 'إرفاق صورة إشعار التحويل / الحوالة',
    en: 'Upload Transfer Receipt Image',
    id: 'Unggah Bukti Transfer',
  },
  giftPersonalization: {
    ar: 'تخصيص الهدية والختم الشمعي',
    en: 'Gift Monogram & Wax Seal',
    id: 'Personalisasi Hadiah & Segel Lilin',
  },
  installApp: {
    ar: 'تثبيت تطبيق زواكي',
    en: 'Install ZAWAKI App',
    id: 'Pasang Aplikasi ZAWAKI',
  },
  offlineNotice: {
    ar: 'أنت تتصفح الآن في وضع عدم الاتصال بالإنترنت',
    en: 'You are currently browsing in offline mode',
    id: 'Anda sedang menjelajah dalam mode offline',
  },
};

export function t(lang: Lang, key: string): string {
  return UI_DICT[key]?.[lang] ?? UI_DICT[key]?.en ?? key;
}

export function pickLocalized<T extends { ar?: unknown; en?: unknown; id?: unknown }>(
  obj: T | undefined | null,
  lang: Lang
): NonNullable<T['ar']> {
  if (!obj) return '' as unknown as NonNullable<T['ar']>;
  return (
    (obj[lang] as NonNullable<T['ar']>) ||
    (obj.en as NonNullable<T['ar']>) ||
    (obj.ar as NonNullable<T['ar']>) ||
    ('' as unknown as NonNullable<T['ar']>)
  );
}
