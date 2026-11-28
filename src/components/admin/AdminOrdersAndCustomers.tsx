import React, { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { useStoreData } from '../../contexts/StoreDataContext';
import { pickLocalized } from '../../localization/translations';
import { saveDocument, updateOrderAdmin } from '../../services/firestoreService';
import { B2BQuote, CustomerPublicProfile, LoyaltyTransaction, Order, OrderStatus, PaymentStatus, YemeniWallet } from '../../types';
import { downloadCsv, formatDateLocalized, formatMoney } from '../../utils/formatting';

interface Props {
  section: 'orders' | 'b2b_quotes' | 'customers' | 'crm' | 'loyalty';
  orders: Order[];
  b2bQuotes: B2BQuote[];
  yemeniWallets: YemeniWallet[];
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
  b2bQuotes,
  yemeniWallets,
  customers,
  loyaltyTransactions,
}) => {
  const { lang, currency, user, showToast } = useApp();
  const { settings } = useStoreData();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [trackingInput, setTrackingInput] = useState('');
  const [proofZoomOpen, setProofZoomOpen] = useState(false);

  // B2B Quote notes editor
  const [quoteResponses, setQuoteResponses] = useState<Record<string, string>>({});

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

  if (section === 'b2b_quotes') {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-display font-semibold">
          {lang === 'ar' ? 'طلبات عروض الجملة والضيافة B2B' : 'B2B Wholesale & Hospitality RFQs'}
        </h1>
        {b2bQuotes.length === 0 ? (
          <div className="p-8 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 text-xs opacity-70">
            No B2B wholesale quote requests submitted yet.
          </div>
        ) : (
          <div className="space-y-4">
            {b2bQuotes.map((q) => {
              const respText = quoteResponses[q.id] ?? q.adminResponse ?? '';
              return (
                <div key={q.id} className="p-5 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 space-y-3 text-xs">
                  <div className="flex flex-wrap justify-between items-start gap-4 border-b border-[#603512]/10 pb-3">
                    <div>
                      <p className="font-mono font-semibold text-sm text-[#351A0C] dark:text-[#EBD6A4]">
                        {q.quoteNumber} · {q.companyName}
                      </p>
                      <p className="opacity-75">
                        {q.contactName} · {q.email} · {q.phone} · {q.country}
                      </p>
                      <p className="font-mono text-[11px] opacity-60 mt-0.5">
                        Tier: {q.tier} · {formatDateLocalized(q.createdAt, lang)}
                      </p>
                    </div>
                    <div className="text-end">
                      <p className="text-base font-mono font-semibold text-[#603512] dark:text-[#EBD6A4]">
                        {formatMoney(q.estimatedTotalUSD, currency, settings.exchangeRates, lang)}
                      </p>
                      <select
                        value={q.status}
                        onChange={async (e) => {
                          const nextStatus = e.target.value as B2BQuote['status'];
                          await saveDocument('b2b_quotes', q.id, { ...q, status: nextStatus, updatedAt: new Date().toISOString() }, `B2B quote ${q.quoteNumber} -> ${nextStatus}`);
                          showToast('B2B quote status updated', 'success');
                        }}
                        className="mt-1 p-1.5 border border-[#603512]/25 bg-transparent"
                      >
                        {(['pending', 'reviewed', 'quoted', 'approved', 'declined'] as B2BQuote['status'][]).map((st) => (
                          <option key={st} value={st} className="bg-white dark:bg-[#29221D]">{st}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="space-y-1">
                    {q.items.map((it, idx) => (
                      <div key={idx} className="flex justify-between opacity-85">
                        <span>{it.sku} — {it.name} × {it.quantity}</span>
                        <span className="font-mono">${(it.discountedUnitPriceUSD * it.quantity).toFixed(2)}</span>
                      </div>
                    ))}
                    {q.notes && <p className="pt-2 italic opacity-75">Notes: {q.notes}</p>}
                  </div>
                  <div className="flex gap-2 pt-2">
                    <input
                      type="text"
                      value={respText}
                      onChange={(e) => setQuoteResponses((prev) => ({ ...prev, [q.id]: e.target.value }))}
                      placeholder="Proforma note / wholesale response..."
                      className="flex-1 p-2 border border-[#603512]/20 bg-transparent"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        await saveDocument('b2b_quotes', q.id, { ...q, adminResponse: respText, updatedAt: new Date().toISOString() }, `Updated response on ${q.quoteNumber}`);
                        showToast('Response saved to B2B quote', 'success');
                      }}
                      className="px-4 py-2 bg-[#603512] text-[#F6F1E7] font-medium"
                    >
                      Save Response
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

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

    const selectedWallet = selectedOrder?.yemeniWalletId
      ? yemeniWallets.find((w) => w.id === selectedOrder.yemeniWalletId)
      : undefined;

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
                          setProofZoomOpen(false);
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

              <div className="text-xs space-y-1.5">
                {selectedOrder.items.map((it, i) => (
                  <div key={i} className="flex justify-between py-1 border-b border-[#603512]/10">
                    <span>{it.sku} × {it.quantity}</span>
                    <span className="font-mono tabular-nums">${it.lineTotalUSD.toFixed(2)}</span>
                  </div>
                ))}
                {selectedWallet && (
                  <p className="pt-2 font-medium text-[#603512] dark:text-[#EBD6A4]">
                    Yemeni Digital Wallet: {pickLocalized(selectedWallet.name, lang)} ({selectedWallet.accountIdentifier})
                  </p>
                )}
                {selectedOrder.paymentReference && (
                  <p className="font-mono text-[#603512] dark:text-[#EBD6A4]">
                    Payment Reference: {selectedOrder.paymentReference}
                  </p>
                )}
                {(selectedOrder.loyaltyPointsRedeemed || 0) > 0 && (
                  <p className="font-mono text-emerald-700 dark:text-emerald-400">
                    Loyalty Redeemed: {selectedOrder.loyaltyPointsRedeemed} pts (-${(selectedOrder.loyaltyDiscountUSD || 0).toFixed(2)})
                  </p>
                )}
                {(selectedOrder.giftRecipientName || selectedOrder.giftSealStyle || selectedOrder.giftMessage) && (
                  <div className="p-3 bg-[#F6F1E7]/50 dark:bg-[#1E1612] border border-[#603512]/15 space-y-1 mt-2">
                    <p className="font-semibold">Gift & Wax Seal Personalization</p>
                    {selectedOrder.giftRecipientName && <p>Recipient: {selectedOrder.giftRecipientName}</p>}
                    {selectedOrder.giftSealStyle && <p>Wax Seal: {selectedOrder.giftSealStyle}</p>}
                    {selectedOrder.giftMessage && <p>Message: "{selectedOrder.giftMessage}"</p>}
                  </div>
                )}
                {selectedOrder.paymentProofUrl && (
                  <div className="pt-2 space-y-1.5">
                    <p className="font-semibold">Transfer Receipt Proof:</p>
                    <button
                      type="button"
                      onClick={() => setProofZoomOpen((z) => !z)}
                      className="block border border-[#603512]/25 p-1 bg-[#F6F1E7]/30"
                    >
                      <img
                        src={selectedOrder.paymentProofUrl}
                        alt="Payment Proof"
                        className={proofZoomOpen ? 'max-h-[70vh] object-contain' : 'max-h-36 object-contain'}
                      />
                    </button>
                  </div>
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
