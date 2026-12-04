'use strict';

const nodemailer = require('nodemailer');

function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function normalizeTurkishPhone10(rawPhone) {
  if (!rawPhone || typeof rawPhone !== 'string') return null;
  let digits = rawPhone.replace(/\D/g, '');
  if (digits.startsWith('0090') && digits.length === 14) {
    digits = digits.slice(4);
  } else if (digits.startsWith('90') && digits.length === 12) {
    digits = digits.slice(2);
  } else if (digits.startsWith('0') && digits.length === 11) {
    digits = digits.slice(1);
  }
  if (digits.length === 10 && digits.startsWith('5')) {
    return digits;
  }
  return null;
}

function formatTry(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return '—';
  return `${new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 }).format(num)} TL`;
}

function resolveNotificationRuntime(dbSettings = {}) {
  const env = process.env;

  const smtpUrl = String(env.SMTP_URL || env.MAIL_URL || dbSettings.smtpUrl || '').trim();
  const smtpHost = String(env.SMTP_HOST || env.MAIL_HOST || dbSettings.smtpHost || '').trim();
  const smtpPortRaw = Number(env.SMTP_PORT || env.MAIL_PORT || dbSettings.smtpPort || 587);
  const smtpPort = Number.isFinite(smtpPortRaw) && smtpPortRaw > 0 ? smtpPortRaw : 587;
  const smtpSecureEnv = env.SMTP_SECURE ?? env.MAIL_SECURE;
  const smtpSecure =
    smtpSecureEnv !== undefined
      ? String(smtpSecureEnv).toLowerCase() === 'true' || smtpSecureEnv === '1'
      : dbSettings.smtpSecure !== undefined
        ? Boolean(dbSettings.smtpSecure)
        : smtpPort === 465;
  const smtpUser = String(env.SMTP_USER || env.SMTP_USERNAME || env.MAIL_USER || dbSettings.smtpUser || '').trim();
  const smtpPass = String(env.SMTP_PASS || env.SMTP_PASSWORD || env.MAIL_PASS || dbSettings.smtpPass || '').trim();
  const resendApiKey = String(env.RESEND_API_KEY || dbSettings.resendApiKey || '').trim();

  const rawFrom = String(
    env.MAIL_FROM ||
      env.SMTP_FROM ||
      dbSettings.mailFrom ||
      (smtpUser ? `CERİLAS <${smtpUser}>` : 'CERİLAS <support@cerilas.com>')
  ).trim();
  const mailFrom = rawFrom.includes('<') ? rawFrom : `CERİLAS <${rawFrom}>`;
  const replyTo = String(env.MAIL_REPLY_TO || 'support@cerilas.com').trim();

  const netgsmUsercode = String(env.NETGSM_USERCODE || dbSettings.netgsmUsercode || '').trim();
  const netgsmPassword = String(env.NETGSM_PASSWORD || dbSettings.netgsmPassword || '').trim();
  const netgsmHeader = String(env.NETGSM_HEADER || dbSettings.netgsmHeader || 'CERILAS AS').trim();
  const smsEnabled =
    env.ORDER_SMS_ENABLED !== undefined
      ? env.ORDER_SMS_ENABLED !== '0' && env.ORDER_SMS_ENABLED !== 'false'
      : dbSettings.smsEnabled !== false;
  const emailEnabled =
    env.ORDER_EMAIL_ENABLED !== undefined
      ? env.ORDER_EMAIL_ENABLED !== '0' && env.ORDER_EMAIL_ENABLED !== 'false'
      : dbSettings.emailEnabled !== false;

  const gismoBackendUrl = String(env.GISMO_BACKEND_URL || '').trim().replace(/\/+$/, '');
  const gismoBackendApiKey = String(env.GISMO_BACKEND_API_KEY || '').trim();

  const adminNotifyEmail = String(env.NOTIFY_ADMIN_EMAIL || dbSettings.adminNotifyEmail || '').trim();
  const adminNotifyPhone = String(env.NOTIFY_ADMIN_PHONE || dbSettings.adminNotifyPhone || '').trim();

  const hasSmtp = Boolean(smtpUrl || (smtpHost && smtpUser && smtpPass));
  const hasResend = Boolean(resendApiKey);
  const emailConfigured = Boolean(emailEnabled && (hasSmtp || hasResend));
  const smsConfigured = Boolean(smsEnabled && ((netgsmUsercode && netgsmPassword) || gismoBackendUrl));

  return {
    emailEnabled,
    smsEnabled,
    emailConfigured,
    smsConfigured,
    emailProvider: hasResend ? 'resend' : hasSmtp ? 'smtp' : 'unconfigured',
    smsProvider: netgsmUsercode && netgsmPassword ? 'netgsm-direct' : gismoBackendUrl ? 'gismo-backend-netgsm' : 'unconfigured',
    smtpUrl,
    smtpHost,
    smtpPort,
    smtpSecure,
    smtpUser,
    smtpPass,
    resendApiKey,
    mailFrom,
    replyTo,
    netgsmUsercode,
    netgsmPassword,
    netgsmHeader,
    gismoBackendUrl,
    gismoBackendApiKey,
    adminNotifyEmail,
    adminNotifyPhone,
  };
}

