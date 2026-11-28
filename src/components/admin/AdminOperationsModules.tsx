import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { useStoreData } from '../../contexts/StoreDataContext';
import { pickLocalized } from '../../localization/translations';
import { saveDocument } from '../../services/firestoreService';
import { InventoryMovement, PurchaseOrder, ShippingMethod, Supplier, Warehouse } from '../../types';
import { formatDateLocalized, formatMoney } from '../../utils/formatting';

interface Props {
  section: 'inventory' | 'warehouses' | 'suppliers' | 'procurement' | 'shipping';
  warehouses: Warehouse[];
  movements: InventoryMovement[];
  suppliers: Supplier[];
  purchaseOrders: PurchaseOrder[];
  shippingMethods: ShippingMethod[];
}

export const AdminOperationsModules: React.FC<Props> = ({
  section,
  warehouses,
  movements,
  suppliers,
  purchaseOrders,
  shippingMethods,
}) => {
  const { lang, currency, user, showToast } = useApp();
  const { products, settings } = useStoreData();

  const [adjProductId, setAdjProductId] = useState(products[0]?.id || '');
  const [adjWarehouseId, setAdjWarehouseId] = useState(warehouses[0]?.id || 'wh_hadramaut');
  const [adjType, setAdjType] = useState<'in' | 'out' | 'adjustment'>('in');
  const [adjQty, setAdjQty] = useState(10);
  const [adjBatch, setAdjBatch] = useState('');
  const [adjReason, setAdjReason] = useState('Stock receipt / batch verification');

  const [supName, setSupName] = useState('');
  const [supCompany, setSupCompany] = useState('');
  const [supCountry, setSupCountry] = useState('Indonesia');

  const [poSupplierId, setPoSupplierId] = useState(suppliers[0]?.id || '');
  const [poProductId, setPoProductId] = useState(products[0]?.id || '');
  const [poQty, setPoQty] = useState(20);
  const [poUnitCost, setPoUnitCost] = useState(80);

  const [whNameEn, setWhNameEn] = useState('');
  const [whCity, setWhCity] = useState('');
  const [whCountry, setWhCountry] = useState('Yemen');

  const [shipNameEn, setShipNameEn] = useState('');
  const [shipRate, setShipRate] = useState(20);

  if (section === 'inventory') {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-display font-semibold">Inventory & Batch Movement Control</h1>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const product = products.find((p) => p.id === adjProductId);
            if (!product) return;
            const delta = adjType === 'out' ? -Math.abs(adjQty) : Math.abs(adjQty);
            const nextStock = Math.max(0, product.stockQty + delta);
            const now = new Date().toISOString();
            const mvId = `mv_${Date.now()}`;
            await saveDocument('products', product.id, { ...product, stockQty: nextStock, updatedAt: now }, `Stock adjustment ${product.sku} (${delta})`);
            await saveDocument('inventory_movements', mvId, {
              id: mvId,
              productId: product.id,
              sku: product.sku,
              warehouseId: adjWarehouseId,
              type: adjType,
              quantity: delta,
              batchNumber: adjBatch || undefined,
              reason: adjReason,
              createdBy: user?.email || 'admin',
              createdAt: now,
            });
            showToast('Inventory movement recorded', 'success');
          }}
          className="p-5 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 grid grid-cols-1 sm:grid-cols-6 gap-3 text-xs"
        >
          <select value={adjProductId} onChange={(e) => setAdjProductId(e.target.value)} className="p-2 border border-[#603512]/20 bg-transparent sm:col-span-2">
            {products.map((p) => (
              <option key={p.id} value={p.id} className="bg-white dark:bg-[#29221D]">{p.sku} — {pickLocalized(p.translations, lang).name}</option>
            ))}
          </select>
          <select value={adjType} onChange={(e) => setAdjType(e.target.value as 'in' | 'out' | 'adjustment')} className="p-2 border border-[#603512]/20 bg-transparent">
            <option value="in">Stock In (+)</option>
            <option value="out">Stock Out (-)</option>
            <option value="adjustment">Adjustment</option>
          </select>
          <input type="number" min={1} value={adjQty} onChange={(e) => setAdjQty(Number(e.target.value))} className="p-2 border border-[#603512]/20 bg-transparent font-mono" />
          <input type="text" value={adjBatch} onChange={(e) => setAdjBatch(e.target.value)} placeholder="Batch #" className="p-2 border border-[#603512]/20 bg-transparent font-mono" />
          <button type="submit" className="px-4 py-2 bg-[#603512] text-[#F6F1E7] font-medium">Post Movement</button>
        </form>

        <div className="bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="border-b border-[#603512]/15 opacity-70">
              <tr>
                <th className="p-3 text-start">SKU</th>
                <th className="p-3 text-start">Type</th>
                <th className="p-3 text-end">Qty</th>
                <th className="p-3 text-start">Batch</th>
                <th className="p-3 text-start">Reason</th>
                <th className="p-3 text-start">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#603512]/10">
              {movements.map((m) => (
                <tr key={m.id}>
                  <td className="p-3 font-mono">{m.sku}</td>
                  <td className="p-3 uppercase">{m.type}</td>
                  <td className="p-3 text-end font-mono tabular-nums">{m.quantity > 0 ? `+${m.quantity}` : m.quantity}</td>
                  <td className="p-3 font-mono">{m.batchNumber || '—'}</td>
                  <td className="p-3">{m.reason}</td>
                  <td className="p-3 font-mono">{formatDateLocalized(m.createdAt, lang)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (section === 'warehouses') {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-display font-semibold">Warehouses & Vaults</h1>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!whNameEn.trim()) return;
            const id = `wh_${Date.now()}`;
            const now = new Date().toISOString();
            await saveDocument('warehouses', id, {
              id,
              code: `WH-${whCountry.slice(0, 2).toUpperCase()}-${Math.floor(10 + Math.random() * 89)}`,
              name: { ar: whNameEn, en: whNameEn, id: whNameEn },
              country: whCountry,
              city: whCity,
              address: whCity,
              isDefault: false,
              isActive: true,
              createdAt: now,
              updatedAt: now,
            });
            setWhNameEn('');
            setWhCity('');
            showToast('Warehouse added', 'success');
          }}
          className="p-5 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs"
        >
          <input type="text" required value={whNameEn} onChange={(e) => setWhNameEn(e.target.value)} placeholder="Warehouse Name" className="p-2 border border-[#603512]/20 bg-transparent" />
          <input type="text" required value={whCity} onChange={(e) => setWhCity(e.target.value)} placeholder="City" className="p-2 border border-[#603512]/20 bg-transparent" />
          <input type="text" required value={whCountry} onChange={(e) => setWhCountry(e.target.value)} placeholder="Country" className="p-2 border border-[#603512]/20 bg-transparent" />
          <button type="submit" className="px-4 py-2 bg-[#603512] text-[#F6F1E7] font-medium">Add Warehouse</button>
        </form>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {warehouses.map((w) => (
            <div key={w.id} className="p-5 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 space-y-1">
              <p className="text-xs font-mono text-[#603512] dark:text-[#EBD6A4]">{w.code}</p>
              <h3 className="font-semibold">{pickLocalized(w.name, lang)}</h3>
              <p className="text-xs opacity-70">{w.city}, {w.country} — {w.address}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (section === 'suppliers') {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-display font-semibold">Supplier Directory</h1>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const id = `sup_${Date.now()}`;
            const now = new Date().toISOString();
            await saveDocument('suppliers', id, {
              id,
              name: supName,
              company: supCompany,
              country: supCountry,
              contactName: supName,
              email: 'partner@supplier.com',
              phone: '+62 000 000',
              address: supCountry,
              currency: 'USD',
              paymentTerms: 'Net 30',
              balanceUSD: 0,
              status: 'active',
              createdAt: now,
              updatedAt: now,
            });
            setSupName('');
            setSupCompany('');
            showToast('Supplier created', 'success');
          }}
          className="p-5 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs"
        >
          <input type="text" required value={supName} onChange={(e) => setSupName(e.target.value)} placeholder="Contact Name" className="p-2 border border-[#603512]/20 bg-transparent" />
          <input type="text" required value={supCompany} onChange={(e) => setSupCompany(e.target.value)} placeholder="Company" className="p-2 border border-[#603512]/20 bg-transparent" />
          <input type="text" required value={supCountry} onChange={(e) => setSupCountry(e.target.value)} placeholder="Country" className="p-2 border border-[#603512]/20 bg-transparent" />
          <button type="submit" className="px-4 py-2 bg-[#603512] text-[#F6F1E7] font-medium inline-flex items-center justify-center gap-1"><Plus className="w-3.5 h-3.5" /> Add Supplier</button>
        </form>
        <div className="bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 divide-y divide-[#603512]/10 text-xs">
          {suppliers.map((s) => (
            <div key={s.id} className="p-4 flex justify-between items-center">
              <div>
                <p className="font-semibold text-sm">{s.company}</p>
                <p className="opacity-70">{s.name} · {s.country} · {s.paymentTerms}</p>
              </div>
              <span className="font-mono font-semibold tabular-nums">
                Balance: {formatMoney(s.balanceUSD, currency, settings.exchangeRates, lang)}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (section === 'procurement') {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-display font-semibold">Procurement & Purchase Orders</h1>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const prod = products.find((p) => p.id === poProductId);
            if (!prod) return;
            const id = `po_${Date.now()}`;
            const now = new Date().toISOString();
            await saveDocument('purchase_orders', id, {
              id,
              poNumber: `PO-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 899)}`,
              supplierId: poSupplierId,
              warehouseId: warehouses[0]?.id || 'wh_hadramaut',
              items: [{ productId: prod.id, sku: prod.sku, name: prod.translations.en.name, quantity: poQty, unitCostUSD: poUnitCost }],
              totalUSD: poQty * poUnitCost,
              status: 'ordered',
              createdBy: user?.email || 'admin',
              createdAt: now,
              updatedAt: now,
            });
            showToast('Purchase Order created', 'success');
          }}
          className="p-5 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 grid grid-cols-1 sm:grid-cols-5 gap-3 text-xs"
        >
          <select value={poSupplierId} onChange={(e) => setPoSupplierId(e.target.value)} className="p-2 border border-[#603512]/20 bg-transparent">
            {suppliers.map((s) => <option key={s.id} value={s.id} className="bg-white dark:bg-[#29221D]">{s.company}</option>)}
          </select>
          <select value={poProductId} onChange={(e) => setPoProductId(e.target.value)} className="p-2 border border-[#603512]/20 bg-transparent">
            {products.map((p) => <option key={p.id} value={p.id} className="bg-white dark:bg-[#29221D]">{p.sku}</option>)}
          </select>
          <input type="number" min={1} value={poQty} onChange={(e) => setPoQty(Number(e.target.value))} placeholder="Qty" className="p-2 border border-[#603512]/20 bg-transparent font-mono" />
          <input type="number" min={1} value={poUnitCost} onChange={(e) => setPoUnitCost(Number(e.target.value))} placeholder="Unit Cost USD" className="p-2 border border-[#603512]/20 bg-transparent font-mono" />
          <button type="submit" className="px-4 py-2 bg-[#603512] text-[#F6F1E7] font-medium">Issue PO</button>
        </form>

        <div className="bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 divide-y divide-[#603512]/10 text-xs">
          {purchaseOrders.map((po) => (
            <div key={po.id} className="p-4 flex flex-wrap justify-between items-center gap-4">
              <div>
                <p className="font-mono font-semibold text-sm">{po.poNumber}</p>
                <p className="opacity-70">{po.status} · Total: ${po.totalUSD.toFixed(2)}</p>
              </div>
              {po.status !== 'received' && (
                <button
                  type="button"
                  onClick={async () => {
                    const now = new Date().toISOString();
                    for (const it of po.items) {
                      const prod = products.find((p) => p.id === it.productId);
                      if (prod) {
                        await saveDocument('products', prod.id, { ...prod, stockQty: prod.stockQty + it.quantity, updatedAt: now });
                        const mvId = `mv_${Date.now()}_${it.sku}`;
                        await saveDocument('inventory_movements', mvId, {
                          id: mvId,
                          productId: prod.id,
                          sku: prod.sku,
                          warehouseId: po.warehouseId,
                          type: 'in',
                          quantity: it.quantity,
                          reason: `Goods received from ${po.poNumber}`,
                          referenceId: po.id,
                          createdBy: user?.email || 'admin',
                          createdAt: now,
                        });
                      }
                    }
                    await saveDocument('purchase_orders', po.id, { ...po, status: 'received', updatedAt: now }, `Received goods for ${po.poNumber}`);
                    showToast('Goods received into inventory', 'success');
                  }}
                  className="px-3 py-1.5 bg-[#351A0C] text-[#EBD6A4]"
                >
                  Receive Goods
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Shipping
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-display font-semibold">Shipping Zones & Rates</h1>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const id = `ship_${Date.now()}`;
          const now = new Date().toISOString();
          await saveDocument('shipping_methods', id, {
            id,
            translations: {
              ar: { name: shipNameEn, description: 'شحن معتمد', estimatedDays: '3-5 أيام' },
              en: { name: shipNameEn, description: 'Verified carrier', estimatedDays: '3-5 business days' },
              id: { name: shipNameEn, description: 'Kurir resmi', estimatedDays: '3-5 hari kerja' },
            },
            zones: ['International'],
            baseRateUSD: shipRate,
            perKgRateUSD: 4,
            isActive: true,
            createdAt: now,
            updatedAt: now,
          });
          setShipNameEn('');
          showToast('Shipping method added', 'success');
        }}
        className="p-5 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs"
      >
        <input type="text" required value={shipNameEn} onChange={(e) => setShipNameEn(e.target.value)} placeholder="Shipping Method Name" className="p-2 border border-[#603512]/20 bg-transparent" />
        <input type="number" min={0} value={shipRate} onChange={(e) => setShipRate(Number(e.target.value))} placeholder="Base Rate USD" className="p-2 border border-[#603512]/20 bg-transparent font-mono" />
        <button type="submit" className="px-4 py-2 bg-[#603512] text-[#F6F1E7] font-medium">Add Method</button>
      </form>
      <div className="bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 divide-y divide-[#603512]/10 text-xs">
        {shippingMethods.map((sm) => (
          <div key={sm.id} className="p-4 flex justify-between items-center">
            <div>
              <p className="font-semibold text-sm">{pickLocalized(sm.translations, lang).name}</p>
              <p className="opacity-70">{sm.zones.join(', ')}</p>
            </div>
            <span className="font-mono font-semibold">${sm.baseRateUSD} base</span>
          </div>
        ))}
      </div>
    </div>
  );
};
