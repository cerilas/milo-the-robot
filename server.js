'use strict';

require('dotenv').config();

const crypto = require('crypto');
const fs = require('fs');
const fsp = require('fs/promises');
const path = require('path');
const express = require('express');
const QRCode = require('qrcode');
const { Pool } = require('pg');
const { createStoreManager } = require('./lib/store-catalog');
const {
  resolveNotificationRuntime,
  notifyOrderCustomer,
  sendEmailRaw,
  sendSmsRaw,
} = require('./lib/notifications');

const ROOT_DIR = __dirname;
const DATA_DIR = path.join(ROOT_DIR, 'data');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');

const PAYTR_GET_TOKEN_URL = 'https://www.paytr.com/odeme/api/get-token';
const PAYTR_IFRAME_BASE = 'https://www.paytr.com/odeme/guvenli/';
const ADMIN_COOKIE_NAME = 'milo_admin_session';

const PORT = Number(process.env.PORT) || 8123;
const BASE_PRICE_USD = positiveNumber(process.env.BASE_PRICE_USD, 100);
const FALLBACK_USD_TRY_RATE = positiveNumber(process.env.FALLBACK_USD_TRY_RATE, 50.88);
const FX_CACHE_TTL_MS = positiveNumber(process.env.FX_CACHE_TTL_MS, 15 * 60 * 1000);
const MAX_QUANTITY = 10;
const EPHEMERAL_ADMIN_SECRET = crypto.randomBytes(32).toString('hex');

