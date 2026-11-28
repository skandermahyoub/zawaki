import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';
import {
  auth,
  BOOTSTRAP_ADMIN_EMAIL,
  db,
  logoutUser,
  OperationType,
  signInWithGoogle,
  testConnection,
  handleFirestoreError,
} from '../services/firebase';
import { ensureUserProfile, updateCustomerPrivateFields } from '../services/firestoreService';
import { CartItem, CurrencyCode, CustomerPrivateInfo, CustomerPublicProfile, Lang } from '../types';

interface ToastState {
  id: number;
  message: string;
  tone: 'info' | 'success' | 'error';
}

interface AppContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  currency: CurrencyCode;
  setCurrency: (currency: CurrencyCode) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  dbConnected: boolean;
  userProfile: CustomerPublicProfile | null;
  userPrivate: CustomerPrivateInfo | null;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  cart: CartItem[];
  isCartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addToCart: (productId: string, variantSku?: string, quantity?: number) => void;
  updateCartQty: (productId: string, variantSku: string | undefined, quantity: number) => void;
  removeFromCart: (productId: string, variantSku?: string) => void;
  clearCart: () => void;
  wishlistIds: string[];
  toggleWishlist: (productId: string) => Promise<void>;
  recentlyViewedIds: string[];
  trackRecentlyViewed: (productId: string) => void;
  toast: ToastState | null;
  showToast: (message: string, tone?: 'info' | 'success' | 'error') => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Lang>('ar');
  const [currency, setCurrencyState] = useState<CurrencyCode>(() => {
    try {
      const saved = localStorage.getItem('zawaki_currency');
      if (saved && ['YER', 'USD', 'SAR', 'AED', 'OMR', 'BHD', 'QAR', 'KWD'].includes(saved)) {
        return saved as CurrencyCode;
      }
    } catch {
      // ignore storage errors
    }
    return 'YER';
  });
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [dbConnected, setDbConnected] = useState(true);
  const [userProfile, setUserProfile] = useState<CustomerPublicProfile | null>(null);
  const [userPrivate, setUserPrivate] = useState<CustomerPrivateInfo | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setCartOpen] = useState(false);
  const [guestWishlist, setGuestWishlist] = useState<string[]>([]);
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>([]);
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback((message: string, tone: 'info' | 'success' | 'error' = 'info') => {
    const id = Date.now();
    setToast({ id, message, tone });
    setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 4200);
  }, []);

  useEffect(() => {
    testConnection().then((ok) => setDbConnected(ok));
  }, []);

  // Apply RTL/LTR and dark class on documentElement
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        try {
          const isBootstrap =
            firebaseUser.emailVerified &&
            firebaseUser.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase();
          let adminMatch = isBootstrap;
          if (!adminMatch) {
            const adminSnap = await getDoc(doc(db, 'admins', firebaseUser.uid));
            adminMatch = adminSnap.exists();
          }
          setIsAdmin(adminMatch);

          await ensureUserProfile(
            firebaseUser.uid,
            firebaseUser.displayName || 'ZAWAKI Patron',
            firebaseUser.email || '',
            lang,
            currency
          );
        } catch (err) {
          console.warn('Auth profile sync:', err);
        }
      } else {
        setIsAdmin(false);
        setUserProfile(null);
        setUserPrivate(null);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // Live subscription to authenticated user's public + private profile
  useEffect(() => {
    if (!authReady || !user) return;
    const unsubPub = onSnapshot(
      doc(db, 'users', user.uid),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as CustomerPublicProfile;
          setUserProfile(data);
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, `users/${user.uid}`)
    );
    const unsubPriv = onSnapshot(
      doc(db, 'users', user.uid, 'private', 'info'),
      (snap) => {
        if (snap.exists()) {
          setUserPrivate(snap.data() as CustomerPrivateInfo);
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, `users/${user.uid}/private/info`)
    );
    return () => {
      unsubPub();
      unsubPriv();
    };
  }, [authReady, user]);

  const setLang = useCallback((nextLang: Lang) => {
    setLangState(nextLang);
  }, []);

  const setCurrency = useCallback((nextCurrency: CurrencyCode) => {
    setCurrencyState(nextCurrency);
    try {
      localStorage.setItem('zawaki_currency', nextCurrency);
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const loginWithGoogle = useCallback(async () => {
    await signInWithGoogle();
  }, []);

  const logout = useCallback(async () => {
    await logoutUser();
  }, []);

  const addToCart = useCallback((productId: string, variantSku?: string, quantity = 1) => {
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.productId === productId && i.variantSku === variantSku);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + quantity };
        return next;
      }
      return [...prev, { productId, variantSku, quantity }];
    });
    setCartOpen(true);
  }, []);

  const updateCartQty = useCallback((productId: string, variantSku: string | undefined, quantity: number) => {
    setCart((prev) => {
      if (quantity <= 0) {
        return prev.filter((i) => !(i.productId === productId && i.variantSku === variantSku));
      }
      return prev.map((i) =>
        i.productId === productId && i.variantSku === variantSku ? { ...i, quantity } : i
      );
    });
  }, []);

  const removeFromCart = useCallback((productId: string, variantSku?: string) => {
    setCart((prev) => prev.filter((i) => !(i.productId === productId && i.variantSku === variantSku)));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const wishlistIds = user && userPrivate?.wishlistIds ? userPrivate.wishlistIds : guestWishlist;

  const toggleWishlist = useCallback(
    async (productId: string) => {
      const exists = wishlistIds.includes(productId);
      const next = exists ? wishlistIds.filter((id) => id !== productId) : [...wishlistIds, productId];
      if (user) {
        await updateCustomerPrivateFields(user.uid, { wishlistIds: next });
      } else {
        setGuestWishlist(next);
      }
    },
    [user, wishlistIds]
  );

  const trackRecentlyViewed = useCallback((productId: string) => {
    setRecentlyViewedIds((prev) => [productId, ...prev.filter((id) => id !== productId)].slice(0, 8));
  }, []);

  return (
    <AppContext.Provider
      value={{
        lang,
        setLang,
        currency,
        setCurrency,
        theme,
        toggleTheme,
        user,
        authReady,
        isAdmin,
        dbConnected,
        userProfile,
        userPrivate,
        loginWithGoogle,
        logout,
        cart,
        isCartOpen,
        setCartOpen,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        wishlistIds,
        toggleWishlist,
        recentlyViewedIds,
        trackRecentlyViewed,
        toast,
        showToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
