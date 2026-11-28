import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';

const firebaseConfigPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
const firebaseConfig = fs.existsSync(firebaseConfigPath)
  ? JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf-8'))
  : { projectId: '', apiKey: '', firestoreDatabaseId: '(default)' };

const SIGNING_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

const aiClient = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

interface VerifiedUser {
  uid: string;
  email: string;
  emailVerified: boolean;
}

async function verifyFirebaseIdToken(idToken: string): Promise<VerifiedUser | null> {
  if (!idToken || !firebaseConfig.apiKey) return null;
  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseConfig.apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!resp.ok) return null;
    const data = await resp.json();
    const user = data?.users?.[0];
    if (!user?.localId) return null;
    return {
      uid: String(user.localId),
      email: String(user.email || ''),
      emailVerified: Boolean(user.emailVerified),
    };
  } catch {
    return null;
  }
}

function decodeFirestoreValue(val: unknown): unknown {
  if (!val || typeof val !== 'object') return null;
  const v = val as Record<string, unknown>;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return Number(v.doubleValue);
  if ('booleanValue' in v) return Boolean(v.booleanValue);
  if ('nullValue' in v) return null;
  if ('timestampValue' in v) return v.timestampValue;
  if ('arrayValue' in v) {
    const arr = (v.arrayValue as { values?: unknown[] })?.values || [];
    return arr.map(decodeFirestoreValue);
  }
  if ('mapValue' in v) {
    const fields = (v.mapValue as { fields?: Record<string, unknown> })?.fields || {};
    const out: Record<string, unknown> = {};
    for (const [k, fv] of Object.entries(fields)) {
      out[k] = decodeFirestoreValue(fv);
    }
    return out;
  }
  return null;
}

