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
    users: document.getElementById('tab-users'),
  };

  let activeTab = 'orders';
  let ordersCache = [];
  let usersCache = [];
  let unassignedRobotsCache = [];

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
    }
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
    `;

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

  async function loadUsers() {
    const q = document.getElementById('users-search')?.value.trim() || '';
    const tbody = document.getElementById('users-tbody');
    const warnEl = document.getElementById('telemetry-warning');
    const warnText = document.getElementById('telemetry-warning-text');
    if (!tbody) return;

    try {
      const data = await api(`/api/admin/telemetry/users?q=${encodeURIComponent(q)}`);
      if (warnEl) warnEl.hidden = true;
      usersCache = data.users || [];
      unassignedRobotsCache = data.unassignedRobots || [];

      if (!usersCache.length) {
        tbody.innerHTML = '<tr><td colspan="8" class="admin-empty-cell">Kullanıcı kaydı bulunamadı.</td></tr>';
        return;
      }

      tbody.innerHTML = usersCache
        .map((u) => {
          const r = u.robot;
          const batt = r && r.batteryPercent !== null && r.batteryPercent !== undefined ? `%${r.batteryPercent}` : '—';
          return `
            <tr class="admin-row-click" data-uid="${esc(u.id)}">
              <td>
                <strong>${esc(u.fullName)}</strong>
                <div class="admin-cell-sub">${esc(AUTH_LABELS[u.authProvider] || u.authProvider)}</div>
              </td>
              <td>
                <div>${esc(u.phone || '—')}</div>
                <div class="admin-cell-sub">${esc(u.email || '—')}</div>
              </td>
              <td>
                ${
                  r
                    ? `<strong>${esc(r.name)}</strong><div class="admin-cell-sub"><span class="status-dot ${r.isOnline ? 'is-on' : 'is-off'}"></span> ${r.isOnline ? 'Çevrimiçi' : 'Çevrimdışı'}</div>`
                    : '<span class="admin-cell-sub">Bağlı robot yok</span>'
                }
              </td>
              <td>${batt}${r?.batteryVoltage ? ` <span class="admin-cell-sub">(${r.batteryVoltage}V)</span>` : ''}</td>
              <td>
                <div>${formatDate(r?.firstSetupAt)}</div>
                <div class="admin-cell-sub">İlk net: ${formatDate(r?.firstOnlineAt)}</div>
              </td>
              <td>
                <div>${formatDate(r?.lastSeen)}</div>
                <div class="admin-cell-sub">App: ${formatDate(u.lastAppOpenAt)}</div>
              </td>
              <td>${formatDuration(u.lastAppDurationSec)}</td>
              <td>
                <div class="admin-cell-sub">${u.memoriesCount} hafıza</div>
                <div class="admin-cell-sub">${u.notesCount} not · ${u.openIssuesCount} sorun</div>
              </td>
            </tr>`;
        })
        .join('');

      tbody.querySelectorAll('tr[data-uid]').forEach((row) => {
        row.addEventListener('click', () => openUserDrawer(row.dataset.uid));
      });
    } catch (err) {
      if (warnEl && warnText) {
        warnText.textContent = err.message;
        warnEl.hidden = false;
      }
      tbody.innerHTML = '<tr><td colspan="8" class="admin-empty-cell">Kullanıcı verisi alınamadı.</td></tr>';
    }
  }

  async function openUserDrawer(userId) {
    const dialog = document.getElementById('admin-user-drawer');
    const title = document.getElementById('user-drawer-title');
    const body = document.getElementById('user-drawer-body');
    if (!dialog || !title || !body) return;

    title.textContent = 'Yükleniyor...';
    body.innerHTML = '<p class="admin-cell-sub">Telemetri kayıtları getiriliyor...</p>';
    dialog.showModal();

    try {
      const detail = await api(`/api/admin/telemetry/users/${encodeURIComponent(userId)}`);
      const { user: u, robots, unassignedRobots, memories, commands, notes, issues, telemetryCapabilities } = detail;
      title.textContent = u.fullName;

      const r = robots[0] || null;
      const robotBlock = robots.length
        ? robots
            .map(
              (rb) => `
            <div class="admin-robot-item">
              <dl class="admin-kv-list">
                <dt>Robota Verilen İsim</dt><dd><strong>${esc(rb.name)}</strong></dd>
                <dt>İlk Kurulum Tarihi</dt><dd>${formatDate(rb.firstSetupAt)}</dd>
                <dt>İlk İnternete Bağlanma</dt><dd>${formatDate(rb.firstOnlineAt)}</dd>
                <dt>Son İnternete Bağlanma</dt><dd>${formatDate(rb.lastSeen)} (${rb.isOnline ? 'Şu an Çevrimiçi' : 'Çevrimdışı'})</dd>
                <dt>Son Görünüm Batarya</dt><dd>${rb.batteryPercent !== null && rb.batteryPercent !== undefined ? `%${rb.batteryPercent}` : '—'}${rb.batteryVoltage ? ` (${rb.batteryVoltage}V)` : ''}</dd>
                <dt>Robot Son IP</dt><dd class="mono-val">${esc(rb.lastIp || '—')}</dd>
              </dl>
            </div>`
            )
            .join('')
        : '<p class="admin-cell-sub">Bu hesaba otomatik eşleşmiş robot bulunamadı.</p>';

      const linkRobotOptions = (unassignedRobots || unassignedRobotsCache || [])
        .map((ur) => `<option value="${esc(ur.id)}">${esc(ur.name)} (${esc(ur.id.slice(0, 8))})</option>`)
        .join('');

      body.innerHTML = `
        <div class="admin-drawer-cols">
          <div class="admin-detail-section">
            <h3>Kullanıcı ve App Aktivitesi</h3>
            <dl class="admin-kv-list">
              <dt>Ad Soyad</dt><dd>${esc(u.fullName)}</dd>
              <dt>Giriş Yöntemi</dt><dd>${esc(AUTH_LABELS[u.authProvider] || u.authProvider)}</dd>
              <dt>Telefon</dt><dd>${esc(u.phone || '—')}</dd>
              <dt>E-posta</dt><dd>${esc(u.email || '—')}</dd>
              <dt>Hesap Oluşturma</dt><dd>${formatDate(u.createdAt)}</dd>
              <dt>Son App Açılma</dt><dd>${formatDate(u.lastAppOpenAt)}</dd>
              <dt>Son App Kullanma Süresi</dt><dd>${formatDuration(u.lastAppDurationSec)}</dd>
              <dt>Son App IP</dt><dd class="mono-val">${esc(u.lastAppIp || '—')}</dd>
            </dl>
          </div>

          <div class="admin-detail-section">
            <h3>Robot Donanımı</h3>
            ${robotBlock}
            ${
              linkRobotOptions
                ? `
              <form id="link-robot-form" class="admin-inline-row" style="margin-top:12px;">
                <select id="link-robot-select" class="admin-select">${linkRobotOptions}</select>
                <button type="submit" class="btn btn-secondary btn-sm">Robotu Bağla</button>
              </form>`
                : ''
            }
          </div>
        </div>

        <div class="admin-detail-section">
          <h3>Robotun Kullanıcıyı Tanımak İçin Kaydettiği Metinler (${memories.length})</h3>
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
          <h3>Kullanıcı Talimatları ve Donanım Komutları (${commands.length})</h3>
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

      body.querySelector('#link-robot-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const robotId = body.querySelector('#link-robot-select').value;
        await api(`/api/admin/telemetry/users/${encodeURIComponent(userId)}/link-robot`, {
          method: 'POST',
          body: JSON.stringify({ robot_id: robotId }),
        });
        await openUserDrawer(userId);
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

  async function refreshActiveTab() {
    await loadOverview();
    if (activeTab === 'orders') return loadOrders();
    if (activeTab === 'products') return loadProducts();
    if (activeTab === 'discounts') return loadDiscounts();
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
  document.getElementById('users-search')?.addEventListener('input', loadUsers);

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
