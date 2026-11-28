import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Award,
  BarChart3,
  BookOpen,
  Building2,
  CreditCard,
  FileText,
  FolderTree,
  Globe,
  Headphones,
  Landmark,
  Languages,
  Layers,
  LayoutDashboard,
  LayoutTemplate,
  Lock,
  LogOut,
  Menu,
  MessageSquareQuote,
  Moon,
  Package,
  Plug,
  Settings,
  Shield,
  ShoppingCart,
  Sun,
  Tag,
  Truck,
  UserCheck,
  Users,
  Wallet,
  Warehouse,
  X,
} from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { LANGUAGES, t } from '../../localization/translations';
import { Lang } from '../../types';
import { BrandLogo } from '../BrandLogo';

export type AdminSectionId =
  | 'dashboard'
  | 'homepage_builder'
  | 'products'
  | 'categories'
  | 'collections'
  | 'orders'
  | 'b2b_quotes'
  | 'customers'
  | 'crm'
  | 'inventory'
  | 'warehouses'
  | 'suppliers'
  | 'procurement'
  | 'accounting'
  | 'yemeni_wallets'
  | 'wallets'
  | 'bank_accounts'
  | 'payments'
  | 'shipping'
  | 'campaigns'
  | 'loyalty'
  | 'testimonials'
  | 'journal'
  | 'support'
  | 'analytics'
  | 'employees'
  | 'roles'
  | 'content_pages'
  | 'translations'
  | 'notifications'
  | 'integrations'
  | 'settings';

interface AdminLayoutProps {
  activeSection: AdminSectionId;
  onSelectSection: (id: AdminSectionId) => void;
  children: React.ReactNode;
}

