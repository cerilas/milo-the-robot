'use strict';

require('dotenv').config();

const crypto = require('crypto');
const fs = require('fs');
const fsp = require('fs/promises');
const path = require('path');
const express = require('express');
const { Pool } = require('pg');

const ROOT_DIR = __dirname;
const DATA_DIR = path.join(ROOT_DIR, 'data');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');

const PAYTR_GET_TOKEN_URL = 'https://www.paytr.com/odeme/api/get-token';
const PAYTR_IFRAME_BASE = 'https://www.paytr.com/odeme/guvenli/';

const PORT = Number(process.env.PORT) || 8123;
const BASE_PRICE_USD = positiveNumber(process.env.BASE_PRICE_USD, 100);
const FALLBACK_USD_TRY_RATE = positiveNumber(process.env.FALLBACK_USD_TRY_RATE, 50.88);
const FX_CACHE_TTL_MS = positiveNumber(process.env.FX_CACHE_TTL_MS, 15 * 60 * 1000);
const MAX_QUANTITY = 10;

const BLOCKED_PATH_PREFIXES = [
  '/.env',
  '/.git',
  '/node_modules',
  '/data',
  '/server.js',
  '/package.json',
  '/package-lock.json',
];

let fxCache = null;
let fxInFlight = null;

function positiveNumber(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

function getPaytrConfig() {
  const merchantId = String(process.env.PAYTR_MERCHANT_ID || '').trim();
  const merchantKey = String(process.env.PAYTR_MERCHANT_KEY || '').trim();
  const merchantSalt = String(process.env.PAYTR_MERCHANT_SALT || '').trim();

  return {
    merchantId,
    merchantKey,
    merchantSalt,
    configured: Boolean(merchantId && merchantKey && merchantSalt),
    testMode: process.env.PAYTR_TEST_MODE === '0' ? '0' : '1',
    noInstallment: process.env.PAYTR_NO_INSTALLMENT === '1' ? '1' : '0',
    maxInstallment: String(
      Number.isInteger(Number(process.env.PAYTR_MAX_INSTALLMENT))
        ? Math.max(0, Math.min(12, Number(process.env.PAYTR_MAX_INSTALLMENT)))
        : 0
    ),
    debugOn: process.env.PAYTR_DEBUG_ON === '0' ? '0' : '1',
  };
}

// ---------- Order Storage (PostgreSQL when DATABASE_URL is set, JSON file fallback) ----------

let pgPool = null;
let pgReady = false;

async function initStorage() {
  const dbUrl = String(process.env.DATABASE_URL || '').trim();
  if (dbUrl) {
    try {
      const needsSsl = !dbUrl.includes('localhost') && !dbUrl.includes('127.0.0.1');
      pgPool = new Pool({
        connectionString: dbUrl,
        ssl: needsSsl ? { rejectUnauthorized: false } : false,
      });
      await pgPool.query(`
        CREATE TABLE IF NOT EXISTS milo_orders (
          merchant_oid TEXT PRIMARY KEY,
          status TEXT NOT NULL,
          quantity INTEGER NOT NULL,
          unit_price_usd NUMERIC(10, 2) NOT NULL,
          unit_price_try NUMERIC(12, 2) NOT NULL,
          total_amount_kurus INTEGER NOT NULL,
          total_try NUMERIC(12, 2) NOT NULL,
          fx_rate NUMERIC(12, 6) NOT NULL,
          fx_source TEXT NOT NULL,
          currency TEXT NOT NULL DEFAULT 'TL',
          lang TEXT NOT NULL DEFAULT 'tr',
          customer_name TEXT NOT NULL,
          customer_email TEXT NOT NULL,
          customer_phone TEXT NOT NULL,
          shipping_city TEXT NOT NULL,
          shipping_district TEXT,
          shipping_address TEXT NOT NULL,
          order_note TEXT,
          test_mode TEXT NOT NULL,
          failure_reason TEXT,
          callback_payload JSONB,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          paid_at TIMESTAMPTZ
        );
      `);
      pgReady = true;
      return;
    } catch (err) {
      console.error('[storage] PostgreSQL init failed, falling back to JSON store:', err.message);
      pgPool = null;
      pgReady = false;
    }
  }

  await fsp.mkdir(DATA_DIR, { recursive: true });
  if (!fs.existsSync(ORDERS_FILE)) {
    await fsp.writeFile(ORDERS_FILE, '{}', 'utf8');
  }
}

async function readJsonOrders() {
  try {
    const raw = await fsp.readFile(ORDERS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

async function writeJsonOrders(orders) {
  await fsp.mkdir(DATA_DIR, { recursive: true });
  const tempFile = `${ORDERS_FILE}.${process.pid}.tmp`;
  await fsp.writeFile(tempFile, JSON.stringify(orders, null, 2), 'utf8');
  await fsp.rename(tempFile, ORDERS_FILE);
}

async function saveOrder(order) {
  if (pgReady && pgPool) {
    await pgPool.query(
      `
      INSERT INTO milo_orders (
        merchant_oid, status, quantity, unit_price_usd, unit_price_try,
        total_amount_kurus, total_try, fx_rate, fx_source, currency, lang,
        customer_name, customer_email, customer_phone,
        shipping_city, shipping_district, shipping_address, order_note,
        test_mode, created_at, updated_at
      ) VALUES (
        $1, $2, $3, $4, $5,
        $6, $7, $8, $9, $10, $11,
        $12, $13, $14,
        $15, $16, $17, $18,
        $19, $20, $21
      )
      `,
      [
        order.merchantOid,
        order.status,
        order.quantity,
        order.unitPriceUsd,
        order.unitPriceTry,
        order.totalAmountKurus,
        order.totalTry,
        order.fxRate,
        order.fxSource,
        order.currency,
        order.lang,
        order.customer.fullName,
        order.customer.email,
        order.customer.phone,
        order.customer.city,
        order.customer.district || '',
        order.customer.address,
        order.customer.note || '',
        order.testMode,
        order.createdAt,
        order.updatedAt,
      ]
    );
    return order;
  }

  const orders = await readJsonOrders();
  orders[order.merchantOid] = order;
  await writeJsonOrders(orders);
  return order;
}

async function findOrder(merchantOid) {
  if (pgReady && pgPool) {
    const res = await pgPool.query('SELECT * FROM milo_orders WHERE merchant_oid = $1', [merchantOid]);
    if (!res.rows.length) return null;
    const row = res.rows[0];
    return {
      merchantOid: row.merchant_oid,
      status: row.status,
      quantity: Number(row.quantity),
      unitPriceUsd: Number(row.unit_price_usd),
      unitPriceTry: Number(row.unit_price_try),
      totalAmountKurus: Number(row.total_amount_kurus),
      totalTry: Number(row.total_try),
      fxRate: Number(row.fx_rate),
      fxSource: row.fx_source,
      currency: row.currency,
      lang: row.lang,
      customer: {
        fullName: row.customer_name,
        email: row.customer_email,
        phone: row.customer_phone,
        city: row.shipping_city,
        district: row.shipping_district,
        address: row.shipping_address,
        note: row.order_note,
      },
      testMode: row.test_mode,
      failureReason: row.failure_reason,
      createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : row.created_at,
      updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : row.updated_at,
      paidAt: row.paid_at instanceof Date ? row.paid_at.toISOString() : row.paid_at,
    };
  }

  const orders = await readJsonOrders();
  return orders[merchantOid] || null;
}

async function updateOrderStatus(merchantOid, fields) {
  const nowIso = new Date().toISOString();
  if (pgReady && pgPool) {
    await pgPool.query(
      `
      UPDATE milo_orders
      SET status = $2,
          failure_reason = $3,
          callback_payload = $4,
          paid_at = COALESCE($5, paid_at),
          updated_at = $6
      WHERE merchant_oid = $1
      `,
      [
        merchantOid,
        fields.status,
        fields.failureReason || null,
        fields.callbackPayload ? JSON.stringify(fields.callbackPayload) : null,
        fields.paidAt || null,
        nowIso,
      ]
    );
    return findOrder(merchantOid);
  }

  const orders = await readJsonOrders();
  const existing = orders[merchantOid];
  if (!existing) return null;
  orders[merchantOid] = {
    ...existing,
    ...fields,
    updatedAt: nowIso,
  };
  await writeJsonOrders(orders);
  return orders[merchantOid];
}

// ---------- Live USD -> TRY FX Pricing ----------

async function fetchJsonWithTimeout(url, timeoutMs = 4500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} from ${url}`);
    }
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchLiveUsdTryRate() {
  // Primary: European Central Bank feed via Frankfurter
  try {
    const data = await fetchJsonWithTimeout('https://api.frankfurter.app/latest?from=USD&to=TRY');
    const rate = Number(data?.rates?.TRY);
    if (Number.isFinite(rate) && rate > 1) {
      return {
        rate,
        source: 'frankfurter.app',
        date: data.date || new Date().toISOString().slice(0, 10),
        live: true,
      };
    }
  } catch {
    // Try secondary source
  }

  // Secondary: Open ExchangeRate API
  try {
    const data = await fetchJsonWithTimeout('https://open.er-api.com/v6/latest/USD');
    const rate = Number(data?.rates?.TRY);
    if (Number.isFinite(rate) && rate > 1) {
      return {
        rate,
        source: 'open.er-api.com',
        date: data.time_last_update_utc || new Date().toISOString().slice(0, 10),
        live: true,
      };
    }
  } catch {
    // Fall back to previous cache or env fallback
  }

  return null;
}

async function getUsdTryQuote(forceRefresh = false) {
  const now = Date.now();
  if (!forceRefresh && fxCache && now - fxCache.fetchedAtMs < FX_CACHE_TTL_MS) {
    return fxCache;
  }

  if (!fxInFlight) {
    fxInFlight = (async () => {
      const liveQuote = await fetchLiveUsdTryRate();
      if (liveQuote) {
        fxCache = {
          ...liveQuote,
          fetchedAtMs: Date.now(),
          fetchedAt: new Date().toISOString(),
        };
        return fxCache;
      }

      if (fxCache) {
        return fxCache;
      }

      fxCache = {
        rate: FALLBACK_USD_TRY_RATE,
        source: 'fallback-env',
        date: new Date().toISOString().slice(0, 10),
        live: false,
        fetchedAtMs: Date.now(),
        fetchedAt: new Date().toISOString(),
      };
      return fxCache;
    })().finally(() => {
      fxInFlight = null;
    });
  }

  return fxInFlight;
}

function calculatePricing(quote, quantity = 1) {
  const qty = Math.max(1, Math.min(MAX_QUANTITY, Math.trunc(Number(quantity) || 1)));
  // Convert backend USD base price via live FX and round to clean whole TRY for customer pricing.
  const unitPriceTry = Math.round(BASE_PRICE_USD * quote.rate);
  const unitAmountKurus = unitPriceTry * 100;
  const totalAmountKurus = unitAmountKurus * qty;
  const totalTry = unitPriceTry * qty;

  return {
    basePriceUsd: BASE_PRICE_USD,
    quantity: qty,
    fxRate: Number(quote.rate.toFixed(4)),
    fxSource: quote.source,
    fxDate: quote.date,
    fxLive: Boolean(quote.live),
    fxFetchedAt: quote.fetchedAt,
    currency: 'TL',
    unitAmountKurus,
    unitPriceTry,
    totalAmountKurus,
    totalTry,
  };
}

function toPublicPricing(pricing) {
  return {
    quantity: pricing.quantity,
    currency: pricing.currency,
    unitAmountKurus: pricing.unitAmountKurus,
    unitPriceTry: pricing.unitPriceTry,
    totalAmountKurus: pricing.totalAmountKurus,
    totalTry: pricing.totalTry,
  };
}

// ---------- PayTR Cryptographic Helpers ----------

function computePaytrCheckoutToken({
  merchantId,
  userIp,
  merchantOid,
  email,
  paymentAmount,
  userBasket,
  noInstallment,
  maxInstallment,
  currency,
  testMode,
  merchantKey,
  merchantSalt,
}) {
  const hashStr =
    `${merchantId}${userIp}${merchantOid}${email}${paymentAmount}` +
    `${userBasket}${noInstallment}${maxInstallment}${currency}${testMode}`;
  return crypto.createHmac('sha256', merchantKey).update(hashStr + merchantSalt).digest('base64');
}

function computePaytrCallbackHash({ merchantOid, merchantSalt, status, totalAmount, merchantKey }) {
  const payload = `${merchantOid}${merchantSalt}${status}${totalAmount}`;
  return crypto.createHmac('sha256', merchantKey).update(payload).digest('base64');
}

function safeEqualStrings(a, b) {
  const bufA = Buffer.from(String(a || ''), 'utf8');
  const bufB = Buffer.from(String(b || ''), 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function encodeUserBasket(itemTitle, unitPriceTry, quantity) {
  const basket = [[itemTitle, Number(unitPriceTry).toFixed(2), Number(quantity)]];
  return Buffer.from(JSON.stringify(basket), 'utf8').toString('base64');
}

function generateMerchantOid() {
  // PayTR accepts strictly alphanumeric characters (max 64)
  const ts = Date.now().toString(36).toUpperCase();
  const rnd = crypto.randomBytes(5).toString('hex').toUpperCase();
  return `MILO${ts}${rnd}`;
}

function extractClientIp(req) {
  const cfIp = req.headers['cf-connecting-ip'];
  const xff = req.headers['x-forwarded-for'];
  let raw = '';

  if (typeof cfIp === 'string' && cfIp.trim()) {
    raw = cfIp.trim();
  } else if (typeof xff === 'string' && xff.trim()) {
    raw = xff.split(',')[0].trim();
  } else {
    raw = req.ip || req.socket?.remoteAddress || '127.0.0.1';
  }

  if (raw.startsWith('::ffff:')) {
    raw = raw.slice(7);
  }
  if (raw === '::1') {
    raw = '127.0.0.1';
  }
  return raw;
}

function resolveSiteUrl(req) {
  const host = String(req.get('host') || '');
  const isLocalHost = host.startsWith('localhost') || host.startsWith('127.0.0.1');
  if (isLocalHost) {
    return `${req.protocol}://${host}`;
  }
  const configured = String(process.env.SITE_URL || '').trim().replace(/\/+$/, '');
  if (configured) {
    return configured;
  }
  const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https').split(',')[0].trim();
  return `${proto}://${host}`;
}

function validateOrderInput(body) {
  const errors = {};
  const fullName = String(body?.fullName || '').trim().replace(/\s+/g, ' ');
  const email = String(body?.email || '').trim().toLowerCase();
  const phoneRaw = String(body?.phone || '').trim();
  const phoneDigits = phoneRaw.replace(/\D/g, '');
  const city = String(body?.city || '').trim().replace(/\s+/g, ' ');
  const district = String(body?.district || '').trim().replace(/\s+/g, ' ');
  const address = String(body?.address || '').trim().replace(/\s+/g, ' ');
  const note = String(body?.note || '').trim().slice(0, 200);
  const lang = body?.lang === 'en' ? 'en' : 'tr';
  const quantity = Number(body?.quantity);
  const termsAccepted = body?.termsAccepted === true || body?.termsAccepted === 'true';

  if (fullName.length < 3 || fullName.length > 100) {
    errors.fullName = lang === 'en' ? 'Please enter your full name (min 3 characters).' : 'Lütfen adınızı ve soyadınızı eksiksiz girin (en az 3 karakter).';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 100) {
    errors.email = lang === 'en' ? 'Please enter a valid email address.' : 'Lütfen geçerli bir e-posta adresi girin.';
  }
  if (phoneDigits.length < 10 || phoneDigits.length > 15) {
    errors.phone = lang === 'en' ? 'Please enter a valid phone number (10-15 digits).' : 'Lütfen geçerli bir telefon numarası girin (en az 10 hane).';
  }
  if (city.length < 2 || city.length > 60) {
    errors.city = lang === 'en' ? 'Please enter your city.' : 'Lütfen il bilgisini girin.';
  }
  if (address.length < 10 || address.length > 350) {
    errors.address = lang === 'en' ? 'Please enter your full delivery address (min 10 characters).' : 'Lütfen açık teslimat adresinizi girin (en az 10 karakter).';
  }
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) {
    errors.quantity = lang === 'en' ? `Quantity must be between 1 and ${MAX_QUANTITY}.` : `Adet 1 ile ${MAX_QUANTITY} arasında olmalıdır.`;
  }
  if (!termsAccepted) {
    errors.termsAccepted = lang === 'en' ? 'Please accept the Distance Sales & Privacy terms.' : 'Lütfen Mesafeli Satış ve KVKK bilgilendirmesini onaylayın.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    clean: {
      fullName,
      email,
      phone: phoneRaw.slice(0, 20),
      city,
      district: district.slice(0, 60),
      address: `${address}${district ? ` (${district} / ${city})` : ` (${city})`}`.slice(0, 400),
      rawAddress: address,
      note,
      lang,
      quantity: Number.isInteger(quantity) ? quantity : 1,
    },
  };
}

