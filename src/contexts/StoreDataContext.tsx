import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { collection, doc, getDoc, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';
import {
  DEMO_ANNOUNCEMENTS,
  DEMO_ARTICLES,
  DEMO_CAMPAIGNS,
  DEMO_CATEGORIES,
  DEMO_COLLECTIONS,
  DEMO_MODULES,
  DEMO_PAGES,
  DEMO_PAYMENT_METHODS,
  DEMO_PRODUCTS,
  DEMO_REVIEWS,
  DEMO_SETTINGS_PUBLIC,
  DEMO_SHIPPING_METHODS,
  DEMO_SLIDES,
  DEMO_TRANSLATIONS,
  DEMO_YEMENI_WALLETS,
  seedZawakiDatabase,
} from '../services/seedData';
import {
  Announcement,
  Article,
  Campaign,
  Category,
  CmsPage,
  Collection,
  HomepageModule,
  HomepageSlide,
  PaymentMethod,
  Product,
  PublicSettings,
  Review,
  ShippingMethod,
  TranslationEntry,
  YemeniWallet,
} from '../types';
import { useApp } from './AppContext';

interface StoreDataContextValue {
  loading: boolean;
  isDemoFallback: boolean;
  settings: PublicSettings;
  categories: Category[];
  collections: Collection[];
  products: Product[];
  slides: HomepageSlide[];
  announcements: Announcement[];
  modules: HomepageModule[];
  articles: Article[];
  reviews: Review[];
  paymentMethods: PaymentMethod[];
  yemeniWallets: YemeniWallet[];
  shippingMethods: ShippingMethod[];
  campaigns: Campaign[];
  pages: CmsPage[];
  translations: TranslationEntry[];
}

const StoreDataContext = createContext<StoreDataContextValue | undefined>(undefined);

export const StoreDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { authReady, isAdmin } = useApp();
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<PublicSettings>(DEMO_SETTINGS_PUBLIC);
  const [categories, setCategories] = useState<Category[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [slides, setSlides] = useState<HomepageSlide[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [modules, setModules] = useState<HomepageModule[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [yemeniWallets, setYemeniWallets] = useState<YemeniWallet[]>([]);
  const [shippingMethods, setShippingMethods] = useState<ShippingMethod[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [pages, setPages] = useState<CmsPage[]>([]);
  const [translations, setTranslations] = useState<TranslationEntry[]>([]);
  const [hasLiveSettings, setHasLiveSettings] = useState(false);
  const autoSeededRef = useRef(false);

  // Auto-seed Firestore once when Super Admin logs into a fresh database
  useEffect(() => {
    if (!authReady || !isAdmin || autoSeededRef.current) return;
    autoSeededRef.current = true;
    getDoc(doc(db, 'settings', 'public'))
      .then((snap) => {
        if (!snap.exists()) {
          return seedZawakiDatabase();
        }
      })
      .catch((err) => console.warn('Initial admin seed check:', err));
  }, [authReady, isAdmin]);

  // Subscribe to public storefront collections (admins see all including drafts; public sees published/active)
  useEffect(() => {
    if (!authReady) return;

    const unsubs: (() => void)[] = [];

    unsubs.push(
      onSnapshot(
        doc(db, 'settings', 'public'),
        (snap) => {
          if (snap.exists()) {
            const raw = snap.data() as Partial<PublicSettings>;
            setSettings({
              ...DEMO_SETTINGS_PUBLIC,
              ...raw,
              exchangeRates: {
                ...DEMO_SETTINGS_PUBLIC.exchangeRates,
                ...(raw.exchangeRates || {}),
              },
              cartWhatsappNumber: raw.cartWhatsappNumber || raw.whatsappNumber || DEMO_SETTINGS_PUBLIC.cartWhatsappNumber,
            });
            setHasLiveSettings(true);
          } else {
            setHasLiveSettings(false);
          }
          setLoading(false);
        },
        () => setLoading(false)
      )
    );

    const sub = <T extends { id: string }>(
      colName: string,
      publicFilter: [string, '==' | '!=', unknown] | null,
      setter: React.Dispatch<React.SetStateAction<T[]>>
    ) => {
      const q = !isAdmin && publicFilter ? query(collection(db, colName), where(publicFilter[0], publicFilter[1], publicFilter[2])) : query(collection(db, colName));
      unsubs.push(
        onSnapshot(
          q,
          (snap) => {
            setter(snap.docs.map((d) => ({ ...(d.data() as T), id: d.id })));
          },
          (err) => console.warn(`Subscription warning (${colName}):`, err.message)
        )
      );
    };

    sub<Category>('categories', ['isActive', '==', true], setCategories);
    sub<Collection>('collections', ['isActive', '==', true], setCollections);
    sub<Product>('products', ['isPublished', '==', true], setProducts);
    sub<HomepageSlide>('homepage_slides', ['enabled', '==', true], setSlides);
    sub<Announcement>('announcements', ['enabled', '==', true], setAnnouncements);
    sub<HomepageModule>('homepage_modules', ['status', '==', 'published'], setModules);
    sub<Article>('articles', ['status', '==', 'published'], setArticles);
    sub<Review>('reviews', ['status', '==', 'approved'], setReviews);
    sub<PaymentMethod>('payment_methods', ['isActive', '==', true], setPaymentMethods);
    sub<YemeniWallet>('yemeni_wallets', ['isActive', '==', true], setYemeniWallets);
    sub<ShippingMethod>('shipping_methods', ['isActive', '==', true], setShippingMethods);
    sub<Campaign>('campaigns', ['isActive', '==', true], setCampaigns);
    sub<CmsPage>('pages', ['status', '==', 'published'], setPages);
    sub<TranslationEntry>('translations', ['status', '==', 'published'], setTranslations);

    return () => unsubs.forEach((u) => u());
  }, [authReady, isAdmin]);

  // If Firestore has not been initialized yet by an admin, gracefully display demo showcase until seeded
  const isDemoFallback = !hasLiveSettings && products.length === 0;
  const effectiveYemeniWallets =
    isDemoFallback || yemeniWallets.length === 0
      ? DEMO_YEMENI_WALLETS
      : [...yemeniWallets].sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <StoreDataContext.Provider
      value={{
        loading,
        isDemoFallback,
        settings,
        categories: isDemoFallback ? DEMO_CATEGORIES : [...categories].sort((a, b) => a.sortOrder - b.sortOrder),
        collections: isDemoFallback ? DEMO_COLLECTIONS : [...collections].sort((a, b) => a.sortOrder - b.sortOrder),
        products: isDemoFallback ? DEMO_PRODUCTS : products,
        slides: isDemoFallback ? DEMO_SLIDES : [...slides].sort((a, b) => a.sortOrder - b.sortOrder),
        announcements: isDemoFallback ? DEMO_ANNOUNCEMENTS : [...announcements].sort((a, b) => a.priority - b.priority),
        modules: isDemoFallback ? DEMO_MODULES : [...modules].sort((a, b) => a.sortOrder - b.sortOrder),
        articles: isDemoFallback ? DEMO_ARTICLES : articles,
        reviews: isDemoFallback ? DEMO_REVIEWS : reviews,
        paymentMethods: isDemoFallback ? DEMO_PAYMENT_METHODS : [...paymentMethods].sort((a, b) => a.sortOrder - b.sortOrder),
        yemeniWallets: effectiveYemeniWallets,
        shippingMethods: isDemoFallback ? DEMO_SHIPPING_METHODS : shippingMethods,
        campaigns: isDemoFallback ? DEMO_CAMPAIGNS : campaigns,
        pages: isDemoFallback ? DEMO_PAGES : pages,
        translations: isDemoFallback ? DEMO_TRANSLATIONS : translations,
      }}
    >
      {children}
    </StoreDataContext.Provider>
  );
};

export function useStoreData() {
  const ctx = useContext(StoreDataContext);
  if (!ctx) throw new Error('useStoreData must be used inside StoreDataProvider');
  return ctx;
}
