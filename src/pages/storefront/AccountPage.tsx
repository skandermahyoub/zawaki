import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, LogOut, MapPin, Package, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { useStoreData } from '../../contexts/StoreDataContext';
import { t } from '../../localization/translations';
import { fetchCollectionOnce, fetchUserOrders, updateCustomerPrivateFields } from '../../services/firestoreService';
import { CustomerAddress, LoyaltyTransaction, Order, SupportTicket } from '../../types';
import { formatDateLocalized, formatMoney } from '../../utils/formatting';
import { ProductCard } from '../../components/storefront/ProductCard';
import { where } from 'firebase/firestore';

export const AccountPage: React.FC = () => {
  const { lang, currency, user, authReady, userProfile, userPrivate, wishlistIds, loginWithGoogle, logout, showToast } =
    useApp();
  const { products, settings } = useStoreData();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loyaltyTx, setLoyaltyTx] = useState<LoyaltyTransaction[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [activeTab, setActiveTab] = useState<'orders' | 'addresses' | 'wishlist' | 'loyalty' | 'support'>('orders');

  const [newCity, setNewCity] = useState('');
  const [newStreet, setNewStreet] = useState('');
  const [newPhone, setNewPhone] = useState('');

  useEffect(() => {
    if (!authReady || !user) return;
    fetchUserOrders(user.uid).then(setOrders).catch(console.warn);
    fetchCollectionOnce<LoyaltyTransaction>('loyalty_transactions', [where('userId', '==', user.uid)])
      .then(setLoyaltyTx)
      .catch(console.warn);
    fetchCollectionOnce<SupportTicket>('support_tickets', [where('userId', '==', user.uid)])
      .then(setTickets)
      .catch(console.warn);
  }, [authReady, user]);

  if (!authReady) {
    return <div className="py-24 text-center text-sm">{t(lang, 'loading')}</div>;
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto py-24 px-4 text-center space-y-5">
        <h1 className="text-3xl font-display font-semibold text-[#351A0C] dark:text-[#EBD6A4]">
          {t(lang, 'navAccount')}
        </h1>
        <p className="text-sm opacity-75">
          {lang === 'ar'
            ? 'سجل الدخول لمتابعة طلباتك، عناوينك المحفوظة، قائمة المفضلة، ونقاط زواكي.'
            : lang === 'id'
              ? 'Masuk untuk melacak pesanan, alamat tersimpan, wishlist, dan poin ZAWAKI.'
              : 'Sign in to view your orders, saved addresses, wishlist, and ZAWAKI Loyalty tier.'}
        </p>
        <button
          type="button"
          onClick={() => loginWithGoogle()}
          className="px-6 py-3 bg-[#603512] text-[#F6F1E7] text-sm font-semibold hover:bg-[#351A0C]"
        >
          {t(lang, 'signInGoogle')}
        </button>
      </div>
    );
  }

  const wishlistedProducts = products.filter((p) => wishlistIds.includes(p.id));
  const addresses = userPrivate?.addresses || [];

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCity.trim() || !newStreet.trim()) return;
    const addr: CustomerAddress = {
      id: `addr_${Date.now()}`,
      label: newCity.trim(),
      recipientName: user.displayName || 'Patron',
      phone: newPhone.trim(),
      country: 'Yemen',
      city: newCity.trim(),
      street: newStreet.trim(),
    };
    await updateCustomerPrivateFields(user.uid, { addresses: [...addresses, addr] });
    setNewCity('');
    setNewStreet('');
    setNewPhone('');
    showToast(lang === 'ar' ? 'تم حفظ العنوان' : 'Address saved', 'success');
  };

  const handleDeleteAddress = async (id: string) => {
    await updateCustomerPrivateFields(user.uid, {
      addresses: addresses.filter((a) => a.id !== id),
    });
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-12 space-y-8">
      {/* Header Summary */}
      <div className="p-6 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="space-y-1">
          <p className="text-xs uppercase tracking-widest text-[#603512] dark:text-[#EBD6A4]">
            ZAWAKI {userProfile?.loyaltyTier || 'member'}
          </p>
          <h1 className="text-2xl sm:text-3xl font-display font-semibold">{user.displayName}</h1>
          <p className="text-xs opacity-70">{user.email}</p>
        </div>
        <div className="flex items-center gap-6">
          <div className="text-end">
            <p className="text-xs opacity-65">{lang === 'ar' ? 'نقاط الولاء' : 'Loyalty Points'}</p>
            <p className="text-2xl font-mono font-semibold text-[#603512] dark:text-[#EBD6A4] tabular-nums">
              {userProfile?.loyaltyPoints || 0}
            </p>
          </div>
          <button
            type="button"
            onClick={() => logout()}
            className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#603512]/25 text-xs font-medium hover:bg-[#603512] hover:text-[#F6F1E7]"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{t(lang, 'signOut')}</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#603512]/15 pb-3">
        {(
          [
            { id: 'orders', label: lang === 'ar' ? 'الطلبات' : 'Orders' },
            { id: 'addresses', label: lang === 'ar' ? 'العناوين' : 'Addresses' },
            { id: 'wishlist', label: t(lang, 'wishlist') },
            { id: 'loyalty', label: lang === 'ar' ? 'نقاط الولاء' : 'ZAWAKI Loyalty' },
            { id: 'support', label: lang === 'ar' ? 'الدعم الفني' : 'Support Tickets' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 text-xs font-medium transition-colors ${
              activeTab === tab.id ? 'bg-[#603512] text-[#F6F1E7]' : 'hover:bg-[#603512]/10'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="p-12 text-center bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/12 space-y-3">
              <Package className="w-7 h-7 mx-auto opacity-40" />
              <p className="text-sm opacity-70">{t(lang, 'noResults')}</p>
            </div>
          ) : (
            orders.map((ord) => (
              <div
                key={ord.id}
                className="p-6 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#603512]/10 pb-3">
                  <div>
                    <p className="font-mono text-sm font-semibold">{ord.orderNumber}</p>
                    <p className="text-xs opacity-60">{formatDateLocalized(ord.createdAt, lang)}</p>
                  </div>
                  <div className="text-end tabular-nums">
                    <p className="text-sm font-semibold text-[#603512] dark:text-[#EBD6A4]">
                      {formatMoney(ord.totalUSD, currency, settings.exchangeRates, lang)}
                    </p>
                    <p className="text-xs opacity-75">
                      {ord.status} · {ord.paymentStatus}
                    </p>
                  </div>
                </div>
                <div className="text-xs space-y-1 opacity-80">
                  {ord.items.map((it, i) => (
                    <p key={i}>
                      {it.sku} × {it.quantity}
                    </p>
                  ))}
                  {ord.trackingNumber && (
                    <p className="font-mono text-[#603512] dark:text-[#EBD6A4]">
                      Tracking: {ord.trackingNumber}
                    </p>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'addresses' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-4">
            {addresses.map((addr) => (
              <div
                key={addr.id}
                className="p-5 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 flex justify-between items-start"
              >
                <div className="space-y-1 text-sm">
                  <div className="flex items-center gap-2 font-semibold">
                    <MapPin className="w-4 h-4 text-[#603512] dark:text-[#EBD6A4]" />
                    <span>{addr.city}</span>
                  </div>
                  <p className="text-xs opacity-75">{addr.street}</p>
                  <p className="text-xs font-mono opacity-65">{addr.phone}</p>
                </div>
                <button type="button" onClick={() => handleDeleteAddress(addr.id)} className="text-red-700 p-1">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleAddAddress}
            className="p-6 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 space-y-4"
          >
            <h2 className="text-lg font-display font-semibold flex items-center gap-2">
              <Plus className="w-4 h-4" />
              <span>{lang === 'ar' ? 'إضافة عنوان جديد' : 'Add Saved Address'}</span>
            </h2>
            <input
              type="text"
              required
              value={newCity}
              onChange={(e) => setNewCity(e.target.value)}
              placeholder={lang === 'ar' ? 'المدينة' : 'City'}
              className="w-full p-3 bg-[#F6F1E7]/50 dark:bg-[#1E1612] border border-[#603512]/20 text-sm"
            />
            <input
              type="text"
              required
              value={newStreet}
              onChange={(e) => setNewStreet(e.target.value)}
              placeholder={lang === 'ar' ? 'الشارع والحي' : 'Street Address'}
              className="w-full p-3 bg-[#F6F1E7]/50 dark:bg-[#1E1612] border border-[#603512]/20 text-sm"
            />
            <input
              type="tel"
              required
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
              placeholder={lang === 'ar' ? 'رقم الهاتف' : 'Phone'}
              className="w-full p-3 bg-[#F6F1E7]/50 dark:bg-[#1E1612] border border-[#603512]/20 text-sm"
            />
            <button type="submit" className="px-5 py-2.5 bg-[#603512] text-[#F6F1E7] text-xs font-medium">
              {t(lang, 'save')}
            </button>
          </form>
        </div>
      )}

      {activeTab === 'wishlist' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {wishlistedProducts.length === 0 ? (
            <p className="text-sm opacity-70">{t(lang, 'noResults')}</p>
          ) : (
            wishlistedProducts.map((p) => <ProductCard key={p.id} product={p} />)
          )}
        </div>
      )}

      {activeTab === 'loyalty' && (
        <div className="space-y-4">
          <div className="p-6 bg-[#351A0C] text-[#F6F1E7] flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Award className="w-7 h-7 text-[#EBD6A4]" />
              <div>
                <p className="text-xs text-[#EBD6A4] uppercase">ZAWAKI Loyalty</p>
                <h2 className="text-xl font-display font-semibold capitalize">
                  {userProfile?.loyaltyTier || 'member'}
                </h2>
              </div>
            </div>
            <p className="text-2xl font-mono text-[#EBD6A4] tabular-nums">
              {userProfile?.loyaltyPoints || 0} pts
            </p>
          </div>
          {loyaltyTx.map((tx) => (
            <div
              key={tx.id}
              className="p-4 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/12 flex justify-between text-xs"
            >
              <div>
                <p className="font-medium">{tx.reason}</p>
                <p className="opacity-60">{formatDateLocalized(tx.createdAt, lang)}</p>
              </div>
              <span className="font-mono font-semibold text-[#603512] dark:text-[#EBD6A4]">
                +{tx.points}
              </span>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'support' && (
        <div className="space-y-4">
          <Link
            to={`/${lang}/contact`}
            className="inline-block px-4 py-2 bg-[#603512] text-[#F6F1E7] text-xs font-medium"
          >
            {lang === 'ar' ? 'تذكرة دعم جديدة' : 'New Support Inquiry'}
          </Link>
          {tickets.map((tk) => (
            <div key={tk.id} className="p-5 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 space-y-2">
              <div className="flex justify-between text-xs">
                <span className="font-mono font-semibold">{tk.ticketNumber}</span>
                <span>{tk.status}</span>
              </div>
              <h3 className="font-semibold text-sm">{tk.subject}</h3>
              <p className="text-xs opacity-75">{tk.message}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
