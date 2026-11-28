import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Copy, Eye, Plus, Trash2, CheckCircle2 } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { useStoreData } from '../../contexts/StoreDataContext';
import { removeDocument, saveDocument } from '../../services/firestoreService';
import { Announcement, HomepageModule, HomepageModuleType, HomepageSlide } from '../../types';
import { DynamicHomepageRenderer } from '../storefront/DynamicHomepageRenderer';

interface BuilderProps {
  allModules: HomepageModule[];
  allSlides: HomepageSlide[];
  allAnnouncements: Announcement[];
}

const MODULE_TYPES: HomepageModuleType[] = [
  'hero_slider',
  'text_marquee',
  'discover_zawaki',
  'category_grid',
  'luxury_selection',
  'best_sellers',
  'new_arrivals',
  'featured_offers',
  'collections_gallery',
  'fragrance_story',
  'brand_heritage',
  'why_zawaki',
  'testimonials',
  'customer_reviews',
  'gifts_occasions',
  'journal_preview',
  'newsletter',
  'promo_banner',
  'recently_viewed',
  'rich_text',
];

export const AdminHomepageBuilder: React.FC<BuilderProps> = ({
  allModules,
  allSlides,
  allAnnouncements,
}) => {
  const { lang, showToast } = useApp();
  const { modules: storeModules, slides: storeSlides, announcements: storeAnnouncements } = useStoreData();

  const modules = (allModules.length > 0 ? allModules : storeModules).slice().sort((a, b) => a.sortOrder - b.sortOrder);
  const slides = (allSlides.length > 0 ? allSlides : storeSlides).slice().sort((a, b) => a.sortOrder - b.sortOrder);
  const announcements = allAnnouncements.length > 0 ? allAnnouncements : storeAnnouncements;

  const [tab, setTab] = useState<'modules' | 'slides' | 'marquee'>('modules');
  const [editingModule, setEditingModule] = useState<HomepageModule | null>(null);
  const [editingSlide, setEditingSlide] = useState<HomepageSlide | null>(null);
  const [editingAnn, setEditingAnn] = useState<Announcement | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  const handleReorder = async (index: number, delta: -1 | 1) => {
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= modules.length) return;
    const a = modules[index];
    const b = modules[targetIdx];
    const now = new Date().toISOString();
    await saveDocument('homepage_modules', a.id, { ...a, sortOrder: b.sortOrder, updatedAt: now }, `Reordered module ${a.id}`);
    await saveDocument('homepage_modules', b.id, { ...b, sortOrder: a.sortOrder, updatedAt: now });
  };

  const handleToggleEnabled = async (mod: HomepageModule) => {
    await saveDocument(
      'homepage_modules',
      mod.id,
      { ...mod, enabled: !mod.enabled, updatedAt: new Date().toISOString() },
      `${mod.enabled ? 'Disabled' : 'Enabled'} homepage module ${mod.id}`
    );
  };

  const handlePublishModule = async (mod: HomepageModule) => {
    await saveDocument(
      'homepage_modules',
      mod.id,
      { ...mod, status: mod.status === 'published' ? 'draft' : 'published', updatedAt: new Date().toISOString() },
      `Changed module ${mod.id} publication state`
    );
    showToast('Module status updated', 'success');
  };

  const handleDuplicate = async (mod: HomepageModule) => {
    const now = new Date().toISOString();
    const id = `mod_${Date.now()}`;
    await saveDocument(
      'homepage_modules',
      id,
      { ...mod, id, sortOrder: modules.length + 1, status: 'draft', createdAt: now, updatedAt: now },
      `Duplicated homepage module ${mod.id}`
    );
    showToast('Module duplicated as draft', 'success');
  };

  const handleCreateNewModule = async () => {
    const now = new Date().toISOString();
    const id = `mod_${Date.now()}`;
    const blank: HomepageModule = {
      id,
      type: 'rich_text',
      sortOrder: modules.length + 1,
      enabled: true,
      status: 'draft',
      translations: {
        ar: { title: 'قسم جديد', subtitle: '', description: '' },
        en: { title: 'New Section', subtitle: '', description: '' },
        id: { title: 'Bagian Baru', subtitle: '', description: '' },
      },
      config: { limit: 6, layout: 'grid' },
      style: { backgroundTone: 'ivory', textTone: 'dark', spacing: 'normal' },
      createdAt: now,
      updatedAt: now,
    };
    setEditingModule(blank);
  };

  const saveModuleForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingModule) return;
    await saveDocument(
      'homepage_modules',
      editingModule.id,
      { ...editingModule, updatedAt: new Date().toISOString() },
      `Saved homepage module ${editingModule.id}`
    );
    setEditingModule(null);
    showToast('Module saved', 'success');
  };

  const saveSlideForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSlide) return;
    await saveDocument(
      'homepage_slides',
      editingSlide.id,
      { ...editingSlide, updatedAt: new Date().toISOString() },
      `Saved hero slide ${editingSlide.id}`
    );
    setEditingSlide(null);
    showToast('Slide saved', 'success');
  };

  const saveAnnForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAnn) return;
    await saveDocument(
      'announcements',
      editingAnn.id,
      { ...editingAnn, updatedAt: new Date().toISOString() },
      `Saved marquee announcement ${editingAnn.id}`
    );
    setEditingAnn(null);
    showToast('Announcement saved', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-semibold text-[#351A0C] dark:text-[#EBD6A4]">
            {lang === 'ar' ? 'منشئ الصفحة الرئيسية' : 'Visual Homepage Builder'}
          </h1>
          <p className="text-xs opacity-65">
            {lang === 'ar'
              ? 'إدارة وتخصيص وإعادة ترتيب كافة أقسام الرئيسية والسلايدر والشريط المتحرك.'
              : 'Configure, reorder, preview, and publish database-driven homepage modules, slides, and marquee tickers.'}
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#603512]/30 text-xs font-medium hover:bg-[#603512] hover:text-[#F6F1E7]"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'معاينة حية' : 'Live Preview'}</span>
          </button>
          {tab === 'modules' && (
            <button
              type="button"
              onClick={handleCreateNewModule}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#603512] text-[#F6F1E7] text-xs font-medium"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'إضافة قسم' : 'Add Module'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="flex gap-2 border-b border-[#603512]/15 pb-3">
        {(
          [
            { id: 'modules', label: lang === 'ar' ? `الأقسام (${modules.length})` : `Page Modules (${modules.length})` },
            { id: 'slides', label: lang === 'ar' ? `السلايدر السينمائي (${slides.length})` : `Hero Slides (${slides.length})` },
            { id: 'marquee', label: lang === 'ar' ? `الشريط المتحرك (${announcements.length})` : `Marquee Ticker (${announcements.length})` },
          ] as const
        ).map((tItem) => (
          <button
            key={tItem.id}
            type="button"
            onClick={() => setTab(tItem.id)}
            className={`px-4 py-2 text-xs font-medium ${tab === tItem.id ? 'bg-[#351A0C] text-[#EBD6A4]' : 'hover:bg-[#603512]/10'}`}
          >
            {tItem.label}
          </button>
        ))}
      </div>

      {tab === 'modules' && (
        <div className="space-y-3">
          {modules.map((mod, idx) => (
            <div
              key={mod.id}
              className="p-4 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 flex flex-wrap items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-mono text-[#603512] dark:text-[#EBD6A4]">#{mod.sortOrder}</span>
                  <span className="font-mono opacity-60">{mod.type}</span>
                  <span>·</span>
                  <span>{mod.status}</span>
                  <span>·</span>
                  <span>{mod.enabled ? 'Enabled' : 'Disabled'}</span>
                </div>
                <h3 className="font-semibold text-sm">{mod.translations[lang]?.title || mod.translations.en.title}</h3>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleReorder(idx, -1)}
                  disabled={idx === 0}
                  aria-label="Move up"
                  className="p-2 border border-[#603512]/20 disabled:opacity-30"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleReorder(idx, 1)}
                  disabled={idx === modules.length - 1}
                  aria-label="Move down"
                  className="p-2 border border-[#603512]/20 disabled:opacity-30"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleEnabled(mod)}
                  className="px-3 py-1.5 border border-[#603512]/25 text-xs"
                >
                  {mod.enabled ? 'Disable' : 'Enable'}
                </button>
                <button
                  type="button"
                  onClick={() => handlePublishModule(mod)}
                  className="px-3 py-1.5 border border-[#603512]/25 text-xs inline-flex items-center gap-1"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{mod.status === 'published' ? 'Unpublish' : 'Publish'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEditingModule(mod)}
                  className="px-3 py-1.5 bg-[#603512] text-[#F6F1E7] text-xs"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDuplicate(mod)}
                  aria-label="Duplicate"
                  className="p-2 border border-[#603512]/20"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => removeDocument('homepage_modules', mod.id, `Deleted module ${mod.id}`)}
                  aria-label="Delete"
                  className="p-2 border border-red-300 text-red-700"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'slides' && (
        <div className="space-y-4">
          <button
            type="button"
            onClick={() =>
              setEditingSlide({
                id: `slide_${Date.now()}`,
                sortOrder: slides.length + 1,
                enabled: true,
                mediaType: 'image',
                desktopImage: '/src/assets/images/hero_oud_sanctuary_1795831258749.jpg',
                durationMs: 7000,
                translations: {
                  ar: { title: 'شريحة جديدة', subtitle: '', primaryCta: 'تسوق الآن' },
                  en: { title: 'New Slide', subtitle: '', primaryCta: 'Shop Now' },
                  id: { title: 'Slide Baru', subtitle: '', primaryCta: 'Belanja' },
                },
                primaryCtaLink: '/shop',
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              })
            }
            className="px-4 py-2 bg-[#603512] text-[#F6F1E7] text-xs font-medium inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Slide</span>
          </button>

          {slides.map((s) => (
            <div key={s.id} className="p-4 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 flex items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <img src={s.desktopImage} alt="" className="w-24 h-14 object-cover" />
                <div>
                  <p className="text-sm font-semibold">{s.translations[lang]?.title || s.translations.en.title}</p>
                  <p className="text-xs font-mono opacity-65">Duration: {s.durationMs}ms · Order #{s.sortOrder}</p>
                </div>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => setEditingSlide(s)} className="px-3 py-1.5 bg-[#603512] text-[#F6F1E7] text-xs">
                  Edit
                </button>
                <button type="button" onClick={() => removeDocument('homepage_slides', s.id)} className="p-2 border border-red-300 text-red-700">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'marquee' && (
        <div className="space-y-4">
          <button
            type="button"
            onClick={() =>
              setEditingAnn({
                id: `ann_${Date.now()}`,
                category: 'brand_news',
                translations: { ar: 'إعلان جديد', en: 'New Announcement', id: 'Pengumuman Baru' },
                speedSeconds: 36,
                direction: 'left',
                pauseOnHover: true,
                priority: announcements.length + 1,
                enabled: true,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              })
            }
            className="px-4 py-2 bg-[#603512] text-[#F6F1E7] text-xs font-medium inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Marquee Item</span>
          </button>

          {announcements.map((a) => (
            <div key={a.id} className="p-4 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-mono opacity-60">{a.category} · Priority {a.priority}</p>
                <p className="text-sm font-medium">{a.translations[lang] || a.translations.en}</p>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => setEditingAnn(a)} className="px-3 py-1.5 bg-[#603512] text-[#F6F1E7] text-xs">
                  Edit
                </button>
                <button type="button" onClick={() => removeDocument('announcements', a.id)} className="p-2 border border-red-300 text-red-700">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Module Edit Modal */}
      {editingModule && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={saveModuleForm}
            className="bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/25 max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4"
          >
            <h2 className="text-lg font-display font-semibold">Edit Homepage Module</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs mb-1">Type</label>
                <select
                  value={editingModule.type}
                  onChange={(e) => setEditingModule({ ...editingModule, type: e.target.value as HomepageModuleType })}
                  className="w-full p-2 border border-[#603512]/20 text-xs bg-transparent"
                >
                  {MODULE_TYPES.map((mt) => (
                    <option key={mt} value={mt} className="bg-white dark:bg-[#29221D]">{mt}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs mb-1">Background Tone</label>
                <select
                  value={editingModule.style.backgroundTone}
                  onChange={(e) =>
                    setEditingModule({
                      ...editingModule,
                      style: { ...editingModule.style, backgroundTone: e.target.value as HomepageModule['style']['backgroundTone'] },
                    })
                  }
                  className="w-full p-2 border border-[#603512]/20 text-xs bg-transparent"
                >
                  <option value="ivory">Warm Ivory</option>
                  <option value="white">White</option>
                  <option value="deep_oud">Deep Oud</option>
                  <option value="oud_brown">Oud Brown</option>
                  <option value="charcoal">Charcoal</option>
                </select>
              </div>
              <div>
                <label className="block text-xs mb-1">Items Limit</label>
                <input
                  type="number"
                  value={editingModule.config.limit || 6}
                  onChange={(e) =>
                    setEditingModule({
                      ...editingModule,
                      config: { ...editingModule.config, limit: Number(e.target.value) },
                    })
                  }
                  className="w-full p-2 border border-[#603512]/20 text-xs bg-transparent"
                />
              </div>
            </div>

            {(['ar', 'en', 'id'] as const).map((lc) => (
              <div key={lc} className="p-3 border border-[#603512]/15 space-y-2">
                <p className="text-xs font-mono font-semibold uppercase">{lc}</p>
                <input
                  type="text"
                  required
                  value={editingModule.translations[lc]?.title || ''}
                  onChange={(e) =>
                    setEditingModule({
                      ...editingModule,
                      translations: {
                        ...editingModule.translations,
                        [lc]: { ...editingModule.translations[lc], title: e.target.value },
                      },
                    })
                  }
                  placeholder={`Title (${lc})`}
                  className="w-full p-2 border border-[#603512]/20 text-xs bg-transparent"
                />
                <input
                  type="text"
                  value={editingModule.translations[lc]?.subtitle || ''}
                  onChange={(e) =>
                    setEditingModule({
                      ...editingModule,
                      translations: {
                        ...editingModule.translations,
                        [lc]: { ...editingModule.translations[lc], subtitle: e.target.value },
                      },
                    })
                  }
                  placeholder={`Subtitle (${lc})`}
                  className="w-full p-2 border border-[#603512]/20 text-xs bg-transparent"
                />
              </div>
            ))}

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingModule(null)} className="px-4 py-2 border text-xs">
                Cancel
              </button>
              <button type="submit" className="px-5 py-2 bg-[#603512] text-[#F6F1E7] text-xs font-medium">
                Save Module
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Slide Edit Modal */}
      {editingSlide && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={saveSlideForm}
            className="bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/25 max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4"
          >
            <h2 className="text-lg font-display font-semibold">Edit Hero Slide</h2>
            <input
              type="text"
              required
              value={editingSlide.desktopImage}
              onChange={(e) => setEditingSlide({ ...editingSlide, desktopImage: e.target.value })}
              placeholder="Desktop Image Path or URL"
              className="w-full p-2 border border-[#603512]/20 text-xs bg-transparent"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                value={editingSlide.durationMs}
                onChange={(e) => setEditingSlide({ ...editingSlide, durationMs: Number(e.target.value) })}
                placeholder="Duration ms"
                className="p-2 border border-[#603512]/20 text-xs bg-transparent"
              />
              <input
                type="text"
                value={editingSlide.primaryCtaLink}
                onChange={(e) => setEditingSlide({ ...editingSlide, primaryCtaLink: e.target.value })}
                placeholder="Primary CTA Link (/shop)"
                className="p-2 border border-[#603512]/20 text-xs bg-transparent"
              />
            </div>
            {(['ar', 'en', 'id'] as const).map((lc) => (
              <div key={lc} className="p-3 border border-[#603512]/15 space-y-2">
                <p className="text-xs font-mono font-semibold uppercase">{lc}</p>
                <input
                  type="text"
                  required
                  value={editingSlide.translations[lc].title}
                  onChange={(e) =>
                    setEditingSlide({
                      ...editingSlide,
                      translations: {
                        ...editingSlide.translations,
                        [lc]: { ...editingSlide.translations[lc], title: e.target.value },
                      },
                    })
                  }
                  placeholder={`Title (${lc})`}
                  className="w-full p-2 border border-[#603512]/20 text-xs bg-transparent"
                />
                <input
                  type="text"
                  value={editingSlide.translations[lc].subtitle}
                  onChange={(e) =>
                    setEditingSlide({
                      ...editingSlide,
                      translations: {
                        ...editingSlide.translations,
                        [lc]: { ...editingSlide.translations[lc], subtitle: e.target.value },
                      },
                    })
                  }
                  placeholder={`Subtitle (${lc})`}
                  className="w-full p-2 border border-[#603512]/20 text-xs bg-transparent"
                />
              </div>
            ))}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditingSlide(null)} className="px-4 py-2 border text-xs">Cancel</button>
              <button type="submit" className="px-5 py-2 bg-[#603512] text-[#F6F1E7] text-xs font-medium">Save Slide</button>
            </div>
          </form>
        </div>
      )}

      {/* Marquee Edit Modal */}
      {editingAnn && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={saveAnnForm}
            className="bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/25 max-w-lg w-full p-6 space-y-4"
          >
            <h2 className="text-lg font-display font-semibold">Edit Marquee Announcement</h2>
            {(['ar', 'en', 'id'] as const).map((lc) => (
              <input
                key={lc}
                type="text"
                required
                value={editingAnn.translations[lc]}
                onChange={(e) =>
                  setEditingAnn({
                    ...editingAnn,
                    translations: { ...editingAnn.translations, [lc]: e.target.value },
                  })
                }
                placeholder={`Text (${lc})`}
                className="w-full p-2 border border-[#603512]/20 text-xs bg-transparent"
              />
            ))}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditingAnn(null)} className="px-4 py-2 border text-xs">Cancel</button>
              <button type="submit" className="px-5 py-2 bg-[#603512] text-[#F6F1E7] text-xs font-medium">Save</button>
            </div>
          </form>
        </div>
      )}

      {/* Live Draft Preview Modal */}
      {previewOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex flex-col">
          <div className="bg-[#351A0C] text-[#EBD6A4] px-6 py-3 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider">Homepage Builder — Live Preview</span>
            <button
              type="button"
              onClick={() => setPreviewOpen(false)}
              className="px-4 py-1.5 bg-[#EBD6A4] text-[#351A0C] text-xs font-semibold"
            >
              Close Preview
            </button>
          </div>
          <div className="flex-1 overflow-y-auto bg-[#F6F1E7] dark:bg-[#1E1612]">
            <DynamicHomepageRenderer modulesOverride={modules} />
          </div>
        </div>
      )}
    </div>
  );
};
