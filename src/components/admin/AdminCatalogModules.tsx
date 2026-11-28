import React, { useState } from 'react';
import { Plus, Sparkles, Trash2 } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { useStoreData } from '../../contexts/StoreDataContext';
import { pickLocalized, t } from '../../localization/translations';
import { removeDocument, saveDocument } from '../../services/firestoreService';
import { Category, Collection, Product } from '../../types';
import { formatMoney } from '../../utils/formatting';

interface AdminCatalogProps {
  section: 'products' | 'categories' | 'collections';
  allProducts: Product[];
  allCategories: Category[];
  allCollections: Collection[];
}

export const AdminCatalogModules: React.FC<AdminCatalogProps> = ({
  section,
  allProducts,
  allCategories,
  allCollections,
}) => {
  const { lang, currency, user, showToast } = useApp();
  const { settings } = useStoreData();
  const [search, setSearch] = useState('');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [editingCollection, setEditingCollection] = useState<Collection | null>(null);
  const [aiTranslating, setAiTranslating] = useState(false);

  const handleAiTranslateProduct = async () => {
    if (!editingProduct || !user) return;
    const sourceText = `${editingProduct.translations.ar.name || editingProduct.translations.en.name}\n---\n${
      editingProduct.translations.ar.shortDescription || editingProduct.translations.en.shortDescription
    }`;
    setAiTranslating(true);
    try {
      const token = await user.getIdToken();
      const resp = await fetch('/api/ai/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          sourceLang: editingProduct.translations.ar.name ? 'ar' : 'en',
          targetLangs: ['ar', 'en', 'id'],
          text: sourceText,
          domainContext: 'Luxury Oud & Fragrance Product Name and Short Description separated by ---',
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        showToast(data.error || 'AI translation failed', 'error');
        return;
      }
      const tr = data.translations || {};
      const next = { ...editingProduct, translations: { ...editingProduct.translations } };
      for (const lc of ['ar', 'en', 'id'] as const) {
        if (tr[lc]) {
          const [n, sd] = String(tr[lc]).split('---').map((s) => s.trim());
          next.translations[lc] = {
            ...next.translations[lc],
            name: n || next.translations[lc].name,
            shortDescription: sd || next.translations[lc].shortDescription,
          };
        }
      }
      setEditingProduct(next);
      showToast('AI draft translations populated — please review before saving.', 'success');
    } finally {
      setAiTranslating(false);
    }
  };

  if (section === 'categories') {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-display font-semibold">{lang === 'ar' ? 'إدارة التصنيفات' : 'Categories'}</h1>
          <button
            type="button"
            onClick={() =>
              setEditingCategory({
                id: `cat_${Date.now()}`,
                slug: 'new-category',
                sortOrder: allCategories.length + 1,
                isActive: true,
                translations: {
                  ar: { name: '', description: '' },
                  en: { name: '', description: '' },
                  id: { name: '', description: '' },
                },
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              })
            }
            className="px-4 py-2 bg-[#603512] text-[#F6F1E7] text-xs font-medium inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t(lang, 'create')}</span>
          </button>
        </div>

        <div className="bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 divide-y divide-[#603512]/10">
          {allCategories.map((c) => (
            <div key={c.id} className="p-4 flex items-center justify-between gap-4 text-sm">
              <div>
                <p className="font-semibold">{pickLocalized(c.translations, lang).name}</p>
                <p className="text-xs font-mono opacity-60">{c.slug} · Order #{c.sortOrder}</p>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => setEditingCategory(c)} className="px-3 py-1.5 bg-[#603512] text-[#F6F1E7] text-xs">
                  {t(lang, 'edit')}
                </button>
                <button type="button" onClick={() => removeDocument('categories', c.id, `Deleted category ${c.id}`)} className="p-2 border border-red-300 text-red-700">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {editingCategory && (
          <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await saveDocument('categories', editingCategory.id, { ...editingCategory, updatedAt: new Date().toISOString() }, `Saved category ${editingCategory.id}`);
                setEditingCategory(null);
                showToast('Category saved', 'success');
              }}
              className="bg-[#FFFFFF] dark:bg-[#29221D] max-w-lg w-full p-6 space-y-3 border border-[#603512]/25"
            >
              <h2 className="text-lg font-display font-semibold">Category Editor</h2>
              <input
                type="text"
                required
                value={editingCategory.slug}
                onChange={(e) => setEditingCategory({ ...editingCategory, slug: e.target.value })}
                placeholder="Slug"
                className="w-full p-2 border border-[#603512]/20 text-xs bg-transparent font-mono"
              />
              {(['ar', 'en', 'id'] as const).map((lc) => (
                <input
                  key={lc}
                  type="text"
                  required
                  value={editingCategory.translations[lc].name}
                  onChange={(e) =>
                    setEditingCategory({
                      ...editingCategory,
                      translations: {
                        ...editingCategory.translations,
                        [lc]: { ...editingCategory.translations[lc], name: e.target.value },
                      },
                    })
                  }
                  placeholder={`Name (${lc})`}
                  className="w-full p-2 border border-[#603512]/20 text-xs bg-transparent"
                />
              ))}
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setEditingCategory(null)} className="px-4 py-2 border text-xs">{t(lang, 'cancel')}</button>
                <button type="submit" className="px-5 py-2 bg-[#603512] text-[#F6F1E7] text-xs">{t(lang, 'save')}</button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  if (section === 'collections') {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-display font-semibold">{lang === 'ar' ? 'إدارة المجموعات' : 'Collections'}</h1>
          <button
            type="button"
            onClick={() =>
              setEditingCollection({
                id: `col_${Date.now()}`,
                slug: 'new-collection',
                isFeatured: true,
                isActive: true,
                sortOrder: allCollections.length + 1,
                translations: {
                  ar: { name: '', subtitle: '', description: '' },
                  en: { name: '', subtitle: '', description: '' },
                  id: { name: '', subtitle: '', description: '' },
                },
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              })
            }
            className="px-4 py-2 bg-[#603512] text-[#F6F1E7] text-xs font-medium inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t(lang, 'create')}</span>
          </button>
        </div>

        <div className="bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 divide-y divide-[#603512]/10">
          {allCollections.map((c) => (
            <div key={c.id} className="p-4 flex items-center justify-between gap-4 text-sm">
              <div>
                <p className="font-semibold">{pickLocalized(c.translations, lang).name}</p>
                <p className="text-xs font-mono opacity-60">{c.slug}</p>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => setEditingCollection(c)} className="px-3 py-1.5 bg-[#603512] text-[#F6F1E7] text-xs">
                  {t(lang, 'edit')}
                </button>
                <button type="button" onClick={() => removeDocument('collections', c.id, `Deleted collection ${c.id}`)} className="p-2 border border-red-300 text-red-700">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {editingCollection && (
          <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await saveDocument('collections', editingCollection.id, { ...editingCollection, updatedAt: new Date().toISOString() }, `Saved collection ${editingCollection.id}`);
                setEditingCollection(null);
                showToast('Collection saved', 'success');
              }}
              className="bg-[#FFFFFF] dark:bg-[#29221D] max-w-lg w-full p-6 space-y-3 border border-[#603512]/25"
            >
              <h2 className="text-lg font-display font-semibold">Collection Editor</h2>
              <input
                type="text"
                required
                value={editingCollection.slug}
                onChange={(e) => setEditingCollection({ ...editingCollection, slug: e.target.value })}
                placeholder="Slug"
                className="w-full p-2 border border-[#603512]/20 text-xs bg-transparent font-mono"
              />
              {(['ar', 'en', 'id'] as const).map((lc) => (
                <input
                  key={lc}
                  type="text"
                  required
                  value={editingCollection.translations[lc].name}
                  onChange={(e) =>
                    setEditingCollection({
                      ...editingCollection,
                      translations: {
                        ...editingCollection.translations,
                        [lc]: { ...editingCollection.translations[lc], name: e.target.value },
                      },
                    })
                  }
                  placeholder={`Name (${lc})`}
                  className="w-full p-2 border border-[#603512]/20 text-xs bg-transparent"
                />
              ))}
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setEditingCollection(null)} className="px-4 py-2 border text-xs">{t(lang, 'cancel')}</button>
                <button type="submit" className="px-5 py-2 bg-[#603512] text-[#F6F1E7] text-xs">{t(lang, 'save')}</button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  // Products CRUD
  const filteredProducts = allProducts.filter((p) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return p.sku.toLowerCase().includes(q) || p.translations.ar.name.toLowerCase().includes(q) || p.translations.en.name.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-4">
        <h1 className="text-2xl font-display font-semibold">{lang === 'ar' ? 'إدارة المنتجات' : 'Product Catalog'}</h1>
        <div className="flex gap-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter SKU / Name..."
            className="px-3 py-2 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/20 text-xs"
          />
          <button
            type="button"
            onClick={() =>
              setEditingProduct({
                id: `prod_${Date.now()}`,
                sku: `ZWK-${Math.floor(1000 + Math.random() * 9000)}`,
                slug: `product-${Date.now()}`,
                categoryId: allCategories[0]?.id || 'cat_natural_oud',
                collectionIds: [],
                brand: 'ZAWAKI',
                translations: {
                  ar: { name: '', shortDescription: '', fullDescription: '' },
                  en: { name: '', shortDescription: '', fullDescription: '' },
                  id: { name: '', shortDescription: '', fullDescription: '' },
                },
                images: ['/src/assets/images/product_agarwood_chips_1795831259777.jpg'],
                costPriceUSD: 40,
                priceUSD: 95,
                taxRate: 0.05,
                stockQty: 20,
                reservedQty: 0,
                attributes: {},
                variants: [],
                status: 'active',
                isPublished: true,
                isFeatured: false,
                isBestSeller: false,
                isNewArrival: true,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              })
            }
            className="px-4 py-2 bg-[#603512] text-[#F6F1E7] text-xs font-medium inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t(lang, 'create')}</span>
          </button>
        </div>
      </div>

      <div className="overflow-x-auto bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15">
        <table className="w-full text-xs">
          <thead className="border-b border-[#603512]/15 text-start opacity-70">
            <tr>
              <th className="p-3 text-start">SKU</th>
              <th className="p-3 text-start">Product</th>
              <th className="p-3 text-end">Cost</th>
              <th className="p-3 text-end">Price</th>
              <th className="p-3 text-end">Available</th>
              <th className="p-3 text-start">Status</th>
              <th className="p-3 text-end">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#603512]/10">
            {filteredProducts.map((p) => (
              <tr key={p.id} className="hover:bg-[#F6F1E7]/40 dark:hover:bg-[#351A0C]/30">
                <td className="p-3 font-mono">{p.sku}</td>
                <td className="p-3 font-medium">{pickLocalized(p.translations, lang).name}</td>
                <td className="p-3 text-end font-mono tabular-nums">{formatMoney(p.costPriceUSD, currency, settings.exchangeRates, lang)}</td>
                <td className="p-3 text-end font-mono tabular-nums">{formatMoney(p.priceUSD, currency, settings.exchangeRates, lang)}</td>
                <td className="p-3 text-end font-mono tabular-nums">{p.stockQty - p.reservedQty} / {p.stockQty}</td>
                <td className="p-3">{p.isPublished ? 'Published' : 'Draft'}</td>
                <td className="p-3 text-end space-x-2">
                  <button type="button" onClick={() => setEditingProduct(p)} className="px-2.5 py-1 bg-[#603512] text-[#F6F1E7]">
                    {t(lang, 'edit')}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeDocument('products', p.id, `Deleted product ${p.sku}`)}
                    className="px-2.5 py-1 border border-red-300 text-red-700"
                  >
                    {t(lang, 'delete')}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editingProduct && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await saveDocument('products', editingProduct.id, { ...editingProduct, updatedAt: new Date().toISOString() }, `Saved product ${editingProduct.sku}`);
              setEditingProduct(null);
              showToast('Product saved', 'success');
            }}
            className="bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/25 max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-display font-semibold">Product Editor</h2>
              <button
                type="button"
                disabled={aiTranslating}
                onClick={handleAiTranslateProduct}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#351A0C] text-[#EBD6A4] text-xs font-medium"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{aiTranslating ? 'Translating...' : 'AI Draft Translate (AR/EN/ID)'}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block mb-1">SKU</label>
                <input
                  type="text"
                  required
                  value={editingProduct.sku}
                  onChange={(e) => setEditingProduct({ ...editingProduct, sku: e.target.value })}
                  className="w-full p-2 border border-[#603512]/20 bg-transparent font-mono"
                />
              </div>
              <div>
                <label className="block mb-1">Category</label>
                <select
                  value={editingProduct.categoryId}
                  onChange={(e) => setEditingProduct({ ...editingProduct, categoryId: e.target.value })}
                  className="w-full p-2 border border-[#603512]/20 bg-transparent"
                >
                  {allCategories.map((c) => (
                    <option key={c.id} value={c.id} className="bg-white dark:bg-[#29221D]">{pickLocalized(c.translations, lang).name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block mb-1">Price (USD)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={editingProduct.priceUSD}
                  onChange={(e) => setEditingProduct({ ...editingProduct, priceUSD: Number(e.target.value) })}
                  className="w-full p-2 border border-[#603512]/20 bg-transparent font-mono"
                />
              </div>
              <div>
                <label className="block mb-1">Stock Qty</label>
                <input
                  type="number"
                  required
                  value={editingProduct.stockQty}
                  onChange={(e) => setEditingProduct({ ...editingProduct, stockQty: Number(e.target.value) })}
                  className="w-full p-2 border border-[#603512]/20 bg-transparent font-mono"
                />
              </div>
            </div>

            {(['ar', 'en', 'id'] as const).map((lc) => (
              <div key={lc} className="p-3 border border-[#603512]/15 space-y-2 text-xs">
                <p className="font-mono font-semibold uppercase">{lc}</p>
                <input
                  type="text"
                  required
                  value={editingProduct.translations[lc].name}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      translations: {
                        ...editingProduct.translations,
                        [lc]: { ...editingProduct.translations[lc], name: e.target.value },
                      },
                    })
                  }
                  placeholder={`Product Name (${lc})`}
                  className="w-full p-2 border border-[#603512]/20 bg-transparent"
                />
                <input
                  type="text"
                  required
                  value={editingProduct.translations[lc].shortDescription}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      translations: {
                        ...editingProduct.translations,
                        [lc]: { ...editingProduct.translations[lc], shortDescription: e.target.value },
                      },
                    })
                  }
                  placeholder={`Short Description (${lc})`}
                  className="w-full p-2 border border-[#603512]/20 bg-transparent"
                />
              </div>
            ))}

            <div className="flex flex-wrap gap-4 text-xs">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={editingProduct.isPublished}
                  onChange={(e) => setEditingProduct({ ...editingProduct, isPublished: e.target.checked })}
                />
                <span>Published</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={editingProduct.isFeatured}
                  onChange={(e) => setEditingProduct({ ...editingProduct, isFeatured: e.target.checked })}
                />
                <span>Featured</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={editingProduct.isBestSeller}
                  onChange={(e) => setEditingProduct({ ...editingProduct, isBestSeller: e.target.checked })}
                />
                <span>Best Seller</span>
              </label>
            </div>

            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditingProduct(null)} className="px-4 py-2 border text-xs">{t(lang, 'cancel')}</button>
              <button type="submit" className="px-5 py-2 bg-[#603512] text-[#F6F1E7] text-xs font-medium">{t(lang, 'save')}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
