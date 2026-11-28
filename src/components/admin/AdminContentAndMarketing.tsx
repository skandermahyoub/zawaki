import React, { useState } from 'react';
import { Download, Plus, Sparkles } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { pickLocalized } from '../../localization/translations';
import { saveDocument } from '../../services/firestoreService';
import { Article, Campaign, CmsPage, Review, SupportTicket, TranslationEntry } from '../../types';

interface Props {
  section: 'translations' | 'journal' | 'content_pages' | 'campaigns' | 'testimonials' | 'support';
  translations: TranslationEntry[];
  articles: Article[];
  pages: CmsPage[];
  campaigns: Campaign[];
  reviews: Review[];
  tickets: SupportTicket[];
}

export const AdminContentAndMarketing: React.FC<Props> = ({
  section,
  translations,
  articles,
  pages,
  campaigns,
  reviews,
  tickets,
}) => {
  const { lang, user, showToast } = useApp();

  const [trKey, setTrKey] = useState('');
  const [trAr, setTrAr] = useState('');
  const [trEn, setTrEn] = useState('');
  const [trId, setTrId] = useState('');
  const [aiBusy, setAiBusy] = useState(false);

  const [artTitleAr, setArtTitleAr] = useState('');
  const [artTitleEn, setArtTitleEn] = useState('');
  const [artTitleId, setArtTitleId] = useState('');
  const [artCat, setArtCat] = useState('Oud Origins');

  const [campCode, setCampCode] = useState('');
  const [campVal, setCampVal] = useState(10);

  const runAiTranslate = async (sourceText: string, onResult: (tr: Record<string, string>) => void) => {
    if (!user || !sourceText.trim()) return;
    setAiBusy(true);
    try {
      const token = await user.getIdToken();
      const resp = await fetch('/api/ai/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          sourceLang: trAr ? 'ar' : 'en',
          targetLangs: ['ar', 'en', 'id'],
          text: sourceText,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        showToast(data.error || 'AI translation failed', 'error');
        return;
      }
      onResult(data.translations || {});
      showToast('AI draft suggestions ready for human review.', 'success');
    } finally {
      setAiBusy(false);
    }
  };

  if (section === 'translations') {
    const missingCount = translations.filter((t) => !t.values?.ar || !t.values?.en || !t.values?.id).length;

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap justify-between items-center gap-4">
          <div>
            <h1 className="text-2xl font-display font-semibold">Translation Management Center (AR / EN / ID)</h1>
            <p className="text-xs opacity-65">
              Total Entries: {translations.length} · Missing Translations: {missingCount}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              const blob = new Blob([JSON.stringify(translations, null, 2)], { type: 'application/json' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = 'zawaki-translations.json';
              a.click();
              URL.revokeObjectURL(url);
            }}
            className="px-3 py-2 bg-[#351A0C] text-[#EBD6A4] text-xs inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const docId = `tr_${Date.now()}`;
            await saveDocument('translations', docId, {
              id: docId,
              namespace: 'storefront.custom',
              key: trKey,
              values: { ar: trAr, en: trEn, id: trId },
              status: 'published',
              updatedBy: user?.email || 'admin',
              updatedAt: new Date().toISOString(),
            });
            setTrKey('');
            setTrAr('');
            setTrEn('');
            setTrId('');
            showToast('Translation saved', 'success');
          }}
          className="p-5 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 space-y-3 text-xs"
        >
          <div className="flex justify-between items-center">
            <span className="font-semibold">Add / Draft Translation Key</span>
            <button
              type="button"
              disabled={aiBusy}
              onClick={() =>
                runAiTranslate(trAr || trEn || trId, (res) => {
                  if (res.ar) setTrAr(res.ar);
                  if (res.en) setTrEn(res.en);
                  if (res.id) setTrId(res.id);
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#351A0C] text-[#EBD6A4]"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{aiBusy ? 'Translating...' : 'AI-Assisted Draft'}</span>
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input type="text" required value={trKey} onChange={(e) => setTrKey(e.target.value)} placeholder="Key (e.g. hero_badge)" className="p-2 border border-[#603512]/20 bg-transparent font-mono" />
            <input type="text" value={trAr} onChange={(e) => setTrAr(e.target.value)} placeholder="Arabic (العربية)" className="p-2 border border-[#603512]/20 bg-transparent" />
            <input type="text" value={trEn} onChange={(e) => setTrEn(e.target.value)} placeholder="English" className="p-2 border border-[#603512]/20 bg-transparent" />
            <input type="text" value={trId} onChange={(e) => setTrId(e.target.value)} placeholder="Bahasa Indonesia" className="p-2 border border-[#603512]/20 bg-transparent" />
          </div>
          <button type="submit" className="px-4 py-2 bg-[#603512] text-[#F6F1E7] font-medium">Publish Translation</button>
        </form>

        <div className="bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 divide-y divide-[#603512]/10 text-xs">
          {translations.map((entry) => (
            <div key={entry.id} className="p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
              <span className="font-mono font-semibold">{entry.namespace}.{entry.key}</span>
              <span>{entry.values?.ar}</span>
              <span>{entry.values?.en}</span>
              <span>{entry.values?.id}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (section === 'journal') {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-display font-semibold">ZAWAKI Journal Publishing</h1>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const id = `art_${Date.now()}`;
            const now = new Date().toISOString();
            await saveDocument('articles', id, {
              id,
              slug: `article-${Date.now()}`,
              category: artCat,
              featuredImage: '/src/assets/images/product_bakhoor_incense_1795831260806.jpg',
              authorName: user?.displayName || 'ZAWAKI Editorial',
              tags: [artCat],
              status: 'published',
              isFeatured: true,
              publishedAt: now,
              translations: {
                ar: { title: artTitleAr || artTitleEn, excerpt: artTitleAr || artTitleEn, body: artTitleAr || artTitleEn },
                en: { title: artTitleEn || artTitleAr, excerpt: artTitleEn || artTitleAr, body: artTitleEn || artTitleAr },
                id: { title: artTitleId || artTitleEn, excerpt: artTitleId || artTitleEn, body: artTitleId || artTitleEn },
              },
              createdAt: now,
              updatedAt: now,
            });
            setArtTitleAr('');
            setArtTitleEn('');
            setArtTitleId('');
            showToast('Article published', 'success');
          }}
          className="p-5 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 grid grid-cols-1 sm:grid-cols-5 gap-3 text-xs"
        >
          <input type="text" required value={artTitleAr} onChange={(e) => setArtTitleAr(e.target.value)} placeholder="Title (AR)" className="p-2 border border-[#603512]/20 bg-transparent" />
          <input type="text" required value={artTitleEn} onChange={(e) => setArtTitleEn(e.target.value)} placeholder="Title (EN)" className="p-2 border border-[#603512]/20 bg-transparent" />
          <input type="text" required value={artTitleId} onChange={(e) => setArtTitleId(e.target.value)} placeholder="Title (ID)" className="p-2 border border-[#603512]/20 bg-transparent" />
          <input type="text" value={artCat} onChange={(e) => setArtCat(e.target.value)} placeholder="Category" className="p-2 border border-[#603512]/20 bg-transparent" />
          <button type="submit" className="px-4 py-2 bg-[#603512] text-[#F6F1E7] font-medium inline-flex items-center justify-center gap-1"><Plus className="w-3.5 h-3.5" /> Publish</button>
        </form>
        <div className="bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 divide-y divide-[#603512]/10 text-xs">
          {articles.map((a) => (
            <div key={a.id} className="p-4 flex justify-between">
              <div>
                <p className="font-semibold text-sm">{pickLocalized(a.translations, lang).title}</p>
                <p className="opacity-65">{a.category} · {a.status}</p>
              </div>
              <span className="font-mono">{a.authorName}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (section === 'campaigns') {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-display font-semibold">Marketing Campaigns & Coupons</h1>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const code = campCode.trim().toUpperCase();
            if (!code) return;
            const now = new Date().toISOString();
            await saveDocument('campaigns', code, {
              id: code,
              code,
              type: 'percentage',
              value: campVal,
              minOrderUSD: 50,
              usageLimit: 200,
              usedCount: 0,
              translations: {
                ar: { title: `حملة ${code}`, description: `خصم ${campVal}%` },
                en: { title: `Campaign ${code}`, description: `${campVal}% privilege` },
                id: { title: `Promo ${code}`, description: `Diskon ${campVal}%` },
              },
              startsAt: now,
              endsAt: '2027-12-31T23:59:59Z',
              isActive: true,
              createdAt: now,
              updatedAt: now,
            });
            setCampCode('');
            showToast('Coupon campaign created', 'success');
          }}
          className="p-5 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs"
        >
          <input type="text" required value={campCode} onChange={(e) => setCampCode(e.target.value)} placeholder="Coupon Code (e.g. RAMADAN20)" className="p-2 border border-[#603512]/20 bg-transparent font-mono uppercase" />
          <input type="number" min={1} max={80} value={campVal} onChange={(e) => setCampVal(Number(e.target.value))} placeholder="Discount %" className="p-2 border border-[#603512]/20 bg-transparent font-mono" />
          <button type="submit" className="px-4 py-2 bg-[#603512] text-[#F6F1E7] font-medium">Create Coupon</button>
        </form>
        <div className="bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 divide-y divide-[#603512]/10 text-xs">
          {campaigns.map((c) => (
            <div key={c.id} className="p-4 flex justify-between items-center">
              <div>
                <p className="font-mono font-semibold text-sm">{c.code}</p>
                <p className="opacity-70">{pickLocalized(c.translations, lang).description} · Used: {c.usedCount}/{c.usageLimit}</p>
              </div>
              <button
                type="button"
                onClick={() => saveDocument('campaigns', c.id, { ...c, isActive: !c.isActive })}
                className="px-3 py-1 border"
              >
                {c.isActive ? 'Active' : 'Paused'}
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (section === 'testimonials') {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-display font-semibold">Reviews & Testimonials Moderation</h1>
        <div className="bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 divide-y divide-[#603512]/10 text-xs">
          {reviews.map((r) => (
            <div key={r.id} className="p-4 flex flex-wrap justify-between items-center gap-4">
              <div className="max-w-xl space-y-1">
                <p className="font-semibold">{r.authorName} · {r.rating}/5 · [{r.status}]</p>
                <p className="opacity-80">{r.comment}</p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => saveDocument('reviews', r.id, { ...r, status: 'approved', updatedAt: new Date().toISOString() }, `Approved review ${r.id}`)}
                  className="px-3 py-1 bg-[#603512] text-[#F6F1E7]"
                >
                  Approve
                </button>
                <button
                  type="button"
                  onClick={() => saveDocument('reviews', r.id, { ...r, status: 'rejected', updatedAt: new Date().toISOString() }, `Rejected review ${r.id}`)}
                  className="px-3 py-1 border border-red-300 text-red-700"
                >
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (section === 'support') {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-display font-semibold">Customer Support Desk</h1>
        <div className="bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 divide-y divide-[#603512]/10 text-xs">
          {tickets.length === 0 ? (
            <p className="p-8 text-center opacity-60">No support tickets yet.</p>
          ) : (
            tickets.map((tkt) => (
              <div key={tkt.id} className="p-4 flex flex-wrap justify-between items-center gap-4">
                <div className="space-y-1">
                  <p className="font-mono font-semibold">{tkt.ticketNumber} · {tkt.customerName} ({tkt.customerEmail})</p>
                  <p className="font-semibold text-sm">{tkt.subject}</p>
                  <p className="opacity-75">{tkt.message}</p>
                </div>
                <select
                  value={tkt.status}
                  onChange={(e) => saveDocument('support_tickets', tkt.id, { ...tkt, status: e.target.value, updatedAt: new Date().toISOString() })}
                  className="p-2 border border-[#603512]/20 bg-transparent"
                >
                  <option value="open">Open</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                  <option value="closed">Closed</option>
                </select>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  // Content Pages
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-display font-semibold">Institutional & Legal Content Pages</h1>
      <div className="bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 divide-y divide-[#603512]/10 text-xs">
        {pages.map((p) => (
          <div key={p.id} className="p-4 flex justify-between items-center">
            <div>
              <p className="font-semibold text-sm">{pickLocalized(p.translations, lang).title}</p>
              <p className="font-mono opacity-60">/{p.slug} · {p.status}</p>
            </div>
            <button
              type="button"
              onClick={() => saveDocument('pages', p.id, { ...p, status: p.status === 'published' ? 'draft' : 'published', updatedAt: new Date().toISOString() })}
              className="px-3 py-1 border"
            >
              {p.status === 'published' ? 'Unpublish' : 'Publish'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
