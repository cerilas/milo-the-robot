(() => {
  'use strict';

  const LANG_STORAGE_KEY = 'milo-lang';
  const MAX_QTY = 10;

  const COPY = {
    tr: {
      pageTitle: 'Milo Sipariş ve Güvenli Ödeme — PayTR',
      skip: 'Ödeme formuna atla',
      langBtn: 'EN',
      langAria: 'Switch language to English',
      nav: {
        home: 'Ana Sayfa',
        quickstart: 'Kurulum Rehberi',
        support: 'Destek',
        back: '‹ Mağazaya Dön',
      },
      hero: {
        eyebrow: 'Resmi Milo Mağazası • PayTR Güvencesi',
        title: 'Milo Siparişini Tamamla',
        lead: 'Ürün başlangıç fiyatı $100 USD üzerinden güncel döviz kuru ile anlık TL’ye çevrilir ve PayTR 256-bit SSL korumalı ödeme ekranında tamamlanır.',
      },
      steps: {
        shipping: 'Teslimat Bilgileri',
        payment: 'PayTR Güvenli Ödeme',
        confirm: 'Sipariş Onayı',
      },
      summary: {
        inStock: 'Stoktan Aynı Gün / Ertesi Gün Kargo',
        productTitle: 'Milo Masaüstü Yapay Zeka Robotu',
        productSub: 'Kutu içi Karekod Erişim Kartı + Örgülü USB-C Kablo dahil',
        qtyLabel: 'Sipariş Adedi',
        baseUsdLabel: 'Baz Fiyat (USD)',
        fxRateLabel: 'Güncel Kur',
        unitTryLabel: 'Birim Fiyat (TL)',
        shippingLabel: 'Kargo (Yurtiçi)',
        shippingFree: 'Ücretsiz',
        totalLabel: 'Toplam Ödenecek (TL)',
        perk1: 'Kutu içinden çıkan Karekod Erişim Kartı ile 3 dakikada kurulum',
        perk2: 'PayTR 3D Secure & tüm kredi/banka kartlarına taksit',
        perk3: '14 gün koşulsuz iade ve 2 yıl Cerilas donanım garantisi',
        fxLiveText: 'Canlı kur ({source}) üzerinden $100 USD baz alınarak dinamik hesaplandı.',
        fxFallbackText: 'Yedek kur referansı üzerinden $100 USD baz alınarak hesaplandı.',
      },
      warn: {
        title: 'PayTR Mağaza Bilgileri Bekleniyor',
        body: 'Sunucuda henüz PAYTR_MERCHANT_ID, PAYTR_MERCHANT_KEY ve PAYTR_MERCHANT_SALT tanımlanmamış. Bilgileri .env veya Railway değişkenlerine eklediğiniz anda canlı ödeme iframe’i otomatik aktif olur.',
      },
      form: {
        heading: 'İletişim ve Teslimat Bilgileri',
        fullName: 'Ad Soyad *',
        fullNamePh: 'Örn. Deniz Yılmaz',
        phone: 'Telefon *',
        phonePh: '05XX XXX XX XX',
        email: 'E-posta Adresi *',
        emailPh: 'siparis@ornek.com',
        city: 'İl *',
        cityPh: 'İstanbul',
        district: 'İlçe',
        districtPh: 'Kadıköy',
        address: 'Açık Teslimat Adresi *',
        addressPh: 'Mahalle, sokak, bina no, daire no',
        note: 'Sipariş / Kargo Notu (İsteğe bağlı)',
        notePh: 'Teslimat saati veya kurumsal fatura bilgisi',
        termsHtml: '<a href="terms.html" target="_blank" rel="noopener">Mesafeli Satış Koşullarını</a> ve <a href="privacy.html" target="_blank" rel="noopener">Gizlilik / KVKK Politikası</a>’nı okudum, onaylıyorum.',
        submit: 'PayTR Güvenli Ödemeye Geç',
        submitting: 'PayTR Oturumu Hazırlanıyor...',
        trustNote: 'Kart bilgileriniz PayTR sunucularında 3D Secure ile şifrelenir; Milo sunucularında saklanmaz.',
      },
      iframe: {
        oidLabel: 'Sipariş Referansı:',
        editBtn: '‹ Bilgileri Düzenle',
      },
      footer: {
        copy: '© 2026 Milo by Cerilas. Tüm hakları saklıdır.',
        terms: 'Kullanım Koşulları',
        privacy: 'Gizlilik',
        support: 'Destek',
      },
      errors: {
        fullName: 'Lütfen adınızı ve soyadınızı eksiksiz girin (en az 3 karakter).',
        email: 'Lütfen geçerli bir e-posta adresi girin.',
        phone: 'Lütfen geçerli bir telefon numarası girin (en az 10 hane).',
        city: 'Lütfen il bilgisini girin.',
        address: 'Lütfen açık teslimat adresinizi girin (en az 10 karakter).',
        terms: 'Lütfen Mesafeli Satış ve KVKK bilgilendirmesini onaylayın.',
        network: 'Sunucuya bağlanırken bir hata oluştu. Lütfen tekrar deneyin.',
      },
    },
    en: {
      pageTitle: 'Order Milo & Secure Checkout — PayTR',
      skip: 'Skip to checkout form',
      langBtn: 'TR',
      langAria: 'Dili Türkçe yap',
      nav: {
        home: 'Home',
        quickstart: 'Quick Start',
        support: 'Support',
        back: '‹ Back to Store',
      },
      hero: {
        eyebrow: 'Official Milo Store • Secured by PayTR',
        title: 'Complete Your Milo Order',
        lead: 'Anchored at $100 USD, pricing converts dynamically to TRY using the live exchange rate and completes inside PayTR’s 256-bit SSL checkout.',
      },
      steps: {
        shipping: 'Shipping Details',
        payment: 'PayTR Payment',
        confirm: 'Confirmation',
      },
      summary: {
        inStock: 'Ready to Ship in 1 Business Day',
        productTitle: 'Milo Desktop AI Companion Robot',
        productSub: 'Includes QR Access Key Card + Braided USB-C Cable',
        qtyLabel: 'Quantity',
        baseUsdLabel: 'Base Price (USD)',
        fxRateLabel: 'Live FX Rate',
        unitTryLabel: 'Unit Price (TRY)',
        shippingLabel: 'Shipping',
        shippingFree: 'Free',
        totalLabel: 'Total Due (TRY)',
        perk1: '3-minute setup using the included QR Access Key Card inside the box',
        perk2: 'PayTR 3D Secure & installment options on supported cards',
        perk3: '14-day return window & 2-year Cerilas hardware warranty',
        fxLiveText: 'Dynamically calculated from $100 USD via live FX feed ({source}).',
        fxFallbackText: 'Calculated from $100 USD using backup exchange rate.',
      },
      warn: {
        title: 'PayTR Merchant Keys Required',
        body: 'PAYTR_MERCHANT_ID, PAYTR_MERCHANT_KEY and PAYTR_MERCHANT_SALT are not set on the server yet. Add them in .env or Railway variables to activate the live PayTR payment iframe.',
      },
      form: {
        heading: 'Contact & Delivery Details',
        fullName: 'Full Name *',
        fullNamePh: 'e.g. Deniz Yilmaz',
        phone: 'Phone *',
        phonePh: '+90 5XX XXX XX XX',
        email: 'Email Address *',
        emailPh: 'orders@example.com',
        city: 'City *',
        cityPh: 'Istanbul',
        district: 'District',
        districtPh: 'Kadikoy',
        address: 'Full Delivery Address *',
        addressPh: 'Street, building, apartment number',
        note: 'Order / Delivery Note (Optional)',
        notePh: 'Preferred delivery window or invoice note',
        termsHtml: 'I have read and agree to the <a href="terms.html" target="_blank" rel="noopener">Terms of Sale</a> and <a href="privacy.html" target="_blank" rel="noopener">Privacy Policy</a>.',
        submit: 'Continue to PayTR Payment',
        submitting: 'Preparing PayTR Session...',
        trustNote: 'Card credentials are encrypted directly on PayTR 3D Secure servers and never stored by Milo.',
      },
      iframe: {
        oidLabel: 'Order Reference:',
        editBtn: '‹ Edit Details',
      },
      footer: {
        copy: '© 2026 Milo by Cerilas. All rights reserved.',
        terms: 'Terms of Use',
        privacy: 'Privacy',
        support: 'Support',
      },
      errors: {
        fullName: 'Please enter your full name (minimum 3 characters).',
        email: 'Please enter a valid email address.',
        phone: 'Please enter a valid phone number (at least 10 digits).',
        city: 'Please enter your city.',
        address: 'Please enter your full delivery address (minimum 10 characters).',
        terms: 'Please accept the Terms of Sale and Privacy Policy.',
        network: 'Could not reach checkout server. Please try again.',
      },
    },
  };

  let currentLang = getSavedLang();
  let quantity = 1;
  let pricingState = null;
  let paytrConfigured = true;
  let isSubmitting = false;

  const qtyMinusBtn = document.getElementById('co-qty-minus');
  const qtyPlusBtn = document.getElementById('co-qty-plus');
  const qtyOutput = document.getElementById('co-qty-value');
  const baseUsdEl = document.getElementById('co-base-usd');
  const fxRateEl = document.getElementById('co-fx-rate');
  const unitTryEl = document.getElementById('co-unit-try');
  const totalTryEl = document.getElementById('co-total-try');
  const fxMetaEl = document.getElementById('co-fx-meta');
  const langBtn = document.getElementById('co-lang-btn');
  const configWarnEl = document.getElementById('co-config-warning');
  const globalErrorEl = document.getElementById('co-global-error');
  const globalErrorTextEl = document.getElementById('co-global-error-text');
  const formEl = document.getElementById('checkout-form');
  const submitBtn = document.getElementById('co-submit-btn');
  const submitLabelEl = document.getElementById('co-submit-label');
  const paytrStepEl = document.getElementById('paytr-step');
  const paytrIframeEl = document.getElementById('paytriframe');
  const paytrOidEl = document.getElementById('paytr-oid-value');
  const paytrBackBtn = document.getElementById('paytr-back-btn');
  const stepPill1 = document.getElementById('step-pill-1');
  const stepPill2 = document.getElementById('step-pill-2');

  function getSavedLang() {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === 'en' || saved === 'tr') return saved;
    } catch {
      // Ignore storage access errors
    }
    return 'tr';
  }

  function lookup(dict, path) {
    return path.split('.').reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), dict);
  }

  function formatTry(amount) {
    const locale = currentLang === 'en' ? 'en-US' : 'tr-TR';
    const num = new Intl.NumberFormat(locale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
    return `${num} TL`;
  }

  function formatUsd(amount) {
    return `$${Number(amount).toFixed(2)} USD`;
  }

  function applyTranslations() {
    const dict = COPY[currentLang];
    document.documentElement.lang = currentLang;
    document.title = dict.pageTitle;
    if (langBtn) {
      langBtn.textContent = dict.langBtn;
      langBtn.setAttribute('aria-label', dict.langAria);
    }

    document.querySelectorAll('[data-co-i18n]').forEach((el) => {
      const val = lookup(dict, el.getAttribute('data-co-i18n'));
      if (typeof val === 'string') el.textContent = val;
    });
    document.querySelectorAll('[data-co-i18n-html]').forEach((el) => {
      const val = lookup(dict, el.getAttribute('data-co-i18n-html'));
      if (typeof val === 'string') el.innerHTML = val;
    });
    document.querySelectorAll('[data-co-i18n-placeholder]').forEach((el) => {
      const val = lookup(dict, el.getAttribute('data-co-i18n-placeholder'));
      if (typeof val === 'string') el.setAttribute('placeholder', val);
    });

    renderPricing();
  }

  function renderPricing() {
    if (!pricingState) return;
    const dict = COPY[currentLang];

    // Recompute exact kuruş-aligned total locally when stepper clicks faster than fetch
    const unitKurus = pricingState.unitAmountKurus;
    const unitTry = unitKurus / 100;
    const totalTry = (unitKurus * quantity) / 100;
    const totalUsd = pricingState.basePriceUsd * quantity;

    if (qtyOutput) qtyOutput.textContent = String(quantity);
    if (qtyMinusBtn) qtyMinusBtn.disabled = quantity <= 1;
    if (qtyPlusBtn) qtyPlusBtn.disabled = quantity >= MAX_QTY;

    if (baseUsdEl) baseUsdEl.textContent = `${formatUsd(pricingState.basePriceUsd)} × ${quantity} = ${formatUsd(totalUsd)}`;
    if (fxRateEl) fxRateEl.textContent = `1 USD = ${pricingState.fxRate.toFixed(4)} TRY`;
    if (unitTryEl) unitTryEl.textContent = formatTry(unitTry);
    if (totalTryEl) totalTryEl.textContent = formatTry(totalTry);

    if (fxMetaEl) {
      const tpl = pricingState.fxLive ? dict.summary.fxLiveText : dict.summary.fxFallbackText;
      fxMetaEl.textContent = tpl.replace('{source}', pricingState.fxSource);
    }

    if (submitLabelEl && !isSubmitting) {
      submitLabelEl.textContent = `${dict.form.submit} (${formatTry(totalTry)})`;
    }
  }

  async function loadPricing(qty = quantity) {
    try {
      const res = await fetch(`/api/pricing?qty=${encodeURIComponent(qty)}`, { cache: 'no-store' });
      const data = await res.json();
      if (data?.ok && data.pricing) {
        pricingState = data.pricing;
        paytrConfigured = Boolean(data.paytrConfigured);
        if (configWarnEl) {
          configWarnEl.hidden = paytrConfigured;
        }
        renderPricing();
      }
    } catch {
      // Keep UI functional even if pricing poll temporarily fails
    }
  }

  function clearFieldErrors() {
    const fieldMap = ['fullName', 'email', 'phone', 'city', 'address', 'terms'];
    fieldMap.forEach((key) => {
      const errEl = document.getElementById(`co-${key}-error`);
      const inputEl = document.getElementById(`co-${key}`);
      if (errEl) errEl.textContent = '';
      if (inputEl) inputEl.removeAttribute('aria-invalid');
    });
    if (globalErrorEl) globalErrorEl.hidden = true;
  }

  function setFieldError(key, msg) {
    const mappedKey = key === 'termsAccepted' ? 'terms' : key;
    const errEl = document.getElementById(`co-${mappedKey}-error`);
    const inputEl = document.getElementById(`co-${mappedKey}`);
    if (errEl) errEl.textContent = msg;
    if (inputEl) inputEl.setAttribute('aria-invalid', 'true');
  }

  function showGlobalError(message) {
    if (!globalErrorEl || !globalErrorTextEl) return;
    globalErrorTextEl.textContent = message;
    globalErrorEl.hidden = false;
    globalErrorEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function validateForm() {
    clearFieldErrors();
    const errs = COPY[currentLang].errors;
    const fullName = formEl.fullName.value.trim();
    const email = formEl.email.value.trim();
    const phoneDigits = formEl.phone.value.replace(/\D/g, '');
    const city = formEl.city.value.trim();
    const address = formEl.address.value.trim();
    const termsAccepted = formEl.termsAccepted.checked;

    let firstInvalid = null;
    const mark = (fieldKey, msg, inputEl) => {
      setFieldError(fieldKey, msg);
      if (!firstInvalid && inputEl) firstInvalid = inputEl;
    };

    if (fullName.length < 3) mark('fullName', errs.fullName, formEl.fullName);
    if (phoneDigits.length < 10) mark('phone', errs.phone, formEl.phone);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) mark('email', errs.email, formEl.email);
    if (city.length < 2) mark('city', errs.city, formEl.city);
    if (address.length < 10) mark('address', errs.address, formEl.address);
    if (!termsAccepted) mark('terms', errs.terms, formEl.termsAccepted);

    if (firstInvalid) {
      firstInvalid.focus();
      return false;
    }
    return true;
  }

  function showPaytrStep(iframeUrl, merchantOid) {
    if (formEl) formEl.hidden = true;
    if (paytrStepEl) paytrStepEl.hidden = false;
    if (paytrOidEl) paytrOidEl.textContent = merchantOid;
    if (paytrIframeEl) {
      paytrIframeEl.src = iframeUrl;
      paytrIframeEl.addEventListener(
        'load',
        () => {
          if (typeof window.iFrameResize === 'function') {
            try {
              window.iFrameResize({}, '#paytriframe');
            } catch {
              // Ignore resize helper errors in restricted frames
            }
          }
        },
        { once: true }
      );
    }
    if (stepPill1) stepPill1.classList.remove('is-active');
    if (stepPill2) stepPill2.classList.add('is-active');
    paytrStepEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function showShippingStep() {
    if (paytrStepEl) paytrStepEl.hidden = true;
    if (paytrIframeEl) paytrIframeEl.src = 'about:blank';
    if (formEl) formEl.hidden = false;
    if (stepPill2) stepPill2.classList.remove('is-active');
    if (stepPill1) stepPill1.classList.add('is-active');
  }

  // Event bindings
  if (qtyMinusBtn) {
    qtyMinusBtn.addEventListener('click', () => {
      if (quantity > 1) {
        quantity -= 1;
        renderPricing();
        loadPricing(quantity);
      }
    });
  }

  if (qtyPlusBtn) {
    qtyPlusBtn.addEventListener('click', () => {
      if (quantity < MAX_QTY) {
        quantity += 1;
        renderPricing();
        loadPricing(quantity);
      }
    });
  }

  if (langBtn) {
    langBtn.addEventListener('click', () => {
      currentLang = currentLang === 'tr' ? 'en' : 'tr';
      try {
        localStorage.setItem(LANG_STORAGE_KEY, currentLang);
      } catch {
        // Ignore storage error
      }
      applyTranslations();
    });
  }

  if (paytrBackBtn) {
    paytrBackBtn.addEventListener('click', showShippingStep);
  }

  if (formEl) {
    formEl.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (isSubmitting || !validateForm()) return;

      isSubmitting = true;
      if (submitBtn) submitBtn.disabled = true;
      if (submitLabelEl) submitLabelEl.textContent = COPY[currentLang].form.submitting;

      try {
        const payload = {
          fullName: formEl.fullName.value.trim(),
          email: formEl.email.value.trim(),
          phone: formEl.phone.value.trim(),
          city: formEl.city.value.trim(),
          district: formEl.district.value.trim(),
          address: formEl.address.value.trim(),
          note: formEl.note.value.trim(),
          quantity,
          lang: currentLang,
          termsAccepted: formEl.termsAccepted.checked,
        };

        const res = await fetch('/api/orders/checkout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();

        if (!res.ok || !data?.ok) {
          if (data?.errors && typeof data.errors === 'object') {
            Object.entries(data.errors).forEach(([k, msg]) => setFieldError(k, msg));
          }
          if (data?.code === 'PAYTR_NOT_CONFIGURED' && configWarnEl) {
            configWarnEl.hidden = false;
          }
          showGlobalError(data?.error || COPY[currentLang].errors.network);
          return;
        }

        if (data.pricing) {
          pricingState = data.pricing;
          renderPricing();
        }
        showPaytrStep(data.iframeUrl, data.merchantOid);
      } catch {
        showGlobalError(COPY[currentLang].errors.network);
      } finally {
        isSubmitting = false;
        if (submitBtn) submitBtn.disabled = false;
        renderPricing();
      }
    });
  }

  // Optional ?qty= preset support from URL
  const params = new URLSearchParams(window.location.search);
  const initialQty = Number(params.get('qty'));
  if (Number.isInteger(initialQty) && initialQty >= 1 && initialQty <= MAX_QTY) {
    quantity = initialQty;
  }

  applyTranslations();
  loadPricing(quantity);
})();
