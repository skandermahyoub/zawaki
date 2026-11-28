import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { useStoreData } from '../../contexts/StoreDataContext';
import {
  AuditLogRecord,
  CustomerPublicProfile,
  Expense,
  JournalEntry,
  Order,
  Supplier,
} from '../../types';
import { downloadCsv, formatDateLocalized, formatMoney } from '../../utils/formatting';

interface AdminOverviewProps {
  orders: Order[];
  customers: CustomerPublicProfile[];
  suppliers: Supplier[];
  journalEntries: JournalEntry[];
  expenses: Expense[];
  auditLogs: AuditLogRecord[];
  mode: 'dashboard' | 'analytics';
}

export const AdminOverviewAndAnalytics: React.FC<AdminOverviewProps> = ({
  orders,
  customers,
  suppliers,
  journalEntries,
  expenses,
  auditLogs,
  mode,
}) => {
  const { lang, currency } = useApp();
  const { products, settings } = useStoreData();

  const metrics = useMemo(() => {
    const todayPrefix = new Date().toISOString().slice(0, 10);
    const monthPrefix = new Date().toISOString().slice(0, 7);

    const validOrders = orders.filter((o) => !['cancelled', 'refunded'].includes(o.status));
    const totalSalesUSD = validOrders.reduce((s, o) => s + o.totalUSD, 0);
    const todaySalesUSD = validOrders
      .filter((o) => o.createdAt.startsWith(todayPrefix))
      .reduce((s, o) => s + o.totalUSD, 0);
    const monthlySalesUSD = validOrders
      .filter((o) => o.createdAt.startsWith(monthPrefix))
      .reduce((s, o) => s + o.totalUSD, 0);

    const pendingOrders = orders.filter((o) =>
      ['pending', 'awaiting_payment', 'payment_review', 'processing'].includes(o.status)
    ).length;
    const completedOrders = orders.filter((o) => ['delivered', 'completed'].includes(o.status)).length;
    const lowStockProducts = products.filter((p) => p.stockQty - p.reservedQty <= 10);
    const inventoryCostValueUSD = products.reduce(
      (s, p) => s + p.costPriceUSD * Math.max(0, p.stockQty),
      0
    );
    const supplierBalancesUSD = suppliers.reduce((s, sup) => s + (sup.balanceUSD || 0), 0);

    // Posted accounting revenue vs expenses (distinct from operational sales)
    const postedEntries = journalEntries.filter((j) => j.status === 'posted');
    let accountingRevenueUSD = 0;
    for (const je of postedEntries) {
      for (const ln of je.lines) {
        if (ln.accountCode.startsWith('4')) {
          accountingRevenueUSD += ln.creditUSD - ln.debitUSD;
        }
      }
    }
    const approvedExpensesUSD = expenses
      .filter((e) => e.approvalStatus === 'approved')
      .reduce((s, e) => s + e.amountUSD, 0);

    const aovUSD = validOrders.length > 0 ? totalSalesUSD / validOrders.length : 0;

    return {
      totalSalesUSD,
      todaySalesUSD,
      monthlySalesUSD,
      totalOrders: orders.length,
      pendingOrders,
      completedOrders,
      totalCustomers: customers.length,
      productCount: products.length,
      lowStockCount: lowStockProducts.length,
      lowStockProducts,
      inventoryCostValueUSD,
      supplierBalancesUSD,
      accountingRevenueUSD,
      approvedExpensesUSD,
      aovUSD,
    };
  }, [orders, products, customers, suppliers, journalEntries, expenses]);

  // Real chart series aggregated by order status & daily revenue
  const salesByDay = useMemo(() => {
    const map = new Map<string, { day: string; salesUSD: number; orders: number }>();
    for (const ord of orders) {
      if (['cancelled', 'refunded'].includes(ord.status)) continue;
      const day = ord.createdAt.slice(0, 10);
      const cur = map.get(day) || { day, salesUSD: 0, orders: 0 };
      cur.salesUSD = Number((cur.salesUSD + ord.totalUSD).toFixed(2));
      cur.orders += 1;
      map.set(day, cur);
    }
    return Array.from(map.values()).sort((a, b) => a.day.localeCompare(b.day)).slice(-14);
  }, [orders]);

  const exportReport = () => {
    downloadCsv(
      `zawaki-analytics-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Metric', 'Value USD'],
      [
        ['Operational Total Sales', metrics.totalSalesUSD.toFixed(2)],
        ['Today Sales', metrics.todaySalesUSD.toFixed(2)],
        ['Monthly Sales', metrics.monthlySalesUSD.toFixed(2)],
        ['Posted Accounting Revenue', metrics.accountingRevenueUSD.toFixed(2)],
        ['Approved Expenses', metrics.approvedExpensesUSD.toFixed(2)],
        ['Inventory Cost Valuation', metrics.inventoryCostValueUSD.toFixed(2)],
        ['Supplier Balances', metrics.supplierBalancesUSD.toFixed(2)],
        ['Total Orders', metrics.totalOrders],
        ['Total Customers', metrics.totalCustomers],
      ]
    );
  };

  const kpis = [
    { label: lang === 'ar' ? 'إجمالي المبيعات (تشغيلي)' : 'Operational Sales', value: formatMoney(metrics.totalSalesUSD, currency, settings.exchangeRates, lang) },
    { label: lang === 'ar' ? 'مبيعات اليوم' : "Today's Sales", value: formatMoney(metrics.todaySalesUSD, currency, settings.exchangeRates, lang) },
    { label: lang === 'ar' ? 'مبيعات الشهر' : 'Monthly Sales', value: formatMoney(metrics.monthlySalesUSD, currency, settings.exchangeRates, lang) },
    { label: lang === 'ar' ? 'الإيراد المحاسبي المرحّل' : 'Posted Ledger Revenue', value: formatMoney(metrics.accountingRevenueUSD, currency, settings.exchangeRates, lang) },
    { label: lang === 'ar' ? 'الطلبات (قيد الانتظار / مكتمل)' : 'Orders (Pending / Done)', value: `${metrics.totalOrders} (${metrics.pendingOrders} / ${metrics.completedOrders})` },
    { label: lang === 'ar' ? 'العملاء المسجلون' : 'Registered Customers', value: String(metrics.totalCustomers) },
    { label: lang === 'ar' ? 'قيمة المخزون بالتكلفة' : 'Inventory Valuation', value: formatMoney(metrics.inventoryCostValueUSD, currency, settings.exchangeRates, lang) },
    { label: lang === 'ar' ? 'أرصدة الموردين' : 'Supplier Payables', value: formatMoney(metrics.supplierBalancesUSD, currency, settings.exchangeRates, lang) },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-semibold text-[#351A0C] dark:text-[#EBD6A4]">
            {mode === 'analytics'
              ? lang === 'ar'
                ? 'التحليلات وذكاء الأعمال'
                : 'Analytics & Business Intelligence'
              : lang === 'ar'
                ? 'لوحة التحكم التنفيذية'
                : 'Executive Dashboard'}
          </h1>
          <p className="text-xs opacity-65">
            {lang === 'ar'
              ? 'جميع الأرقام مستخرجة مباشرة من سجلات Firestore الفعلية.'
              : 'All metrics are computed live from persisted Firestore operational and accounting records.'}
          </p>
        </div>
        <button
          type="button"
          onClick={exportReport}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#351A0C] text-[#EBD6A4] text-xs font-medium hover:bg-[#603512]"
        >
          <Download className="w-3.5 h-3.5" />
          <span>{lang === 'ar' ? 'تصدير التقرير CSV' : 'Export CSV Report'}</span>
        </button>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="p-5 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/12 dark:border-[#EBD6A4]/15 space-y-1.5"
          >
            <p className="text-xs opacity-65">{kpi.label}</p>
            <p className="text-xl font-mono font-semibold tabular-nums text-[#351A0C] dark:text-[#EBD6A4]">
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      {/* Sales Chart + Low Stock */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 p-6 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/12 dark:border-[#EBD6A4]/15 space-y-4">
          <h2 className="text-base font-semibold">
            {lang === 'ar' ? 'الأداء اليومي للمبيعات (USD)' : 'Daily Sales Performance (USD)'}
          </h2>
          {salesByDay.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-xs opacity-60">
              {lang === 'ar'
                ? 'لا توجد طلبات مسجلة بعد لعرض الرسم البياني.'
                : 'No completed or active orders recorded yet.'}
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={salesByDay}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="salesUSD" fill="#603512" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 p-6 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/12 dark:border-[#EBD6A4]/15 space-y-4">
          <h2 className="text-base font-semibold">
            {lang === 'ar' ? `تنبيهات انخفاض المخزون (${metrics.lowStockCount})` : `Low Stock Alerts (${metrics.lowStockCount})`}
          </h2>
          {metrics.lowStockProducts.length === 0 ? (
            <p className="text-xs opacity-65">
              {lang === 'ar' ? 'جميع المنتجات بمستويات مخزون آمنة.' : 'All catalog items have healthy available stock.'}
            </p>
          ) : (
            <div className="divide-y divide-[#603512]/10 text-xs">
              {metrics.lowStockProducts.map((p) => (
                <div key={p.id} className="py-2.5 flex justify-between">
                  <span className="font-mono">{p.sku}</span>
                  <span className="font-mono font-semibold text-amber-700 dark:text-amber-400">
                    {p.stockQty - p.reservedQty} left
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Orders & Audit Trail */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/12 dark:border-[#EBD6A4]/15 space-y-4">
          <h2 className="text-base font-semibold">{lang === 'ar' ? 'أحدث الطلبات' : 'Recent Orders'}</h2>
          {orders.length === 0 ? (
            <p className="text-xs opacity-60">{lang === 'ar' ? 'لا توجد طلبات حتى الآن.' : 'No orders placed yet.'}</p>
          ) : (
            <div className="divide-y divide-[#603512]/10 text-xs">
              {orders.slice(0, 6).map((o) => (
                <div key={o.id} className="py-2.5 flex justify-between items-center">
                  <div>
                    <p className="font-mono font-semibold">{o.orderNumber}</p>
                    <p className="opacity-65">{o.customerName}</p>
                  </div>
                  <div className="text-end">
                    <p className="font-mono font-semibold">
                      {formatMoney(o.totalUSD, currency, settings.exchangeRates, lang)}
                    </p>
                    <p className="opacity-65">{o.status}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-6 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/12 dark:border-[#EBD6A4]/15 space-y-4">
          <h2 className="text-base font-semibold">{lang === 'ar' ? 'سجل التدقيق الأخير' : 'Recent Audit Trail'}</h2>
          {auditLogs.length === 0 ? (
            <p className="text-xs opacity-60">{lang === 'ar' ? 'لا توجد سجلات تدقيق بعد.' : 'No audit events logged yet.'}</p>
          ) : (
            <div className="divide-y divide-[#603512]/10 text-xs">
              {auditLogs.slice(0, 6).map((log) => (
                <div key={log.id} className="py-2.5 flex justify-between gap-4">
                  <div className="min-w-0">
                    <p className="font-medium truncate">{log.summary}</p>
                    <p className="opacity-60">{log.actorEmail}</p>
                  </div>
                  <span className="font-mono opacity-60 shrink-0">{formatDateLocalized(log.createdAt, lang)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