const NAV_GROUPS: {
  title: { ar: string; en: string; id: string };
  items: { id: AdminSectionId; label: { ar: string; en: string; id: string }; icon: React.FC<{ className?: string }> }[];
}[] = [
  {
    title: { ar: 'القيادة والتحليلات', en: 'Executive', id: 'Eksekutif' },
    items: [
      { id: 'dashboard', label: { ar: 'لوحة التحكم', en: 'Dashboard', id: 'Dasbor' }, icon: LayoutDashboard },
      { id: 'analytics', label: { ar: 'التحليلات والذكاء', en: 'Analytics & BI', id: 'Analitik & BI' }, icon: BarChart3 },
    ],
  },
  {
    title: { ar: 'المتجر والكتالوج', en: 'Storefront & Catalog', id: 'Toko & Katalog' },
    items: [
      { id: 'homepage_builder', label: { ar: 'منشئ الرئيسية', en: 'Homepage Builder', id: 'Pembuat Beranda' }, icon: LayoutTemplate },
      { id: 'products', label: { ar: 'المنتجات', en: 'Products', id: 'Produk' }, icon: Package },
      { id: 'categories', label: { ar: 'التصنيفات', en: 'Categories', id: 'Kategori' }, icon: FolderTree },
      { id: 'collections', label: { ar: 'المجموعات', en: 'Collections', id: 'Koleksi' }, icon: Layers },
    ],
  },
  {
    title: { ar: 'المبيعات والعملاء', en: 'Sales & CRM', id: 'Penjualan & CRM' },
    items: [
      { id: 'orders', label: { ar: 'الطلبات', en: 'Orders', id: 'Pesanan' }, icon: ShoppingCart },
      { id: 'b2b_quotes', label: { ar: 'طلبات الجملة B2B', en: 'B2B Wholesale RFQs', id: 'Penawaran B2B' }, icon: Building2 },
      { id: 'customers', label: { ar: 'العملاء', en: 'Customers', id: 'Pelanggan' }, icon: Users },
      { id: 'crm', label: { ar: 'إدارة العلاقات CRM', en: 'CRM & Segments', id: 'CRM & Segmen' }, icon: UserCheck },
      { id: 'loyalty', label: { ar: 'برنامج الولاء', en: 'Loyalty Program', id: 'Program Loyalitas' }, icon: Award },
      { id: 'testimonials', label: { ar: 'التقييمات والشهادات', en: 'Testimonials', id: 'Testimoni' }, icon: MessageSquareQuote },
      { id: 'support', label: { ar: 'خدمة العملاء', en: 'Customer Support', id: 'Dukungan Pelanggan' }, icon: Headphones },
    ],
  },
  {
    title: { ar: 'العمليات وسلاسل الإمداد', en: 'Operations & Supply', id: 'Operasi & Pasokan' },
    items: [
      { id: 'inventory', label: { ar: 'المخزون والدفعات', en: 'Inventory & Batches', id: 'Inventaris & Batch' }, icon: Activity },
      { id: 'warehouses', label: { ar: 'المستودعات', en: 'Warehouses', id: 'Gudang' }, icon: Warehouse },
      { id: 'suppliers', label: { ar: 'الموردون', en: 'Suppliers', id: 'Pemasok' }, icon: Building2 },
      { id: 'procurement', label: { ar: 'المشتريات', en: 'Procurement', id: 'Pengadaan' }, icon: FileText },
      { id: 'shipping', label: { ar: 'الشحن والتوصيل', en: 'Shipping & Zones', id: 'Pengiriman' }, icon: Truck },
    ],
  },
  {
    title: { ar: 'المالية والمحاسبة ERP', en: 'ERP Finance', id: 'Keuangan ERP' },
    items: [
      { id: 'accounting', label: { ar: 'المحاسبة والقيود', en: 'Accounting & Ledger', id: 'Akuntansi & Jurnal' }, icon: Landmark },
      { id: 'yemeni_wallets', label: { ar: 'المحافظ الرقمية اليمنية', en: 'Yemeni Digital Wallets', id: 'Dompet Digital Yaman' }, icon: Wallet },
      { id: 'wallets', label: { ar: 'خزائن المحافظ ERP', en: 'Internal Wallets ERP', id: 'Dompet Internal' }, icon: Wallet },
      { id: 'bank_accounts', label: { ar: 'الحسابات البنكية', en: 'Bank Accounts', id: 'Rekening Bank' }, icon: Building2 },
      { id: 'payments', label: { ar: 'طرق الدفع', en: 'Payment Methods', id: 'Metode Pembayaran' }, icon: CreditCard },
    ],
  },
  {
    title: { ar: 'التحرير والتسويق والنظام', en: 'Content & System', id: 'Konten & Sistem' },
    items: [
      { id: 'campaigns', label: { ar: 'الحملات والقسائم', en: 'Campaigns & Coupons', id: 'Kampanye & Kupon' }, icon: Tag },
      { id: 'journal', label: { ar: 'مجلة زواكي', en: 'Journal', id: 'Jurnal' }, icon: BookOpen },
      { id: 'content_pages', label: { ar: 'صفحات المحتوى', en: 'Content Pages', id: 'Halaman Konten' }, icon: FileText },
      { id: 'translations', label: { ar: 'مركز الترجمة', en: 'Translation Center', id: 'Pusat Terjemahan' }, icon: Languages },
      { id: 'employees', label: { ar: 'الموظفون', en: 'Employees', id: 'Karyawan' }, icon: Users },
      { id: 'roles', label: { ar: 'الأدوار والصلاحيات', en: 'Roles & Permissions', id: 'Peran & Izin' }, icon: Shield },
      { id: 'notifications', label: { ar: 'الإشعارات', en: 'Notifications', id: 'Notifikasi' }, icon: Activity },
      { id: 'integrations', label: { ar: 'التكاملات', en: 'Integrations', id: 'Integrasi' }, icon: Plug },
      { id: 'settings', label: { ar: 'الإعدادات العامة', en: 'General Settings', id: 'Pengaturan Umum' }, icon: Settings },
    ],
  },
];

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  activeSection,
  onSelectSection,
  children,
}) => {
  const { lang, setLang, theme, toggleTheme, user, authReady, isAdmin, loginWithGoogle, logout } = useApp();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F6F1E7] dark:bg-[#1E1612]">
        <p className="text-sm">{t(lang, 'loading')}</p>
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#351A0C] text-[#F6F1E7] p-6">
        <div className="max-w-md w-full bg-[#29221D] border border-[#EBD6A4]/25 p-8 space-y-6 text-center">
          <div className="flex justify-center">
            <BrandLogo variant="dark-bg" className="h-12 w-auto" />
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-center gap-2 text-xs uppercase tracking-widest text-[#EBD6A4]">
              <Lock className="w-3.5 h-3.5" />
              <span>ZAWAKI Enterprise Administration</span>
            </div>
            <h1 className="text-2xl font-display font-semibold">
              {!user
                ? lang === 'ar'
                  ? 'تسجيل دخول الإدارة'
                  : 'Administrator Sign-In'
                : lang === 'ar'
                  ? 'صلاحية الإدارة مطلوبة'
                  : 'Administrator Access Required'}
            </h1>
            <p className="text-xs text-[#F6F1E7]/75 leading-relaxed">
              {!user
                ? lang === 'ar'
                  ? 'سجل الدخول بحساب المسؤول المعتمد للوصول إلى منظومة الإدارة والمحاسبة.'
                  : 'Sign in with your verified administrator Google account to access ZAWAKI ERP & Store Operations.'
                : `Signed in as ${user.email}, which is not listed in the authorized administrator registry.`}
            </p>
          </div>

          <div className="flex flex-col gap-3">
            {!user ? (
              <button
                type="button"
                onClick={() => loginWithGoogle()}
                className="w-full py-3 bg-[#EBD6A4] text-[#351A0C] text-sm font-semibold hover:bg-[#FFFFFF] transition-colors"
              >
                {t(lang, 'signInGoogle')}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => logout()}
                className="w-full py-3 border border-[#EBD6A4]/40 text-[#EBD6A4] text-sm font-medium hover:bg-[#EBD6A4]/10"
              >
                {t(lang, 'signOut')}
              </button>
            )}
            <Link to={`/${lang}`} className="text-xs text-[#EBD6A4]/80 hover:underline pt-1">
              {lang === 'ar' ? 'العودة إلى المتجر' : 'Return to Storefront'}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const SidebarContent = () => (
    <div className="h-full flex flex-col justify-between bg-[#351A0C] text-[#F6F1E7]">
      <div className="p-5 border-b border-[#EBD6A4]/15 flex items-center justify-between">
        <Link to={`/${lang}`} className="block">
          <BrandLogo variant="dark-bg" className="h-9 w-auto" />
        </Link>
        <button type="button" onClick={() => setSidebarOpen(false)} className="lg:hidden text-[#EBD6A4]">
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-5">
        {NAV_GROUPS.map((grp) => (
          <div key={grp.title.en} className="space-y-1">
            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-[#EBD6A4]/60">
              {grp.title[lang]}
            </p>
            {grp.items.map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectSection(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-start transition-colors ${
                    active
                      ? 'bg-[#EBD6A4] text-[#351A0C] font-semibold'
                      : 'text-[#F6F1E7]/80 hover:bg-[#603512]/50 hover:text-[#FFFFFF]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label[lang]}</span>
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="p-4 border-t border-[#EBD6A4]/15 space-y-2 text-xs">
        <p className="truncate text-[#EBD6A4] font-medium">{user.email}</p>
        <button
          type="button"
          onClick={() => logout()}
          className="w-full flex items-center justify-center gap-2 py-2 border border-[#EBD6A4]/25 text-[#F6F1E7]/85 hover:bg-[#603512]"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>{t(lang, 'signOut')}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F6F1E7] dark:bg-[#1E1612] text-[#29221D] dark:text-[#F6F1E7]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-e border-[#603512]/15 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/50" onClick={() => setSidebarOpen(false)} />
          <aside className="relative w-72 h-full z-10">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-[#FFFFFF] dark:bg-[#29221D] border-b border-[#603512]/15 dark:border-[#EBD6A4]/15 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin navigation"
              className="lg:hidden p-2 text-[#603512] dark:text-[#EBD6A4]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-xs text-[#29221D]/65 dark:text-[#F6F1E7]/65 flex items-center gap-2">
              <span>ZAWAKI ERP</span>
              <span>/</span>
              <span className="font-semibold text-[#351A0C] dark:text-[#EBD6A4] capitalize">
                {activeSection.replace(/_/g, ' ')}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <select
              aria-label="Admin Language"
              value={lang}
              onChange={(e) => setLang(e.target.value as Lang)}
              className="bg-transparent border border-[#603512]/25 dark:border-[#EBD6A4]/25 px-2.5 py-1.5 text-xs font-medium focus:outline-none"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code} className="bg-white dark:bg-[#29221D]">
                  {l.nativeName}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 border border-[#603512]/25 dark:border-[#EBD6A4]/25"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <Link
              to={`/${lang}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#603512] text-[#F6F1E7] text-xs font-medium hover:bg-[#351A0C]"
            >
              <Globe className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{lang === 'ar' ? 'عرض المتجر' : 'View Storefront'}</span>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
};