function buildOrderEmailContent(order, eventType = 'paid') {
  const isEn = order.lang === 'en';
  const c = order.customer || {};
  const oid = order.merchantOid || '—';
  const productName = order.productName || 'Milo Masaüstü Yapay Zeka Robotu';
  const qty = Number(order.quantity || 1);
  const totalText = formatTry(order.totalTry);
  const tracking = String(order.trackingCode || '').trim();
  const addressLine = [c.address, c.district, c.city].filter(Boolean).join(', ');
  const isShipped = eventType === 'shipped';

  const subject = isEn
    ? isShipped
      ? `CERILAS — Your Order Has Shipped (#${oid})`
      : `CERILAS — Order Confirmed (#${oid})`
    : isShipped
      ? `CERİLAS — Siparişiniz Kargoya Verildi (#${oid})`
      : `CERİLAS — Siparişiniz Alındı (#${oid})`;

  const headline = isEn
    ? isShipped
      ? 'Your Milo order is on the way.'
      : 'Thank you for your order.'
    : isShipped
      ? 'Siparişiniz kargoya verildi.'
      : 'Siparişiniz için teşekkür ederiz.';

  const lead = isEn
    ? isShipped
      ? `Hello ${c.fullName || 'Customer'}, your order ${oid} has been handed over to the courier.`
      : `Hello ${c.fullName || 'Customer'}, we have received and confirmed your payment for order ${oid}. We will notify you by email and SMS once it ships.`
    : isShipped
      ? `Merhaba ${c.fullName || 'Değerli Müşterimiz'}, ${oid} numaralı siparişiniz kargoya teslim edilmiştir.`
      : `Merhaba ${c.fullName || 'Değerli Müşterimiz'}, ${oid} numaralı siparişiniz ve ödemeniz onaylanmıştır. Ürünleriniz kargoya verildiğinde takip numaranızı ayrıca e-posta ve SMS ile paylaşacağız.`;

  const discountRowHtml = order.discountCode
    ? `<tr>
        <td style="padding:10px 0;border-bottom:1px solid #ececef;color:#6e6e73;font-size:14px;">${isEn ? 'Discount' : 'İndirim'} (${escHtml(order.discountCode)})</td>
        <td style="padding:10px 0;border-bottom:1px solid #ececef;color:#1d1d1f;font-size:14px;text-align:right;">-${escHtml(formatTry(order.discountTry))}</td>
      </tr>`
    : '';

  const trackingRowHtml = tracking
    ? `<tr>
        <td style="padding:10px 0;border-bottom:1px solid #ececef;color:#6e6e73;font-size:14px;">${isEn ? 'Tracking Code' : 'Kargo Takip Kodu'}</td>
        <td style="padding:10px 0;border-bottom:1px solid #ececef;color:#0071e3;font-weight:600;font-size:14px;text-align:right;font-family:monospace;">${escHtml(tracking)}</td>
      </tr>`
    : '';

  const html = `<!DOCTYPE html>
<html lang="${isEn ? 'en' : 'tr'}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f5f5f7;font-family:-apple-system,BlinkMacSystemFont,'Inter','Segoe UI',Roboto,sans-serif;color:#1d1d1f;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f5f5f7;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;background-color:#ffffff;border-radius:20px;border:1px solid #e5e5ea;overflow:hidden;">
          <tr>
            <td style="padding:28px 32px 20px;border-bottom:1px solid #f0f0f3;">
              <div style="font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:#6e6e73;font-weight:600;">CERİLAS &bull; MILO</div>
              <h1 style="margin:10px 0 8px;font-size:24px;line-height:1.25;font-weight:600;color:#1d1d1f;">${escHtml(headline)}</h1>
              <p style="margin:0;font-size:15px;line-height:1.6;color:#424245;">${escHtml(lead)}</p>
            </td>
          </tr>
          <tr>
            <td style="padding:22px 32px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="padding:10px 0;border-bottom:1px solid #ececef;color:#6e6e73;font-size:14px;">${isEn ? 'Order Number' : 'Sipariş Numarası'}</td>
                  <td style="padding:10px 0;border-bottom:1px solid #ececef;color:#1d1d1f;font-weight:600;font-size:14px;text-align:right;font-family:monospace;">${escHtml(oid)}</td>
                </tr>
                <tr>
                  <td style="padding:10px 0;border-bottom:1px solid #ececef;color:#6e6e73;font-size:14px;">${isEn ? 'Product' : 'Ürün'}</td>
                  <td style="padding:10px 0;border-bottom:1px solid #ececef;color:#1d1d1f;font-size:14px;text-align:right;">${escHtml(productName)} &times; ${qty}</td>
                </tr>
                ${discountRowHtml}
                ${trackingRowHtml}
                <tr>
                  <td style="padding:12px 0;border-bottom:1px solid #ececef;color:#1d1d1f;font-weight:600;font-size:15px;">${isEn ? 'Total Paid' : 'Toplam Tutar'}</td>
                  <td style="padding:12px 0;border-bottom:1px solid #ececef;color:#1d1d1f;font-weight:600;font-size:16px;text-align:right;">${escHtml(totalText)}</td>
                </tr>
              </table>

              <div style="margin-top:20px;padding:16px;border-radius:14px;background-color:#f9f9fb;border:1px solid #ececef;">
                <div style="font-size:12px;text-transform:uppercase;letter-spacing:0.06em;color:#6e6e73;margin-bottom:6px;font-weight:600;">${isEn ? 'Delivery Details' : 'Teslimat Bilgileri'}</div>
                <div style="font-size:14px;line-height:1.55;color:#1d1d1f;">
                  <strong>${escHtml(c.fullName || '')}</strong><br>
                  ${escHtml(addressLine)}<br>
                  ${escHtml(c.phone || '')}
                </div>
              </div>

              <div style="margin-top:24px;">
                <a href="https://milo.cerilas.com/quickstart.html" style="display:inline-block;padding:11px 22px;border-radius:999px;background-color:#0071e3;color:#ffffff;text-decoration:none;font-size:14px;font-weight:500;">
                  ${isEn ? 'View Milo Setup Guide' : 'Kurulum Rehberini İncele'}
                </a>
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 32px;background-color:#fafafa;border-top:1px solid #f0f0f3;font-size:12px;line-height:1.6;color:#6e6e73;">
              ${isEn ? 'Questions about your order?' : 'Siparişinizle ilgili her türlü sorunuz için:'}
              <a href="mailto:support@cerilas.com" style="color:#0071e3;text-decoration:none;">support@cerilas.com</a><br>
              &copy; 2026 CERİLAS &middot; <a href="https://milo.cerilas.com" style="color:#6e6e73;text-decoration:none;">milo.cerilas.com</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = [
    headline,
    '',
    lead,
    '',
    `${isEn ? 'Order No' : 'Sipariş No'}: ${oid}`,
    `${isEn ? 'Product' : 'Ürün'}: ${productName} x ${qty}`,
    order.discountCode ? `${isEn ? 'Discount' : 'İndirim'}: ${order.discountCode} (-${formatTry(order.discountTry)})` : '',
    tracking ? `${isEn ? 'Tracking Code' : 'Kargo Takip Kodu'}: ${tracking}` : '',
    `${isEn ? 'Total' : 'Tutar'}: ${totalText}`,
    `${isEn ? 'Address' : 'Adres'}: ${c.fullName || ''} - ${addressLine} (${c.phone || ''})`,
    '',
    'CERİLAS | support@cerilas.com | https://milo.cerilas.com',
  ]
    .filter(Boolean)
    .join('\n');

  return { subject, html, text };
}

function buildOrderSmsText(order, eventType = 'paid') {
  const name = String(order.customer?.fullName || 'Degerli Musterimiz').trim();
  const oid = order.merchantOid || '';
  const product = String(order.productName || 'Milo').trim();
  const qty = Number(order.quantity || 1);
  const total = formatTry(order.totalTry);
  const tracking = String(order.trackingCode || '').trim();

  if (eventType === 'shipped') {
    return `Sayin ${name}, ${oid} nolu CERILAS siparisiniz kargoya verilmistir.${tracking ? ` Takip kodu: ${tracking}.` : ''} Bilgi: support@cerilas.com`;
  }

  return `Sayin ${name}, CERILAS uzerinden verdiginiz ${oid} nolu ${product}${qty > 1 ? ` (${qty} adet)` : ''} siparisiniz (${total}) onaylanmistir. Kargoya verildiginde bilgi iletecegiz.`;
}

async function sendEmailRaw({ to, subject, text, html, runtime }) {
  if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
    return { sent: false, skipped: true, error: 'Geçerli müşteri e-posta adresi yok.' };
  }
  if (!runtime.emailEnabled) {
    return { sent: false, skipped: true, error: 'E-posta bildirimleri devre dışı.' };
  }
  if (!runtime.emailConfigured) {
    return {
      sent: false,
      skipped: true,
      error: 'E-posta altyapısı yapılandırılmamış (SMTP_* veya RESEND_API_KEY gerekli).',
    };
  }

  if (runtime.resendApiKey) {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${runtime.resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: runtime.mailFrom,
        reply_to: runtime.replyTo,
        to: [to],
        subject,
        html,
        text,
      }),
      signal: AbortSignal.timeout(10000),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.message || data?.error || `Resend HTTP ${res.status}`);
    }
    return { sent: true, provider: 'resend', messageId: data?.id || null };
  }

  const transportConfig = runtime.smtpUrl
    ? runtime.smtpUrl
    : {
        host: runtime.smtpHost,
        port: runtime.smtpPort,
        secure: runtime.smtpSecure,
        auth: {
          user: runtime.smtpUser,
          pass: runtime.smtpPass,
        },
      };

  const transporter = nodemailer.createTransport(transportConfig);
  const info = await transporter.sendMail({
    from: runtime.mailFrom,
    replyTo: runtime.replyTo,
    to,
    subject,
    text,
    html,
  });
  return { sent: true, provider: 'smtp', messageId: info?.messageId || null };
}

async function sendSmsRaw({ phone, message, runtime }) {
  const digits10 = normalizeTurkishPhone10(phone);
  if (!digits10) {
    return { sent: false, skipped: true, error: 'Geçerli cep telefonu numarası bulunamadı.' };
  }
  if (!runtime.smsEnabled) {
    return { sent: false, skipped: true, error: 'SMS bildirimleri devre dışı.' };
  }

  // 1) Direct NetGSM if configured on milo-the-robot
  if (runtime.netgsmUsercode && runtime.netgsmPassword) {
    const authString = Buffer.from(`${runtime.netgsmUsercode}:${runtime.netgsmPassword}`).toString('base64');
    const res = await fetch('https://api.netgsm.com.tr/sms/rest/v2/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Basic ${authString}`,
      },
      body: JSON.stringify({
        msgheader: runtime.netgsmHeader || 'CERILAS AS',
        messages: [{ msg: message, no: digits10 }],
        encoding: 'TR',
        iysfilter: '0',
      }),
      signal: AbortSignal.timeout(10000),
    });
    const data = await res.json().catch(() => ({}));
    if (data && data.code === '00') {
      return { sent: true, provider: 'netgsm-direct', header: runtime.netgsmHeader };
    }
    throw new Error(data?.description || `NetGSM hata kodu: ${data?.code || res.status}`);
  }

  // 2) Existing Cerilas NetGSM bridge via gismo-app-backend (/api/admin/notify-sms)
  if (runtime.gismoBackendUrl) {
    const headers = { 'Content-Type': 'application/json' };
    if (runtime.gismoBackendApiKey) {
      headers['x-api-key'] = runtime.gismoBackendApiKey;
    }
    const res = await fetch(`${runtime.gismoBackendUrl}/api/admin/notify-sms`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ phone: digits10, message }),
      signal: AbortSignal.timeout(10000),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data?.ok) {
      return { sent: true, provider: 'gismo-backend-netgsm', header: data.header || 'CERILAS AS' };
    }
    throw new Error(data?.error || `Backend SMS HTTP ${res.status}`);
  }

  return {
    sent: false,
    skipped: true,
    error: 'SMS altyapısı yapılandırılmamış (NETGSM_* veya GISMO_BACKEND_URL gerekli).',
  };
}

