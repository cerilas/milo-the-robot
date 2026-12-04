(() => {
  'use strict';

  const LANG_KEY = 'milo-lang';
  const mode = document.body?.dataset?.resultMode === 'fail' ? 'fail' : 'success';

  const COPY = {
    tr: {
      success: {
        title: 'Sipariş Alındı — Milo',
        eyebrow: 'PayTR Ödeme Sonucu',
        headingPaid: 'Siparişiniz Onaylandı',
        headingPending: 'Ödeme Doğrulaması Bekleniyor',
        leadPaid: 'Milo siparişiniz başarıyla alındı. Kutu hazırlığı tamamlandığında kargo takip bilgileriniz e-posta adresinize gönderilecek.',
        leadPending: 'PayTR tarafındaki işleminiz yönlendirildi. Banka bildirimi ulaştığında sipariş durumunuz otomatik güncellenecektir.',
        ctaPrimary: 'Kurulum Rehberini İncele ›',
        ctaSecondary: 'Ana Sayfaya Dön',
      },
      fail: {
        title: 'Ödeme Tamamlanamadı — Milo',
        eyebrow: 'PayTR Ödeme Sonucu',
        heading: 'Ödeme İşlemi Tamamlanamadı',
        lead: 'Kartınızdan herhangi bir tahsilat yapılmadı. Kart limitinizi, internet alışveriş izninizi veya 3D Secure şifrenizi kontrol ederek yeniden deneyebilirsiniz.',
        ctaPrimary: 'Ödemeyi Tekrar Dene ›',
        ctaSecondary: 'Ana Sayfaya Dön',
      },
      labels: {
        oid: 'Sipariş No',
        status: 'Durum',
        qty: 'Adet',
        total: 'Tutar (TL)',
        city: 'Teslimat İli',
        reason: 'Açıklama',
        statusMap: {
          paid: 'Ödeme Onaylandı',
          pending: 'Doğrulama Bekliyor',
          failed: 'Başarısız',
        },
      },
    },
    en: {
      success: {
        title: 'Order Confirmed — Milo',
        eyebrow: 'PayTR Payment Result',
        headingPaid: 'Your Order Is Confirmed',
        headingPending: 'Awaiting Payment Confirmation',
        leadPaid: 'Your Milo order has been confirmed. We will send tracking details to your email address once shipped.',
        leadPending: 'Your PayTR session returned successfully. Order status will update automatically as soon as the bank webhook arrives.',
        ctaPrimary: 'Open Quick Start Guide ›',
        ctaSecondary: 'Back to Home',
      },
      fail: {
        title: 'Payment Not Completed — Milo',
        eyebrow: 'PayTR Payment Result',
        heading: 'Payment Could Not Be Completed',
        lead: 'No charge was finalized. Please verify your card limit, online purchase permissions, or 3D Secure code and try again.',
        ctaPrimary: 'Try Payment Again ›',
        ctaSecondary: 'Back to Home',
      },
      labels: {
        oid: 'Order Ref',
        status: 'Status',
        qty: 'Quantity',
        total: 'Total (TRY)',
        city: 'City',
        reason: 'Reason',
        statusMap: {
          paid: 'Paid & Confirmed',
          pending: 'Pending Confirmation',
          failed: 'Failed',
        },
      },
    },
  };

  let lang = 'tr';
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === 'en' || saved === 'tr') lang = saved;
  } catch {
    // Ignore
  }

  const dict = COPY[lang];
  document.documentElement.lang = lang;
  document.title = dict[mode].title;

  const eyebrowEl = document.getElementById('pr-eyebrow');
  const headingEl = document.getElementById('pr-heading');
  const leadEl = document.getElementById('pr-lead');
  const cta1El = document.getElementById('pr-cta-primary');
  const cta2El = document.getElementById('pr-cta-secondary');
  const detailsEl = document.getElementById('pr-details');

  if (eyebrowEl) eyebrowEl.textContent = dict[mode].eyebrow;
  if (cta1El) cta1El.textContent = dict[mode].ctaPrimary;
  if (cta2El) cta2El.textContent = dict[mode].ctaSecondary;

  if (mode === 'fail') {
    if (headingEl) headingEl.textContent = dict.fail.heading;
    if (leadEl) leadEl.textContent = dict.fail.lead;
  } else {
    if (headingEl) headingEl.textContent = dict.success.headingPaid;
    if (leadEl) leadEl.textContent = dict.success.leadPaid;
  }

  const oid = new URLSearchParams(window.location.search).get('oid');
  if (!oid || !detailsEl) return;

  async function refreshOrder(attempt = 0) {
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(oid)}`, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok || !data?.ok || !data.order) return;

      const order = data.order;
      if (mode === 'success') {
        if (order.status === 'paid') {
          if (headingEl) headingEl.textContent = dict.success.headingPaid;
          if (leadEl) leadEl.textContent = dict.success.leadPaid;
        } else if (order.status === 'pending') {
          if (headingEl) headingEl.textContent = dict.success.headingPending;
          if (leadEl) leadEl.textContent = dict.success.leadPending;
          if (attempt < 5) {
            setTimeout(() => refreshOrder(attempt + 1), 2000);
          }
        }
      }

      const fmtTry = new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'tr-TR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(order.totalTry);

      const rows = [
        [dict.labels.oid, order.merchantOid],
        [dict.labels.status, dict.labels.statusMap[order.status] || order.status],
        [dict.labels.qty, String(order.quantity)],
        [dict.labels.total, `${fmtTry} TL`],
        [dict.labels.city, order.city || '—'],
      ];
      if (order.failureReason && mode === 'fail') {
        rows.push([dict.labels.reason, order.failureReason]);
      }

      detailsEl.innerHTML = '';
      rows.forEach(([k, v]) => {
        const dt = document.createElement('dt');
        dt.textContent = k;
        const dd = document.createElement('dd');
        dd.textContent = v;
        detailsEl.appendChild(dt);
        detailsEl.appendChild(dd);
      });
      detailsEl.hidden = false;
    } catch {
      // Non-fatal
    }
  }

  refreshOrder(0);
})();