const BLOCKED_PATH_PREFIXES = [
  '/.env',
  '/.git',
  '/node_modules',
  '/data',
  '/lib',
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

const storeManager = createStoreManager({
  dataDir: DATA_DIR,
  basePriceUsd: BASE_PRICE_USD,
  getPool: () => pgPool,
  isPgReady: () => pgReady,
});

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
          notification_logs JSONB NOT NULL DEFAULT '[]'::jsonb,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          paid_at TIMESTAMPTZ
        );
        ALTER TABLE milo_orders ADD COLUMN IF NOT EXISTS notification_logs JSONB NOT NULL DEFAULT '[]'::jsonb;
      `);
      pgReady = true;
      await storeManager.initStoreTables();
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
  await storeManager.initStoreTables();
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
        test_mode, product_id, product_name, subtotal_try, discount_code, discount_try,
        created_at, updated_at
      ) VALUES (
        $1, $2, $3, $4, $5,
        $6, $7, $8, $9, $10, $11,
        $12, $13, $14,
        $15, $16, $17, $18,
        $19, $20, $21, $22, $23, $24,
        $25, $26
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
        order.productId || 'milo-core',
        order.productName || 'Milo Masaüstü Yapay Zeka Robotu',
        order.subtotalTry ?? order.totalTry,
        order.discountCode || null,
        order.discountTry || 0,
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

function mapPgOrder(row) {
  return {
    merchantOid: row.merchant_oid,
    status: row.status,
    quantity: Number(row.quantity),
    productId: row.product_id || 'milo-core',
    productName: row.product_name || 'Milo Masaüstü Yapay Zeka Robotu',
    unitPriceUsd: Number(row.unit_price_usd),
    unitPriceTry: Number(row.unit_price_try),
    subtotalTry: row.subtotal_try !== null && row.subtotal_try !== undefined ? Number(row.subtotal_try) : Number(row.total_try),
    discountCode: row.discount_code || null,
    discountTry: Number(row.discount_try || 0),
    totalAmountKurus: Number(row.total_amount_kurus),
    totalTry: Number(row.total_try),
    fxRate: Number(row.fx_rate),
    fxSource: row.fx_source,
    currency: row.currency,
    lang: row.lang,
    trackingCode: row.tracking_code || null,
    adminNote: row.admin_note || null,
    notificationLogs: Array.isArray(row.notification_logs) ? row.notification_logs : [],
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

async function findOrder(merchantOid) {
  if (pgReady && pgPool) {
    const res = await pgPool.query('SELECT * FROM milo_orders WHERE merchant_oid = $1', [merchantOid]);
    if (!res.rows.length) return null;
    return mapPgOrder(res.rows[0]);
  }

  const orders = await readJsonOrders();
  return orders[merchantOid] || null;
}

async function listOrdersAdmin() {
  if (pgReady && pgPool) {
    const { rows } = await pgPool.query('SELECT * FROM milo_orders ORDER BY created_at DESC LIMIT 300');
    return rows.map(mapPgOrder);
  }
  const orders = await readJsonOrders();
  return Object.values(orders).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

async function updateOrderAdmin(merchantOid, fields) {
  const nowIso = new Date().toISOString();
  const allowedStatuses = ['pending', 'paid', 'preparing', 'shipped', 'delivered', 'failed', 'cancelled'];
  const cleanStatus = allowedStatuses.includes(fields?.status) ? fields.status : null;
  const trackingCode = fields?.trackingCode !== undefined ? String(fields.trackingCode || '').trim().slice(0, 120) : null;
  const adminNote = fields?.adminNote !== undefined ? String(fields.adminNote || '').trim().slice(0, 1000) : null;

  if (pgReady && pgPool) {
    await pgPool.query(
      `UPDATE milo_orders SET
        status = COALESCE($2, status),
        tracking_code = COALESCE($3, tracking_code),
        admin_note = COALESCE($4, admin_note),
        paid_at = CASE WHEN $2 = 'paid' AND paid_at IS NULL THEN NOW() ELSE paid_at END,
        updated_at = $5
       WHERE merchant_oid = $1`,
      [merchantOid, cleanStatus, trackingCode, adminNote, nowIso]
    );
    return findOrder(merchantOid);
  }

  const orders = await readJsonOrders();
  const existing = orders[merchantOid];
  if (!existing) return null;
  orders[merchantOid] = {
    ...existing,
    status: cleanStatus || existing.status,
    trackingCode: trackingCode !== null ? trackingCode : existing.trackingCode || null,
    adminNote: adminNote !== null ? adminNote : existing.adminNote || null,
    paidAt: cleanStatus === 'paid' && !existing.paidAt ? nowIso : existing.paidAt,
    updatedAt: nowIso,
  };
  await writeJsonOrders(orders);
  return orders[merchantOid];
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

async function appendOrderNotificationLog(merchantOid, logEntry) {
  if (!merchantOid || !logEntry) return null;
  if (pgReady && pgPool) {
    await pgPool.query(
      `UPDATE milo_orders
       SET notification_logs = (COALESCE(notification_logs, '[]'::jsonb) || $2::jsonb),
           updated_at = NOW()
       WHERE merchant_oid = $1`,
      [merchantOid, JSON.stringify([logEntry])]
    );
    return findOrder(merchantOid);
  }
  const orders = await readJsonOrders();
  const existing = orders[merchantOid];
  if (!existing) return null;
  const prevLogs = Array.isArray(existing.notificationLogs) ? existing.notificationLogs : [];
  orders[merchantOid] = {
    ...existing,
    notificationLogs: [...prevLogs.slice(-14), logEntry],
    updatedAt: new Date().toISOString(),
  };
  await writeJsonOrders(orders);
  return orders[merchantOid];
}

async function dispatchOrderNotification(order, eventType = 'paid') {
  if (!order) return null;
  try {
    const dbSettings = await storeManager.getNotificationSettings();
    const result = await notifyOrderCustomer(order, eventType, dbSettings);
    console.log(
      `[notifications] order=${order.merchantOid} event=${eventType} emailSent=${result.email?.sent} smsSent=${result.sms?.sent}`
    );
    await appendOrderNotificationLog(order.merchantOid, result);
    return result;
  } catch (err) {
    console.error(`[notifications] order=${order.merchantOid} error:`, err.message);
    return null;
  }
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

function calculatePricing(quote, quantity = 1, product = null, discountObj = null) {
  const qty = Math.max(1, Math.min(MAX_QUANTITY, Math.trunc(Number(quantity) || 1)));
  const isFixedTry = product?.pricingMode === 'fixed_try' && Number(product?.priceTryOverride) > 0;
  const priceUsd = Number(product?.priceUsd) > 0 ? Number(product.priceUsd) : BASE_PRICE_USD;

  const unitPriceTry = isFixedTry
    ? Math.round(Number(product.priceTryOverride))
    : Math.round(priceUsd * quote.rate);
  const unitAmountKurus = unitPriceTry * 100;
  const subtotalTry = unitPriceTry * qty;
  const subtotalAmountKurus = unitAmountKurus * qty;

  const discountTry = discountObj ? Math.min(Number(discountObj.discountTry) || 0, Math.max(0, subtotalTry - 1)) : 0;
  const discountAmountKurus = discountTry * 100;
  const totalTry = Math.max(1, subtotalTry - discountTry);
  const totalAmountKurus = totalTry * 100;

  return {
    productId: product?.id || 'milo-core',
    productName: product?.name || 'Milo Masaüstü Yapay Zeka Robotu',
    productNameEn: product?.nameEn || 'Milo Desktop AI Companion Robot',
    pricingMode: isFixedTry ? 'fixed_try' : 'usd_dynamic',
    basePriceUsd: priceUsd,
    quantity: qty,
    fxRate: Number(quote.rate.toFixed(4)),
    fxSource: quote.source,
    fxDate: quote.date,
    fxLive: Boolean(quote.live),
    fxFetchedAt: quote.fetchedAt,
    currency: 'TL',
    unitAmountKurus,
    unitPriceTry,
    subtotalAmountKurus,
    subtotalTry,
    discountCode: discountObj?.code || null,
    discountType: discountObj?.type || null,
    discountValue: discountObj?.value || null,
    discountTry,
    discountAmountKurus,
    totalAmountKurus,
    totalTry,
  };
}

function toPublicPricing(pricing) {
  return {
    productId: pricing.productId,
    productName: pricing.productName,
    productNameEn: pricing.productNameEn,
    quantity: pricing.quantity,
    currency: pricing.currency,
    unitAmountKurus: pricing.unitAmountKurus,
    unitPriceTry: pricing.unitPriceTry,
    subtotalAmountKurus: pricing.subtotalAmountKurus,
    subtotalTry: pricing.subtotalTry,
    discountCode: pricing.discountCode,
    discountTry: pricing.discountTry,
    discountAmountKurus: pricing.discountAmountKurus,
    totalAmountKurus: pricing.totalAmountKurus,
    totalTry: pricing.totalTry,
  };
}

// ---------- Admin Auth & Mobile Backend Telemetry Proxy ----------

function getAdminConfig() {
  const username = String(process.env.ADMIN_USERNAME || 'admin').trim();
  const configuredPassword = String(process.env.ADMIN_PASSWORD || '').trim();
  const password = configuredPassword || (process.env.NODE_ENV !== 'production' ? 'milo-admin-2026' : '');
  const secret =
    String(process.env.ADMIN_SESSION_SECRET || '').trim() ||
    String(process.env.PAYTR_MERCHANT_SALT || '').trim() ||
    password ||
    EPHEMERAL_ADMIN_SECRET;

  return {
    username,
    password,
    usingDefaultDevPassword: !configuredPassword && Boolean(password),
    secret,
    gismoBackendUrl: String(process.env.GISMO_BACKEND_URL || '').trim().replace(/\/+$/, ''),
    gismoBackendApiKey: String(process.env.GISMO_BACKEND_API_KEY || '').trim(),
  };
}

function parseCookies(req) {
  const header = String(req.headers?.cookie || '');
  const result = {};
  header.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      if (k) result[k] = decodeURIComponent(v);
    }
  });
  return result;
}

function signAdminSession(username, secret) {
  const exp = Date.now() + 7 * 24 * 3600 * 1000;
  const payload = Buffer.from(JSON.stringify({ u: username, exp }), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAdminSession(token, secret) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  const expectedSig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  if (!safeEqualStrings(sig, expectedSig)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!parsed?.u || !parsed?.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function requireAdmin(req, res, next) {
  const cfg = getAdminConfig();
  if (!cfg.password) {
    return res.status(503).json({
      ok: false,
      error: 'ADMIN_PASSWORD ortam değişkeni tanımlanmamış.',
    });
  }
  const cookies = parseCookies(req);
  const session = verifyAdminSession(cookies[ADMIN_COOKIE_NAME], cfg.secret);
  if (!session) {
    return res.status(401).json({ ok: false, error: 'Yönetici oturumu geçersiz veya süresi dolmuş.' });
  }
  req.adminUser = session.u;
  return next();
}

async function proxyGismoTelemetry(apiPath, method = 'GET', body = undefined) {
  const cfg = getAdminConfig();
  if (!cfg.gismoBackendUrl) {
    return {
      ok: false,
      status: 503,
      unconfigured: true,
      error: 'GISMO_BACKEND_URL tanımlı değil.',
    };
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const headers = { Accept: 'application/json' };
    if (cfg.gismoBackendApiKey) {
      headers['x-api-key'] = cfg.gismoBackendApiKey;
    }
    if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }
    const resp = await fetch(`${cfg.gismoBackendUrl}${apiPath}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    const data = await resp.json().catch(() => ({}));
    return { ok: resp.ok, status: resp.status, data };
  } catch (err) {
    return {
      ok: false,
      status: 502,
      error: `Mobil backend bağlantısı başarısız: ${err.message}`,
    };
  } finally {
    clearTimeout(timer);
  }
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

  // Public active store catalog
  app.get('/api/store/products', async (_req, res) => {
    try {
      const [products, quote] = await Promise.all([
        storeManager.listProducts(false),
        getUsdTryQuote(false),
      ]);
      const items = products.map((p) => {
        const pricing = calculatePricing(quote, 1, p, null);
        return {
          id: p.id,
          slug: p.slug,
          name: p.name,
          nameEn: p.nameEn,
          subtitle: p.subtitle,
          subtitleEn: p.subtitleEn,
          imageUrl: p.imageUrl,
          stockStatus: p.stockStatus,
          isPrimary: p.isPrimary,
          unitPriceTry: pricing.unitPriceTry,
        };
      });
      res.set('Cache-Control', 'no-store');
      res.json({ ok: true, products: items });
    } catch (err) {
      res.status(500).json({ ok: false, error: err.message });
    }
  });

  // Validate discount code preview
  app.post('/api/store/validate-discount', async (req, res) => {
    try {
      const code = String(req.body?.code || '').trim();
      const qty = req.body?.quantity ?? 1;
      const productId = req.body?.productId || null;
      const lang = req.body?.lang === 'en' ? 'en' : 'tr';

      const [quote, product] = await Promise.all([
        getUsdTryQuote(false),
        storeManager.getProduct(productId),
      ]);
      const basePricing = calculatePricing(quote, qty, product, null);
      const discountObj = await storeManager.evaluateDiscount(code, basePricing.subtotalTry, lang);
      const finalPricing = calculatePricing(quote, qty, product, discountObj);

      return res.json({
        ok: true,
        discount: discountObj,
        pricing: toPublicPricing(finalPricing),
      });
    } catch (err) {
      return res.status(400).json({ ok: false, error: err.message });
    }
  });

  // Live TRY dynamic pricing endpoint
  app.get('/api/pricing', async (req, res) => {
    try {
      const qtyParam = req.query.qty ?? req.query.quantity ?? 1;
      const productId = req.query.productId || null;
      const discountCode = req.query.discountCode || '';
      const lang = req.query.lang === 'en' ? 'en' : 'tr';
      const force = req.query.refresh === '1';

      const [quote, product] = await Promise.all([
        getUsdTryQuote(force),
        storeManager.getProduct(productId),
      ]);
      const basePricing = calculatePricing(quote, qtyParam, product, null);
      let discountObj = null;
      if (discountCode) {
        try {
          discountObj = await storeManager.evaluateDiscount(discountCode, basePricing.subtotalTry, lang);
        } catch {
          discountObj = null;
        }
      }
      const pricing = calculatePricing(quote, qtyParam, product, discountObj);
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
      const productId = req.body?.productId || null;
      const rawDiscountCode = String(req.body?.discountCode || '').trim();
      const [quote, product] = await Promise.all([
        getUsdTryQuote(false),
        storeManager.getProduct(productId),
      ]);
      if (!product || !product.active) {
        return res.status(400).json({
          ok: false,
          code: 'PRODUCT_UNAVAILABLE',
          error: clean.lang === 'en' ? 'Selected product is unavailable.' : 'Seçilen ürün şu anda satışta değil.',
        });
      }

      const prePricing = calculatePricing(quote, clean.quantity, product, null);
      let discountObj = null;
      if (rawDiscountCode) {
        try {
          discountObj = await storeManager.evaluateDiscount(rawDiscountCode, prePricing.subtotalTry, clean.lang);
        } catch (discErr) {
          return res.status(400).json({
            ok: false,
            code: 'INVALID_DISCOUNT',
            error: discErr.message,
          });
        }
      }

      const pricing = calculatePricing(quote, clean.quantity, product, discountObj);
      const merchantOid = generateMerchantOid();
      const userIp = extractClientIp(req);
      const siteUrl = resolveSiteUrl(req);
      const paymentAmount = String(pricing.totalAmountKurus);
      const itemLabel = clean.lang === 'en' ? product.nameEn : product.name;
      const userBasket = discountObj
        ? encodeUserBasket(`${itemLabel} × ${pricing.quantity} (-${discountObj.code})`, pricing.totalTry, 1)
        : encodeUserBasket(itemLabel, pricing.unitPriceTry, pricing.quantity);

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
        productId: product.id,
        productName: product.name,
        quantity: pricing.quantity,
        unitPriceUsd: pricing.basePriceUsd,
        unitPriceTry: pricing.unitPriceTry,
        subtotalTry: pricing.subtotalTry,
        discountCode: discountObj?.code || null,
        discountTry: pricing.discountTry,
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

      if (discountObj?.code) {
        await storeManager.incrementDiscountUsage(discountObj.code);
      }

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
            const paidOrder = await updateOrderStatus(merchantOid, {
              status: 'paid',
              failureReason: null,
              paidAt: new Date().toISOString(),
              callbackPayload: { status, totalAmount, paymentType: paymentType || null },
            });
            dispatchOrderNotification(paidOrder || existing, 'paid').catch(() => {});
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

  // ---------- Admin Panel Authentication & Management APIs ----------

  app.get('/api/admin/session', (req, res) => {
    const cfg = getAdminConfig();
    const cookies = parseCookies(req);
    const session = verifyAdminSession(cookies[ADMIN_COOKIE_NAME], cfg.secret);
    res.set('Cache-Control', 'no-store');
    res.json({
      ok: true,
      authenticated: Boolean(session),
      username: session?.u || null,
      passwordConfigured: Boolean(cfg.password),
      usingDefaultDevPassword: Boolean(cfg.usingDefaultDevPassword),
      gismoBackendConfigured: Boolean(cfg.gismoBackendUrl),
    });
  });

  app.post('/api/admin/login', (req, res) => {
    const cfg = getAdminConfig();
    if (!cfg.password) {
      return res.status(503).json({ ok: false, error: 'ADMIN_PASSWORD ortam değişkeni tanımlı değil.' });
    }
    const username = String(req.body?.username || '').trim();
    const password = String(req.body?.password || '');

    if (!safeEqualStrings(username, cfg.username) || !safeEqualStrings(password, cfg.password)) {
      return res.status(401).json({ ok: false, error: 'Kullanıcı adı veya parola hatalı.' });
    }

    const token = signAdminSession(cfg.username, cfg.secret);
    const isHttps = req.secure || String(req.headers['x-forwarded-proto'] || '').includes('https');
    const cookieParts = [
      `${ADMIN_COOKIE_NAME}=${encodeURIComponent(token)}`,
      'Path=/',
      'HttpOnly',
      'SameSite=Lax',
      `Max-Age=${7 * 24 * 3600}`,
    ];
    if (isHttps) cookieParts.push('Secure');
    res.setHeader('Set-Cookie', cookieParts.join('; '));
    return res.json({ ok: true, username: cfg.username });
  });

  app.post('/api/admin/logout', (_req, res) => {
    res.setHeader('Set-Cookie', `${ADMIN_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
    return res.json({ ok: true });
  });

  app.get('/api/admin/overview', requireAdmin, async (_req, res) => {
    try {
      const [orders, products, discounts, quote, telemetryResp] = await Promise.all([
        listOrdersAdmin(),
        storeManager.listProducts(true),
        storeManager.listDiscounts(),
        getUsdTryQuote(false),
        proxyGismoTelemetry('/api/admin/overview'),
      ]);

      const paidStatuses = new Set(['paid', 'preparing', 'shipped', 'delivered']);
      const paidOrders = orders.filter((o) => paidStatuses.has(o.status));
      const totalRevenueTry = paidOrders.reduce((acc, o) => acc + (Number(o.totalTry) || 0), 0);
      const pendingOrders = orders.filter((o) => o.status === 'pending').length;
      const toShipOrders = orders.filter((o) => o.status === 'paid' || o.status === 'preparing').length;

      return res.json({
        ok: true,
        store: {
          totalOrders: orders.length,
          paidOrders: paidOrders.length,
          pendingOrders,
          toShipOrders,
          totalRevenueTry,
          activeProducts: products.filter((p) => p.active).length,
          activeDiscounts: discounts.filter((d) => d.active).length,
          fxRate: Number(quote.rate.toFixed(4)),
          fxSource: quote.source,
        },
        telemetry: telemetryResp.ok ? telemetryResp.data.overview : null,
        telemetryError: telemetryResp.ok ? null : telemetryResp.error,
      });
    } catch (err) {
      return res.status(500).json({ ok: false, error: err.message });
    }
  });

  app.get('/api/admin/orders', requireAdmin, async (req, res) => {
    try {
      const q = String(req.query.q || '').trim().toLowerCase();
      const statusFilter = String(req.query.status || '').trim();
      let orders = await listOrdersAdmin();
      if (statusFilter && statusFilter !== 'all') {
        orders = orders.filter((o) => o.status === statusFilter);
      }
      if (q) {
        orders = orders.filter((o) =>
          [
            o.merchantOid,
            o.customer?.fullName,
            o.customer?.email,
            o.customer?.phone,
            o.customer?.city,
            o.discountCode,
            o.trackingCode,
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase()
            .includes(q)
        );
      }
      return res.json({ ok: true, orders });
    } catch (err) {
      return res.status(500).json({ ok: false, error: err.message });
    }
  });

  app.patch('/api/admin/orders/:merchantOid', requireAdmin, async (req, res) => {
    try {
      const prevOrder = await findOrder(req.params.merchantOid);
      if (!prevOrder) return res.status(404).json({ ok: false, error: 'Sipariş bulunamadı.' });

      const updated = await updateOrderAdmin(req.params.merchantOid, req.body || {});
      if (!updated) return res.status(404).json({ ok: false, error: 'Sipariş bulunamadı.' });

      let notificationResult = null;
      if (updated.status === 'shipped' && prevOrder.status !== 'shipped') {
        notificationResult = await dispatchOrderNotification(updated, 'shipped');
      } else if (updated.status === 'paid' && prevOrder.status === 'pending') {
        notificationResult = await dispatchOrderNotification(updated, 'paid');
      }

      const freshOrder = (await findOrder(req.params.merchantOid)) || updated;
      return res.json({ ok: true, order: freshOrder, notificationResult });
    } catch (err) {
      return res.status(500).json({ ok: false, error: err.message });
    }
  });

  app.post('/api/admin/orders/:merchantOid/notify', requireAdmin, async (req, res) => {
    try {
      const order = await findOrder(req.params.merchantOid);
      if (!order) return res.status(404).json({ ok: false, error: 'Sipariş bulunamadı.' });
      const eventType =
        req.body?.event === 'shipped' || (req.body?.event !== 'paid' && order.status === 'shipped')
          ? 'shipped'
          : 'paid';
      const result = await dispatchOrderNotification(order, eventType);
      const freshOrder = (await findOrder(req.params.merchantOid)) || order;
      return res.json({ ok: true, result, order: freshOrder });
    } catch (err) {
      return res.status(500).json({ ok: false, error: err.message });
    }
  });

  app.get('/api/admin/notifications/settings', requireAdmin, async (_req, res) => {
    try {
      const dbSettings = await storeManager.getNotificationSettings();
      const runtime = resolveNotificationRuntime(dbSettings);
      return res.json({
        ok: true,
        runtime: {
          emailConfigured: runtime.emailConfigured,
          smsConfigured: runtime.smsConfigured,
          emailProvider: runtime.emailProvider,
          smsProvider: runtime.smsProvider,
          emailEnabled: runtime.emailEnabled,
          smsEnabled: runtime.smsEnabled,
          mailFrom: runtime.mailFrom,
          netgsmHeader: runtime.netgsmHeader,
        },
        settings: {
          ...dbSettings,
          smtpPass: dbSettings.smtpPass ? '••••••••' : '',
          resendApiKey: dbSettings.resendApiKey ? '••••••••' : '',
          netgsmPassword: dbSettings.netgsmPassword ? '••••••••' : '',
        },
      });
    } catch (err) {
      return res.status(500).json({ ok: false, error: err.message });
    }
  });

  app.put('/api/admin/notifications/settings', requireAdmin, async (req, res) => {
    try {
      const saved = await storeManager.saveNotificationSettings(req.body || {});
      const runtime = resolveNotificationRuntime(saved);
      return res.json({
        ok: true,
        runtime: {
          emailConfigured: runtime.emailConfigured,
          smsConfigured: runtime.smsConfigured,
          emailProvider: runtime.emailProvider,
          smsProvider: runtime.smsProvider,
          emailEnabled: runtime.emailEnabled,
          smsEnabled: runtime.smsEnabled,
          mailFrom: runtime.mailFrom,
          netgsmHeader: runtime.netgsmHeader,
        },
      });
    } catch (err) {
      return res.status(400).json({ ok: false, error: err.message });
    }
  });

  app.post('/api/admin/notifications/test', requireAdmin, async (req, res) => {
    try {
      const dbSettings = await storeManager.getNotificationSettings();
      const runtime = resolveNotificationRuntime(dbSettings);
      const testEmail = String(req.body?.email || '').trim();
      const testPhone = String(req.body?.phone || '').trim();
      const out = { ok: true, email: null, sms: null };

      if (testEmail) {
        try {
          out.email = await sendEmailRaw({
            to: testEmail,
            subject: 'CERİLAS — Bildirim Test E-postası',
            text: 'Bu mesaj milo.cerilas.com sipariş bildirim altyapısını doğrulamak için gönderilmiştir.',
            html: '<p>Bu mesaj <strong>CERİLAS</strong> sipariş bildirim altyapısını doğrulamak için gönderilmiştir.</p>',
            runtime,
          });
        } catch (err) {
          out.email = { sent: false, error: err.message };
        }
      }
      if (testPhone) {
        try {
          out.sms = await sendSmsRaw({
            phone: testPhone,
            message: 'CERILAS bildirim testi: Siparis SMS altyapisi aktif.',
            runtime,
          });
        } catch (err) {
          out.sms = { sent: false, error: err.message };
        }
      }
      return res.json(out);
    } catch (err) {
      return res.status(500).json({ ok: false, error: err.message });
    }
  });

  app.get('/api/admin/products', requireAdmin, async (_req, res) => {
    try {
      const [products, quote] = await Promise.all([
        storeManager.listProducts(true),
        getUsdTryQuote(false),
      ]);
      const enriched = products.map((p) => {
        const calc = calculatePricing(quote, 1, p, null);
        return {
          ...p,
          effectiveTry: calc.unitPriceTry,
          fxRate: Number(quote.rate.toFixed(4)),
        };
      });
      return res.json({ ok: true, products: enriched });
    } catch (err) {
      return res.status(500).json({ ok: false, error: err.message });
    }
  });

  app.post('/api/admin/products', requireAdmin, async (req, res) => {
    try {
      const created = await storeManager.createProduct(req.body || {});
      return res.status(201).json({ ok: true, product: created });
    } catch (err) {
      return res.status(400).json({ ok: false, error: err.message });
    }
  });

  app.patch('/api/admin/products/:id', requireAdmin, async (req, res) => {
    try {
      const updated = await storeManager.updateProduct(req.params.id, req.body || {});
      return res.json({ ok: true, product: updated });
    } catch (err) {
      return res.status(400).json({ ok: false, error: err.message });
    }
  });

  app.delete('/api/admin/products/:id', requireAdmin, async (req, res) => {
    try {
      await storeManager.deleteProduct(req.params.id);
      return res.json({ ok: true });
    } catch (err) {
      return res.status(400).json({ ok: false, error: err.message });
    }
  });

  app.get('/api/admin/discounts', requireAdmin, async (_req, res) => {
    try {
      const discounts = await storeManager.listDiscounts();
      return res.json({ ok: true, discounts });
    } catch (err) {
      return res.status(500).json({ ok: false, error: err.message });
    }
  });

  app.post('/api/admin/discounts', requireAdmin, async (req, res) => {
    try {
      const discount = await storeManager.createDiscount(req.body || {});
      return res.status(201).json({ ok: true, discount });
    } catch (err) {
      return res.status(400).json({ ok: false, error: err.message });
    }
  });

  app.patch('/api/admin/discounts/:id', requireAdmin, async (req, res) => {
    try {
      const discount = await storeManager.updateDiscount(req.params.id, req.body || {});
      return res.json({ ok: true, discount });
    } catch (err) {
      return res.status(400).json({ ok: false, error: err.message });
    }
  });

  app.delete('/api/admin/discounts/:id', requireAdmin, async (req, res) => {
    try {
      await storeManager.deleteDiscount(req.params.id);
      return res.json({ ok: true });
    } catch (err) {
      return res.status(400).json({ ok: false, error: err.message });
    }
  });

  // Standalone API Key & Printable QR Management
  const slugifyQrName = (raw) =>
    String(raw || 'key')
      .replace(/ı/g, 'i')
      .replace(/İ/g, 'I')
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 44) || 'key';

  app.get('/api/admin/api-keys', requireAdmin, async (req, res) => {
    try {
      const q = String(req.query.q || '').trim().toLowerCase();
      let items = await storeManager.listApiKeys();
      if (q) {
        items = items.filter((item) =>
          `${item.label} ${item.note} ${item.apiKeyMasked} ${item.status}`.toLowerCase().includes(q)
        );
      }
      return res.json({ ok: true, apiKeys: items });
    } catch (err) {
      return res.status(500).json({ ok: false, error: err.message });
    }
  });

  app.post('/api/admin/api-keys', requireAdmin, async (req, res) => {
    try {
      const record = await storeManager.createApiKey(req.body || {});
      return res.status(201).json({ ok: true, apiKey: record });
    } catch (err) {
      return res.status(400).json({ ok: false, error: err.message });
    }
  });

  app.patch('/api/admin/api-keys/:id', requireAdmin, async (req, res) => {
    try {
      const record = await storeManager.updateApiKey(req.params.id, req.body || {});
      return res.json({ ok: true, apiKey: record });
    } catch (err) {
      return res.status(400).json({ ok: false, error: err.message });
    }
  });

  app.delete('/api/admin/api-keys/:id', requireAdmin, async (req, res) => {
    try {
      await storeManager.deleteApiKey(req.params.id);
      return res.json({ ok: true });
    } catch (err) {
      return res.status(400).json({ ok: false, error: err.message });
    }
  });

  app.post('/api/admin/api-keys/validate', requireAdmin, async (req, res) => {
    const apiKey = String(req.body?.api_key || req.body?.apiKey || '').trim();
    if (!apiKey || apiKey.length < 30 || /\s/.test(apiKey)) {
      return res.status(400).json({
        ok: false,
        valid: false,
        error: 'Erişim Anahtarı biçimi geçersiz (boşluksuz ve en az 30 karakter olmalı).',
      });
    }
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models?pageSize=1&key=${encodeURIComponent(apiKey)}`;
      const resp = await fetch(url, { signal: AbortSignal.timeout(10000) });
      if (resp.ok) {
        return res.json({ ok: true, valid: true, message: 'Anahtar Google Gemini API ile doğrulandı.' });
      }
      if (resp.status === 400 || resp.status === 401 || resp.status === 403) {
        return res.status(200).json({
          ok: true,
          valid: false,
          error: 'Google Gemini API bu anahtarı reddetti (geçersiz veya yetkisiz).',
        });
      }
      return res.status(200).json({
        ok: true,
        valid: false,
        error: `Doğrulama yanıtı alınamadı (HTTP ${resp.status}).`,
      });
    } catch {
      return res.status(502).json({
        ok: false,
        valid: false,
        error: 'Google Gemini doğrulama sunucusuna ulaşılamadı.',
      });
    }
  });

  app.get('/api/admin/api-keys/:id/qr', requireAdmin, async (req, res) => {
    try {
      const record = await storeManager.getApiKey(req.params.id);
      if (!record || !record.apiKey) {
        return res.status(404).json({ ok: false, error: 'API anahtarı bulunamadı.' });
      }

      const format = String(req.query.format || 'png').toLowerCase() === 'svg' ? 'svg' : 'png';
      const wantDownload = req.query.download === '1' || req.query.download === 'true';
      const filename = `milo-api-key-${slugifyQrName(record.label)}.${format}`;

      res.setHeader('Cache-Control', 'no-store');
      if (wantDownload) {
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      }

      if (format === 'svg') {
        const svg = await QRCode.toString(record.apiKey, {
          type: 'svg',
          errorCorrectionLevel: 'M',
          margin: 4,
          width: 600,
          color: { dark: '#000000', light: '#FFFFFF' },
        });
        res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
        return res.send(svg);
      }

      const png = await QRCode.toBuffer(record.apiKey, {
        type: 'png',
        errorCorrectionLevel: 'M',
        margin: 4,
        width: 1024,
        color: { dark: '#000000', light: '#FFFFFF' },
      });
      res.setHeader('Content-Type', 'image/png');
      return res.send(png);
    } catch (err) {
      return res.status(500).json({ ok: false, error: `QR üretilemedi: ${err.message}` });
    }
  });

  // Gismo App Backend Telemetry & CRM Proxy Routes
  const forwardTelemetry = async (res, pathSuffix, method = 'GET', body = undefined) => {
    const resp = await proxyGismoTelemetry(pathSuffix, method, body);
    if (!resp.ok) {
      return res.status(resp.status || 502).json({
        ok: false,
        unconfigured: Boolean(resp.unconfigured),
        error: resp.data?.error || resp.error || 'Telemetri sunucusuna ulaşılamadı.',
      });
    }
    return res.status(resp.status).json(resp.data);
  };

  app.get('/api/admin/telemetry/users', requireAdmin, (req, res) => {
    const q = encodeURIComponent(String(req.query.q || ''));
    forwardTelemetry(res, `/api/admin/users?q=${q}`);
  });

  app.get('/api/admin/telemetry/users/:id', requireAdmin, (req, res) => {
    forwardTelemetry(res, `/api/admin/users/${encodeURIComponent(req.params.id)}`);
  });

  app.post('/api/admin/telemetry/users/:id/link-robot', requireAdmin, (req, res) => {
    forwardTelemetry(res, `/api/admin/users/${encodeURIComponent(req.params.id)}/link-robot`, 'POST', req.body);
  });

  app.post('/api/admin/telemetry/users/:id/default-robot', requireAdmin, (req, res) => {
    forwardTelemetry(res, `/api/admin/users/${encodeURIComponent(req.params.id)}/default-robot`, 'POST', req.body);
  });

  app.delete('/api/admin/telemetry/users/:id/robots/:robotId', requireAdmin, (req, res) => {
    forwardTelemetry(
      res,
      `/api/admin/users/${encodeURIComponent(req.params.id)}/robots/${encodeURIComponent(req.params.robotId)}`,
      'DELETE'
    );
  });

  app.post('/api/admin/telemetry/users/:id/notes', requireAdmin, (req, res) => {
    forwardTelemetry(res, `/api/admin/users/${encodeURIComponent(req.params.id)}/notes`, 'POST', req.body);
  });

  app.delete('/api/admin/telemetry/notes/:noteId', requireAdmin, (req, res) => {
    forwardTelemetry(res, `/api/admin/notes/${encodeURIComponent(req.params.noteId)}`, 'DELETE');
  });

  app.post('/api/admin/telemetry/users/:id/issues', requireAdmin, (req, res) => {
    forwardTelemetry(res, `/api/admin/users/${encodeURIComponent(req.params.id)}/issues`, 'POST', req.body);
  });

  app.patch('/api/admin/telemetry/issues/:issueId', requireAdmin, (req, res) => {
    forwardTelemetry(res, `/api/admin/issues/${encodeURIComponent(req.params.issueId)}`, 'PATCH', req.body);
  });

  app.delete('/api/admin/telemetry/issues/:issueId', requireAdmin, (req, res) => {
    forwardTelemetry(res, `/api/admin/issues/${encodeURIComponent(req.params.issueId)}`, 'DELETE');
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

  const MILO_APP_STORE_URL =
    'https://apps.apple.com/tr/app/milo-masa%C3%BCst%C3%BC-ai-robotu/id6827336332';

  // Smart device-aware download page (/download)
  app.get(['/download', '/download/', '/download.html'], (req, res) => {
    if (req.path === '/download/') {
      return res.redirect(301, '/download');
    }
    const ua = String(req.get('user-agent') || '');
    const skipRedirect = req.query.stay === '1' || req.query.no_redirect === '1';
    res.set({
      Vary: 'User-Agent',
      'Cache-Control': 'no-store',
    });
    if (!skipRedirect && /\b(iPhone|iPod)\b/i.test(ua)) {
      return res.redirect(302, MILO_APP_STORE_URL);
    }
    return res.sendFile(path.join(ROOT_DIR, 'download.html'));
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