async function notifyOrderCustomer(order, eventType = 'paid', dbSettings = {}) {
  const runtime = resolveNotificationRuntime(dbSettings);
  const emailContent = buildOrderEmailContent(order, eventType);
  const smsText = buildOrderSmsText(order, eventType);

  const [emailSettled, smsSettled] = await Promise.allSettled([
    sendEmailRaw({
      to: order.customer?.email || '',
      subject: emailContent.subject,
      text: emailContent.text,
      html: emailContent.html,
      runtime,
    }),
    sendSmsRaw({
      phone: order.customer?.phone || '',
      message: smsText,
      runtime,
    }),
  ]);

  const emailResult =
    emailSettled.status === 'fulfilled'
      ? emailSettled.value
      : { sent: false, skipped: false, error: emailSettled.reason?.message || 'E-posta gönderilemedi.' };

  const smsResult =
    smsSettled.status === 'fulfilled'
      ? smsSettled.value
      : { sent: false, skipped: false, error: smsSettled.reason?.message || 'SMS gönderilemedi.' };

  // Optional internal copy to admin/ops team if configured
  if (eventType === 'paid') {
    if (runtime.adminNotifyEmail) {
      sendEmailRaw({
        to: runtime.adminNotifyEmail,
        subject: `[CERİLAS Yeni Sipariş] #${order.merchantOid} (${formatTry(order.totalTry)})`,
        text: emailContent.text,
        html: emailContent.html,
        runtime,
      }).catch((err) => console.warn('[notifications] admin email copy skipped:', err.message));
    }
    if (runtime.adminNotifyPhone) {
      sendSmsRaw({
        phone: runtime.adminNotifyPhone,
        message: `Yeni Milo siparisi: #${order.merchantOid} - ${order.customer?.fullName || ''} (${formatTry(order.totalTry)})`,
        runtime,
      }).catch((err) => console.warn('[notifications] admin sms copy skipped:', err.message));
    }
  }

  return {
    event: eventType,
    at: new Date().toISOString(),
    email: {
      to: order.customer?.email || '',
      ...emailResult,
    },
    sms: {
      to: order.customer?.phone || '',
      ...smsResult,
    },
  };
}

module.exports = {
  resolveNotificationRuntime,
  notifyOrderCustomer,
  sendEmailRaw,
  sendSmsRaw,
};
