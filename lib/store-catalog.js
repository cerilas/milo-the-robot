'use strict';

const crypto = require('crypto');
const fs = require('fs');
const fsp = require('fs/promises');
const path = require('path');

function buildDefaultStore(basePriceUsd = 100) {
  return {
    products: [
      {
        id: 'milo-core',
        slug: 'milo-desktop-robot',
        name: 'Milo Masaüstü Yapay Zeka Robotu',
        nameEn: 'Milo Desktop AI Companion Robot',
        subtitle: 'Kutu içi Karekod Erişim Kartı + Örgülü USB-C Kablo dahil',
        subtitleEn: 'Includes QR Access Key Card + Braided USB-C Cable',
        pricingMode: 'usd_dynamic', // 'usd_dynamic' | 'fixed_try'
        priceUsd: Number(basePriceUsd) || 100,
        priceTryOverride: null,
        imageUrl: 'assets/gallery/milo-studio-hero.jpg',
        stockStatus: 'in_stock',
        active: true,
        isPrimary: true,
        sortOrder: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ],
    discounts: [],
    apiKeys: [],
    notificationSettings: {
      emailEnabled: true,
      smsEnabled: true,
      smtpHost: '',
      smtpPort: 587,
      smtpSecure: false,
      smtpUser: '',
      smtpPass: '',
      mailFrom: 'CERİLAS <support@cerilas.com>',
      resendApiKey: '',
      netgsmUsercode: '',
      netgsmPassword: '',
      netgsmHeader: 'CERILAS AS',
      adminNotifyEmail: '',
      adminNotifyPhone: '',
    },
  };
}

function createStoreManager({ dataDir, basePriceUsd, getPool, isPgReady }) {
  const storeFile = path.join(dataDir, 'store.json');

  async function initStoreTables() {
    if (isPgReady() && getPool()) {
      const pool = getPool();
      await pool.query(`
        CREATE TABLE IF NOT EXISTS milo_products (
          id TEXT PRIMARY KEY,
          slug TEXT UNIQUE NOT NULL,
          name TEXT NOT NULL,
          name_en TEXT,
          subtitle TEXT,
          subtitle_en TEXT,
          pricing_mode TEXT NOT NULL DEFAULT 'usd_dynamic',
          price_usd NUMERIC(10, 2) NOT NULL DEFAULT 100,
          price_try_override NUMERIC(12, 2),
          image_url TEXT,
          stock_status TEXT NOT NULL DEFAULT 'in_stock',
          active BOOLEAN NOT NULL DEFAULT TRUE,
          is_primary BOOLEAN NOT NULL DEFAULT FALSE,
          sort_order INTEGER NOT NULL DEFAULT 0,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS milo_discount_codes (
          id TEXT PRIMARY KEY,
          code TEXT UNIQUE NOT NULL,
          type TEXT NOT NULL CHECK (type IN ('percent', 'fixed_try')),
          value NUMERIC(12, 2) NOT NULL,
          min_subtotal_try NUMERIC(12, 2) NOT NULL DEFAULT 0,
          max_uses INTEGER,
          used_count INTEGER NOT NULL DEFAULT 0,
          expires_at TIMESTAMPTZ,
          active BOOLEAN NOT NULL DEFAULT TRUE,
          note TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        ALTER TABLE milo_orders ADD COLUMN IF NOT EXISTS product_id TEXT;
        ALTER TABLE milo_orders ADD COLUMN IF NOT EXISTS product_name TEXT;
        ALTER TABLE milo_orders ADD COLUMN IF NOT EXISTS subtotal_try NUMERIC(12, 2);
        ALTER TABLE milo_orders ADD COLUMN IF NOT EXISTS discount_code TEXT;
        ALTER TABLE milo_orders ADD COLUMN IF NOT EXISTS discount_try NUMERIC(12, 2) DEFAULT 0;
        ALTER TABLE milo_orders ADD COLUMN IF NOT EXISTS tracking_code TEXT;
        ALTER TABLE milo_orders ADD COLUMN IF NOT EXISTS admin_note TEXT;

        CREATE TABLE IF NOT EXISTS milo_api_keys (
          id TEXT PRIMARY KEY,
          label TEXT NOT NULL,
          api_key TEXT NOT NULL,
          note TEXT,
          status TEXT NOT NULL DEFAULT 'ready',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS milo_notification_settings (
          id TEXT PRIMARY KEY,
          settings_json JSONB NOT NULL DEFAULT '{}'::jsonb,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);

      const { rows } = await pool.query('SELECT COUNT(*)::int AS cnt FROM milo_products');
      if ((rows[0]?.cnt || 0) === 0) {
        const def = buildDefaultStore(basePriceUsd).products[0];
        await pool.query(
          `INSERT INTO milo_products (
            id, slug, name, name_en, subtitle, subtitle_en,
            pricing_mode, price_usd, price_try_override, image_url,
            stock_status, active, is_primary, sort_order
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
          ON CONFLICT (id) DO NOTHING`,
          [
            def.id,
            def.slug,
            def.name,
            def.nameEn,
            def.subtitle,
            def.subtitleEn,
            def.pricingMode,
            def.priceUsd,
            def.priceTryOverride,
            def.imageUrl,
            def.stockStatus,
            def.active,
            def.isPrimary,
            def.sortOrder,
          ]
        );
      }
      return;
    }

    await fsp.mkdir(dataDir, { recursive: true });
    if (!fs.existsSync(storeFile)) {
      await writeJsonStore(buildDefaultStore(basePriceUsd));
    }
  }

  async function readJsonStore() {
    try {
      const raw = await fsp.readFile(storeFile, 'utf8');
      const parsed = JSON.parse(raw);
      return {
        products: Array.isArray(parsed.products) && parsed.products.length
          ? parsed.products
          : buildDefaultStore(basePriceUsd).products,
        discounts: Array.isArray(parsed.discounts) ? parsed.discounts : [],
        apiKeys: Array.isArray(parsed.apiKeys) ? parsed.apiKeys : [],
        notificationSettings: parsed.notificationSettings || buildDefaultStore(basePriceUsd).notificationSettings,
      };
    } catch {
      return buildDefaultStore(basePriceUsd);
    }
  }

  async function writeJsonStore(store) {
    await fsp.mkdir(dataDir, { recursive: true });
    const tmp = `${storeFile}.${process.pid}.${Date.now()}.tmp`;
    await fsp.writeFile(tmp, JSON.stringify(store, null, 2), 'utf8');
    await fsp.rename(tmp, storeFile);
  }

  function mapPgProduct(row) {
    return {
      id: row.id,
      slug: row.slug,
      name: row.name,
      nameEn: row.name_en || row.name,
      subtitle: row.subtitle || '',
      subtitleEn: row.subtitle_en || row.subtitle || '',
      pricingMode: row.pricing_mode === 'fixed_try' ? 'fixed_try' : 'usd_dynamic',
      priceUsd: Number(row.price_usd || basePriceUsd),
      priceTryOverride: row.price_try_override !== null ? Number(row.price_try_override) : null,
      imageUrl: row.image_url || 'assets/gallery/milo-studio-hero.jpg',
      stockStatus: row.stock_status || 'in_stock',
      active: Boolean(row.active),
      isPrimary: Boolean(row.is_primary),
      sortOrder: Number(row.sort_order || 0),
      createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : row.created_at,
      updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : row.updated_at,
    };
  }

  function mapPgDiscount(row) {
    return {
      id: row.id,
      code: row.code,
      type: row.type,
      value: Number(row.value),
      minSubtotalTry: Number(row.min_subtotal_try || 0),
      maxUses: row.max_uses !== null ? Number(row.max_uses) : null,
      usedCount: Number(row.used_count || 0),
      expiresAt: row.expires_at ? (row.expires_at instanceof Date ? row.expires_at.toISOString() : row.expires_at) : null,
      active: Boolean(row.active),
      note: row.note || '',
      createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : row.created_at,
      updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : row.updated_at,
    };
  }

  async function listProducts(includeInactive = false) {
    if (isPgReady() && getPool()) {
      const q = includeInactive
        ? 'SELECT * FROM milo_products ORDER BY is_primary DESC, sort_order ASC, created_at ASC'
        : 'SELECT * FROM milo_products WHERE active = TRUE ORDER BY is_primary DESC, sort_order ASC, created_at ASC';
      const { rows } = await getPool().query(q);
      return rows.map(mapPgProduct);
    }
    const store = await readJsonStore();
    return store.products
      .filter((p) => includeInactive || p.active)
      .sort((a, b) => (b.isPrimary ? 1 : 0) - (a.isPrimary ? 1 : 0) || (a.sortOrder || 0) - (b.sortOrder || 0));
  }

  async function getProduct(productId = null) {
    const products = await listProducts(true);
    if (productId) {
      const found = products.find((p) => p.id === productId || p.slug === productId);
      if (found) return found;
    }
    return products.find((p) => p.isPrimary && p.active) || products.find((p) => p.active) || products[0];
  }

  async function createProduct(input) {
    const name = String(input?.name || '').trim();
    if (name.length < 2) throw new Error('Ürün adı en az 2 karakter olmalıdır.');
    const pricingMode = input?.pricingMode === 'fixed_try' ? 'fixed_try' : 'usd_dynamic';
    const priceUsd = Math.max(1, Number(input?.priceUsd) || basePriceUsd);
    const priceTryOverride =
      pricingMode === 'fixed_try' ? Math.max(1, Math.round(Number(input?.priceTryOverride) || 100)) : null;
    const id = 'prod-' + crypto.randomBytes(4).toString('hex');
    const slugBase = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40) || 'product';
    const slug = `${slugBase}-${id.slice(-4)}`;
    const product = {
      id,
      slug,
      name: name.slice(0, 120),
      nameEn: String(input?.nameEn || name).trim().slice(0, 120),
      subtitle: String(input?.subtitle || '').trim().slice(0, 220),
      subtitleEn: String(input?.subtitleEn || input?.subtitle || '').trim().slice(0, 220),
      pricingMode,
      priceUsd,
      priceTryOverride,
      imageUrl: String(input?.imageUrl || 'assets/gallery/milo-studio-hero.jpg').trim().slice(0, 300),
      stockStatus: input?.stockStatus === 'out_of_stock' ? 'out_of_stock' : 'in_stock',
      active: input?.active !== false,
      isPrimary: false,
      sortOrder: Number(input?.sortOrder) || 10,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    if (isPgReady() && getPool()) {
      const { rows } = await getPool().query(
        `INSERT INTO milo_products (
          id, slug, name, name_en, subtitle, subtitle_en, pricing_mode,
          price_usd, price_try_override, image_url, stock_status, active, is_primary, sort_order
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) RETURNING *`,
        [
          product.id,
          product.slug,
          product.name,
          product.nameEn,
          product.subtitle,
          product.subtitleEn,
          product.pricingMode,
          product.priceUsd,
          product.priceTryOverride,
          product.imageUrl,
          product.stockStatus,
          product.active,
          product.isPrimary,
          product.sortOrder,
        ]
      );
      return mapPgProduct(rows[0]);
    }

    const store = await readJsonStore();
    store.products.push(product);
    await writeJsonStore(store);
    return product;
  }

  async function updateProduct(productId, patch) {
    const existing = await getProduct(productId);
    if (!existing || existing.id !== productId) throw new Error('Ürün bulunamadı.');

    const pricingMode =
      patch?.pricingMode === 'fixed_try' || patch?.pricingMode === 'usd_dynamic'
        ? patch.pricingMode
        : existing.pricingMode;
    const next = {
      ...existing,
      name: patch?.name !== undefined ? String(patch.name).trim().slice(0, 120) : existing.name,
      nameEn: patch?.nameEn !== undefined ? String(patch.nameEn).trim().slice(0, 120) : existing.nameEn,
      subtitle: patch?.subtitle !== undefined ? String(patch.subtitle).trim().slice(0, 220) : existing.subtitle,
      subtitleEn: patch?.subtitleEn !== undefined ? String(patch.subtitleEn).trim().slice(0, 220) : existing.subtitleEn,
      pricingMode,
      priceUsd: patch?.priceUsd !== undefined ? Math.max(1, Number(patch.priceUsd) || existing.priceUsd) : existing.priceUsd,
      priceTryOverride:
        pricingMode === 'fixed_try'
          ? Math.max(1, Math.round(Number(patch?.priceTryOverride ?? existing.priceTryOverride) || 100))
          : null,
      imageUrl: patch?.imageUrl !== undefined ? String(patch.imageUrl).trim().slice(0, 300) : existing.imageUrl,
      stockStatus: patch?.stockStatus === 'out_of_stock' ? 'out_of_stock' : (patch?.stockStatus === 'in_stock' ? 'in_stock' : existing.stockStatus),
      active: patch?.active !== undefined ? Boolean(patch.active) : existing.active,
      updatedAt: new Date().toISOString(),
    };

    if (isPgReady() && getPool()) {
      const { rows } = await getPool().query(
        `UPDATE milo_products SET
          name = $2, name_en = $3, subtitle = $4, subtitle_en = $5,
          pricing_mode = $6, price_usd = $7, price_try_override = $8,
          image_url = $9, stock_status = $10, active = $11, updated_at = NOW()
         WHERE id = $1 RETURNING *`,
        [
          next.id,
          next.name,
          next.nameEn,
          next.subtitle,
          next.subtitleEn,
          next.pricingMode,
          next.priceUsd,
          next.priceTryOverride,
          next.imageUrl,
          next.stockStatus,
          next.active,
        ]
      );
      return mapPgProduct(rows[0]);
    }

    const store = await readJsonStore();
    const idx = store.products.findIndex((p) => p.id === productId);
    store.products[idx] = next;
    await writeJsonStore(store);
    return next;
  }

  async function deleteProduct(productId) {
    const existing = await getProduct(productId);
    if (!existing || existing.id !== productId) throw new Error('Ürün bulunamadı.');
    if (existing.isPrimary) throw new Error('Ana Milo ürünü silinemez; pasif yapabilir veya fiyatını düzenleyebilirsiniz.');

    if (isPgReady() && getPool()) {
      await getPool().query('DELETE FROM milo_products WHERE id = $1', [productId]);
      return;
    }
    const store = await readJsonStore();
    store.products = store.products.filter((p) => p.id !== productId);
    await writeJsonStore(store);
  }

  // ---------- Discount Codes ----------

  async function listDiscounts() {
    if (isPgReady() && getPool()) {
      const { rows } = await getPool().query('SELECT * FROM milo_discount_codes ORDER BY created_at DESC');
      return rows.map(mapPgDiscount);
    }
    const store = await readJsonStore();
    return store.discounts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  async function createDiscount(input) {
    const code = String(input?.code || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (code.length < 3 || code.length > 32) {
      throw new Error('İndirim kodu 3-32 karakter (harf/rakam) olmalıdır.');
    }
    const type = input?.type === 'fixed_try' ? 'fixed_try' : 'percent';
    const value = Number(input?.value);
    if (!Number.isFinite(value) || value <= 0) {
      throw new Error('İndirim değeri 0’dan büyük olmalıdır.');
    }
    if (type === 'percent' && value > 95) {
      throw new Error('Yüzde indirimi en fazla %95 olabilir.');
    }

    const existing = (await listDiscounts()).find((d) => d.code === code);
    if (existing) {
      throw new Error(`${code} kodu zaten mevcut.`);
    }

    const discount = {
      id: 'disc-' + crypto.randomBytes(4).toString('hex'),
      code,
      type,
      value: type === 'percent' ? Math.round(value * 100) / 100 : Math.round(value),
      minSubtotalTry: Math.max(0, Math.round(Number(input?.minSubtotalTry) || 0)),
      maxUses: input?.maxUses ? Math.max(1, Math.trunc(Number(input.maxUses))) : null,
      usedCount: 0,
      expiresAt: input?.expiresAt ? new Date(input.expiresAt).toISOString() : null,
      active: input?.active !== false,
      note: String(input?.note || '').trim().slice(0, 160),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    if (isPgReady() && getPool()) {
      const { rows } = await getPool().query(
        `INSERT INTO milo_discount_codes (
          id, code, type, value, min_subtotal_try, max_uses, used_count, expires_at, active, note
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
        [
          discount.id,
          discount.code,
          discount.type,
          discount.value,
          discount.minSubtotalTry,
          discount.maxUses,
          discount.usedCount,
          discount.expiresAt,
          discount.active,
          discount.note,
        ]
      );
      return mapPgDiscount(rows[0]);
    }

    const store = await readJsonStore();
    store.discounts.push(discount);
    await writeJsonStore(store);
    return discount;
  }

  async function updateDiscount(id, patch) {
    const all = await listDiscounts();
    const existing = all.find((d) => d.id === id);
    if (!existing) throw new Error('İndirim kodu bulunamadı.');

    const next = {
      ...existing,
      active: patch?.active !== undefined ? Boolean(patch.active) : existing.active,
      maxUses: patch?.maxUses !== undefined ? (patch.maxUses ? Math.max(1, Math.trunc(Number(patch.maxUses))) : null) : existing.maxUses,
      note: patch?.note !== undefined ? String(patch.note).trim().slice(0, 160) : existing.note,
      updatedAt: new Date().toISOString(),
    };

    if (isPgReady() && getPool()) {
      const { rows } = await getPool().query(
        `UPDATE milo_discount_codes
         SET active = $2, max_uses = $3, note = $4, updated_at = NOW()
         WHERE id = $1 RETURNING *`,
        [id, next.active, next.maxUses, next.note]
      );
      return mapPgDiscount(rows[0]);
    }

    const store = await readJsonStore();
    const idx = store.discounts.findIndex((d) => d.id === id);
    store.discounts[idx] = next;
    await writeJsonStore(store);
    return next;
  }

  async function deleteDiscount(id) {
    if (isPgReady() && getPool()) {
      await getPool().query('DELETE FROM milo_discount_codes WHERE id = $1', [id]);
      return;
    }
    const store = await readJsonStore();
    store.discounts = store.discounts.filter((d) => d.id !== id);
    await writeJsonStore(store);
  }

  async function evaluateDiscount(rawCode, subtotalTry, lang = 'tr') {
    const cleanCode = String(rawCode || '').trim().toUpperCase();
    if (!cleanCode) return null;

    const all = await listDiscounts();
    const match = all.find((d) => d.code === cleanCode);
    if (!match || !match.active) {
      throw new Error(lang === 'en' ? 'Invalid or inactive promo code.' : 'Geçersiz veya aktif olmayan indirim kodu.');
    }
    if (match.expiresAt && new Date(match.expiresAt).getTime() < Date.now()) {
      throw new Error(lang === 'en' ? 'This promo code has expired.' : 'Bu indirim kodunun süresi dolmuş.');
    }
    if (match.maxUses !== null && match.usedCount >= match.maxUses) {
      throw new Error(lang === 'en' ? 'Promo code usage limit reached.' : 'Bu indirim kodunun kullanım limiti dolmuş.');
    }
    if (subtotalTry < match.minSubtotalTry) {
      throw new Error(
        lang === 'en'
          ? `Minimum order ${match.minSubtotalTry} TL required for this code.`
          : `Bu kod için minimum sepet tutarı ${match.minSubtotalTry} TL’dir.`
      );
    }

    let rawDiscount =
      match.type === 'percent' ? Math.round((subtotalTry * match.value) / 100) : Math.round(match.value);
    // Keep at least 1 TL payable for PayTR
    const maxAllowed = Math.max(0, subtotalTry - 1);
    const discountTry = Math.min(rawDiscount, maxAllowed);

    return {
      id: match.id,
      code: match.code,
      type: match.type,
      value: match.value,
      discountTry,
      discountAmountKurus: discountTry * 100,
    };
  }

  async function incrementDiscountUsage(code) {
    if (!code) return;
    if (isPgReady() && getPool()) {
      await getPool().query(
        'UPDATE milo_discount_codes SET used_count = used_count + 1, updated_at = NOW() WHERE code = $1',
        [code]
      );
      return;
    }
    const store = await readJsonStore();
    const item = store.discounts.find((d) => d.code === code);
    if (item) {
      item.usedCount = (item.usedCount || 0) + 1;
      item.updatedAt = new Date().toISOString();
      await writeJsonStore(store);
    }
  }

  function maskKeyValue(raw) {
    const k = String(raw || '').trim();
    if (!k) return '';
    if (k.length <= 10) return '••••••••';
    return `${k.slice(0, 6)}••••${k.slice(-4)}`;
  }

  function mapPgApiKey(row) {
    const apiKey = String(row.api_key || '').trim();
    return {
      id: row.id,
      label: row.label || 'Milo API Anahtarı',
      apiKey,
      apiKeyMasked: maskKeyValue(apiKey),
      note: row.note || '',
      status: ['ready', 'assigned', 'revoked'].includes(row.status) ? row.status : 'ready',
      createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : row.created_at,
      updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : row.updated_at,
    };
  }

  function validateApiKeyInput(rawKey) {
    const k = String(rawKey || '').trim();
    if (!k || k.length < 30 || /\s/.test(k)) {
      throw new Error('Geçerli bir Gemini API anahtarı girin (boşluksuz, en az 30 karakter; iOS uygulaması ile uyumlu).');
    }
    return k;
  }

  async function listApiKeys() {
    if (isPgReady() && getPool()) {
      const { rows } = await getPool().query('SELECT * FROM milo_api_keys ORDER BY created_at DESC');
      return rows.map(mapPgApiKey);
    }
    const store = await readJsonStore();
    return [...(store.apiKeys || [])]
      .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
      .map((item) => ({
        ...item,
        apiKeyMasked: item.apiKeyMasked || maskKeyValue(item.apiKey),
      }));
  }

  async function getApiKey(id) {
    const all = await listApiKeys();
    return all.find((k) => k.id === id) || null;
  }

  async function createApiKey(input) {
    const label = String(input?.label || '').trim();
    if (!label) throw new Error('Anahtar etiketi / başlığı gereklidir.');
    const apiKey = validateApiKeyInput(input?.apiKey);
    const status = ['ready', 'assigned', 'revoked'].includes(input?.status) ? input.status : 'ready';
    const note = String(input?.note || '').trim().slice(0, 1000);
    const now = new Date().toISOString();

    const record = {
      id: `key-${crypto.randomUUID().slice(0, 8)}`,
      label: label.slice(0, 120),
      apiKey,
      apiKeyMasked: maskKeyValue(apiKey),
      note,
      status,
      createdAt: now,
      updatedAt: now,
    };

    if (isPgReady() && getPool()) {
      const { rows } = await getPool().query(
        `INSERT INTO milo_api_keys (id, label, api_key, note, status)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [record.id, record.label, record.apiKey, record.note, record.status]
      );
      return mapPgApiKey(rows[0]);
    }

    const store = await readJsonStore();
    store.apiKeys = Array.isArray(store.apiKeys) ? store.apiKeys : [];
    store.apiKeys.unshift(record);
    await writeJsonStore(store);
    return record;
  }

  async function updateApiKey(id, patch) {
    const existing = await getApiKey(id);
    if (!existing) throw new Error('API anahtarı bulunamadı.');

    const nextKey = patch?.apiKey !== undefined ? validateApiKeyInput(patch.apiKey) : existing.apiKey;
    const nextLabel = patch?.label !== undefined ? String(patch.label).trim().slice(0, 120) : existing.label;
    if (!nextLabel) throw new Error('Anahtar etiketi boş bırakılamaz.');

    const next = {
      ...existing,
      label: nextLabel,
      apiKey: nextKey,
      apiKeyMasked: maskKeyValue(nextKey),
      note: patch?.note !== undefined ? String(patch.note).trim().slice(0, 1000) : existing.note,
      status: ['ready', 'assigned', 'revoked'].includes(patch?.status) ? patch.status : existing.status,
      updatedAt: new Date().toISOString(),
    };

    if (isPgReady() && getPool()) {
      const { rows } = await getPool().query(
        `UPDATE milo_api_keys
         SET label = $2, api_key = $3, note = $4, status = $5, updated_at = NOW()
         WHERE id = $1
         RETURNING *`,
        [id, next.label, next.apiKey, next.note, next.status]
      );
      return mapPgApiKey(rows[0]);
    }

    const store = await readJsonStore();
    store.apiKeys = Array.isArray(store.apiKeys) ? store.apiKeys : [];
    const idx = store.apiKeys.findIndex((k) => k.id === id);
    if (idx >= 0) {
      store.apiKeys[idx] = next;
      await writeJsonStore(store);
    }
    return next;
  }

  async function deleteApiKey(id) {
    if (isPgReady() && getPool()) {
      await getPool().query('DELETE FROM milo_api_keys WHERE id = $1', [id]);
      return;
    }
    const store = await readJsonStore();
    store.apiKeys = (store.apiKeys || []).filter((k) => k.id !== id);
    await writeJsonStore(store);
  }

  async function getNotificationSettings() {
    const def = buildDefaultStore(basePriceUsd).notificationSettings;
    if (isPgReady() && getPool()) {
      const { rows } = await getPool().query(
        'SELECT settings_json FROM milo_notification_settings WHERE id = $1 LIMIT 1',
        ['default']
      );
      return { ...def, ...(rows[0]?.settings_json || {}) };
    }
    const store = await readJsonStore();
    return { ...def, ...(store.notificationSettings || {}) };
  }

  async function saveNotificationSettings(patch) {
    const existing = await getNotificationSettings();
    const keepIfMasked = (val, oldVal) => {
      const s = String(val ?? '').trim();
      if (s === '••••••••' || s === '__KEEP__') return oldVal;
      return s;
    };
    const next = {
      emailEnabled: patch?.emailEnabled !== undefined ? Boolean(patch.emailEnabled) : existing.emailEnabled,
      smsEnabled: patch?.smsEnabled !== undefined ? Boolean(patch.smsEnabled) : existing.smsEnabled,
      smtpHost: patch?.smtpHost !== undefined ? String(patch.smtpHost).trim() : existing.smtpHost,
      smtpPort: patch?.smtpPort !== undefined ? Math.max(1, Math.trunc(Number(patch.smtpPort) || 587)) : existing.smtpPort,
      smtpSecure: patch?.smtpSecure !== undefined ? Boolean(patch.smtpSecure) : existing.smtpSecure,
      smtpUser: patch?.smtpUser !== undefined ? String(patch.smtpUser).trim() : existing.smtpUser,
      smtpPass: patch?.smtpPass !== undefined ? keepIfMasked(patch.smtpPass, existing.smtpPass) : existing.smtpPass,
      mailFrom: patch?.mailFrom !== undefined ? String(patch.mailFrom).trim() : existing.mailFrom,
      resendApiKey:
        patch?.resendApiKey !== undefined ? keepIfMasked(patch.resendApiKey, existing.resendApiKey) : existing.resendApiKey,
      netgsmUsercode: patch?.netgsmUsercode !== undefined ? String(patch.netgsmUsercode).trim() : existing.netgsmUsercode,
      netgsmPassword:
        patch?.netgsmPassword !== undefined
          ? keepIfMasked(patch.netgsmPassword, existing.netgsmPassword)
          : existing.netgsmPassword,
      netgsmHeader: patch?.netgsmHeader !== undefined ? String(patch.netgsmHeader).trim() : existing.netgsmHeader,
      adminNotifyEmail: patch?.adminNotifyEmail !== undefined ? String(patch.adminNotifyEmail).trim() : existing.adminNotifyEmail,
      adminNotifyPhone: patch?.adminNotifyPhone !== undefined ? String(patch.adminNotifyPhone).trim() : existing.adminNotifyPhone,
    };

    if (isPgReady() && getPool()) {
      await getPool().query(
        `INSERT INTO milo_notification_settings (id, settings_json, updated_at)
         VALUES ($1, $2::jsonb, NOW())
         ON CONFLICT (id) DO UPDATE SET settings_json = EXCLUDED.settings_json, updated_at = NOW()`,
        ['default', JSON.stringify(next)]
      );
      return next;
    }

    const store = await readJsonStore();
    store.notificationSettings = next;
    await writeJsonStore(store);
    return next;
  }

  return {
    initStoreTables,
    listProducts,
    getProduct,
    createProduct,
    updateProduct,
    deleteProduct,
    listDiscounts,
    createDiscount,
    updateDiscount,
    deleteDiscount,
    evaluateDiscount,
    incrementDiscountUsage,
    listApiKeys,
    getApiKey,
    createApiKey,
    updateApiKey,
    deleteApiKey,
    getNotificationSettings,
    saveNotificationSettings,
  };
}

module.exports = { createStoreManager };
