(() => {
  'use strict';

  const APP_STORE_URL =
    'https://apps.apple.com/tr/app/milo-masa%C3%BCst%C3%BC-ai-robotu/id6827336332';

  function detectDeviceType() {
    const ua = String(navigator.userAgent || '');
    const platform = String(navigator.platform || '');
    const touchPoints = Number(navigator.maxTouchPoints || 0);

    if (/iPhone|iPad|iPod/i.test(ua) || (platform === 'MacIntel' && touchPoints > 1)) {
      return 'ios';
    }
    if (/Android/i.test(ua)) {
      return 'android';
    }
    return 'desktop';
  }

  function applyDownloadView(deviceType) {
    const eyebrow = document.getElementById('dl-eyebrow');
    const heading = document.getElementById('dl-heading');
    const lead = document.getElementById('dl-lead');
    const appStoreLink = document.getElementById('dl-appstore-link');
    const androidBadge = document.getElementById('dl-android-badge');
    const note = document.getElementById('dl-note');

    if (deviceType === 'ios') {
      if (eyebrow) eyebrow.textContent = 'App Store';
      if (heading) heading.textContent = "App Store'a Yönlendiriliyorsunuz";
      if (lead) {
        lead.textContent =
          'Otomatik yönlendirme başlamadıysa aşağıdaki butona dokunarak Milo iOS uygulamasını App Store üzerinden indirebilirsiniz.';
      }
      if (androidBadge) androidBadge.hidden = true;
      if (appStoreLink) appStoreLink.removeAttribute('target');
      if (note) note.hidden = true;

      const params = new URLSearchParams(window.location.search);
      const skipAutoRedirect = params.get('stay') === '1' || params.get('no_redirect') === '1';
      if (!skipAutoRedirect) {
        window.location.replace(APP_STORE_URL);
      }
      return;
    }

    if (deviceType === 'android') {
      if (eyebrow) eyebrow.textContent = 'Android İçin';
      if (heading) heading.textContent = 'Android Uygulaması Yakında';
      if (lead) {
        lead.textContent =
          "Milo Android uygulaması şu anda geliştiriliyor ve yakında Google Play'de yayınlanacak. Şu an için Milo uygulamasını yalnızca iPhone ve iPad cihazlarda kullanabilirsiniz.";
      }
      if (appStoreLink) appStoreLink.hidden = true;
      if (androidBadge) androidBadge.hidden = false;
      if (note) {
        note.innerHTML =
          'iOS cihaz kullanıyorsanız <a href="' +
          APP_STORE_URL +
          '" target="_blank" rel="noopener noreferrer" class="download-inline-link">App Store sayfasını inceleyebilirsiniz</a>.';
      }
      return;
    }

    // Desktop default: show both iOS download button and Android "Yakında" badge cleanly.
    if (appStoreLink) appStoreLink.hidden = false;
    if (androidBadge) androidBadge.hidden = false;
  }

  applyDownloadView(detectDeviceType());
})();
