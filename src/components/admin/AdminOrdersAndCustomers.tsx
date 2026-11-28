import React, { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { useStoreData } from '../../contexts/StoreDataContext';
import { saveDocument, updateOrderAdmin } from '../../services/firestoreService';
import { CustomerPublicProfile, LoyaltyTransaction, Order, OrderStatus, PaymentStatus } from '../../types';
import { downloadCsv, formatDateLocalized, formatMoney } from '../../utils/formatting';

interface Props {
  section: 'orders' | 'customers' | 'crm' | 'loyalty';
  orders: Order[];
  customers: CustomerPublicProfile[];
  loyaltyTransactions: LoyaltyTransaction[];
}

const ORDER_STATUSES: OrderStatus[] = [
  'pending',
  'awaiting_payment',
  'payment_review',
  'confirmed',
  'processing',
  'packing',
  'ready_for_shipment',
  'shipped',
  'out_for_delivery',
  'delivered',
  'completed',
  'cancelled',
  'return_requested',
  'returned',
  'refunded',
];

export const AdminOrdersAndCustomers: React.FC<Props> = ({
  section,
  orders,
  customers,
  loyaltyTransactions,
}) => {
  const { lang, currency, user, showToast } = useApp();
  const { settings } = useStoreData();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [trackingInput, setTrackingInput] = useState('');

  // Loyalty manual grant
  const [loyaltyUid, setLoyaltyUid] = useState('');
  const [loyaltyPoints, setLoyaltyPoints] = useState(50);
  const [loyaltyReason, setLoyaltyReason] = useState('Promotional appreciation award');

  const customerStats = useMemo(() => {
    const map = new Map<string, { ordersCount: number; totalUSD: number; lastDate: string }>();
    for (const o of orders) {
      if (['cancelled', 'refunded'].includes(o.status)) continue;
      const cur = map.get(o.userId) || { ordersCount: 0, totalUSD: 0, lastDate: o.createdAt };
      cur.ordersCount += 1;
      cur.totalUSD += o.totalUSD;
      if (o.createdAt > cur.lastDate) cur.lastDate = o.createdAt;
      map.set(o.userId, cur);
    }
    return map;
  }, [orders]);

  if (section === 'orders') {
    const filtered = orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          o.orderNumber.toLowerCase().includes(q) ||
          o.customerName.toLowerCase().includes(q) ||
          o.customerEmail.toLowerCase().includes(q)
        );
      }
      return true;
    });

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap justify-between items-center gap-4">
          <h1 className="text-2xl font-display font-semibold">{lang === 'ar' ? 'إدارة الطلبات' : 'Order Management'}</h1>
          <div className="flex flex-wrap gap-2.5">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search order # / customer..."
              className="px-3 py-2 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/20 text-xs"
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/20 text-xs"
            >
              <option value="all">All Statuses</option>
              {ORDER_STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={() =>
                downloadCsv(
                  'zawaki-orders.csv',
                  ['OrderNumber', 'Customer', 'Email', 'Status', 'PaymentStatus', 'TotalUSD', 'CreatedAt'],
                  filtered.map((o) => [o.orderNumber, o.customerName, o.customerEmail, o.status, o.paymentStatus, o.totalUSD, o.createdAt])
                )
              }
              className="px-3 py-2 bg-[#351A0C] text-[#EBD6A4] text-xs inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15">
          <table className="w-full text-xs">
            <thead className="border-b border-[#603512]/15 opacity-70">
              <tr>
                <th className="p-3 text-start">Order #</th>
                <th className="p-3 text-start">Customer</th>
                <th className="p-3 text-start">Status</th>
                <th className="p-3 text-start">Payment</th>
                <th className="p-3 text-end">Total</th>
                <th className="p-3 text-start">Date</th>
                <th className="p-3 text-end">Manage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#603512]/10">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center opacity-60">No orders found.</td>
                </tr>
              ) : (
                filtered.map((o) => (
                  <tr key={o.id} className="hover:bg-[#F6F1E7]/40 dark:hover:bg-[#351A0C]/30">
                    <td className="p-3 font-mono font-semibold">{o.orderNumber}</td>
                    <td className="p-3">
                      <p className="font-medium">{o.customerName}</p>
                      <p className="opacity-60">{o.customerEmail}</p>
                    </td>
                    <td className="p-3">{o.status}</td>
                    <td className="p-3">{o.paymentStatus}</td>
                    <td className="p-3 text-end font-mono tabular-nums">
                      {formatMoney(o.totalUSD, currency, settings.exchangeRates, lang)}
                    </td>
                    <td className="p-3 font-mono">{formatDateLocalized(o.createdAt, lang)}</td>
                    <td className="p-3 text-end">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedOrder(o);
                          setTrackingInput(o.trackingNumber || '');
                        }}
                        className="px-3 py-1 bg-[#603512] text-[#F6F1E7]"
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {selectedOrder && (
          <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
            <div className="bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/25 max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5">
              <div className="flex justify-between items-center border-b border-[#603512]/15 pb-3">
                <div>
                  <h2 className="text-lg font-mono font-semibold">{selectedOrder.orderNumber}</h2>
                  <p className="text-xs opacity-65">{selectedOrder.customerName} · {selectedOrder.customerEmail}</p>
                </div>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 border text-xs"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Invoice</span>
                </button>
              </div>

              <div className="text-xs space-y-1">
                {selectedOrder.items.map((it, i) => (
                  <div key={i} className="flex justify-between py-1 border-b border-[#603512]/10">
                    <span>{it.sku} × {it.quantity}</span>
                    <span className="font-mono tabular-nums">${it.lineTotalUSD.toFixed(2)}</span>
                  </div>
                ))}
                {selectedOrder.paymentReference && (
                  <p className="pt-2 font-mono text-[#603512] dark:text-[#EBD6A4]">
                    Payment Reference: {selectedOrder.paymentReference}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block mb-1">Order Status</label>
                  <select
                    value={selectedOrder.status}
                    onChange={async (e) => {
                      const next = e.target.value as OrderStatus;
                      await updateOrderAdmin(selectedOrder, { status: next, trackingNumber: trackingInput }, user?.email || 'admin');
                      setSelectedOrder({ ...selectedOrder, status: next });
                      showToast('Order status updated', 'success');
                    }}
                    className="w-full p-2 border border-[#603512]/20 bg-transparent"
                  >
                    {ORDER_STATUSES.map((s) => (
                      <option key={s} value={s} className="bg-white dark:bg-[#29221D]">{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block mb-1">Payment Verification</label>
                  <select
                    value={selectedOrder.paymentStatus}
                    onChange={async (e) => {
                      const next = e.target.value as PaymentStatus;
                      await updateOrderAdmin(selectedOrder, { paymentStatus: next, trackingNumber: trackingInput }, user?.email || 'admin');
                      setSelectedOrder({ ...selectedOrder, paymentStatus: next });
                      showToast('Payment status updated & ledger synced', 'success');
                    }}
                    className="w-full p-2 border border-[#603512]/20 bg-transparent"
                  >
                    {(['unpaid', 'pending_review', 'paid', 'rejected', 'refunded'] as PaymentStatus[]).map((ps) => (
                      <option key={ps} value={ps} className="bg-white dark:bg-[#29221D]">{ps}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={trackingInput}
                  onChange={(e) => setTrackingInput(e.target.value)}
                  placeholder="Shipment Tracking Number..."
                  className="flex-1 p-2 border border-[#603512]/20 text-xs font-mono bg-transparent"
                />
                <button
                  type="button"
                  onClick={async () => {
                    await updateOrderAdmin(selectedOrder, { trackingNumber: trackingInput }, user?.email || 'admin');
                    showToast('Tracking number saved', 'success');
                  }}
                  className="px-4 py-2 bg-[#603512] text-[#F6F1E7] text-xs"
                >
                  Save Tracking
                </button>
              </div>

              <div className="space-y-1 text-xs">
                <p className="font-semibold">Timeline</p>
                {selectedOrder.timeline?.map((ev, i) => (
                  <p key={i} className="opacity-70 font-mono">
                    [{ev.timestamp.slice(0, 16)}] {ev.status} — {ev.note}
                  </p>
                ))}
              </div>

              <div className="flex justify-end">
                <button type="button" onClick={() => setSelectedOrder(null)} className="px-4 py-2 border text-xs">
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (section === 'loyalty') {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-display font-semibold">{lang === 'ar' ? 'برنامج الولاء — زواكي' : 'ZAWAKI Loyalty Program'}</h1>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!loyaltyUid) return;
            const target = customers.find((c) => c.uid === loyaltyUid);
            const now = new Date().toISOString();
            const txId = `ltx_${Date.now()}`;
            await saveDocument('loyalty_transactions', txId, {
              id: txId,
              userId: loyaltyUid,
              points: loyaltyPoints,
              type: 'promo',
              reason: loyaltyReason,
              createdAt: now,
            });
            if (target) {
              const nextPts = Math.max(0, (target.loyaltyPoints || 0) + loyaltyPoints);
              const nextTier = nextPts >= 2500 ? 'privilege' : nextPts >= 1000 ? 'gold' : nextPts >= 300 ? 'silver' : 'member';
              await saveDocument('users', target.uid, { ...target, loyaltyPoints: nextPts, loyaltyTier: nextTier, updatedAt: now }, `Adjusted loyalty points for ${target.displayName}`);
            }
            showToast('Loyalty points awarded', 'success');
          }}
          className="p-5 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs"
        >
          <select value={loyaltyUid} onChange={(e) => setLoyaltyUid(e.target.value)} required className="p-2 border border-[#603512]/20 bg-transparent">
            <option value="">Select Customer...</option>
            {customers.map((c) => (
              <option key={c.uid} value={c.uid} className="bg-white dark:bg-[#29221D]">{c.displayName} ({c.loyaltyPoints} pts)</option>
            ))}
          </select>
          <input type="number" value={loyaltyPoints} onChange={(e) => setLoyaltyPoints(Number(e.target.value))} className="p-2 border border-[#603512]/20 bg-transparent font-mono" />
          <input type="text" value={loyaltyReason} onChange={(e) => setLoyaltyReason(e.target.value)} className="p-2 border border-[#603512]/20 bg-transparent" />
          <button type="submit" className="px-4 py-2 bg-[#603512] text-[#F6F1E7] font-medium">Award Points</button>
        </form>

        <div className="bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 divide-y divide-[#603512]/10 text-xs">
          {loyaltyTransactions.map((tx) => (
            <div key={tx.id} className="p-4 flex justify-between">
              <div>
                <p className="font-medium">{tx.reason}</p>
                <p className="opacity-60 font-mono">{tx.userId} · {formatDateLocalized(tx.createdAt, lang)}</p>
              </div>
              <span className="font-mono font-semibold text-[#603512] dark:text-[#EBD6A4]">+{tx.points}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Customers & CRM
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-display font-semibold">
          {section === 'crm' ? 'CRM & Customer Lifetime Value' : 'Customer Directory'}
        </h1>
        <button
          type="button"
          onClick={() =>
            downloadCsv(
              'zawaki-customers.csv',
              ['UID', 'Name', 'Lang', 'Currency', 'Tier', 'Points', 'Orders', 'LifetimeUSD'],
              customers.map((c) => {
                const st = customerStats.get(c.uid) || { ordersCount: 0, totalUSD: 0 };
                return [c.uid, c.displayName, c.preferredLanguage, c.preferredCurrency, c.loyaltyTier, c.loyaltyPoints, st.ordersCount, st.totalUSD];
              })
            )
          }
          className="px-3 py-2 bg-[#351A0C] text-[#EBD6A4] text-xs inline-flex items-center gap-1.5"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export CSV</span>
        </button>
      </div>

      <div className="overflow-x-auto bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15">
        <table className="w-full text-xs">
          <thead className="border-b border-[#603512]/15 opacity-70">
            <tr>
              <th className="p-3 text-start">Patron</th>
              <th className="p-3 text-start">Membership Tier</th>
              <th className="p-3 text-end">Points</th>
              <th className="p-3 text-end">Orders</th>
              <th className="p-3 text-end">Lifetime Value</th>
              <th className="p-3 text-start">Preferences</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#603512]/10">
            {customers.map((c) => {
              const st = customerStats.get(c.uid) || { ordersCount: 0, totalUSD: 0 };
              return (
                <tr key={c.uid}>
                  <td className="p-3 font-medium">{c.displayName}</td>
                  <td className="p-3 capitalize">{c.loyaltyTier}</td>
                  <td className="p-3 text-end font-mono tabular-nums">{c.loyaltyPoints}</td>
                  <td className="p-3 text-end font-mono tabular-nums">{st.ordersCount}</td>
                  <td className="p-3 text-end font-mono tabular-nums">{formatMoney(st.totalUSD, currency, settings.exchangeRates, lang)}</td>
                  <td className="p-3 font-mono">{c.preferredLanguage.toUpperCase()} / {c.preferredCurrency}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