async function fetchFirestoreDoc(docPath: string, bearerToken?: string): Promise<Record<string, unknown> | null> {
  const { projectId, firestoreDatabaseId } = firebaseConfig;
  if (!projectId) return null;
  const dbId = firestoreDatabaseId || '(default)';
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/${encodeURIComponent(dbId)}/documents/${docPath}`;
  const headers: Record<string, string> = {};
  if (bearerToken) {
    headers['Authorization'] = `Bearer ${bearerToken}`;
  }
  const resp = await fetch(url, { headers });
  if (!resp.ok) return null;
  const json = await resp.json();
  if (!json?.fields) return null;
  const out: Record<string, unknown> = {};
  for (const [k, fv] of Object.entries(json.fields as Record<string, unknown>)) {
    out[k] = decodeFirestoreValue(fv);
  }
  return out;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      brand: 'ZAWAKI',
      timestamp: new Date().toISOString(),
    });
  });

  // Authoritative server-side checkout calculation & stock verification
  app.post('/api/checkout/calculate', async (req, res) => {
    try {
      const authHeader = req.headers.authorization;
      const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : undefined;

      const body = req.body as {
        items?: { productId: string; variantSku?: string; quantity: number }[];
        couponCode?: string;
        shippingMethodId?: string;
        paymentMethodId?: string;
        currency?: string;
        redeemPoints?: number;
      };

      const items = Array.isArray(body?.items) ? body.items : [];
      if (items.length === 0 || items.length > 50) {
        res.status(400).json({ error: 'Cart must contain between 1 and 50 items.' });
        return;
      }

      const publicSettings = await fetchFirestoreDoc('settings/public', token);
      const exchangeRates: Record<string, number> = {
        YER: 535,
        USD: 1,
        SAR: 3.75,
        AED: 3.6725,
        OMR: 0.3845,
        BHD: 0.376,
        QAR: 3.64,
        KWD: 0.307,
        IDR: 15850,
        ...((publicSettings?.exchangeRates as Record<string, number>) || {}),
      };
      const defaultTaxRate = typeof publicSettings?.taxRate === 'number' ? publicSettings.taxRate : 0.05;

      const ALLOWED_CURRENCIES = ['YER', 'USD', 'SAR', 'AED', 'OMR', 'BHD', 'QAR', 'KWD', 'IDR'];
      const currency = body.currency && ALLOWED_CURRENCIES.includes(body.currency) ? body.currency : 'YER';
      const exchangeRate = exchangeRates[currency] || 1;

      let subtotalUSD = 0;
      let totalWeightGrams = 0;
      const verifiedItems: {
        productId: string;
        sku: string;
        variantSku?: string;
        title: { ar: string; en: string; id: string };
        variantLabel?: { ar: string; en: string; id: string };
        unitPriceUSD: number;
        quantity: number;
        lineTotalUSD: number;
        imageUrl?: string;
      }[] = [];

      for (const reqItem of items) {
        if (!reqItem.productId || !/^[a-zA-Z0-9_-]+$/.test(reqItem.productId)) {
          res.status(400).json({ error: 'Invalid product ID format.' });
          return;
        }
        const qty = Math.floor(Number(reqItem.quantity));
        if (!Number.isFinite(qty) || qty < 1 || qty > 50) {
          res.status(400).json({ error: 'Invalid item quantity.' });
          return;
        }

        const product = await fetchFirestoreDoc(`products/${reqItem.productId}`, token);
        if (!product || product.isPublished !== true) {
          res.status(404).json({ error: `Product unavailable: ${reqItem.productId}` });
          return;
        }

        const stockQty = Number(product.stockQty || 0);
        const reservedQty = Number(product.reservedQty || 0);
        const available = Math.max(0, stockQty - reservedQty);

        let unitPriceUSD = Number(product.priceUSD || 0);
        let sku = String(product.sku || '');
        let weightGrams = Number(product.weightGrams || 50);
        let variantLabel: { ar: string; en: string; id: string } | undefined;

        const variants = Array.isArray(product.variants) ? (product.variants as Record<string, unknown>[]) : [];
        if (reqItem.variantSku) {
          const matchedVariant = variants.find((v) => v.sku === reqItem.variantSku);
          if (!matchedVariant) {
            res.status(400).json({ error: `Variant not found: ${reqItem.variantSku}` });
            return;
          }
          const vStock = Number(matchedVariant.stockQty ?? available);
          if (qty > vStock || qty > available) {
            res.status(409).json({ error: `Insufficient stock for ${sku} (${reqItem.variantSku}).` });
            return;
          }
          unitPriceUSD = Number(matchedVariant.priceUSD ?? unitPriceUSD);
          sku = String(matchedVariant.sku);
          weightGrams = Number(matchedVariant.weightGrams ?? weightGrams);
          variantLabel = matchedVariant.label as { ar: string; en: string; id: string };
        } else if (qty > available) {
          res.status(409).json({ error: `Insufficient stock for ${sku}.` });
          return;
        }

        const translations = product.translations as Record<string, { name?: string }>;
        const lineTotalUSD = Number((unitPriceUSD * qty).toFixed(2));
        subtotalUSD = Number((subtotalUSD + lineTotalUSD).toFixed(2));
        totalWeightGrams += weightGrams * qty;

        const images = Array.isArray(product.images) ? (product.images as string[]) : [];
        verifiedItems.push({
          productId: reqItem.productId,
          sku: String(product.sku || sku),
          variantSku: reqItem.variantSku,
          title: {
            ar: translations?.ar?.name || '',
            en: translations?.en?.name || '',
            id: translations?.id?.name || '',
          },
          variantLabel,
          unitPriceUSD,
          quantity: qty,
          lineTotalUSD,
          imageUrl: images[0],
        });
      }

      // Coupon validation from Firestore
      let discountUSD = 0;
      let freeShippingFromCoupon = false;
      let appliedCoupon = '';
      if (body.couponCode && typeof body.couponCode === 'string') {
        const cleanCode = body.couponCode.trim().toUpperCase();
        if (/^[A-Z0-9_-]{2,32}$/.test(cleanCode)) {
          const campaignDoc = await fetchFirestoreDoc(`campaigns/${cleanCode}`, token);
          if (campaignDoc && campaignDoc.isActive === true) {
            const minOrder = Number(campaignDoc.minOrderUSD || 0);
            const limit = Number(campaignDoc.usageLimit || 999999);
            const used = Number(campaignDoc.usedCount || 0);
            if (subtotalUSD >= minOrder && used < limit) {
              appliedCoupon = cleanCode;
              if (campaignDoc.type === 'percentage') {
                discountUSD = Number(((subtotalUSD * Number(campaignDoc.value || 0)) / 100).toFixed(2));
              } else if (campaignDoc.type === 'fixed') {
                discountUSD = Math.min(subtotalUSD, Number(campaignDoc.value || 0));
              } else if (campaignDoc.type === 'free_shipping') {
                freeShippingFromCoupon = true;
              }
            }
          }
        }
      }

      // Shipping calculation
      let shippingUSD = 18;
      if (body.shippingMethodId && /^[a-zA-Z0-9_-]+$/.test(body.shippingMethodId)) {
        const shipDoc = await fetchFirestoreDoc(`shipping_methods/${body.shippingMethodId}`, token);
        if (shipDoc && shipDoc.isActive === true) {
          const base = Number(shipDoc.baseRateUSD || 0);
          const perKg = Number(shipDoc.perKgRateUSD || 0);
          const freeOver = shipDoc.freeOverUSD != null ? Number(shipDoc.freeOverUSD) : null;
          if (freeOver !== null && subtotalUSD >= freeOver) {
            shippingUSD = 0;
          } else {
            shippingUSD = Number((base + (totalWeightGrams / 1000) * perKg).toFixed(2));
          }
        }
      }
      if (freeShippingFromCoupon) shippingUSD = 0;

      // Payment method fee
      let paymentFeeUSD = 0;
      if (body.paymentMethodId && /^[a-zA-Z0-9_-]+$/.test(body.paymentMethodId)) {
        const payDoc = await fetchFirestoreDoc(`payment_methods/${body.paymentMethodId}`, token);
        if (payDoc && payDoc.isActive === true) {
          paymentFeeUSD = Number(payDoc.feeUSD || 0);
        }
      }

      // Server-verified Loyalty Points Redemption (20 points = $1 USD)
      let loyaltyPointsRedeemed = 0;
      let loyaltyDiscountUSD = 0;
      const requestedRedeem = Math.floor(Number(body.redeemPoints || 0));
      if (requestedRedeem >= 20 && token) {
        const verifiedUser = await verifyFirebaseIdToken(token);
        if (verifiedUser?.emailVerified) {
          const userDoc = await fetchFirestoreDoc(`users/${verifiedUser.uid}`, token);
          const availablePoints = Math.floor(Number(userDoc?.loyaltyPoints || 0));
          const maxPointsForOrder = Math.floor(Math.max(0, subtotalUSD - discountUSD) * 20);
          const usable = Math.min(requestedRedeem, availablePoints, maxPointsForOrder);
          const blocksOf20 = Math.floor(usable / 20);
          if (blocksOf20 > 0) {
            loyaltyPointsRedeemed = blocksOf20 * 20;
            loyaltyDiscountUSD = Number((blocksOf20 * 1).toFixed(2));
          }
        }
      }

      const taxableBase = Math.max(0, subtotalUSD - discountUSD - loyaltyDiscountUSD);
      const taxUSD = Number((taxableBase * defaultTaxRate).toFixed(2));
      const totalUSD = Number((taxableBase + shippingUSD + paymentFeeUSD + taxUSD).toFixed(2));

      const digestPayload = JSON.stringify({
        items: verifiedItems.map((i) => ({ p: i.productId, v: i.variantSku || '', q: i.quantity, u: i.unitPriceUSD })),
        subtotalUSD,
        discountUSD,
        loyaltyPointsRedeemed,
        loyaltyDiscountUSD,
        shippingUSD,
        taxUSD,
        totalUSD,
        currency,
      });
      const signature = crypto.createHmac('sha256', SIGNING_SECRET).update(digestPayload).digest('hex');

      res.json({
        items: verifiedItems,
        currency,
        exchangeRate,
        subtotalUSD,
        discountUSD,
        loyaltyPointsRedeemed,
        loyaltyDiscountUSD,
        shippingUSD: Number((shippingUSD + paymentFeeUSD).toFixed(2)),
        taxUSD,
        totalUSD,
        appliedCoupon,
        signature,
      });
    } catch (err) {
      console.error('Checkout calculation error:', err);
      res.status(500).json({ error: 'Unable to calculate order totals on server.' });
    }
  });

  // Server-side AI-Assisted Trilingual Translation (for Admin Translation Center & Product/Journal Editors)
  app.post('/api/ai/translate', async (req, res) => {
    try {
      const authHeader = req.headers.authorization;
      const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : '';
      const verifiedUser = await verifyFirebaseIdToken(token);
      if (!verifiedUser || !verifiedUser.emailVerified) {
        res.status(401).json({ error: 'Verified authentication is required to use AI translation.' });
        return;
      }

      // Check admin authorization
      const isBootstrapAdmin = verifiedUser.email.toLowerCase() === 'skandermahyoub@gmail.com';
      const adminDoc = isBootstrapAdmin ? { uid: verifiedUser.uid } : await fetchFirestoreDoc(`admins/${verifiedUser.uid}`, token);
      if (!adminDoc) {
        res.status(403).json({ error: 'Administrator privileges required for AI-assisted translation.' });
        return;
      }

      if (!aiClient) {
        res.status(503).json({ error: 'Gemini API key is not configured on the server.' });
        return;
      }

      const { sourceLang, targetLangs, text, domainContext } = req.body as {
        sourceLang?: 'ar' | 'en' | 'id';
        targetLangs?: ('ar' | 'en' | 'id')[];
        text?: string;
        domainContext?: string;
      };

      if (!text || typeof text !== 'string' || text.trim().length === 0 || text.length > 8000) {
        res.status(400).json({ error: 'Valid text (1 to 8000 characters) is required.' });
        return;
      }

      const targets = Array.isArray(targetLangs) && targetLangs.length > 0 ? targetLangs : ['ar', 'en', 'id'];
      const properties: Record<string, { type: Type; description: string }> = {};
      for (const lang of targets) {
        if (['ar', 'en', 'id'].includes(lang)) {
          properties[lang] = {
            type: Type.STRING,
            description: `Luxury fragrance translation in ${lang === 'ar' ? 'Arabic' : lang === 'en' ? 'international English' : 'natural Bahasa Indonesia'}`,
          };
        }
      }

      const prompt = `Translate the following ${sourceLang || 'source'} text for ZAWAKI (زواكي), a luxury Indonesian-Yemeni oud, incense, bakhoor, and perfume house belonging to Al Marri Oud Trading.
Context: ${domainContext || 'Storefront & Product Copy'}
Rules:
- Preserve original meaning and exact numbers/weights/volumes/SKUs.
- Do NOT invent product attributes or claims.
- Use refined, dignified luxury tone in Arabic (فصحى أنيقة), polished international English, and natural professional Bahasa Indonesia.
Source text:
"""
${text}
"""`;

      const response = await aiClient.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties,
          },
        },
      });

      const raw = (response.text ?? '{}').trim();
      const parsed = JSON.parse(raw);
      res.json({
        translations: parsed,
        aiSuggested: true,
        status: 'draft',
      });
    } catch (err) {
      console.error('AI translation error:', err);
      res.status(500).json({ error: 'AI translation service encountered an error.' });
    }
  });

  // Multilingual Sitemap with hreflang
  app.get('/sitemap.xml', (req, res) => {
    const baseUrl = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    const paths = ['', '/shop', '/collections', '/about', '/journal', '/contact', '/scent-finder', '/gift-concierge', '/verify', '/b2b'];
    const langs = ['ar', 'en', 'id'];
    const urls = langs.flatMap((lang) =>
      paths.map((p) => {
        const links = langs
          .map((alt) => `    <xhtml:link rel="alternate" hreflang="${alt}" href="${baseUrl}/${alt}${p}" />`)
          .join('\n');
        return `  <url>\n    <loc>${baseUrl}/${lang}${p}</loc>\n${links}\n  </url>`;
      })
    );
    res.type('application/xml').send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>`
    );
  });

  app.get('/robots.txt', (req, res) => {
    const baseUrl = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /admin/\nSitemap: ${baseUrl}/sitemap.xml\n`);
  });

  // Real downloadable Corporate Profile PDF (Valid PDF 1.4 stream)
  app.get('/api/corporate-profile.pdf', (_req, res) => {
    const lines = [
      'ZAWAKI - Al Marri Oud Trading',
      'Official Corporate Profile & Heritage Dossier',
      'Tagline: Fragrant Scents for Pure Souls',
      'Origin: Indonesian Agarwood & Yemeni Fragrance Craftsmanship',
      'Divisions: Natural Oud, Aged Oud Oils, Artisanal Bakhoor, Fine Perfumery',
      'Headquarters: Al Marri Oud Trading International',
      'Website: /ar/about | /en/about | /id/about',
    ];
    const textCommands = lines
      .map((line, i) => `BT /F1 ${i === 0 ? 18 : 11} Tf 54 ${740 - i * 28} Td (${line.replace(/[()\\]/g, '')}) Tj ET`)
      .join('\n');
    const stream = `${textCommands}\n`;
    const objs = [
      '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n',
      '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n',
      '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n',
      `4 0 obj << /Length ${Buffer.byteLength(stream)} >> stream\n${stream}endstream\nendobj\n`,
      '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n',
    ];
    let pdf = '%PDF-1.4\n';
    const offsets: number[] = [];
    for (const o of objs) {
      offsets.push(Buffer.byteLength(pdf));
      pdf += o;
    }
    const xrefPos = Buffer.byteLength(pdf);
    pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
    for (const off of offsets) {
      pdf += `${String(off).padStart(10, '0')} 00000 n \n`;
    }
    pdf += `trailer << /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="ZAWAKI-Corporate-Profile.pdf"');
    res.send(Buffer.from(pdf, 'binary'));
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = 3000;
  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`ZAWAKI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
