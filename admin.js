(() => {
  'use strict';

  const loginView = document.getElementById('admin-login-view');
  const workspaceEl = document.getElementById('admin-workspace');
  const navTabsEl = document.getElementById('admin-nav-tabs');
  const refreshBtn = document.getElementById('admin-refresh-btn');
  const logoutBtn = document.getElementById('admin-logout-btn');
  const devHintEl = document.getElementById('admin-dev-hint');
  const loginForm = document.getElementById('admin-login-form');
  const loginErrEl = document.getElementById('admin-login-error');
  const loginErrText = document.getElementById('admin-login-error-text');

  const tabBtns = document.querySelectorAll('.admin-tab-btn');
  const panels = {
    orders: document.getElementById('tab-orders'),
    products: document.getElementById('tab-products'),
    discounts: document.getElementById('tab-discounts'),
    apikeys: document.getElementById('tab-apikeys'),
    users: document.getElementById('tab-users'),
  };

  let activeTab = 'orders';
  let ordersCache = [];
  let apiKeysCache = [];
  let usersCache = [];
  let unassignedRobotsCache = [];
  let activeUserFilter = 'all';

  const APIKEY_STATUS_LABELS = {
    ready: 'Hazır',
    assigned: 'Verildi / Kullanımda',
    revoked: 'İptal',
  };

  const STATUS_LABELS = {
    pending: 'Ödeme Bekliyor',
    paid: 'Ödendi',
    preparing: 'Hazırlanıyor',
    shipped: 'Kargoda',
    delivered: 'Teslim Edildi',
    failed: 'Başarısız',
    cancelled: 'İptal',
  };

  const AUTH_LABELS = {
    apple: 'Apple ile Giriş',
    google: 'Google ile Giriş',
    phone_email: 'Telefon + E-posta',
  };

  const COMMAND_LABELS = {
    F: 'İleri (F)',
    B: 'Geri (B)',
    L: 'Sola Dön (L)',
    R: 'Sağa Dön (R)',
    S: 'Dur (S)',
    A: 'AP / Wi-Fi Sıfırla (A)',
  };

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatTry(val) {
    if (val === null || val === undefined || Number.isNaN(Number(val))) return '—';
    return `${new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 }).format(Number(val))} TL`;
  }

  function formatDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    return new Intl.DateTimeFormat('tr-TR', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(d);
  }

  function formatDuration(sec) {
    const n = Number(sec);
    if (!Number.isFinite(n) || n <= 0) return '—';
    if (n < 60) return `${n} sn`;
    const mins = Math.floor(n / 60);
    const remSec = n % 60;
    if (mins < 60) return remSec ? `${mins} dk ${remSec} sn` : `${mins} dk`;
    const hrs = Math.floor(mins / 60);
    const remMins = mins % 60;
    return `${hrs} sa ${remMins} dk`;
  }

  function formatRelativeDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    const diffSec = Math.round((Date.now() - d.getTime()) / 1000);
    if (diffSec < 60) return 'Az önce';
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin} dk önce`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr} sa önce`;
    const diffDay = Math.floor(diffHr / 24);
    if (diffDay < 7) return `${diffDay} gün önce`;
    return formatDate(iso);
  }

  function getBatteryDisplay(robot, includeVoltage = false) {
    const pct = robot?.batteryPercent;
    if (pct === null || pct === undefined || Number.isNaN(Number(pct))) {
      return { text: '—', cls: '' };
    }
    const n = Number(pct);
    const cls = n <= 20 ? 'is-low' : 'is-good';
    const volt = includeVoltage && robot?.batteryVoltage ? ` · ${robot.batteryVoltage}V` : '';
    return { text: `%${n}${volt}`, cls };
  }

  function getUserRobots(u) {
    if (Array.isArray(u?.robots) && u.robots.length) return u.robots;
    if (u?.robot) return [u.robot];
    return [];
  }

  async function api(url, opts = {}) {
    const res = await fetch(url, {
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        ...(opts.headers || {}),
      },
      ...opts,
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401 && url !== '/api/admin/login' && url !== '/api/admin/session') {
      showLogin();
      throw new Error('Oturum süresi doldu.');
    }
    if (!res.ok || data?.ok === false) {
      const err = new Error(data?.error || `HTTP ${res.status}`);
      err.data = data;
      err.status = res.status;
      throw err;
    }
    return data;
  }

  function showLogin(hint = false) {
    if (loginView) loginView.hidden = false;
    if (workspaceEl) workspaceEl.hidden = true;
    if (navTabsEl) navTabsEl.hidden = true;
    if (refreshBtn) refreshBtn.hidden = true;
    if (logoutBtn) logoutBtn.hidden = true;
    if (devHintEl) devHintEl.hidden = !hint;
  }

  function showWorkspace() {
    if (loginView) loginView.hidden = true;
    if (workspaceEl) workspaceEl.hidden = false;
    if (navTabsEl) navTabsEl.hidden = false;
    if (refreshBtn) refreshBtn.hidden = false;
    if (logoutBtn) logoutBtn.hidden = false;
  }

  function switchTab(tabKey) {
    activeTab = tabKey;
    tabBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.tab === tabKey));
    Object.entries(panels).forEach(([k, el]) => {
      if (el) el.hidden = k !== tabKey;
    });
    refreshActiveTab();
  }

  async function loadOverview() {
    try {
      const data = await api('/api/admin/overview');
      const s = data.store;
      const t = data.telemetry;

      document.getElementById('kpi-revenue').textContent = formatTry(s.totalRevenueTry);
      document.getElementById('kpi-orders').textContent = `${s.totalOrders} / ${s.paidOrders}`;
      document.getElementById('kpi-toship').textContent = String(s.toShipOrders);

      if (t) {
        document.getElementById('kpi-users').textContent = `${t.totalUsers} (${t.activeUsers24h} aktif)`;
        document.getElementById('kpi-online-robots').textContent = `${t.onlineRobots} / ${t.totalRobots}`;
        document.getElementById('kpi-open-issues').textContent = String(t.openIssues);
      } else {
        document.getElementById('kpi-users').textContent = '—';
        document.getElementById('kpi-online-robots').textContent = '—';
        document.getElementById('kpi-open-issues').textContent = '—';
      }
    } catch {
      // Non-fatal
    }
  }

  // ---------- TAB 1: ORDERS ----------

  async function loadOrders() {
    const q = document.getElementById('orders-search')?.value.trim() || '';
    const status = document.getElementById('orders-status-filter')?.value || 'all';
    const tbody = document.getElementById('orders-tbody');
    if (!tbody) return;

    try {
      const qs = new URLSearchParams();
      if (q) qs.set('q', q);
      if (status) qs.set('status', status);
      const data = await api(`/api/admin/orders?${qs.toString()}`);
      ordersCache = data.orders || [];

      if (!ordersCache.length) {
        tbody.innerHTML = '<tr><td colspan="7" class="admin-empty-cell">Kayıtlı sipariş bulunamadı.</td></tr>';
        return;
      }

      tbody.innerHTML = ordersCache
        .map(
          (o) => `
          <tr class="admin-row-click" data-oid="${esc(o.merchantOid)}">
            <td class="mono-val">${esc(o.merchantOid)}</td>
            <td>
              <strong>${esc(o.customer?.fullName || '—')}</strong>
              <div class="admin-cell-sub">${esc(o.customer?.phone || '')} · ${esc(o.customer?.city || '')}</div>
            </td>
            <td>
              <div>${esc(o.productName || 'Milo')}</div>
              <div class="admin-cell-sub">${o.quantity} adet</div>
            </td>
            <td>${o.discountCode ? `<span class="admin-badge admin-badge--ok">${esc(o.discountCode)} (-${formatTry(o.discountTry)})</span>` : '—'}</td>
            <td><strong>${formatTry(o.totalTry)}</strong></td>
            <td><span class="admin-badge admin-badge--${esc(o.status)}">${esc(STATUS_LABELS[o.status] || o.status)}</span></td>
            <td>${formatDate(o.createdAt)}</td>
          </tr>`
        )
        .join('');

      tbody.querySelectorAll('tr[data-oid]').forEach((row) => {
        row.addEventListener('click', () => openOrderDrawer(row.dataset.oid));
      });
    } catch (err) {
      tbody.innerHTML = `<tr><td colspan="7" class="admin-empty-cell">${esc(err.message)}</td></tr>`;
    } finally {
      loadNotificationSettings();
    }
  }

  function applyNotificationRuntimePills(runtime) {
    const emailPill = document.getElementById('notify-email-pill');
    const smsPill = document.getElementById('notify-sms-pill');
    if (emailPill && runtime) {
      emailPill.className = `admin-badge ${runtime.emailConfigured ? 'admin-badge--ok' : 'admin-badge--pending'}`;
      emailPill.textContent = runtime.emailConfigured
        ? `E-posta: Aktif (${runtime.emailProvider.toUpperCase()})`
        : 'E-posta: Ayar Gerekli';
    }
    if (smsPill && runtime) {
      smsPill.className = `admin-badge ${runtime.smsConfigured ? 'admin-badge--ok' : 'admin-badge--pending'}`;
      smsPill.textContent = runtime.smsConfigured
        ? `SMS: Aktif (${runtime.netgsmHeader || 'CERILAS AS'})`
        : 'SMS: Yapılandırılmadı';
    }
  }

  async function loadNotificationSettings() {
    try {
      const data = await api('/api/admin/notifications/settings');
      applyNotificationRuntimePills(data.runtime);
      const s = data.settings || {};
      const setVal = (id, v) => {
        const el = document.getElementById(id);
        if (el) el.value = v ?? '';
      };
      setVal('nt-smtp-host', s.smtpHost);
      setVal('nt-smtp-port', s.smtpPort || 587);
      setVal('nt-smtp-user', s.smtpUser);
      setVal('nt-smtp-pass', s.smtpPass);
      setVal('nt-mail-from', s.mailFrom);
      setVal('nt-resend-key', s.resendApiKey);
      setVal('nt-netgsm-user', s.netgsmUsercode);
      setVal('nt-netgsm-pass', s.netgsmPassword);
      setVal('nt-netgsm-header', s.netgsmHeader || 'CERILAS AS');
      setVal('nt-admin-email', s.adminNotifyEmail);
      setVal('nt-admin-phone', s.adminNotifyPhone);
      const emailChk = document.getElementById('nt-email-enabled');
      const smsChk = document.getElementById('nt-sms-enabled');
      if (emailChk) emailChk.checked = s.emailEnabled !== false;
      if (smsChk) smsChk.checked = s.smsEnabled !== false;
    } catch {
      // Non-blocking
    }
  }

  function renderOrderNotificationRow(log) {
    const label = log.event === 'shipped' ? 'Kargo Bildirimi' : 'Sipariş Onayı';
    const emailTxt = log.email?.sent
      ? 'E-posta: Gönderildi'
      : `E-posta: ${log.email?.error || 'Gönderilemedi'}`;
    const smsTxt = log.sms?.sent
      ? 'SMS: Gönderildi'
      : `SMS: ${log.sms?.error || 'Gönderilemedi'}`;
    return `
      <div class="admin-note-item" style="flex-direction:column; gap:4px;">
        <div class="admin-memory-head" style="width:100%; margin:0;">
          <strong>${esc(label)}</strong>
          <span class="admin-cell-sub">${formatDate(log.at)}</span>
        </div>
        <div class="admin-cell-sub">${esc(emailTxt)}</div>
        <div class="admin-cell-sub">${esc(smsTxt)}</div>
      </div>`;
  }

  function openOrderDrawer(oid) {
    const order = ordersCache.find((o) => o.merchantOid === oid);
    if (!order) return;
    const dialog = document.getElementById('admin-order-drawer');
    const title = document.getElementById('order-drawer-title');
    const body = document.getElementById('order-drawer-body');
    if (!dialog || !title || !body) return;

    title.textContent = order.merchantOid;
    body.innerHTML = `
      <div class="admin-detail-section">
        <h3>Müşteri ve Teslimat</h3>
        <dl class="admin-kv-list">
          <dt>Ad Soyad</dt><dd>${esc(order.customer?.fullName)}</dd>
          <dt>Telefon</dt><dd>${esc(order.customer?.phone)}</dd>
          <dt>E-posta</dt><dd>${esc(order.customer?.email)}</dd>
          <dt>İl / İlçe</dt><dd>${esc(order.customer?.city)} ${order.customer?.district ? '/ ' + esc(order.customer.district) : ''}</dd>
          <dt>Açık Adres</dt><dd>${esc(order.customer?.address)}</dd>
          ${order.customer?.note ? `<dt>Müşteri Notu</dt><dd>${esc(order.customer.note)}</dd>` : ''}
        </dl>
      </div>

      <div class="admin-detail-section">
        <h3>Ödeme Özeti</h3>
        <dl class="admin-kv-list">
          <dt>Ürün</dt><dd>${esc(order.productName || 'Milo')} × ${order.quantity}</dd>
          <dt>Ara Toplam</dt><dd>${formatTry(order.subtotalTry || order.totalTry)}</dd>
          ${order.discountCode ? `<dt>İndirim (${esc(order.discountCode)})</dt><dd>-${formatTry(order.discountTry)}</dd>` : ''}
          <dt>Toplam</dt><dd><strong>${formatTry(order.totalTry)}</strong></dd>
          <dt>Sipariş Tarihi</dt><dd>${formatDate(order.createdAt)}</dd>
          ${order.paidAt ? `<dt>Ödeme Tarihi</dt><dd>${formatDate(order.paidAt)}</dd>` : ''}
          ${order.failureReason ? `<dt>Hata Nedeni</dt><dd>${esc(order.failureReason)}</dd>` : ''}
        </dl>
      </div>

      <form id="order-update-form" class="admin-detail-section admin-inline-form">
        <h3>Sipariş &amp; Kargo Güncelle</h3>
        <div class="form-field">
          <label for="ord-status-sel">Durum</label>
          <select id="ord-status-sel" class="admin-select">
            ${Object.entries(STATUS_LABELS)
              .map(([k, lbl]) => `<option value="${k}" ${order.status === k ? 'selected' : ''}>${lbl}</option>`)
              .join('')}
          </select>
        </div>
        <div class="form-field">
          <label for="ord-tracking">Kargo Takip Kodu</label>
          <input type="text" id="ord-tracking" class="admin-input" value="${esc(order.trackingCode || '')}" placeholder="Örn. YK98123456">
        </div>
        <div class="form-field">
          <label for="ord-admin-note">Yönetici Notu</label>
          <textarea id="ord-admin-note" class="admin-input" rows="2">${esc(order.adminNote || '')}</textarea>
        </div>
        <button type="submit" class="btn btn-primary btn-sm">Değişiklikleri Kaydet</button>
      </form>

      <div class="admin-detail-section">
        <div class="admin-memory-head" style="margin-bottom:10px;">
          <h3 style="margin:0;">Müşteri Bildirimleri (E-posta &amp; SMS)</h3>
          <button type="button" id="order-send-notify-btn" class="btn btn-secondary btn-sm">Bilgilendirme Gönder</button>
        </div>
        <div id="order-notify-feedback" class="admin-cell-sub" style="margin-bottom:8px;"></div>
        <div class="admin-notes-list">
          ${
            Array.isArray(order.notificationLogs) && order.notificationLogs.length
              ? [...order.notificationLogs].reverse().map(renderOrderNotificationRow).join('')
              : '<p class="admin-cell-sub">Bu sipariş için henüz e-posta veya SMS bildirim kaydı yok.</p>'
          }
        </div>
      </div>
    `;

    body.querySelector('#order-send-notify-btn')?.addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      const fb = body.querySelector('#order-notify-feedback');
      btn.disabled = true;
      if (fb) fb.textContent = 'E-posta ve SMS gönderiliyor...';
      try {
        const resp = await api(`/api/admin/orders/${encodeURIComponent(order.merchantOid)}/notify`, {
          method: 'POST',
          body: JSON.stringify({}),
        });
        await loadOrders();
        openOrderDrawer(order.merchantOid);
        const newFb = document.getElementById('order-notify-feedback');
        if (newFb && resp.result) {
          const eStatus = resp.result.email?.sent ? 'E-posta OK' : `E-posta: ${resp.result.email?.error || 'Hata'}`;
          const sStatus = resp.result.sms?.sent ? 'SMS OK' : `SMS: ${resp.result.sms?.error || 'Hata'}`;
          newFb.textContent = `${eStatus} · ${sStatus}`;
        }
      } catch (err) {
        if (fb) fb.textContent = err.message;
      } finally {
        btn.disabled = false;
      }
    });

    body.querySelector('#order-update-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api(`/api/admin/orders/${encodeURIComponent(order.merchantOid)}`, {
          method: 'PATCH',
          body: JSON.stringify({
            status: body.querySelector('#ord-status-sel').value,
            trackingCode: body.querySelector('#ord-tracking').value,
            adminNote: body.querySelector('#ord-admin-note').value,
          }),
        });
        dialog.close();
        await Promise.all([loadOrders(), loadOverview()]);
      } catch (err) {
        alert(err.message);
      }
    });

    dialog.showModal();
  }

  // ---------- TAB 2: PRODUCTS & PRICING ----------

  async function loadProducts() {
    const grid = document.getElementById('products-list');
    const fxInfo = document.getElementById('admin-fx-info');
    if (!grid) return;

    try {
      const data = await api('/api/admin/products');
      const products = data.products || [];
      if (fxInfo && products[0]?.fxRate) {
        fxInfo.textContent = `Güncel referans kur: 1 USD = ${products[0].fxRate} TRY. Dinamik USD veya sabit TL fiyat belirleyin ve yeni ürünler ekleyin.`;
      }

      grid.innerHTML = products
        .map(
          (p) => `
          <form class="admin-product-card" data-pid="${esc(p.id)}">
            <div class="admin-product-top">
              <div>
                <strong>${esc(p.name)}</strong>
                <div class="admin-cell-sub">Satış Fiyatı: <strong>${formatTry(p.effectiveTry)}</strong> ${p.isPrimary ? '· Ana Ürün' : ''}</div>
              </div>
              <label class="admin-toggle">
                <input type="checkbox" name="active" ${p.active ? 'checked' : ''}>
                <span>Aktif</span>
              </label>
            </div>

            <div class="admin-form-grid">
              <div class="form-field">
                <label>Ürün Adı (TR)</label>
                <input type="text" name="name" class="admin-input" value="${esc(p.name)}">
              </div>
              <div class="form-field">
                <label>Alt Başlık</label>
                <input type="text" name="subtitle" class="admin-input" value="${esc(p.subtitle)}">
              </div>
              <div class="form-field">
                <label>Fiyatlama Modu</label>
                <select name="pricingMode" class="admin-select">
                  <option value="usd_dynamic" ${p.pricingMode === 'usd_dynamic' ? 'selected' : ''}>Dinamik USD (Canlı Kur)</option>
                  <option value="fixed_try" ${p.pricingMode === 'fixed_try' ? 'selected' : ''}>Sabit TL Fiyatı</option>
                </select>
              </div>
              <div class="form-field">
                <label>USD Fiyatı ($)</label>
                <input type="number" name="priceUsd" class="admin-input" min="1" step="1" value="${esc(p.priceUsd)}">
              </div>
              <div class="form-field">
                <label>Sabit TL Fiyatı</label>
                <input type="number" name="priceTryOverride" class="admin-input" min="1" step="1" value="${esc(p.priceTryOverride ?? p.effectiveTry)}">
              </div>
              <div class="form-field">
                <label>Stok Durumu</label>
                <select name="stockStatus" class="admin-select">
                  <option value="in_stock" ${p.stockStatus === 'in_stock' ? 'selected' : ''}>Stokta</option>
                  <option value="out_of_stock" ${p.stockStatus === 'out_of_stock' ? 'selected' : ''}>Tükendi</option>
                </select>
              </div>
            </div>

            <div class="admin-card-actions">
              <button type="submit" class="btn btn-primary btn-sm">Kaydet</button>
              ${!p.isPrimary ? `<button type="button" class="btn btn-secondary btn-sm admin-del-prod">Sil</button>` : ''}
            </div>
          </form>`
        )
        .join('');

      grid.querySelectorAll('.admin-product-card').forEach((form) => {
        const pid = form.dataset.pid;
        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          try {
            await api(`/api/admin/products/${encodeURIComponent(pid)}`, {
              method: 'PATCH',
              body: JSON.stringify({
                name: form.name.value,
                subtitle: form.subtitle.value,
                pricingMode: form.pricingMode.value,
                priceUsd: Number(form.priceUsd.value),
                priceTryOverride: Number(form.priceTryOverride.value),
                stockStatus: form.stockStatus.value,
                active: form.active.checked,
              }),
            });
            await Promise.all([loadProducts(), loadOverview()]);
          } catch (err) {
            alert(err.message);
          }
        });
        const delBtn = form.querySelector('.admin-del-prod');
        if (delBtn) {
          delBtn.addEventListener('click', async () => {
            if (!confirm('Bu ürünü silmek istediğinize emin misiniz?')) return;
            try {
              await api(`/api/admin/products/${encodeURIComponent(pid)}`, { method: 'DELETE' });
              await Promise.all([loadProducts(), loadOverview()]);
            } catch (err) {
              alert(err.message);
            }
          });
        }
      });
    } catch (err) {
      grid.innerHTML = `<p class="admin-empty-cell">${esc(err.message)}</p>`;
    }
  }

  // ---------- TAB 3: DISCOUNTS ----------

  async function loadDiscounts() {
    const tbody = document.getElementById('discounts-tbody');
    if (!tbody) return;
    try {
      const data = await api('/api/admin/discounts');
      const items = data.discounts || [];
      if (!items.length) {
        tbody.innerHTML = '<tr><td colspan="7" class="admin-empty-cell">Henüz indirim kodu oluşturulmamış.</td></tr>';
        return;
      }

      tbody.innerHTML = items
        .map(
          (d) => `
          <tr data-did="${esc(d.id)}">
            <td class="mono-val"><strong>${esc(d.code)}</strong><div class="admin-cell-sub">${esc(d.note || '')}</div></td>
            <td>${d.type === 'percent' ? `%${d.value}` : formatTry(d.value)}</td>
            <td>${d.minSubtotalTry > 0 ? formatTry(d.minSubtotalTry) : 'Yok'}</td>
            <td>${d.usedCount} / ${d.maxUses ?? '∞'}</td>
            <td>${d.expiresAt ? formatDate(d.expiresAt) : 'Süresiz'}</td>
            <td>
              <button type="button" class="btn btn-secondary btn-sm disc-toggle-btn">
                ${d.active ? 'Aktif' : 'Pasif'}
              </button>
            </td>
            <td>
              <button type="button" class="btn btn-secondary btn-sm disc-del-btn">Sil</button>
            </td>
          </tr>`
        )
        .join('');

      tbody.querySelectorAll('tr[data-did]').forEach((row) => {
        const id = row.dataset.did;
        const item = items.find((x) => x.id === id);
        row.querySelector('.disc-toggle-btn')?.addEventListener('click', async () => {
          await api(`/api/admin/discounts/${encodeURIComponent(id)}`, {
            method: 'PATCH',
            body: JSON.stringify({ active: !item.active }),
          });
          await Promise.all([loadDiscounts(), loadOverview()]);
        });
        row.querySelector('.disc-del-btn')?.addEventListener('click', async () => {
          await api(`/api/admin/discounts/${encodeURIComponent(id)}`, { method: 'DELETE' });
          await Promise.all([loadDiscounts(), loadOverview()]);
        });
      });
    } catch (err) {
      tbody.innerHTML = `<tr><td colspan="7" class="admin-empty-cell">${esc(err.message)}</td></tr>`;
    }
  }

  // ---------- TAB 4: ROBOT & APP USERS TELEMETRY ----------

  function matchesUserFilter(u, filterKey) {
    const robots = getUserRobots(u);
    if (filterKey === 'online') return robots.some((r) => r.isOnline);
    if (filterKey === 'multi') return robots.length > 1;
    if (filterKey === 'unpaired') return robots.length === 0;
    if (filterKey === 'issues') return (u.openIssuesCount || 0) > 0;
    return true;
  }

  function updateUsersFilterCounts() {
    const keys = ['all', 'online', 'multi', 'unpaired', 'issues'];
    keys.forEach((k) => {
      const el = document.getElementById(`users-count-${k}`);
      if (el) el.textContent = String(usersCache.filter((u) => matchesUserFilter(u, k)).length);
    });
  }

  function renderUsersList() {
    const listEl = document.getElementById('users-list');
    if (!listEl) return;

    const visibleUsers = usersCache.filter((u) => matchesUserFilter(u, activeUserFilter));

    if (!visibleUsers.length) {
      listEl.innerHTML = '<div class="admin-empty-card">Seçili filtreye uygun kullanıcı bulunamadı.</div>';
      return;
    }

    listEl.innerHTML = visibleUsers
      .map((u) => {
        const robots = getUserRobots(u);
        const primary = robots[0] || null;
        const extras = robots.slice(1);
        const primaryBatt = getBatteryDisplay(primary);

        const robotColumnHtml = primary
          ? `
            <div class="admin-robot-primary-box ${primary.isOnline ? 'is-online' : ''}">
              <div class="admin-robot-title-line">
                <span class="status-dot ${primary.isOnline ? 'is-on' : 'is-off'}"></span>
                <strong>${esc(primary.name)}</strong>
                <span class="admin-pill-default">Varsayılan</span>
                ${extras.length ? `<span class="admin-pill-count">+${extras.length} robot</span>` : ''}
                ${primary.linkedExplicitly === false ? '<span class="admin-cell-sub">IP eşleşmesi</span>' : ''}
              </div>
              <div class="admin-robot-stats">
                <span class="admin-robot-battery ${primaryBatt.cls}">${esc(primaryBatt.text)}</span>
                <span title="${esc(formatDate(primary.lastSeen))}">${primary.isOnline ? 'Çevrimiçi' : esc(formatRelativeDate(primary.lastSeen))}</span>
              </div>
            </div>
            ${
              extras.length
                ? `<div class="admin-robot-secondary-strip">
                    ${extras
                      .map((rb) => {
                        const b = getBatteryDisplay(rb);
                        return `
                          <span class="admin-robot-mini-chip" title="Son görülme: ${esc(formatDate(rb.lastSeen))}">
                            <span class="status-dot ${rb.isOnline ? 'is-on' : 'is-off'}"></span>
                            <span>${esc(rb.name)}</span>
                            <span>${esc(b.text)}</span>
                            <span>· ${rb.isOnline ? 'Çevrimiçi' : esc(formatRelativeDate(rb.lastSeen))}</span>
                          </span>`;
                      })
                      .join('')}
                   </div>`
                : ''
            }`
          : '<div class="admin-robot-none">Henüz eşleşmiş robot yok</div>';

        return `
          <article class="admin-user-card" data-uid="${esc(u.id)}" tabindex="0" role="button" aria-label="${esc(u.fullName)} detayını aç">
            <div>
              <div class="admin-user-card-head">
                <span class="admin-user-name">${esc(u.fullName)}</span>
                <span class="admin-badge">${esc(AUTH_LABELS[u.authProvider] || u.authProvider)}</span>
                ${u.openIssuesCount ? `<span class="admin-badge admin-badge--failed">${u.openIssuesCount} açık sorun</span>` : ''}
              </div>
              <div class="admin-user-contact">
                <span>${esc(u.phone || 'Telefon yok')}</span>
                <span>${esc(u.email || 'E-posta yok')}</span>
              </div>
              <div class="admin-user-meta-strip">
                <span title="${esc(formatDate(u.lastAppOpenAt))}">Son app: ${esc(formatRelativeDate(u.lastAppOpenAt))}</span>
                <span>Süre: ${esc(formatDuration(u.lastAppDurationSec))}</span>
                <span>Hafıza: ${u.memoriesCount || 0}</span>
                <span>Not: ${u.notesCount || 0}</span>
              </div>
            </div>

            <div class="admin-user-robots-col">
              ${robotColumnHtml}
            </div>

            <div class="admin-user-chevron">Detay ›</div>
          </article>`;
      })
      .join('');

    listEl.querySelectorAll('.admin-user-card[data-uid]').forEach((card) => {
      const open = () => openUserDrawer(card.dataset.uid);
      card.addEventListener('click', open);
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          open();
        }
      });
    });
  }

  async function loadUsers() {
    const q = document.getElementById('users-search')?.value.trim() || '';
    const listEl = document.getElementById('users-list');
    const warnEl = document.getElementById('telemetry-warning');
    const warnText = document.getElementById('telemetry-warning-text');
    if (!listEl) return;

    try {
      const data = await api(`/api/admin/telemetry/users?q=${encodeURIComponent(q)}`);
      if (warnEl) warnEl.hidden = true;
      usersCache = data.users || [];
      unassignedRobotsCache = data.unassignedRobots || [];
      updateUsersFilterCounts();
      renderUsersList();
    } catch (err) {
      if (warnEl && warnText) {
        warnText.textContent = err.message;
        warnEl.hidden = false;
      }
      listEl.innerHTML = '<div class="admin-empty-card">Kullanıcı verisi alınamadı.</div>';
    }
  }

  function renderSelectedRobotPanel(userId, robots, selectedRobotId) {
    const rb = robots.find((item) => item.id === selectedRobotId) || robots[0];
    if (!rb) return '';
    const batt = getBatteryDisplay(rb, true);

    return `
      <div class="admin-metric-grid">
        <div class="admin-metric-tile">
          <span>Robota Verilen İsim</span>
          <strong>${esc(rb.name)} ${rb.isDefault ? '<span class="admin-pill-default" style="margin-left:4px;">Varsayılan</span>' : ''}</strong>
        </div>
        <div class="admin-metric-tile">
          <span>Bağlantı &amp; Son IP</span>
          <strong><span class="status-dot ${rb.isOnline ? 'is-on' : 'is-off'}"></span>${rb.isOnline ? 'Çevrimiçi' : 'Çevrimdışı'} · <span class="mono-val">${esc(rb.lastIp || '—')}</span></strong>
        </div>
        <div class="admin-metric-tile">
          <span>Son Görünüm Batarya</span>
          <strong class="admin-robot-battery ${batt.cls}">${esc(batt.text)}</strong>
        </div>
        <div class="admin-metric-tile">
          <span>İlk Kurulum Tarihi</span>
          <strong>${formatDate(rb.firstSetupAt)}</strong>
        </div>
        <div class="admin-metric-tile">
          <span>İlk İnternete Bağlanma</span>
          <strong>${formatDate(rb.firstOnlineAt)}</strong>
        </div>
        <div class="admin-metric-tile">
          <span>Son İnternete Bağlanma</span>
          <strong>${formatDate(rb.lastSeen)}</strong>
        </div>
      </div>

      <div class="admin-robot-actions-bar">
        <span class="admin-cell-sub">
          Robot ID: <span class="mono-val">${esc(rb.id)}</span> ·
          ${rb.linkedExplicitly ? 'Hesaba doğrudan bağlı' : 'Aynı ağ IP üzerinden otomatik eşleşti'}
        </span>
        <div class="admin-inline-row">
          ${
            !rb.isDefault
              ? `<button type="button" class="btn btn-primary btn-sm js-set-default-robot" data-rid="${esc(rb.id)}">Varsayılan Robot Yap</button>`
              : ''
          }
          ${
            !rb.linkedExplicitly
              ? `<button type="button" class="btn btn-secondary btn-sm js-pin-robot" data-rid="${esc(rb.id)}">Hesaba Kalıcı Bağla</button>`
              : `<button type="button" class="btn btn-secondary btn-sm js-unlink-robot" data-rid="${esc(rb.id)}">Eşleşmeyi Kaldır</button>`
          }
        </div>
      </div>`;
  }

  async function openUserDrawer(userId, preferredRobotId = null) {
    const dialog = document.getElementById('admin-user-drawer');
    const title = document.getElementById('user-drawer-title');
    const body = document.getElementById('user-drawer-body');
    if (!dialog || !title || !body) return;

    title.textContent = 'Yükleniyor...';
    body.innerHTML = '<p class="admin-cell-sub">Telemetri kayıtları getiriliyor...</p>';
    if (!dialog.open) dialog.showModal();

    try {
      const detail = await api(`/api/admin/telemetry/users/${encodeURIComponent(userId)}`);
      const { user: u, robots = [], unassignedRobots, memories, commands, notes, issues, telemetryCapabilities } = detail;
      title.textContent = u.fullName;

      let activeRobotId =
        preferredRobotId && robots.some((r) => r.id === preferredRobotId)
          ? preferredRobotId
          : robots[0]?.id || null;

      const linkRobotOptions = (unassignedRobots || unassignedRobotsCache || [])
        .map((ur) => `<option value="${esc(ur.id)}">${esc(ur.name)} (${esc(ur.id.slice(0, 8))})</option>`)
        .join('');

      const robotsSectionHtml = robots.length
        ? `
          <div class="admin-robot-tabs" id="drawer-robot-tabs" role="tablist" aria-label="Kullanıcının Robotları">
            ${robots
              .map((rb) => {
                const b = getBatteryDisplay(rb);
                const isActive = rb.id === activeRobotId;
                return `
                  <button type="button" class="admin-robot-tab ${isActive ? 'is-active' : ''}" data-rid="${esc(rb.id)}" role="tab" aria-selected="${isActive}">
                    <span class="status-dot ${rb.isOnline ? 'is-on' : 'is-off'}"></span>
                    <span>${esc(rb.name)}</span>
                    ${rb.isDefault ? '<span class="admin-pill-default">Varsayılan</span>' : ''}
                    <span class="admin-cell-sub" style="margin:0;">${esc(b.text)}</span>
                  </button>`;
              })
              .join('')}
          </div>
          <div id="drawer-robot-detail">${renderSelectedRobotPanel(userId, robots, activeRobotId)}</div>`
        : '<p class="admin-cell-sub">Bu hesaba henüz eşleşmiş bir robot bulunmuyor.</p>';

      body.innerHTML = `
        <div class="admin-detail-section">
          <h3>Kullanıcı Hesabı ve Uygulama Aktivitesi</h3>
          <div class="admin-metric-grid">
            <div class="admin-metric-tile">
              <span>Giriş Yöntemi</span>
              <strong>${esc(AUTH_LABELS[u.authProvider] || u.authProvider)}</strong>
            </div>
            <div class="admin-metric-tile">
              <span>Telefon</span>
              <strong>${esc(u.phone || '—')}</strong>
            </div>
            <div class="admin-metric-tile">
              <span>E-posta</span>
              <strong>${esc(u.email || '—')}</strong>
            </div>
            <div class="admin-metric-tile">
              <span>Son App Açılma</span>
              <strong>${formatDate(u.lastAppOpenAt)}</strong>
            </div>
            <div class="admin-metric-tile">
              <span>Son Kullanım Süresi</span>
              <strong>${formatDuration(u.lastAppDurationSec)}</strong>
            </div>
            <div class="admin-metric-tile">
              <span>Hesap Açılışı · Son IP</span>
              <strong>${formatDate(u.createdAt)} · <span class="mono-val">${esc(u.lastAppIp || '—')}</span></strong>
            </div>
          </div>
        </div>

        <div class="admin-detail-section">
          <div class="admin-memory-head" style="margin-bottom:12px;">
            <h3 style="margin:0;">Eşleşmiş Robotlar (${robots.length})</h3>
            ${robots.length > 1 ? '<span class="admin-cell-sub">Varsayılan robot her zaman ilk sırada açılır</span>' : ''}
          </div>
          ${robotsSectionHtml}
          ${
            linkRobotOptions
              ? `
            <form id="link-robot-form" class="admin-inline-row" style="margin-top:14px; padding-top:12px; border-top:1px solid rgba(255,255,255,0.06);">
              <select id="link-robot-select" class="admin-select">${linkRobotOptions}</select>
              <label class="admin-toggle"><input type="checkbox" id="link-robot-default" ${robots.length === 0 ? 'checked' : ''}> Varsayılan yap</label>
              <button type="submit" class="btn btn-secondary btn-sm">Robotu Bağla</button>
            </form>`
              : ''
          }
        </div>

        <div class="admin-drawer-cols">
          <div class="admin-detail-section">
            <h3>Tanıma Metinleri / Hafıza (${memories.length})</h3>
            ${
              memories.length
                ? `<div class="admin-memory-list">
                    ${memories
                      .map(
                        (m) => `
                      <div class="admin-memory-item">
                        <div class="admin-memory-head">
                          <strong>${esc(m.subject)}</strong>
                          <span class="admin-cell-sub">${esc(m.category)} · ${formatDate(m.updated_at)}</span>
                        </div>
                        <p>${esc(m.content)}</p>
                      </div>`
                      )
                      .join('')}
                   </div>`
                : '<p class="admin-cell-sub">Henüz sunucuya senkronize edilmiş kalıcı tanıma metni yok.</p>'
            }
          </div>

          <div class="admin-detail-section">
            <h3>Talimatlar ve Donanım Komutları (${commands.length})</h3>
            <p class="admin-cell-sub" style="margin-bottom:10px;">${esc(telemetryCapabilities?.voiceTranscriptNote || '')}</p>
            ${
              commands.length
                ? `<div class="admin-cmd-list">
                    ${commands
                      .slice(0, 25)
                      .map(
                        (c) => `
                      <div class="admin-cmd-row">
                        <span>${esc(COMMAND_LABELS[c.command] || c.command)}</span>
                        <span class="admin-cell-sub">${esc(c.robot_name)} · ${formatDate(c.created_at)}</span>
                      </div>`
                      )
                      .join('')}
                   </div>`
                : '<p class="admin-cell-sub">Kayıtlı robot komutu bulunamadı.</p>'
            }
          </div>
        </div>

        <div class="admin-drawer-cols">
          <div class="admin-detail-section">
            <h3>Kullanıcı Notları (${notes.length})</h3>
            <form id="add-note-form" class="admin-inline-row" style="margin-bottom:12px;">
              <input type="text" id="new-user-note" class="admin-input" required placeholder="Yeni yönetici notu ekle...">
              <button type="submit" class="btn btn-primary btn-sm">Ekle</button>
            </form>
            <div class="admin-notes-list">
              ${
                notes.length
                  ? notes
                      .map(
                        (n) => `
                    <div class="admin-note-item">
                      <div>
                        <p>${esc(n.content)}</p>
                        <span class="admin-cell-sub">${esc(n.author)} · ${formatDate(n.created_at)}</span>
                      </div>
                      <button type="button" class="btn btn-secondary btn-sm del-note-btn" data-nid="${esc(n.id)}">Sil</button>
                    </div>`
                      )
                      .join('')
                  : '<p class="admin-cell-sub">Henüz not eklenmemiş.</p>'
              }
            </div>
          </div>

          <div class="admin-detail-section">
            <h3>Kullanıcı Sorunları (${issues.length})</h3>
            <form id="add-issue-form" class="admin-inline-form" style="margin-bottom:12px;">
              <div class="admin-inline-row">
                <input type="text" id="new-issue-title" class="admin-input" required placeholder="Sorun başlığı...">
                <select id="new-issue-severity" class="admin-select" style="width:120px;">
                  <option value="low">Düşük</option>
                  <option value="medium" selected>Orta</option>
                  <option value="high">Yüksek</option>
                  <option value="critical">Kritik</option>
                </select>
              </div>
              <div class="admin-inline-row">
                <input type="text" id="new-issue-desc" class="admin-input" placeholder="Detay açıklaması (isteğe bağlı)">
                <button type="submit" class="btn btn-primary btn-sm">Kaydet</button>
              </div>
            </form>
            <div class="admin-issues-list">
              ${
                issues.length
                  ? issues
                      .map(
                        (iss) => `
                    <div class="admin-issue-item" data-iid="${esc(iss.id)}">
                      <div class="admin-issue-top">
                        <strong>${esc(iss.title)}</strong>
                        <select class="admin-select issue-status-sel" style="width:auto; padding:4px 8px; font-size:0.75rem;">
                          <option value="open" ${iss.status === 'open' ? 'selected' : ''}>Açık</option>
                          <option value="in_progress" ${iss.status === 'in_progress' ? 'selected' : ''}>İnceleniyor</option>
                          <option value="resolved" ${iss.status === 'resolved' ? 'selected' : ''}>Çözüldü</option>
                        </select>
                      </div>
                      ${iss.description ? `<p class="admin-cell-sub" style="margin-top:4px;">${esc(iss.description)}</p>` : ''}
                      <div class="admin-issue-foot">
                        <span class="admin-cell-sub">${esc(iss.severity.toUpperCase())} · ${formatDate(iss.created_at)}</span>
                        <button type="button" class="btn btn-secondary btn-sm del-issue-btn">Sil</button>
                      </div>
                    </div>`
                      )
                      .join('')
                  : '<p class="admin-cell-sub">Kayıtlı kullanıcı sorunu yok.</p>'
              }
            </div>
          </div>
        </div>
      `;

      const bindRobotPanelActions = () => {
        const panel = body.querySelector('#drawer-robot-detail');
        if (!panel) return;

        panel.querySelector('.js-set-default-robot')?.addEventListener('click', async (e) => {
          const rid = e.currentTarget.dataset.rid;
          await api(`/api/admin/telemetry/users/${encodeURIComponent(userId)}/default-robot`, {
            method: 'POST',
            body: JSON.stringify({ robot_id: rid }),
          });
          await openUserDrawer(userId, rid);
          loadUsers();
        });

        panel.querySelector('.js-pin-robot')?.addEventListener('click', async (e) => {
          const rid = e.currentTarget.dataset.rid;
          await api(`/api/admin/telemetry/users/${encodeURIComponent(userId)}/link-robot`, {
            method: 'POST',
            body: JSON.stringify({ robot_id: rid, make_default: false }),
          });
          await openUserDrawer(userId, rid);
          loadUsers();
        });

        panel.querySelector('.js-unlink-robot')?.addEventListener('click', async (e) => {
          const rid = e.currentTarget.dataset.rid;
          await api(`/api/admin/telemetry/users/${encodeURIComponent(userId)}/robots/${encodeURIComponent(rid)}`, {
            method: 'DELETE',
          });
          await openUserDrawer(userId);
          loadUsers();
        });
      };

      bindRobotPanelActions();

      body.querySelectorAll('#drawer-robot-tabs .admin-robot-tab').forEach((tab) => {
        tab.addEventListener('click', () => {
          activeRobotId = tab.dataset.rid;
          body.querySelectorAll('#drawer-robot-tabs .admin-robot-tab').forEach((el) => {
            const on = el.dataset.rid === activeRobotId;
            el.classList.toggle('is-active', on);
            el.setAttribute('aria-selected', String(on));
          });
          const detailBox = body.querySelector('#drawer-robot-detail');
          if (detailBox) {
            detailBox.innerHTML = renderSelectedRobotPanel(userId, robots, activeRobotId);
            bindRobotPanelActions();
          }
        });
      });

      body.querySelector('#link-robot-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const robotId = body.querySelector('#link-robot-select').value;
        const makeDefault = Boolean(body.querySelector('#link-robot-default')?.checked);
        await api(`/api/admin/telemetry/users/${encodeURIComponent(userId)}/link-robot`, {
          method: 'POST',
          body: JSON.stringify({ robot_id: robotId, make_default: makeDefault }),
        });
        await openUserDrawer(userId, robotId);
        loadUsers();
      });

      body.querySelector('#add-note-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const input = body.querySelector('#new-user-note');
        await api(`/api/admin/telemetry/users/${encodeURIComponent(userId)}/notes`, {
          method: 'POST',
          body: JSON.stringify({ content: input.value }),
        });
        await openUserDrawer(userId);
        loadUsers();
      });

      body.querySelectorAll('.del-note-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
          await api(`/api/admin/telemetry/notes/${encodeURIComponent(btn.dataset.nid)}`, { method: 'DELETE' });
          await openUserDrawer(userId);
          loadUsers();
        });
      });

      body.querySelector('#add-issue-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        await api(`/api/admin/telemetry/users/${encodeURIComponent(userId)}/issues`, {
          method: 'POST',
          body: JSON.stringify({
            title: body.querySelector('#new-issue-title').value,
            description: body.querySelector('#new-issue-desc').value,
            severity: body.querySelector('#new-issue-severity').value,
          }),
        });
        await Promise.all([openUserDrawer(userId), loadUsers(), loadOverview()]);
      });

      body.querySelectorAll('.admin-issue-item').forEach((item) => {
        const iid = item.dataset.iid;
        item.querySelector('.issue-status-sel')?.addEventListener('change', async (e) => {
          await api(`/api/admin/telemetry/issues/${encodeURIComponent(iid)}`, {
            method: 'PATCH',
            body: JSON.stringify({ status: e.target.value }),
          });
          await Promise.all([loadUsers(), loadOverview()]);
        });
        item.querySelector('.del-issue-btn')?.addEventListener('click', async () => {
          await api(`/api/admin/telemetry/issues/${encodeURIComponent(iid)}`, { method: 'DELETE' });
          await Promise.all([openUserDrawer(userId), loadUsers(), loadOverview()]);
        });
      });
    } catch (err) {
      body.innerHTML = `<p class="admin-empty-cell">${esc(err.message)}</p>`;
    }
  }

  // ---------- TAB 5: STANDALONE API KEYS & QR CARDS ----------

  function renderApiKeysList() {
    const listEl = document.getElementById('apikeys-list');
    if (!listEl) return;

    const statusFilter = document.getElementById('apikeys-status-filter')?.value || 'all';
    const items = apiKeysCache.filter((item) => statusFilter === 'all' || item.status === statusFilter);

    if (!items.length) {
      listEl.innerHTML =
        '<div class="admin-empty-card">Henüz kayıtlı API anahtarı bulunmuyor. Yukarıdaki formdan oluşturarak PNG/SVG QR indirebilirsiniz.</div>';
      return;
    }

    listEl.innerHTML = items
      .map((item) => {
        const statusCls =
          item.status === 'ready'
            ? 'admin-badge--ok'
            : item.status === 'assigned'
              ? 'admin-badge--preparing'
              : 'admin-badge--failed';
        return `
          <article class="admin-apikey-card" data-kid="${esc(item.id)}">
            <div class="admin-apikey-main">
              <div class="admin-apikey-head">
                <div class="admin-user-card-head" style="margin:0;">
                  <span class="admin-user-name">${esc(item.label)}</span>
                  <span class="admin-badge ${statusCls}">${esc(APIKEY_STATUS_LABELS[item.status] || item.status)}</span>
                </div>
                <span class="admin-cell-sub">Oluşturma: ${formatDate(item.createdAt)} · Güncelleme: ${formatDate(item.updatedAt)}</span>
              </div>

              <div class="admin-apikey-secret-row">
                <div class="admin-apikey-secret-box mono-val js-key-display" data-masked="${esc(item.apiKeyMasked)}" data-raw="${esc(item.apiKey)}">${esc(item.apiKeyMasked)}</div>
                <button type="button" class="btn btn-secondary btn-sm js-toggle-key">Göster</button>
                <button type="button" class="btn btn-secondary btn-sm js-copy-key">Kopyala</button>
                <button type="button" class="btn btn-secondary btn-sm js-validate-key">Doğrula</button>
              </div>

              <div class="admin-apikey-edit-row">
                <input type="text" class="admin-input js-key-note" value="${esc(item.note)}" placeholder="Kutu no, teslimat veya kullanım notu ekle...">
                <select class="admin-select js-key-status">
                  <option value="ready" ${item.status === 'ready' ? 'selected' : ''}>Hazır</option>
                  <option value="assigned" ${item.status === 'assigned' ? 'selected' : ''}>Verildi / Kullanımda</option>
                  <option value="revoked" ${item.status === 'revoked' ? 'selected' : ''}>İptal</option>
                </select>
                <button type="button" class="btn btn-primary btn-sm js-save-key">Notu Kaydet</button>
                <button type="button" class="btn btn-secondary btn-sm js-del-key">Sil</button>
              </div>
              <div class="admin-cell-sub js-key-msg" style="min-height:16px;"></div>
            </div>

            <div class="admin-qr-card">
              <div class="admin-qr-box">
                <img
                  src="/api/admin/api-keys/${encodeURIComponent(item.id)}/qr?format=svg&t=${encodeURIComponent(item.updatedAt || '')}"
                  alt="${esc(item.label)} QR"
                  class="admin-qr-preview"
                  width="156"
                  height="156"
                >
              </div>
              <div class="admin-qr-actions">
                <a
                  href="/api/admin/api-keys/${encodeURIComponent(item.id)}/qr?format=png&download=1"
                  class="btn btn-primary btn-sm"
                  download
                >QR İndir (PNG)</a>
                <a
                  href="/api/admin/api-keys/${encodeURIComponent(item.id)}/qr?format=svg&download=1"
                  class="btn btn-secondary btn-sm"
                  download
                >QR İndir (SVG)</a>
              </div>
            </div>
          </article>`;
      })
      .join('');

    listEl.querySelectorAll('.admin-apikey-card').forEach((card) => {
      const kid = card.dataset.kid;
      const msgEl = card.querySelector('.js-key-msg');
      const displayEl = card.querySelector('.js-key-display');

      card.querySelector('.js-toggle-key')?.addEventListener('click', (e) => {
        if (!displayEl) return;
        const showing = displayEl.dataset.shown === '1';
        displayEl.textContent = showing ? displayEl.dataset.masked : displayEl.dataset.raw;
        displayEl.dataset.shown = showing ? '0' : '1';
        e.currentTarget.textContent = showing ? 'Göster' : 'Gizle';
      });

      card.querySelector('.js-copy-key')?.addEventListener('click', async (e) => {
        const raw = displayEl?.dataset.raw || '';
        if (!raw) return;
        const btn = e.currentTarget;
        try {
          await navigator.clipboard.writeText(raw);
          btn.textContent = 'Kopyalandı';
          setTimeout(() => { btn.textContent = 'Kopyala'; }, 1600);
        } catch {
          btn.textContent = 'Kopyalanamadı';
        }
      });

      card.querySelector('.js-validate-key')?.addEventListener('click', async () => {
        if (!msgEl) return;
        const raw = displayEl?.dataset.raw || '';
        msgEl.textContent = 'Google Gemini API ile doğrulanıyor...';
        msgEl.style.color = '#86868b';
        try {
          const check = await api('/api/admin/api-keys/validate', {
            method: 'POST',
            body: JSON.stringify({ apiKey: raw }),
          });
          msgEl.textContent = check.valid ? (check.message || 'Doğrulandı.') : (check.error || 'Doğrulanamadı.');
          msgEl.style.color = check.valid ? '#55e6c1' : '#ff8a95';
        } catch (err) {
          msgEl.textContent = err.message;
          msgEl.style.color = '#ff8a95';
        }
      });

      card.querySelector('.js-save-key')?.addEventListener('click', async () => {
        try {
          await api(`/api/admin/api-keys/${encodeURIComponent(kid)}`, {
            method: 'PATCH',
            body: JSON.stringify({
              note: card.querySelector('.js-key-note').value,
              status: card.querySelector('.js-key-status').value,
            }),
          });
          await loadApiKeys();
        } catch (err) {
          if (msgEl) {
            msgEl.textContent = err.message;
            msgEl.style.color = '#ff8a95';
          }
        }
      });

      card.querySelector('.js-del-key')?.addEventListener('click', async () => {
        if (!window.confirm('Bu API anahtarı kaydını silmek istediğinize emin misiniz?')) return;
        await api(`/api/admin/api-keys/${encodeURIComponent(kid)}`, { method: 'DELETE' });
        await loadApiKeys();
      });
    });
  }

  async function loadApiKeys() {
    const q = document.getElementById('apikeys-search')?.value.trim() || '';
    const listEl = document.getElementById('apikeys-list');
    if (!listEl) return;

    try {
      const data = await api(`/api/admin/api-keys?q=${encodeURIComponent(q)}`);
      apiKeysCache = data.apiKeys || [];
      renderApiKeysList();
    } catch (err) {
      listEl.innerHTML = `<div class="admin-empty-card">${esc(err.message)}</div>`;
    }
  }

  async function refreshActiveTab() {
    await loadOverview();
    if (activeTab === 'orders') return loadOrders();
    if (activeTab === 'products') return loadProducts();
    if (activeTab === 'discounts') return loadDiscounts();
    if (activeTab === 'apikeys') return loadApiKeys();
    if (activeTab === 'users') return loadUsers();
  }

  // Event Bindings
  tabBtns.forEach((btn) => btn.addEventListener('click', () => switchTab(btn.dataset.tab)));
  refreshBtn?.addEventListener('click', refreshActiveTab);

  logoutBtn?.addEventListener('click', async () => {
    await fetch('/api/admin/logout', { method: 'POST', credentials: 'same-origin' });
    showLogin(false);
  });

  document.querySelectorAll('[data-close-drawer]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.getElementById(btn.dataset.closeDrawer)?.close();
    });
  });

  document.getElementById('orders-search')?.addEventListener('input', loadOrders);
  document.getElementById('orders-status-filter')?.addEventListener('change', loadOrders);

  document.getElementById('notify-settings-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fb = document.getElementById('notify-test-feedback');
    try {
      const resp = await api('/api/admin/notifications/settings', {
        method: 'PUT',
        body: JSON.stringify({
          smtpHost: document.getElementById('nt-smtp-host').value,
          smtpPort: Number(document.getElementById('nt-smtp-port').value || 587),
          smtpUser: document.getElementById('nt-smtp-user').value,
          smtpPass: document.getElementById('nt-smtp-pass').value,
          mailFrom: document.getElementById('nt-mail-from').value,
          resendApiKey: document.getElementById('nt-resend-key').value,
          netgsmUsercode: document.getElementById('nt-netgsm-user').value,
          netgsmPassword: document.getElementById('nt-netgsm-pass').value,
          netgsmHeader: document.getElementById('nt-netgsm-header').value,
          adminNotifyEmail: document.getElementById('nt-admin-email').value,
          adminNotifyPhone: document.getElementById('nt-admin-phone').value,
          emailEnabled: document.getElementById('nt-email-enabled').checked,
          smsEnabled: document.getElementById('nt-sms-enabled').checked,
        }),
      });
      applyNotificationRuntimePills(resp.runtime);
      if (fb) {
        fb.textContent = 'Bildirim ayarları kaydedildi.';
        fb.style.color = '#55e6c1';
      }
    } catch (err) {
      if (fb) {
        fb.textContent = err.message;
        fb.style.color = '#ff8a95';
      }
    }
  });

  document.getElementById('notify-test-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fb = document.getElementById('notify-test-feedback');
    const email = document.getElementById('nt-test-email')?.value.trim() || '';
    const phone = document.getElementById('nt-test-phone')?.value.trim() || '';
    if (!email && !phone) {
      if (fb) {
        fb.textContent = 'Test için en az bir e-posta veya telefon girin.';
        fb.style.color = '#ff8a95';
      }
      return;
    }
    if (fb) {
      fb.textContent = 'Test bildirimi gönderiliyor...';
      fb.style.color = '#86868b';
    }
    try {
      const res = await api('/api/admin/notifications/test', {
        method: 'POST',
        body: JSON.stringify({ email, phone }),
      });
      const parts = [];
      if (res.email) parts.push(res.email.sent ? 'E-posta gönderildi' : `E-posta: ${res.email.error}`);
      if (res.sms) parts.push(res.sms.sent ? 'SMS gönderildi' : `SMS: ${res.sms.error}`);
      if (fb) {
        fb.textContent = parts.join(' · ');
        fb.style.color = '#55e6c1';
      }
    } catch (err) {
      if (fb) {
        fb.textContent = err.message;
        fb.style.color = '#ff8a95';
      }
    }
  });
  document.getElementById('apikeys-search')?.addEventListener('input', loadApiKeys);
  document.getElementById('apikeys-status-filter')?.addEventListener('change', renderApiKeysList);
  document.getElementById('users-search')?.addEventListener('input', loadUsers);
  document.querySelectorAll('#users-filter-pills .admin-filter-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeUserFilter = btn.dataset.userFilter || 'all';
      document.querySelectorAll('#users-filter-pills .admin-filter-pill').forEach((el) => {
        el.classList.toggle('is-active', el === btn);
      });
      renderUsersList();
    });
  });

  document.getElementById('create-product-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    try {
      await api('/api/admin/products', {
        method: 'POST',
        body: JSON.stringify({
          name: form.querySelector('#new-prod-name').value,
          nameEn: form.querySelector('#new-prod-name-en').value,
          subtitle: form.querySelector('#new-prod-sub').value,
          pricingMode: form.querySelector('#new-prod-mode').value,
          priceUsd: Number(form.querySelector('#new-prod-usd').value),
          priceTryOverride: Number(form.querySelector('#new-prod-try').value),
          imageUrl: form.querySelector('#new-prod-img').value,
        }),
      });
      form.reset();
      form.querySelector('#new-prod-usd').value = '100';
      form.querySelector('#new-prod-img').value = 'assets/gallery/milo-studio-hero.jpg';
      await Promise.all([loadProducts(), loadOverview()]);
    } catch (err) {
      alert(err.message);
    }
  });

  document.getElementById('create-discount-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    try {
      await api('/api/admin/discounts', {
        method: 'POST',
        body: JSON.stringify({
          code: form.querySelector('#disc-code').value,
          type: form.querySelector('#disc-type').value,
          value: Number(form.querySelector('#disc-value').value),
          minSubtotalTry: Number(form.querySelector('#disc-min').value || 0),
          maxUses: form.querySelector('#disc-max-uses').value ? Number(form.querySelector('#disc-max-uses').value) : null,
          expiresAt: form.querySelector('#disc-expires').value || null,
          note: form.querySelector('#disc-note').value,
        }),
      });
      form.reset();
      await Promise.all([loadDiscounts(), loadOverview()]);
    } catch (err) {
      alert(err.message);
    }
  });

  document.getElementById('validate-new-apikey-btn')?.addEventListener('click', async () => {
    const fb = document.getElementById('new-apikey-feedback');
    const keyVal = document.getElementById('new-apikey-value')?.value.trim() || '';
    if (!fb) return;
    fb.textContent = 'Google Gemini API ile doğrulanıyor...';
    fb.style.color = '#86868b';
    try {
      const check = await api('/api/admin/api-keys/validate', {
        method: 'POST',
        body: JSON.stringify({ apiKey: keyVal }),
      });
      fb.textContent = check.valid ? (check.message || 'Anahtar geçerli.') : (check.error || 'Doğrulanamadı.');
      fb.style.color = check.valid ? '#55e6c1' : '#ff8a95';
    } catch (err) {
      fb.textContent = err.message;
      fb.style.color = '#ff8a95';
    }
  });

  document.getElementById('create-apikey-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const fb = document.getElementById('new-apikey-feedback');
    try {
      await api('/api/admin/api-keys', {
        method: 'POST',
        body: JSON.stringify({
          label: form.querySelector('#new-apikey-label').value,
          apiKey: form.querySelector('#new-apikey-value').value,
          status: form.querySelector('#new-apikey-status').value,
          note: form.querySelector('#new-apikey-note').value,
        }),
      });
      form.reset();
      if (fb) {
        fb.textContent = 'API anahtarı oluşturuldu ve QR kartı aşağıya eklendi.';
        fb.style.color = '#55e6c1';
      }
      await loadApiKeys();
    } catch (err) {
      if (fb) {
        fb.textContent = err.message;
        fb.style.color = '#ff8a95';
      }
    }
  });

  loginForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (loginErrEl) loginErrEl.hidden = true;
    try {
      await api('/api/admin/login', {
        method: 'POST',
        body: JSON.stringify({
          username: document.getElementById('admin-username').value.trim(),
          password: document.getElementById('admin-password').value,
        }),
      });
      showWorkspace();
      await refreshActiveTab();
    } catch (err) {
      if (loginErrEl && loginErrText) {
        loginErrText.textContent = err.message;
        loginErrEl.hidden = false;
      }
    }
  });

  // Boot session check
  (async () => {
    try {
      const session = await api('/api/admin/session');
      if (session.authenticated) {
        showWorkspace();
        await refreshActiveTab();
      } else {
        showLogin(Boolean(session.usingDefaultDevPassword));
      }
    } catch {
      showLogin(false);
    }
  })();
})();