function maskEmail(email) {
  const [user, domain] = String(email || '').split('@');
  if (!user || !domain) return '***';
  const visible = user.slice(0, Math.min(2, user.length));
  return `${visible}***@${domain}`;
}

function toPublicOrderSummary(order) {
  return {
    merchantOid: order.merchantOid,
    status: order.status,
    quantity: order.quantity,
    unitPriceUsd: order.unitPriceUsd,
    unitPriceTry: order.unitPriceTry,
    totalTry: order.totalTry,
    fxRate: order.fxRate,
    fxSource: order.fxSource,
    currency: order.currency,
    testMode: order.testMode === '1',
    city: order.customer?.city || '',
    customerEmailMasked: maskEmail(order.customer?.email || ''),
    failureReason: order.failureReason || null,
    createdAt: order.createdAt,
    paidAt: order.paidAt || null,
  };
}

// ---------- Express App ----------

function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(express.json({ limit: '128kb' }));
  app.use(express.urlencoded({ extended: false, limit: '128kb' }));

  // Health & config readiness check (never exposes secret values)
  app.get('/api/health', (_req, res) => {
    const paytr = getPaytrConfig();
    res.json({
      ok: true,
      service: 'milo-the-robot',
      storage: pgReady ? 'postgresql' : 'json-file',
      basePriceUsd: BASE_PRICE_USD,
      paytr: {
        configured: paytr.configured,
        testMode: paytr.testMode === '1',
        hasMerchantId: Boolean(paytr.merchantId),
        hasMerchantKey: Boolean(paytr.merchantKey),
        hasMerchantSalt: Boolean(paytr.merchantSalt),
      },
    });
  });

  // Live TRY dynamic pricing endpoint
  app.get('/api/pricing', async (req, res) => {
    try {
      const qtyParam = req.query.qty ?? req.query.quantity ?? 1;
      const force = req.query.refresh === '1';
      const quote = await getUsdTryQuote(force);
      const pricing = calculatePricing(quote, qtyParam);
      const paytr = getPaytrConfig();

      res.set('Cache-Control', 'no-store');
      res.json({
        ok: true,
        pricing: toPublicPricing(pricing),
        paytrConfigured: paytr.configured,
        testMode: paytr.testMode === '1',
      });
    } catch (err) {
      res.status(500).json({ ok: false, error: err.message });
    }
  });

  // Create order & obtain PayTR iFrame token
  app.post('/api/orders/checkout', async (req, res) => {
    const validation = validateOrderInput(req.body);
    if (!validation.valid) {
      return res.status(400).json({
        ok: false,
        code: 'VALIDATION_ERROR',
        errors: validation.errors,
        error: Object.values(validation.errors)[0],
      });
    }

    const paytr = getPaytrConfig();
    if (!paytr.configured) {
      return res.status(503).json({
        ok: false,
        code: 'PAYTR_NOT_CONFIGURED',
        error:
          validation.clean.lang === 'en'
            ? 'Online payment is currently temporarily unavailable. Please try again shortly.'
            : 'Online ödeme sistemi şu anda bakımda. Lütfen kısa süre sonra tekrar deneyin.',
      });
    }

    try {
      const { clean } = validation;
      const quote = await getUsdTryQuote(false);
      const pricing = calculatePricing(quote, clean.quantity);
      const merchantOid = generateMerchantOid();
      const userIp = extractClientIp(req);
      const siteUrl = resolveSiteUrl(req);
      const paymentAmount = String(pricing.totalAmountKurus);
      const itemLabel =
        clean.lang === 'en'
          ? 'Milo Desktop Companion Robot'
          : 'Milo Masaüstü Yapay Zeka Robotu';
      const userBasket = encodeUserBasket(itemLabel, pricing.unitPriceTry, pricing.quantity);

      const paytrToken = computePaytrCheckoutToken({
        merchantId: paytr.merchantId,
        userIp,
        merchantOid,
        email: clean.email,
        paymentAmount,
        userBasket,
        noInstallment: paytr.noInstallment,
        maxInstallment: paytr.maxInstallment,
        currency: 'TL',
        testMode: paytr.testMode,
        merchantKey: paytr.merchantKey,
        merchantSalt: paytr.merchantSalt,
      });

      const okUrl = `${siteUrl}/payment-success.html?oid=${encodeURIComponent(merchantOid)}`;
      const failUrl = `${siteUrl}/payment-fail.html?oid=${encodeURIComponent(merchantOid)}`;

      const form = new URLSearchParams({
        merchant_id: paytr.merchantId,
        user_ip: userIp,
        merchant_oid: merchantOid,
        email: clean.email,
        payment_amount: paymentAmount,
        paytr_token: paytrToken,
        user_basket: userBasket,
        debug_on: paytr.debugOn,
        no_installment: paytr.noInstallment,
        max_installment: paytr.maxInstallment,
        user_name: clean.fullName,
        user_address: clean.address,
        user_phone: clean.phone,
        merchant_ok_url: okUrl,
        merchant_fail_url: failUrl,
        timeout_limit: '30',
        currency: 'TL',
        test_mode: paytr.testMode,
        lang: clean.lang,
      });

      const paytrRes = await fetch(PAYTR_GET_TOKEN_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: form.toString(),
      });

      const paytrData = await paytrRes.json();
      if (!paytrRes.ok || paytrData?.status !== 'success' || !paytrData?.token) {
        return res.status(502).json({
          ok: false,
          code: 'PAYTR_TOKEN_FAILED',
          error: paytrData?.reason || 'PayTR token request failed.',
        });
      }

      const nowIso = new Date().toISOString();
      await saveOrder({
        merchantOid,
        status: 'pending',
        quantity: pricing.quantity,
        unitPriceUsd: pricing.basePriceUsd,
        unitPriceTry: pricing.unitPriceTry,
        totalAmountKurus: pricing.totalAmountKurus,
        totalTry: pricing.totalTry,
        fxRate: pricing.fxRate,
        fxSource: pricing.fxSource,
        currency: 'TL',
        lang: clean.lang,
        customer: {
          fullName: clean.fullName,
          email: clean.email,
          phone: clean.phone,
          city: clean.city,
          district: clean.district,
          address: clean.rawAddress,
          note: clean.note,
        },
        testMode: paytr.testMode,
        failureReason: null,
        createdAt: nowIso,
        updatedAt: nowIso,
        paidAt: null,
      });

      return res.json({
        ok: true,
        merchantOid,
        token: paytrData.token,
        iframeUrl: `${PAYTR_IFRAME_BASE}${paytrData.token}`,
        pricing: toPublicPricing(pricing),
        testMode: paytr.testMode === '1',
      });
    } catch (err) {
      console.error('[checkout] Error creating PayTR token:', err);
      return res.status(500).json({
        ok: false,
        code: 'CHECKOUT_ERROR',
        error: err.message || 'Internal checkout error',
      });
    }
  });

  // PayTR server-to-server notification webhook (must reply with exact plain text OK)
  app.post('/api/paytr/callback', async (req, res) => {
    const paytr = getPaytrConfig();
    if (!paytr.configured) {
      return res.status(503).type('text/plain').send('PAYTR not configured');
    }

    const {
      merchant_oid: merchantOid,
      status,
      total_amount: totalAmount,
      hash,
      failed_reason_code: failedCode,
      failed_reason_msg: failedMsg,
      payment_type: paymentType,
    } = req.body || {};

    if (!merchantOid || !status || !totalAmount || !hash) {
      return res.status(400).type('text/plain').send('PAYTR notification failed: missing fields');
    }

    const expectedHash = computePaytrCallbackHash({
      merchantOid,
      merchantSalt: paytr.merchantSalt,
      status,
      totalAmount,
      merchantKey: paytr.merchantKey,
    });

    if (!safeEqualStrings(hash, expectedHash)) {
      return res.status(400).type('text/plain').send('PAYTR notification failed: bad hash');
    }

    try {
      const existing = await findOrder(merchantOid);
      if (existing) {
        // Idempotent handling: PayTR retries until it receives plain text OK.
        if (existing.status === 'pending') {
          if (status === 'success') {
            await updateOrderStatus(merchantOid, {
              status: 'paid',
              failureReason: null,
              paidAt: new Date().toISOString(),
              callbackPayload: { status, totalAmount, paymentType: paymentType || null },
            });
          } else {
            const reason = [failedCode, failedMsg].filter(Boolean).join(': ') || 'Payment failed';
            await updateOrderStatus(merchantOid, {
              status: 'failed',
              failureReason: reason,
              callbackPayload: { status, totalAmount, failedCode: failedCode || null, failedMsg: failedMsg || null },
            });
          }
        }
      }
      return res.status(200).type('text/plain').send('OK');
    } catch (err) {
      console.error('[paytr callback] Error updating order:', err);
      return res.status(500).type('text/plain').send('Internal error');
    }
  });

  // Public order status lookup for payment-success / payment-fail pages
  app.get('/api/orders/:merchantOid', async (req, res) => {
    const oid = String(req.params.merchantOid || '').trim();
    if (!/^[A-Za-z0-9]{6,64}$/.test(oid)) {
      return res.status(400).json({ ok: false, error: 'Invalid order identifier' });
    }
    const order = await findOrder(oid);
    if (!order) {
      return res.status(404).json({ ok: false, error: 'Order not found' });
    }
    res.set('Cache-Control', 'no-store');
    return res.json({ ok: true, order: toPublicOrderSummary(order) });
  });

  // Serve bundled Three.js ESM + Draco decoder runtime safely without exposing node_modules
  app.use(
    '/vendor/three/build',
    express.static(path.join(ROOT_DIR, 'node_modules', 'three', 'build'), {
      maxAge: '7d',
      index: false,
    })
  );
  app.use(
    '/vendor/three/jsm',
    express.static(path.join(ROOT_DIR, 'node_modules', 'three', 'examples', 'jsm'), {
      maxAge: '7d',
      index: false,
    })
  );

  // Block sensitive files & directories from static exposure
  app.use((req, res, next) => {
    const lowerPath = req.path.toLowerCase();
    const blocked = BLOCKED_PATH_PREFIXES.some(
      (prefix) => lowerPath === prefix || lowerPath.startsWith(`${prefix}/`) || lowerPath.includes('/.')
    );
    if (blocked) {
      return res.status(404).send('Not found');
    }
    return next();
  });

  app.use(
    express.static(ROOT_DIR, {
      dotfiles: 'ignore',
      extensions: ['html'],
      index: 'index.html',
    })
  );

  return app;
}

async function startServer() {
  await initStorage();
  // Warm FX cache on boot without blocking server startup on external network timeouts
  getUsdTryQuote(false).catch(() => {});

  const app = createApp();
  const server = app.listen(PORT, () => {
    const paytr = getPaytrConfig();
    console.log(
      `[milo-the-robot] Listening on port ${PORT} | base=${BASE_PRICE_USD} USD | storage=${
        pgReady ? 'postgresql' : 'json'
      } | paytrConfigured=${paytr.configured} (testMode=${paytr.testMode})`
    );
  });

  const shutdown = async () => {
    server.close(async () => {
      if (pgPool) {
        await pgPool.end().catch(() => {});
      }
      process.exit(0);
    });
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
  return server;
}

if (require.main === module) {
  startServer().catch((err) => {
    console.error('[milo-the-robot] Fatal startup error:', err);
    process.exit(1);
  });
}

module.exports = {
  createApp,
  initStorage,
  saveOrder,
  findOrder,
  updateOrderStatus,
  calculatePricing,
  getUsdTryQuote,
  computePaytrCheckoutToken,
  computePaytrCallbackHash,
  safeEqualStrings,
  encodeUserBasket,
  generateMerchantOid,
  validateOrderInput,
};
