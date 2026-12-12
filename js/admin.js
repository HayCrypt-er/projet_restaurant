/* Dar Zellige — Admin dashboard (Person 3)
 * Depends on: js/data.js (window.RestaurantStore)
 */
(() => {
  'use strict';

  const Store = window.RestaurantStore;
  if (!Store) {
    console.error('RestaurantStore not found. Load js/data.js first.');
    return;
  }

  /* ------------------------------------------------------------------ helpers */
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const uid = () => 'tmp_' + Math.random().toString(36).slice(2, 9);
  const debounce = (fn, ms = 180) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  const fmtMoney = (n) => Store.formatMoney(n);
  const fmtTime = (iso) => Store.formatTime(iso);
  const fmtDateTime = (iso) => Store.formatDate(iso) + ' · ' + Store.formatTime(iso);
  const fmtRelative = (iso) => Store.timeAgo(iso);
  const humanDate = (iso) => {
    const d = iso ? new Date(iso + 'T00:00:00') : new Date();
    return d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  };
  const icon = (name, cls = 'icon') => `<svg class="${cls}" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
  const initials = (name) => String(name || '?').trim().split(/\s+/).slice(0, 2).map(p => p[0]).join('').toUpperCase() || '?';
  const roleLabel = (r) => ({ admin: 'Administrator', manager: 'Manager', reception: 'Reception', chef: 'Chef', waiter: 'Waiter' }[r] || r);
  const roleDesc = (r) => ({
    admin: 'Full access, settings and team.',
    manager: 'Floor, menu and service oversight.',
    reception: 'Tables, bookings and guest calls.',
    chef: 'Kitchen queue and dish availability.',
    waiter: 'Orders and table service.'
  }[r] || '');
  const statusBadge = (status) => {
    const map = {
      free: ['success', 'Free'], occupied: ['accent', 'Occupied'], reserved: ['gold', 'Reserved'], cleaning: ['info', 'Cleaning'],
      new: ['accent', 'New'], preparing: ['warning', 'Preparing'], ready: ['success', 'Ready'], served: ['info', 'Served'],
      paid: ['success', 'Paid'], completed: ['success', 'Completed'], cancelled: ['danger', 'Cancelled'], active: ['success', 'Active'], inactive: ['danger', 'Inactive']
    };
    const [tone, label] = map[status] || ['info', status];
    return `<span class="badge badge-${tone}">${esc(label)}</span>`;
  };
  const orderTypeIcon = (t) => ({ 'dine-in': 'utensils', takeaway: 'bag', drive: 'car' }[t] || 'receipt');
  const orderTypeLabel = (t) => ({ 'dine-in': 'Dine-in', takeaway: 'Takeaway', drive: 'Drive' }[t] || t);
  const callIcon = (r) => ({ waiter: 'users', bill: 'receipt', help: 'alert' }[r] || 'message');
  const escapeAttr = (s) => esc(s).replace(/`/g, '&#96;');
  const fval = (form, name) => {
    const el = form.elements.namedItem(name);
    return el ? el.value : '';
  };
  const setVal = (form, name, value) => {
    const el = form.elements.namedItem(name);
    if (el) el.value = value == null ? '' : value;
  };

  /* ------------------------------------------------------------------ state */
  const state = {
    route: 'dashboard',
    chartMetric: 'revenue',
    tableZone: 'all',
    tableStatus: 'all',
    tableSearch: '',
    menuCategory: 'all',
    menuAvailability: 'all',
    menuSearch: '',
    accountRole: 'all',
    accountSearch: '',
    modal: null,
  };

  /* ------------------------------------------------------------------ bootstrap */
  function boot() {
    Store.applyTheme();
    bindLogin();
    bindGlobal();
    const session = Store.getSession();
    if (session && session.role === 'admin') {
      enterApp();
    } else {
      showLogin(session && session.role !== 'admin' ? 'This console is for administrators. Please use an admin account.' : '');
    }
    Store.subscribe((detail) => {
      if (!$('#appShell') || $('#appShell').hidden) return;
      if (detail && detail.key === 'settings') {
        Store.applyTheme();
        syncBrand();
        renderSettings();
      }
      renderAll();
    });
  }

  function showLogin(message) {
    $('#loginView').hidden = false;
    $('#appShell').hidden = true;
    document.body.classList.remove('modal-open');
    if (message) {
      const el = $('#loginError');
      el.textContent = message;
      el.classList.add('is-visible');
    }
  }

  function enterApp() {
    $('#loginView').hidden = true;
    $('#appShell').hidden = false;
    syncBrand();
    syncUser();
    applyRouteFromHash();
    renderAll();
    tickClock();
  }

  function syncBrand() {
    const s = Store.getSettings();
    const name = (s.restaurant && s.restaurant.name) || 'Dar Zellige';
    $$('[data-brand-name]').forEach(el => { el.textContent = name; });
    document.title = `Admin · ${name}`;
  }

  function syncUser() {
    const session = Store.getSession();
    if (!session) return;
    const name = session.name || 'Admin';
    const first = name.split(/\s+/)[0];
    $('#sideAvatar').textContent = initials(name);
    $('#topAvatar').textContent = initials(name);
    $('#sideName').textContent = name;
    $('#topName').textContent = first;
    $('#sideRole').textContent = roleLabel(session.role);
    const hour = new Date().getHours();
    const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
    $('#dashGreeting').textContent = `${greet}, ${first}`;
  }

  function tickClock() {
    const set = () => {
      const now = new Date();
      const d = now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      $('#topbarDate').textContent = d;
      $('#dashDate').textContent = now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
    };
    set();
    clearInterval(tickClock._t);
    tickClock._t = setInterval(set, 30000);
  }

  /* ------------------------------------------------------------------ login */
  function bindLogin() {
    const form = $('#loginForm');
    const err = $('#loginError');
    const pass = $('#loginPass');
    const user = $('#loginUser');

    $('#togglePass').addEventListener('click', () => {
      const show = pass.type === 'password';
      pass.type = show ? 'text' : 'password';
      $('#togglePass').innerHTML = `<svg class="icon"><use href="#i-${show ? 'eye-off' : 'eye'}"></use></svg>`;
      $('#togglePass').setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    });

    $('#fillDemo').addEventListener('click', () => {
      user.value = 'admin';
      pass.value = 'admin123';
      err.classList.remove('is-visible');
      user.focus();
    });

    $('#helpLink').addEventListener('click', () => {
      err.innerHTML = `<svg class="icon icon-sm"><use href="#i-info"></use></svg><span>Use the demo account below, or ask another administrator to reset your password.</span>`;
      err.classList.add('is-visible');
    });

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      err.classList.remove('is-visible');
      const btn = $('#loginBtn');
      if (!user.value.trim() || !pass.value) {
        err.textContent = 'Enter your username and password.';
        err.classList.add('is-visible');
        return;
      }
      btn.classList.add('is-loading');
      btn.innerHTML = '<span class="spinner"></span> Signing in…';
      setTimeout(() => {
        const result = Store.login(user.value, pass.value);
        btn.classList.remove('is-loading');
        btn.textContent = 'Sign in';
        if (!result.ok) {
          err.textContent = result.error;
          err.classList.add('is-visible');
          pass.select();
          return;
        }
        if (result.account.role !== 'admin') {
          Store.logout();
          err.textContent = 'This console is for administrators. Please use an admin account.';
          err.classList.add('is-visible');
          return;
        }
        form.reset();
        enterApp();
        toast('Welcome back', `Signed in as ${result.account.name}.`);
      }, 380);
    });
  }

  /* ------------------------------------------------------------------ global events */
  function bindGlobal() {
    window.addEventListener('hashchange', applyRouteFromHash);

    $('#logoutBtn').addEventListener('click', () => {
      Store.logout();
      showLogin('');
      document.body.classList.remove('modal-open');
    });

    $('#menuToggle').addEventListener('click', () => {
      $('#appShell').classList.add('nav-open');
    });
    $('#sidebarClose').addEventListener('click', closeNav);
    $('#sidebarScrim').addEventListener('click', closeNav);

    $$('[data-nav]').forEach(link => {
      link.addEventListener('click', () => {
        closeNav();
        const route = link.getAttribute('data-nav');
        if (route) setRoute(route);
      });
    });

    $('#themeToggle').addEventListener('click', toggleMode);

    $('#notifBtn').addEventListener('click', (event) => {
      event.stopPropagation();
      const pop = $('#notifPop');
      const open = pop.hidden;
      pop.hidden = !open;
      $('#notifBtn').setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('click', (event) => {
      if (!event.target.closest('.notif-wrap')) {
        $('#notifPop').hidden = true;
        $('#notifBtn').setAttribute('aria-expanded', 'false');
      }
      if (!event.target.closest('#modalBackdrop')) return;
      if (event.target === $('#modalBackdrop')) closeModal();
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        closeNav();
        closeModal();
        $('#notifPop').hidden = true;
      }
    });

    /* Dashboard controls */
    $('#chartMetric').addEventListener('click', (event) => {
      const btn = event.target.closest('[data-metric]');
      if (!btn) return;
      state.chartMetric = btn.dataset.metric;
      $$('#chartMetric button').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      renderChart();
    });

    document.addEventListener('click', (event) => {
      const metric = event.target.closest('[data-go-route]');
      if (metric) {
        event.preventDefault();
        setRoute(metric.dataset.goRoute);
      }
      const resolve = event.target.closest('[data-resolve-call]');
      if (resolve) {
        event.preventDefault();
        try {
          Store.resolveCall(resolve.dataset.resolveCall);
          toast('Request resolved', 'The guest call has been closed.');
        } catch (err) { toast('Could not resolve', err.message, 'error'); }
      }
      const openOrder = event.target.closest('[data-order-id]');
      if (openOrder && !openOrder.closest('button')) {
        openOrderDetail(openOrder.dataset.orderId);
      }
    });

    /* Tables */
    $('#addTableBtn').addEventListener('click', () => openTableModal());
    $('#tableStatusFilter').addEventListener('change', (event) => {
      state.tableStatus = event.target.value;
      renderTables();
    });
    $('#tableSearch').addEventListener('input', debounce((event) => {
      state.tableSearch = event.target.value.trim().toLowerCase();
      renderTables();
    }));

    /* Menu */
    $('#addDishBtn').addEventListener('click', () => openDishModal());
    $('#menuAvailability').addEventListener('change', (event) => {
      state.menuAvailability = event.target.value;
      renderMenu();
    });
    $('#menuSearch').addEventListener('input', debounce((event) => {
      state.menuSearch = event.target.value.trim().toLowerCase();
      renderMenu();
    }));

    /* Accounts */
    $('#addAccountBtn').addEventListener('click', () => openAccountModal());
    $('#accountSearch').addEventListener('input', debounce((event) => {
      state.accountSearch = event.target.value.trim().toLowerCase();
      renderAccounts();
    }));

    /* Settings */
    $('#profileForm').addEventListener('submit', saveProfile);
    $('#billingForm').addEventListener('submit', saveBilling);
    $('#modeToggle').addEventListener('change', (event) => {
      const settings = Store.getSettings();
      Store.saveSettings({ theme: { mode: event.target.checked ? 'dark' : 'light' } });
      syncThemeControls();
      toast('Theme updated', `${event.target.checked ? 'Night' : 'Day'} service is now active.`);
    });
    $('#exportBtn').addEventListener('click', exportData);
    $('#importBtn').addEventListener('click', () => $('#importFile').click());
    $('#importFile').addEventListener('change', importData);
    $('#resetBtn').addEventListener('click', resetData);
  }

  function closeNav() {
    $('#appShell').classList.remove('nav-open');
  }

  function toggleMode() {
    const settings = Store.getSettings();
    const mode = settings.theme.mode === 'dark' ? 'light' : 'dark';
    Store.saveSettings({ theme: { mode } });
    syncThemeControls();
    toast('Theme updated', `${mode === 'dark' ? 'Night' : 'Day'} service is now active.`);
  }

  /* ------------------------------------------------------------------ routing */
  const ROUTES = {
    dashboard: { title: 'Dashboard', label: 'Dashboard' },
    tables: { title: 'Floor & tables', label: 'Floor & tables' },
    menu: { title: 'Menu & dishes', label: 'Menu & dishes' },
    accounts: { title: 'Team accounts', label: 'Team accounts' },
    settings: { title: 'Restaurant settings', label: 'Restaurant settings' }
  };

  function applyRouteFromHash() {
    const raw = (location.hash || '').replace('#', '');
    const route = ROUTES[raw] ? raw : 'dashboard';
    setRoute(route, false);
  }

  function setRoute(route, push = true) {
    if (!ROUTES[route]) route = 'dashboard';
    state.route = route;
    if (push && location.hash !== '#' + route) history.pushState(null, '', '#' + route);
    $$('.view').forEach(view => view.classList.toggle('is-active', view.id === 'view-' + route));
    $$('[data-nav]').forEach(link => link.classList.toggle('is-active', link.dataset.nav === route));
    $('#topbarTitle').textContent = ROUTES[route].title;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    renderAll();
  }

  /* ------------------------------------------------------------------ render all */
  function renderAll() {
    if (!Store.getSession()) return;
    const stats = Store.getStats(7);
    renderSidebar(stats);
    renderDashboard(stats);
    renderTables();
    renderMenu();
    renderAccounts();
    renderSettings();
  }

  /* ------------------------------------------------------------------ sidebar */
  function renderSidebar(stats) {
    const tableCount = stats.tables.occupied;
    const badge = $('#navLiveCount');
    badge.hidden = tableCount === 0;
    badge.textContent = tableCount;
    $('#liveOrders').textContent = stats.today.live;
    $('#liveCalls').textContent = stats.calls.open;
    const callRow = $('#sidebarCallRow');
    callRow.hidden = stats.calls.open === 0;
    if (stats.calls.open) {
      callRow.querySelector('span').textContent = `${stats.calls.open} guest request${stats.calls.open > 1 ? 's' : ''} waiting`;
    }
    const count = $('#notifCount');
    count.textContent = `${stats.calls.open} open`;
    count.classList.toggle('badge-warning', stats.calls.open > 0);
    count.classList.toggle('badge-success', stats.calls.open === 0);
    $('#notifBody').innerHTML = stats.calls.open
      ? stats.calls.list.map(call => `
        <div class="notif-item">
          <span class="notif-icon">${icon(callIcon(call.reason))}</span>
          <div class="grow">
            <strong>${esc(call.tableLabel)}</strong>
            <p>${esc(call.reason)}</p>
          </div>
          <time>${fmtRelative(call.createdAt)}</time>
        </div>`).join('')
      : `<div class="empty" style="min-height:120px">${icon('check-circle', 'icon icon-lg')}<strong>All clear</strong><p>No guest requests waiting.</p></div>`;
    const btn = $('#notifBtn');
    if (stats.calls.open) {
      btn.classList.add('has-badge');
      btn.dataset.count = stats.calls.open;
    } else {
      btn.classList.remove('has-badge');
      delete btn.dataset.count;
    }
  }

  /* ------------------------------------------------------------------ dashboard */
  function renderDashboard(stats) {
    $('#dashLiveLabel').textContent = `${stats.tables.occupied} tables in service · ${stats.calls.open} open call${stats.calls.open === 1 ? '' : 's'}`;
    renderKpis(stats);
    renderChart(stats);
    renderPulse(stats);
    renderSellers(stats);
    renderCalls(stats);
    renderRecent(stats);
  }

  function pctChange(current, previous) {
    if (!previous) return current ? 100 : 0;
    return Math.round(((current - previous) / previous) * 1000) / 10;
  }

  function sparkline(values, tone = 'var(--accent)') {
    if (!values.length) return '';
    const w = 74, h = 28, pad = 2;
    const max = Math.max(...values), min = Math.min(...values);
    const span = max - min || 1;
    const points = values.map((v, i) => {
      const x = pad + (i / Math.max(1, values.length - 1)) * (w - pad * 2);
      const y = h - pad - ((v - min) / span) * (h - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(' ');
    return `<svg class="kpi-spark" viewBox="0 0 ${w} ${h}" aria-hidden="true"><polyline points="${points}" fill="none" stroke="${tone}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  }

  function renderKpis(stats) {
    const revChange = pctChange(stats.today.revenue, stats.yesterday.revenue);
    const ordChange = pctChange(stats.today.orders, stats.yesterday.orders);
    const checkChange = pctChange(stats.today.avgCheck, stats.yesterday.avgCheck);
    const revenueSeries = stats.trend.map(d => d.revenue);
    const orderSeries = stats.trend.map(d => d.orders);
    const cards = [
      {
        label: 'Revenue today', value: fmtMoney(stats.today.revenue), icon: 'wallet', tint: 'var(--accent)',
        trend: revChange, trendText: 'vs yesterday', spark: sparkline(revenueSeries), foot: `${stats.today.paidOrders} paid orders`
      },
      {
        label: 'Orders today', value: Store.formatNumber(stats.today.orders), icon: 'receipt', tint: 'var(--gold)',
        trend: ordChange, trendText: 'vs yesterday', spark: sparkline(orderSeries, 'var(--gold)'), foot: `${stats.today.live} still live`
      },
      {
        label: 'Total orders', value: Store.formatNumber(Store.getOrders().length), icon: 'receipt', tint: 'var(--info)',
        trend: null, foot: 'All recorded orders'
      },
      {
        label: 'Average check', value: fmtMoney(stats.today.avgCheck), icon: 'chart', tint: 'var(--info)',
        trend: checkChange, trendText: 'vs yesterday', spark: sparkline(stats.trend.map(d => d.orders ? d.revenue / d.orders : 0), 'var(--info)'), foot: 'Per paid order'
      },
      {
        label: 'Tables in service', value: `${stats.tables.occupied}<small>/ ${stats.tables.total}</small>`, icon: 'table', tint: 'var(--success)',
        trend: stats.tables.total ? Math.round((stats.tables.seatsInService / Math.max(1, stats.tables.totalSeats)) * 100) : 0,
        trendText: 'seats seated', spark: '', foot: `${stats.tables.free} free · ${stats.tables.reserved} reserved`,
        bar: stats.tables.totalSeats ? (stats.tables.seatsInService / stats.tables.totalSeats) * 100 : 0
      }
    ];
    $('#kpiGrid').innerHTML = cards.map(card => `
      <article class="kpi" style="--kpi-tint:${card.tint}">
        <div class="kpi-top">
          <span class="kpi-label">${esc(card.label)}</span>
          <span class="kpi-icon">${icon(card.icon)}</span>
        </div>
        <div class="kpi-value">${card.value}</div>
        ${card.trend == null ? '' : `<div class="kpi-foot">
          <span class="kpi-trend">
            <span class="${card.trend >= 0 ? 'up' : 'down'}">${card.trend >= 0 ? '↑' : '↓'} ${Math.abs(card.trend)}%</span>
            ${esc(card.trendText)}
          </span>
          ${card.spark || ''}
        </div>`}
        ${card.bar != null ? `<div class="kpi-bar"><span style="width:${Math.min(100, card.bar)}%"></span></div>` : `<div class="kpi-trend" style="margin-top:8px">${esc(card.foot)}</div>`}
      </article>`).join('');
  }

  function renderChart(stats) {
    const data = stats.trend;
    const metric = state.chartMetric;
    const isRevenue = metric === 'revenue';
    const values = data.map(d => isRevenue ? d.revenue : d.orders);
    const total = values.reduce((a, b) => a + b, 0);
    const previous = isRevenue ? stats.previousWeek.revenue : stats.previousWeek.orders;
    const change = pctChange(total, previous);
    $('#chartTitle').textContent = isRevenue ? 'Revenue overview' : 'Order volume';
    $('#chartSub').textContent = isRevenue ? 'Paid orders · last 7 days' : 'All orders · last 7 days';
    $('#chartValue').textContent = isRevenue ? fmtMoney(total) : Store.formatNumber(total);
    $('#chartLegendLabel').textContent = isRevenue ? 'Paid revenue' : 'Orders';
    const cmp = $('#chartCompare');
    cmp.textContent = `${change >= 0 ? '↑' : '↓'} ${Math.abs(change)}% vs previous 7 days`;
    cmp.classList.toggle('is-down', change < 0);
    const busiest = data.reduce((best, day) => day.orders > (best ? best.orders : -1) ? day : best, null);
    $('#chartFootNote').textContent = busiest ? `Busiest day: ${busiest.fullLabel} · ${busiest.orders} orders` : 'No orders in this period.';

    const width = 720, height = 252;
    const pad = { top: 16, right: 12, bottom: 30, left: 46 };
    const innerW = width - pad.left - pad.right;
    const innerH = height - pad.top - pad.bottom;
    const max = Math.max(1, ...values);
    const niceMax = (() => {
      const rough = max * 1.12;
      const pow = Math.pow(10, Math.floor(Math.log10(rough)));
      const n = rough / pow;
      const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
      return step * pow;
    })();
    const gap = 16;
    const barW = Math.max(14, (innerW - gap * (data.length - 1)) / data.length);
    const ticks = 4;
    let grid = '';
    for (let i = 0; i <= ticks; i += 1) {
      const y = pad.top + (innerH / ticks) * i;
      const val = niceMax - (niceMax / ticks) * i;
      grid += `<line class="chart-grid-line" x1="${pad.left}" y1="${y.toFixed(1)}" x2="${width - pad.right}" y2="${y.toFixed(1)}"/>`;
      grid += `<text class="chart-axis-label" x="${pad.left - 9}" y="${(y + 3).toFixed(1)}" text-anchor="end">${isRevenue ? shortMoney(val) : Math.round(val)}</text>`;
    }
    let bars = '';
    data.forEach((day, i) => {
      const value = isRevenue ? day.revenue : day.orders;
      const h = Math.max(4, (value / niceMax) * innerH);
      const x = pad.left + i * (barW + gap);
      const y = pad.top + innerH - h;
      bars += `<rect class="chart-bar${value === 0 ? ' is-muted' : ''}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="6"><title>${esc(day.fullLabel)} · ${isRevenue ? fmtMoney(value) : value + ' orders'}</title></rect>`;
      bars += `<text class="chart-axis-label" x="${(x + barW / 2).toFixed(1)}" y="${height - 8}" text-anchor="middle">${esc(day.label)}</text>`;
    });
    const defs = `<defs>
      <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--accent)"/><stop offset="1" stop-color="var(--gold)"/></linearGradient>
      <linearGradient id="chartGradientOrders" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--gold)"/><stop offset="1" stop-color="color-mix(in srgb, var(--gold) 45%, var(--surface))"/></linearGradient>
    </defs>`;
    $('#chartCanvas').innerHTML = `<svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" role="img" aria-label="${isRevenue ? 'Revenue' : 'Orders'} for the last 7 days">${defs}${grid}${bars}</svg>`;
  }

  function shortMoney(value) {
    const n = Number(value) || 0;
    if (n >= 1000000) return (n / 1000000).toFixed(1).replace(/\.0$/, '') + 'm';
    if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
    return Math.round(n);
  }

  function renderPulse(stats) {
    const sc = stats.statusCounts;
    const total = Math.max(1, sc.new + sc.preparing + sc.ready + sc.served);
    const rows = [
      { label: 'Waiting to fire', value: sc.new, cls: 'new' },
      { label: 'In the kitchen', value: sc.preparing, cls: 'prep' },
      { label: 'Ready to serve', value: sc.ready, cls: 'ready' },
      { label: 'At the table', value: sc.served, cls: 'ready' }
    ];
    const tc = stats.typeCounts;
    $('#pulseBody').innerHTML = rows.map(row => `
      <div class="pulse-row">
        <div class="pulse-meta"><span>${row.label}</span><strong>${row.value}</strong></div>
        <div class="pulse-bar"><span class="${row.cls}" style="width:${(row.value / total) * 100}%"></span></div>
      </div>`).join('') + `
      <div class="pulse-divider"></div>
      <div class="service-mix">
        <div><strong>${tc['dine-in'] || 0}</strong><span>Dine-in</span></div>
        <div><strong>${tc.takeaway || 0}</strong><span>Takeaway</span></div>
        <div><strong>${tc.drive || 0}</strong><span>Drive</span></div>
      </div>
      ${stats.calls.open ? `<div class="pulse-call">${icon('message')}<span>${stats.calls.open} guest request${stats.calls.open > 1 ? 's' : ''} waiting</span><button class="link" type="button" data-go-route="tables">View</button></div>` : ''}`;
  }

  function renderSellers(stats) {
    $('#bestCard').innerHTML = sellerCard('Best sellers', 'Star performers · last 30 days', stats.best, 'badge-gold', 'star');
    $('#worstCard').innerHTML = sellerCard('Needs a push', 'Lowest sellers · last 30 days', stats.worst, 'badge-warning', 'alert');
  }

  function sellerCard(title, sub, list, badgeTone, badgeIcon) {
    const max = Math.max(1, ...list.map(item => item.qty));
    const body = list.length ? `<div class="seller-list">${list.map((item, index) => `
      <div class="seller-item">
        <span class="seller-rank">${index + 1}</span>
        <img class="seller-thumb" src="${esc(item.dish.image || 'img/dishes/tagine.jpg')}" alt="" loading="lazy">
        <div class="seller-name">
          <strong>${esc(item.dish.name)}</strong>
          <span>${item.qty} sold · ${fmtMoney(item.revenue)}</span>
        </div>
        <div class="seller-numbers">
          <strong>${item.qty}</strong>
          <span>plates</span>
        </div>
        <div class="seller-progress"><span style="width:${(item.qty / max) * 100}%"></span></div>
      </div>`).join('')}</div>` : `<div class="empty">${icon('chart', 'icon icon-lg')}<strong>No sales yet</strong><p>Orders will appear here as the service begins.</p></div>`;
    return `
      <div class="card-head">
        <div>
          <div class="card-title">${icon(badgeIcon)} ${title}</div>
          <div class="card-sub">${sub}</div>
        </div>
        <span class="badge ${badgeTone} no-dot">Top 5</span>
      </div>
      ${body}
      <div class="card-footer" style="padding-top:10px">
        <button class="card-link" type="button" data-go-route="menu">Manage menu →</button>
      </div>`;
  }

  function renderCalls(stats) {
    const open = stats.calls.list;
    const resolved = Store.getCalls().filter(c => c.status === 'resolved').sort((a, b) => new Date(b.resolvedAt) - new Date(a.resolvedAt)).slice(0, 2);
    const items = open.length ? open : resolved;
    $('#callsCard').innerHTML = `
      <div class="card-head">
        <div>
          <div class="card-title">${icon('bell')} Guest calls</div>
          <div class="card-sub">${open.length ? `${open.length} waiting for the team` : 'All requests handled'}</div>
        </div>
        <span class="badge ${open.length ? 'badge-warning' : 'badge-success'}">${open.length ? 'Open' : 'Clear'}</span>
      </div>
      <div class="calls-list">
        ${items.length ? items.map(call => `
          <div class="call-item ${call.status === 'open' ? 'is-open' : ''}">
            <span class="call-icon">${icon(callIcon(call.reason))}</span>
            <div class="call-copy">
              <strong>${esc(call.tableLabel)}</strong>
              <p>${esc(call.reason)}</p>
              <div class="call-meta">
                <span>${fmtRelative(call.createdAt)}</span>
                ${call.status === 'resolved' ? `<span>· handled by ${esc(call.resolvedBy || 'team')}</span>` : ''}
              </div>
            </div>
            ${call.status === 'open' ? `<div class="call-actions"><button class="btn btn-soft btn-sm" type="button" data-resolve-call="${esc(call.id)}">Resolve</button></div>` : ''}
          </div>`).join('') : `<div class="empty">${icon('check-circle', 'icon icon-lg')}<strong>No guest calls</strong><p>The floor is calm right now.</p></div>`}
      </div>`;
  }

  function renderRecent(stats) {
    const rows = stats.recentOrders;
    $('#recentCard').innerHTML = `
      <div class="card-head with-border">
        <div>
          <div class="card-title">${icon('receipt')} Recent orders</div>
          <div class="card-sub">Click any row to see the full ticket.</div>
        </div>
        <button class="card-link" type="button" data-go-route="tables">View floor →</button>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>Order</th><th>Type</th><th>Table</th><th>Items</th><th>Status</th><th>Payment</th><th style="text-align:right">Total</th></tr></thead>
          <tbody>
            ${rows.length ? rows.map(order => `
              <tr data-order-id="${esc(order.id)}" tabindex="0">
                <td><div class="order-ref"><span class="order-dot" style="background:${order.status === 'completed' ? 'var(--success)' : 'var(--accent)'}"></span><div><strong>${esc(order.id)}</strong><span>${fmtTime(order.createdAt)} · ${esc(order.customer.name)}</span></div></div></td>
                <td><span class="table-type">${icon(orderTypeIcon(order.type))}${orderTypeLabel(order.type)}</span></td>
                <td>${esc(order.tableLabel || '—')}</td>
                <td>${order.items.reduce((sum, item) => sum + item.qty, 0)} items</td>
                <td>${statusBadge(order.status)}</td>
                <td><span class="pay-method ${order.payment.status === 'paid' ? 'is-paid' : 'is-pending'}">${icon(order.payment.status === 'paid' ? 'check-circle' : 'clock')}${order.payment.status === 'paid' ? 'Paid' : 'Open'}</span></td>
                <td style="text-align:right" class="strong numeric">${fmtMoney(order.totals.total)}</td>
              </tr>`).join('') : `<tr><td colspan="7"><div class="empty">${icon('receipt', 'icon icon-lg')}<strong>No orders yet</strong><p>New tickets will appear here in real time.</p></div></td></tr>`}
          </tbody>
        </table>
      </div>`;
  }

  /* ------------------------------------------------------------------ tables */
  function activeOrderFor(tableId) {
    return Store.getOrders()
      .filter(order => order.tableId === tableId && ['new', 'preparing', 'ready', 'served'].includes(order.status))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0] || null;
  }

  function renderTables() {
    const tables = Store.getTables();
    const stats = Store.getStats(7);
    $('#tableStats').innerHTML = [
      { label: 'Total tables', value: tables.length, icon: 'table', tint: 'var(--ink)' },
      { label: 'Occupied', value: tables.filter(t => t.status === 'occupied').length, icon: 'users', tint: 'var(--accent)' },
      { label: 'Free', value: tables.filter(t => t.status === 'free').length, icon: 'check-circle', tint: 'var(--success)' },
      { label: 'Reserved / cleaning', value: tables.filter(t => t.status === 'reserved' || t.status === 'cleaning').length, icon: 'clock', tint: 'var(--gold)' }
    ].map(item => `<div class="mini-stat"><span class="mini-stat-icon" style="--tint:${item.tint}">${icon(item.icon)}</span><div><strong>${item.value}</strong><span>${item.label}</span></div></div>`).join('');

    const zones = ['all', ...Array.from(new Set(tables.map(t => t.zone)))];
    $('#tableZoneChips').innerHTML = zones.map(zone => {
      const count = zone === 'all' ? tables.length : tables.filter(t => t.zone === zone).length;
      return `<button class="chip ${state.tableZone === zone ? 'is-active' : ''}" type="button" data-zone="${esc(zone)}">${zone === 'all' ? 'All zones' : esc(zone)}<span class="count">${count}</span></button>`;
    }).join('');

    const query = state.tableSearch;
    const filtered = tables.filter(table => {
      const zoneOk = state.tableZone === 'all' || table.zone === state.tableZone;
      const statusOk = state.tableStatus === 'all' || table.status === state.tableStatus;
      const searchOk = !query || [table.label, table.zone, table.note].join(' ').toLowerCase().includes(query);
      return zoneOk && statusOk && searchOk;
    });

    $('#tableGrid').innerHTML = filtered.length ? filtered.map(table => {
      const order = activeOrderFor(table.id);
      const call = Store.getCalls().find(c => c.tableId === table.id && c.status === 'open');
      return `
        <article class="table-card" data-status="${table.status}">
          <div class="table-card-top">
            <div class="table-name">
              <span class="table-number">${esc(table.id.replace(/^T0?/, ''))}</span>
              <div>
                <strong>${esc(table.label)}</strong>
                <span>${icon('armchair')} ${table.seats} seats · ${esc(table.zone)}</span>
              </div>
            </div>
            ${statusBadge(table.status)}
          </div>
          ${order ? `
            <div class="table-order">
              <div class="table-order-head"><span>${esc(order.id)}</span>${statusBadge(order.status)}</div>
              <div class="table-order-meta">
                <span>${order.items.reduce((sum, i) => sum + i.qty, 0)} items · ${fmtTime(order.createdAt)}</span>
                <strong>${fmtMoney(order.totals.total)}</strong>
              </div>
            </div>` : table.note ? `<div class="table-note">${icon('calendar')}<span>${esc(table.note)}</span></div>` : ''}
          ${call ? `<div class="table-note" style="color:var(--warning)">${icon('bell')}<span>Guest call: ${esc(call.reason)}</span></div>` : ''}
          <div class="table-actions">
            <select class="mini-select" data-table-status="${esc(table.id)}" aria-label="Change status for ${esc(table.label)}">
              ${Store.tableStatuses.map(status => `<option value="${status}" ${status === table.status ? 'selected' : ''}>${status[0].toUpperCase() + status.slice(1)}</option>`).join('')}
            </select>
            ${order ? `<button class="btn btn-ghost btn-sm" type="button" data-view-order="${esc(order.id)}">Ticket</button>` : ''}
            <button class="btn-icon btn-sm" type="button" data-edit-table="${esc(table.id)}" aria-label="Edit ${esc(table.label)}">${icon('edit', 'icon icon-sm')}</button>
            <button class="btn-icon btn-sm" type="button" data-delete-table="${esc(table.id)}" aria-label="Delete ${esc(table.label)}">${icon('trash', 'icon icon-sm')}</button>
          </div>
        </article>`;
    }).join('') : `<div class="empty" style="grid-column:1/-1;min-height:260px">${icon('table', 'icon icon-lg')}<strong>No tables match</strong><p>Try another zone or clear the filters.</p></div>`;
  }

  function onTableClick(event) {
    const zone = event.target.closest('[data-zone]');
    if (zone) {
      state.tableZone = zone.dataset.zone;
      renderTables();
      return;
    }
    const edit = event.target.closest('[data-edit-table]');
    if (edit) { openTableModal(edit.dataset.editTable); return; }
    const del = event.target.closest('[data-delete-table]');
    if (del) { confirmDeleteTable(del.dataset.deleteTable); return; }
    const view = event.target.closest('[data-view-order]');
    if (view) { openOrderDetail(view.dataset.viewOrder); }
  }

  function onTableChange(event) {
    const select = event.target.closest('[data-table-status]');
    if (!select) return;
    try {
      Store.setTableStatus(select.dataset.tableStatus, select.value);
      toast('Table updated', `Status changed to ${select.value}.`);
    } catch (err) {
      toast('Could not update table', err.message, 'error');
      renderTables();
    }
  }

  function openTableModal(id) {
    const table = id ? Store.getTables().find(t => t.id === id) : null;
    const zones = Array.from(new Set(Store.getTables().map(t => t.zone)));
    if (!zones.includes('Main Hall')) zones.unshift('Main Hall');
    openModal(`
      <div class="modal-head">
        <div><h2>${table ? 'Edit table' : 'Add a table'}</h2><p>${table ? 'Update the seat count, zone or current state.' : 'Give the room one more place to sit.'}</p></div>
        <button class="modal-close" type="button" data-close-modal aria-label="Close">${icon('x')}</button>
      </div>
      <form id="tableForm">
        <div class="modal-body">
          <div class="form-grid">
            <div class="field"><label for="tblLabel">Label</label><input class="input" id="tblLabel" name="label" required maxlength="30" value="${escapeAttr(table ? table.label : '')}" placeholder="Table 11"></div>
            <div class="field"><label for="tblSeats">Seats</label><input class="input" id="tblSeats" name="seats" type="number" min="1" max="20" required value="${table ? table.seats : 4}"></div>
            <div class="field"><label for="tblZone">Zone</label><input class="input" id="tblZone" name="zone" list="zoneList" maxlength="30" value="${escapeAttr(table ? table.zone : 'Main Hall')}"><datalist id="zoneList">${zones.map(z => `<option value="${esc(z)}">`).join('')}</datalist></div>
            <div class="field"><label for="tblStatus">Status</label><select class="select" id="tblStatus" name="status">${Store.tableStatuses.map(s => `<option value="${s}" ${table && table.status === s ? 'selected' : ''}>${s[0].toUpperCase() + s.slice(1)}</option>`).join('')}</select></div>
            <div class="field span-2"><label for="tblNote">Note <span class="subtle">(optional)</span></label><input class="input" id="tblNote" name="note" maxlength="80" value="${escapeAttr(table ? table.note : '')}" placeholder="Benali · 20:30"></div>
          </div>
          <div class="modal-error" id="tableError"></div>
        </div>
        <div class="modal-foot">
          ${table ? `<button class="btn btn-danger-soft left" type="button" id="deleteTableModal">${icon('trash', 'icon icon-sm')} Delete</button>` : ''}
          <button class="btn btn-secondary" type="button" data-close-modal>Cancel</button>
          <button class="btn btn-primary" type="submit">${table ? 'Save changes' : 'Add table'}</button>
        </div>
      </form>`);
    $('#tableForm').addEventListener('submit', (event) => {
      event.preventDefault();
      const form = event.target;
      try {
        Store.saveTable({
          id: table ? table.id : undefined,
          label: fval(form, 'label'),
          seats: fval(form, 'seats'),
          zone: fval(form, 'zone'),
          status: fval(form, 'status'),
          note: fval(form, 'note')
        });
        closeModal();
        toast(table ? 'Table updated' : 'Table added', `${fval(form, 'label').trim()} is ready.`);
      } catch (err) {
        $('#tableError').innerHTML = `<span class="form-error">${icon('alert', 'icon icon-sm')}${esc(err.message)}</span>`;
      }
    });
    if (table) {
      $('#deleteTableModal').addEventListener('click', () => confirmDeleteTable(table.id, true));
    }
  }

  function confirmDeleteTable(id, fromModal = false) {
    const table = Store.getTables().find(t => t.id === id);
    if (!table) return;
    if (fromModal) closeModal();
    openConfirm({
      title: 'Delete this table?',
      message: `“${table.label}” will be removed from the floor plan. This cannot be undone.`,
      confirmLabel: 'Delete table',
      onConfirm: () => {
        try {
          Store.deleteTable(id);
          toast('Table deleted', `${table.label} is no longer on the floor.`);
        } catch (err) { toast('Could not delete table', err.message, 'error'); }
      }
    });
  }

  /* ------------------------------------------------------------------ menu */
  function renderMenu() {
    const menu = Store.getMenu();
    const categories = Store.getCategories();
    const sales = Store.getStats(30);
    const soldMap = Object.fromEntries([...sales.best, ...sales.worst].map(item => [item.dish.id, item.qty]));
    const avgPrice = menu.length ? menu.reduce((sum, dish) => sum + dish.price, 0) / menu.length : 0;

    $('#menuStats').innerHTML = [
      { label: 'Dishes on menu', value: menu.length, icon: 'book', tint: 'var(--ink)' },
      { label: 'Available now', value: menu.filter(d => d.available).length, icon: 'check-circle', tint: 'var(--success)' },
      { label: 'Hidden dishes', value: menu.filter(d => !d.available).length, icon: 'eye-off', tint: 'var(--warning)' },
      { label: 'Average price', value: fmtMoney(avgPrice), icon: 'wallet', tint: 'var(--accent)' }
    ].map(item => `<div class="mini-stat"><span class="mini-stat-icon" style="--tint:${item.tint}">${icon(item.icon)}</span><div><strong>${item.value}</strong><span>${item.label}</span></div></div>`).join('');

    $('#menuCategoryChips').innerHTML = [{ id: 'all', name: 'All dishes' }, ...categories].map(cat => {
      const count = cat.id === 'all' ? menu.length : menu.filter(d => d.category === cat.id).length;
      return `<button class="chip ${state.menuCategory === cat.id ? 'is-active' : ''}" type="button" data-cat="${esc(cat.id)}">${esc(cat.name)}<span class="count">${count}</span></button>`;
    }).join('');

    const query = state.menuSearch;
    const filtered = menu.filter(dish => {
      const catOk = state.menuCategory === 'all' || dish.category === state.menuCategory;
      const availOk = state.menuAvailability === 'all' || (state.menuAvailability === 'available' ? dish.available : !dish.available);
      const searchOk = !query || [dish.name, dish.description, ...(dish.tags || [])].join(' ').toLowerCase().includes(query);
      return catOk && availOk && searchOk;
    });

    $('#menuGrid').innerHTML = filtered.length ? filtered.map(dish => {
      const cat = categories.find(c => c.id === dish.category);
      return `
        <article class="dish-card ${dish.available ? '' : 'is-unavailable'}">
          <div class="dish-media">
            <img src="${esc(dish.image || 'img/dishes/tagine.jpg')}" alt="${esc(dish.name)}" loading="lazy">
            <span class="dish-cat">${esc(cat ? cat.name : dish.category)}</span>
            <span class="dish-price">${fmtMoney(dish.price)}</span>
            ${dish.available ? '' : '<span class="dish-unavailable">Hidden from menu</span>'}
          </div>
          <div class="dish-body">
            <div class="dish-title">
              <h3>${esc(dish.name)}</h3>
              <span class="dish-sold">${icon('star')} ${soldMap[dish.id] || 0} sold</span>
            </div>
            <p class="dish-desc">${esc(dish.description || 'No description yet.')}</p>
            <div class="dish-tags">${(dish.tags || []).slice(0, 3).map(tag => `<span class="tag ${tag === 'signature' ? 'tag-gold' : tag === 'new' ? 'tag-accent' : ''}">${esc(tag)}</span>`).join('')}</div>
            <div class="dish-foot">
              <label class="switch" title="${dish.available ? 'Hide from menu' : 'Show on menu'}">
                <input type="checkbox" data-dish-toggle="${esc(dish.id)}" ${dish.available ? 'checked' : ''}>
                <span class="switch-track"></span>
                <span>${dish.available ? 'Live' : 'Hidden'}</span>
              </label>
              <div class="dish-actions">
                <button class="btn-icon" type="button" data-edit-dish="${esc(dish.id)}" aria-label="Edit ${esc(dish.name)}">${icon('edit', 'icon icon-sm')}</button>
                <button class="btn-icon danger" type="button" data-delete-dish="${esc(dish.id)}" aria-label="Delete ${esc(dish.name)}">${icon('trash', 'icon icon-sm')}</button>
              </div>
            </div>
          </div>
        </article>`;
    }).join('') : `<div class="empty" style="grid-column:1/-1;min-height:260px">${icon('book', 'icon icon-lg')}<strong>No dishes match</strong><p>Try another category or clear the search.</p></div>`;
  }

  function onMenuClick(event) {
    const cat = event.target.closest('[data-cat]');
    if (cat) { state.menuCategory = cat.dataset.cat; renderMenu(); return; }
    const edit = event.target.closest('[data-edit-dish]');
    if (edit) { openDishModal(edit.dataset.editDish); return; }
    const del = event.target.closest('[data-delete-dish]');
    if (del) { confirmDeleteDish(del.dataset.deleteDish); }
  }

  function onMenuChange(event) {
    const toggle = event.target.closest('[data-dish-toggle]');
    if (!toggle) return;
    const dish = Store.getMenu().find(d => d.id === toggle.dataset.dishToggle);
    if (!dish) return;
    try {
      Store.saveDish({ ...dish, available: toggle.checked });
      toast(toggle.checked ? 'Dish is live' : 'Dish hidden', `${dish.name} ${toggle.checked ? 'can be ordered again' : 'is hidden from the guest menu'}.`);
    } catch (err) {
      toast('Could not update dish', err.message, 'error');
      renderMenu();
    }
  }

  function openDishModal(id) {
    const dish = id ? Store.getMenu().find(d => d.id === id) : null;
    const categories = Store.getCategories();
    const image = dish ? dish.image : 'img/dishes/tagine.jpg';
    openModal(`
      <div class="modal-head">
        <div><h2>${dish ? 'Edit dish' : 'Add a dish'}</h2><p>${dish ? 'Update the recipe card, price and availability.' : 'Photograph it, price it, and put it on the menu.'}</p></div>
        <button class="modal-close" type="button" data-close-modal aria-label="Close">${icon('x')}</button>
      </div>
      <form id="dishForm">
        <div class="modal-body">
          <div class="form-grid">
            <div class="field span-2"><label for="dishName">Dish name</label><input class="input" id="dishName" name="name" required maxlength="60" value="${escapeAttr(dish ? dish.name : '')}" placeholder="Lamb &amp; prune tagine"></div>
            <div class="field"><label for="dishCategory">Category</label><select class="select" id="dishCategory" name="category">${categories.map(cat => `<option value="${cat.id}" ${dish && dish.category === cat.id ? 'selected' : ''}>${esc(cat.name)}</option>`).join('')}</select></div>
            <div class="field"><label for="dishPrice">Price (menu currency)</label><input class="input" id="dishPrice" name="price" type="number" min="0" step="0.5" required value="${dish ? dish.price : ''}" placeholder="118"></div>
            <div class="field"><label for="dishTags">Tags <span class="subtle">(comma separated)</span></label><input class="input" id="dishTags" name="tags" maxlength="90" value="${escapeAttr(dish ? (dish.tags || []).join(', ') : '')}" placeholder="signature, vegetarian"></div>
            <div class="field"><label for="dishPrep">Prep time (min)</label><input class="input" id="dishPrep" name="prepTime" type="number" min="0" max="180" value="${dish ? dish.prepTime : 15}"></div>
            <div class="field span-2"><label for="dishDesc">Description</label><textarea class="textarea" id="dishDesc" name="description" maxlength="240" placeholder="What makes this dish special?">${esc(dish ? dish.description : '')}</textarea></div>
            <div class="field span-2">
              <label>Photo</label>
              <div class="image-field">
                <div class="image-preview"><img id="dishPreview" src="${esc(image)}" alt="Dish preview"></div>
                <div class="grow">
                  <input class="input" id="dishImage" name="image" value="${escapeAttr(image)}" placeholder="img/dishes/tagine.jpg" aria-label="Image path">
                  <div class="flex gap-8 mt-8">
                    <button class="btn btn-secondary btn-sm" type="button" id="dishUploadBtn">${icon('upload', 'icon icon-sm')} Upload photo</button>
                    <input class="file-input" type="file" id="dishFile" accept="image/*">
                  </div>
                  <p class="hint mt-8">Square or 4:3 photos look best. Large uploads are stored in this browser only.</p>
                </div>
              </div>
            </div>
            <div class="field span-2">
              <label class="switch">
                <input type="checkbox" id="dishAvailable" ${!dish || dish.available ? 'checked' : ''}>
                <span class="switch-track"></span>
                <span>Available on the guest menu</span>
              </label>
            </div>
          </div>
          <div class="modal-error" id="dishError"></div>
        </div>
        <div class="modal-foot">
          ${dish ? `<button class="btn btn-danger-soft left" type="button" id="deleteDishModal">${icon('trash', 'icon icon-sm')} Delete</button>` : ''}
          <button class="btn btn-secondary" type="button" data-close-modal>Cancel</button>
          <button class="btn btn-primary" type="submit">${dish ? 'Save dish' : 'Add dish'}</button>
        </div>
      </form>`);

    const imageInput = $('#dishImage');
    imageInput.addEventListener('input', () => { $('#dishPreview').src = imageInput.value || 'img/dishes/tagine.jpg'; });
    $('#dishUploadBtn').addEventListener('click', () => $('#dishFile').click());
    $('#dishFile').addEventListener('change', (event) => {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      if (file.size > 900000) {
        $('#dishError').innerHTML = `<span class="form-error">${icon('alert', 'icon icon-sm')}Please choose an image under 900 KB.</span>`;
        event.target.value = '';
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        imageInput.value = reader.result;
        $('#dishPreview').src = reader.result;
      };
      reader.readAsDataURL(file);
    });

    $('#dishForm').addEventListener('submit', (event) => {
      event.preventDefault();
      const form = event.target;
      try {
        Store.saveDish({
          id: dish ? dish.id : undefined,
          name: fval(form, 'name'),
          category: fval(form, 'category'),
          price: fval(form, 'price'),
          cost: dish ? dish.cost : 0,
          description: fval(form, 'description'),
          image: fval(form, 'image'),
          tags: fval(form, 'tags').split(',').map(tag => tag.trim().toLowerCase()).filter(Boolean),
          prepTime: fval(form, 'prepTime'),
          available: $('#dishAvailable').checked
        });
        closeModal();
        toast(dish ? 'Dish updated' : 'Dish added', `${fval(form, 'name').trim()} is on the menu.`);
      } catch (err) {
        $('#dishError').innerHTML = `<span class="form-error">${icon('alert', 'icon icon-sm')}${esc(err.message)}</span>`;
      }
    });
    if (dish) {
      $('#deleteDishModal').addEventListener('click', () => confirmDeleteDish(dish.id, true));
    }
  }

  function confirmDeleteDish(id, fromModal = false) {
    const dish = Store.getMenu().find(d => d.id === id);
    if (!dish) return;
    if (fromModal) closeModal();
    openConfirm({
      title: 'Delete this dish?',
      message: `“${dish.name}” will be removed from the menu for everyone.`,
      confirmLabel: 'Delete dish',
      onConfirm: () => {
        Store.deleteDish(id);
        toast('Dish deleted', `${dish.name} is off the menu.`);
      }
    });
  }

  /* ------------------------------------------------------------------ accounts */
  function renderAccounts() {
    const accounts = Store.getAccounts();
    const session = Store.getSession();
    const roles = Store.roles;

    $('#accountStats').innerHTML = [
      { label: 'Team members', value: accounts.length, icon: 'users', tint: 'var(--ink)' },
      { label: 'Active accounts', value: accounts.filter(a => a.active).length, icon: 'check-circle', tint: 'var(--success)' },
      { label: 'Administrators', value: accounts.filter(a => a.role === 'admin').length, icon: 'lock', tint: 'var(--accent)' },
      { label: 'Paused', value: accounts.filter(a => !a.active).length, icon: 'clock', tint: 'var(--warning)' }
    ].map(item => `<div class="mini-stat"><span class="mini-stat-icon" style="--tint:${item.tint}">${icon(item.icon)}</span><div><strong>${item.value}</strong><span>${item.label}</span></div></div>`).join('');

    $('#accountRoleChips').innerHTML = [{ id: 'all', name: 'Everyone' }, ...roles.map(r => ({ id: r, name: roleLabel(r) }))].map(role => {
      const count = role.id === 'all' ? accounts.length : accounts.filter(a => a.role === role.id).length;
      return `<button class="chip ${state.accountRole === role.id ? 'is-active' : ''}" type="button" data-role="${esc(role.id)}">${esc(role.name)}<span class="count">${count}</span></button>`;
    }).join('');

    const query = state.accountSearch;
    const filtered = accounts.filter(account => {
      const roleOk = state.accountRole === 'all' || account.role === state.accountRole;
      const searchOk = !query || [account.name, account.username, account.role].join(' ').toLowerCase().includes(query);
      return roleOk && searchOk;
    });

    $('#accountRows').innerHTML = filtered.length ? filtered.map(account => {
      const isSelf = session && session.id === account.id;
      return `
        <tr>
          <td>
            <div class="person">
              <span class="avatar">${initials(account.name)}</span>
              <div><strong>${esc(account.name)} ${isSelf ? '<span class="tag tag-accent">You</span>' : ''}</strong><span>@${esc(account.username)}</span></div>
            </div>
          </td>
          <td>
            <div class="role-cell"><span class="badge ${account.role === 'admin' ? 'badge-accent' : account.role === 'chef' ? 'badge-warning' : 'badge-info'} no-dot">${roleLabel(account.role)}</span><span class="role-hint">${roleDesc(account.role)}</span></div>
          </td>
          <td>
            <label class="switch">
              <input type="checkbox" data-account-active="${esc(account.id)}" ${account.active ? 'checked' : ''} ${isSelf ? 'disabled title="You cannot deactivate your own account"' : ''}>
              <span class="switch-track"></span>
              <span>${account.active ? 'Active' : 'Paused'}</span>
            </label>
          </td>
          <td>${account.lastLoginAt ? `<span title="${esc(fmtDateTime(account.lastLoginAt))}">${esc(fmtRelative(account.lastLoginAt))}</span>` : '<span class="subtle">Never signed in</span>'}</td>
          <td>
            <div class="flex gap-4" style="justify-content:flex-end">
              <button class="btn-icon btn-sm" type="button" data-edit-account="${esc(account.id)}" aria-label="Edit ${esc(account.name)}">${icon('edit', 'icon icon-sm')}</button>
              <button class="btn-icon btn-sm" type="button" data-delete-account="${esc(account.id)}" aria-label="Delete ${esc(account.name)}" ${isSelf ? 'disabled' : ''}>${icon('trash', 'icon icon-sm')}</button>
            </div>
          </td>
        </tr>`;
    }).join('') : `<tr><td colspan="5"><div class="empty">${icon('users', 'icon icon-lg')}<strong>No teammates match</strong><p>Try another role or clear the search.</p></div></td></tr>`;

    $('#rolesGrid').innerHTML = roles.map(role => {
      const count = accounts.filter(a => a.role === role).length;
      return `<div class="role-card"><div class="role-card-head"><strong>${roleLabel(role)}</strong><span class="badge no-dot">${count}</span></div><span>${roleDesc(role)}</span></div>`;
    }).join('');
  }

  function onAccountClick(event) {
    const role = event.target.closest('[data-role]');
    if (role) { state.accountRole = role.dataset.role; renderAccounts(); return; }
    const edit = event.target.closest('[data-edit-account]');
    if (edit) { openAccountModal(edit.dataset.editAccount); return; }
    const del = event.target.closest('[data-delete-account]');
    if (del) { confirmDeleteAccount(del.dataset.deleteAccount); }
  }

  function onAccountChange(event) {
    const toggle = event.target.closest('[data-account-active]');
    if (!toggle) return;
    const account = Store.getAccounts().find(a => a.id === toggle.dataset.accountActive);
    if (!account) return;
    try {
      Store.saveAccount({ ...account, active: toggle.checked });
      toast(toggle.checked ? 'Account reactivated' : 'Account paused', `${account.name} ${toggle.checked ? 'can sign in again' : 'can no longer sign in'}.`);
    } catch (err) {
      toast('Could not update account', err.message, 'error');
      renderAccounts();
    }
  }

  function openAccountModal(id) {
    const account = id ? Store.getAccounts().find(a => a.id === id) : null;
    const session = Store.getSession();
    openModal(`
      <div class="modal-head">
        <div><h2>${account ? 'Edit account' : 'Add a teammate'}</h2><p>${account ? 'Update their details, role or password.' : 'Create one login for one role.'}</p></div>
        <button class="modal-close" type="button" data-close-modal aria-label="Close">${icon('x')}</button>
      </div>
      <form id="accountForm">
        <div class="modal-body">
          <div class="form-grid">
            <div class="field span-2"><label for="accName">Full name</label><input class="input" id="accName" name="name" required maxlength="60" value="${escapeAttr(account ? account.name : '')}" placeholder="Salma Idrissi"></div>
            <div class="field"><label for="accUser">Username</label><input class="input" id="accUser" name="username" required maxlength="24" pattern="[A-Za-z0-9._-]+" value="${escapeAttr(account ? account.username : '')}" placeholder="salma"></div>
            <div class="field"><label for="accRole">Role</label><select class="select" id="accRole" name="role">${Store.roles.map(role => `<option value="${role}" ${account && account.role === role ? 'selected' : ''}>${roleLabel(role)}</option>`).join('')}</select></div>
            <div class="field span-2"><label for="accPass">${account ? 'New password' : 'Password'} ${account ? '<span class="subtle">(leave blank to keep)</span>' : ''}</label><input class="input" id="accPass" name="password" type="password" minlength="6" ${account ? '' : 'required'} placeholder="${account ? 'Unchanged' : 'At least 6 characters'}"></div>
            <div class="field span-2">
              <label class="switch">
                <input type="checkbox" id="accActive" ${!account || account.active ? 'checked' : ''} ${session && account && session.id === account.id ? 'disabled' : ''}>
                <span class="switch-track"></span>
                <span>Account is active</span>
              </label>
              ${session && account && session.id === account.id ? '<p class="hint">You cannot deactivate the account you are signed in with.</p>' : ''}
            </div>
          </div>
          <div class="modal-error" id="accountError"></div>
        </div>
        <div class="modal-foot">
          ${account && !(session && session.id === account.id) ? `<button class="btn btn-danger-soft left" type="button" id="deleteAccountModal">${icon('trash', 'icon icon-sm')} Delete</button>` : ''}
          <button class="btn btn-secondary" type="button" data-close-modal>Cancel</button>
          <button class="btn btn-primary" type="submit">${account ? 'Save changes' : 'Create account'}</button>
        </div>
      </form>`);
    $('#accountForm').addEventListener('submit', (event) => {
      event.preventDefault();
      const form = event.target;
      try {
        Store.saveAccount({
          id: account ? account.id : undefined,
          name: fval(form, 'name'),
          username: fval(form, 'username'),
          role: fval(form, 'role'),
          password: fval(form, 'password'),
          active: $('#accActive').checked
        });
        closeModal();
        toast(account ? 'Account updated' : 'Account created', `${fval(form, 'name').trim()} can now sign in.`);
      } catch (err) {
        $('#accountError').innerHTML = `<span class="form-error">${icon('alert', 'icon icon-sm')}${esc(err.message)}</span>`;
      }
    });
    if (account && (!session || session.id !== account.id)) {
      $('#deleteAccountModal').addEventListener('click', () => confirmDeleteAccount(account.id, true));
    }
  }

  function confirmDeleteAccount(id, fromModal = false) {
    const account = Store.getAccounts().find(a => a.id === id);
    if (!account) return;
    if (fromModal) closeModal();
    openConfirm({
      title: 'Delete this account?',
      message: `${account.name} (@${account.username}) will lose access immediately. This cannot be undone.`,
      confirmLabel: 'Delete account',
      onConfirm: () => {
        try {
          Store.deleteAccount(id);
          toast('Account deleted', `${account.name} no longer has access.`);
        } catch (err) { toast('Could not delete account', err.message, 'error'); }
      }
    });
  }

  /* ------------------------------------------------------------------ settings */
  const THEMES = [
    { id: 'zellige', name: 'Zellige', note: 'Terracotta & forest', swatches: ['#c1522a', '#16211b', '#c4933d', '#f4efe6'] },
    { id: 'majorelle', name: 'Majorelle', note: 'Deep blue & brass', swatches: ['#2f5c9e', '#131b2a', '#c4933d', '#eef3fa'] },
    { id: 'olive', name: 'Olive Grove', note: 'Olive & sand', swatches: ['#5c6b3c', '#1a2016', '#c4933d', '#f4f1e7'] },
    { id: 'rose', name: 'Rose City', note: 'Clay rose & charcoal', swatches: ['#a84a5b', '#21171a', '#c4933d', '#f8edea'] }
  ];

  function renderSettings() {
    const settings = Store.getSettings();
    const profile = settings.restaurant;
    const form = $('#profileForm');
    if (form && !form.contains(document.activeElement)) {
      setVal(form, 'name', profile.name || '');
      setVal(form, 'tagline', profile.tagline || '');
      setVal(form, 'phone', profile.phone || '');
      setVal(form, 'email', profile.email || '');
      setVal(form, 'address', profile.address || '');
      setVal(form, 'hours', profile.hours || '');
      setVal(form, 'instagram', profile.instagram || '');
    }
    const billing = $('#billingForm');
    if (billing && !billing.contains(document.activeElement)) {
      setVal(billing, 'currency', settings.billing.currency || 'MAD');
      setVal(billing, 'taxRate', settings.billing.taxRate);
      setVal(billing, 'serviceRate', settings.billing.serviceRate);
    }
    $('#themeGrid').innerHTML = THEMES.map(theme => `
      <button class="theme-card ${settings.theme.preset === theme.id ? 'is-active' : ''}" type="button" data-theme-preset="${theme.id}">
        <span class="theme-swatches">${theme.swatches.map(color => `<span style="background:${color}"></span>`).join('')}</span>
        <strong>${theme.name}</strong>
        <small>${theme.note}</small>
        <span class="theme-check">${icon('check')}</span>
      </button>`).join('');
    $('#modeToggle').checked = settings.theme.mode === 'dark';
    const orders = Store.getOrders();
    const calls = Store.getCalls();
    $('#dataCounts').textContent = `${Store.getMenu().length} dishes · ${Store.getTables().length} tables · ${Store.getAccounts().length} accounts · ${orders.length} orders · ${calls.length} guest calls`;
    const toggleIcon = $('#themeToggle');
    toggleIcon.innerHTML = `<svg class="icon"><use href="#i-${settings.theme.mode === 'dark' ? 'sun' : 'moon'}"></use></svg>`;
    toggleIcon.setAttribute('aria-label', settings.theme.mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
    $$('[data-theme-preset]').forEach(btn => {
      btn.classList.toggle('is-active', btn.dataset.themePreset === settings.theme.preset);
    });
  }

  function syncThemeControls() {
    renderSettings();
  }

  function saveProfile(event) {
    event.preventDefault();
    const form = event.target;
    try {
      Store.saveSettings({
        restaurant: {
          name: fval(form, 'name').trim(),
          tagline: fval(form, 'tagline').trim(),
          phone: fval(form, 'phone').trim(),
          email: fval(form, 'email').trim(),
          address: fval(form, 'address').trim(),
          hours: fval(form, 'hours').trim(),
          instagram: fval(form, 'instagram').trim()
        }
      });
      syncBrand();
      toast('Profile saved', 'Every page now uses the new restaurant details.');
    } catch (err) {
      toast('Could not save profile', err.message, 'error');
    }
  }

  function saveBilling(event) {
    event.preventDefault();
    const form = event.target;
    const tax = Number(fval(form, 'taxRate'));
    const service = Number(fval(form, 'serviceRate'));
    if (!Number.isFinite(tax) || tax < 0 || tax > 30) {
      toast('Invalid tax rate', 'Choose a tax between 0 and 30%.', 'error');
      return;
    }
    if (!Number.isFinite(service) || service < 0 || service > 30) {
      toast('Invalid service rate', 'Choose a service charge between 0 and 30%.', 'error');
      return;
    }
    Store.saveSettings({ billing: { currency: fval(form, 'currency'), taxRate: tax, serviceRate: service } });
    toast('Billing saved', 'Prices, tax and service are updated.');
  }

  function exportData() {
    try {
      const payload = Store.exportAll();
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `dar-zellige-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast('Backup exported', 'Keep the JSON file somewhere safe.');
    } catch (err) {
      toast('Export failed', err.message, 'error');
    }
  }

  function importData(event) {
    const file = event.target.files && event.target.files[0];
    event.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        Store.importAll(parsed);
        toast('Backup imported', 'Menu, tables, team and orders have been restored.');
      } catch (err) {
        toast('Import failed', err.message, 'error');
      }
    };
    reader.readAsText(file);
  }

  function resetData() {
    openConfirm({
      title: 'Reset the demo data?',
      message: 'Every change you made will be replaced by the original demo menu, tables, team and a fresh week of orders. You will be signed out.',
      confirmLabel: 'Reset everything',
      onConfirm: () => {
        Store.resetAll();
        showLogin('');
        history.replaceState(null, '', location.pathname);
        toast('Demo reset', 'The original data has been restored.');
      }
    });
  }

  /* ------------------------------------------------------------------ order detail */
  function openOrderDetail(id) {
    const order = Store.getOrders().find(o => o.id === id);
    if (!order) { toast('Order not found', 'It may have been removed.', 'error'); return; }
    const items = order.items || [];
    openModal(`
      <div class="modal-head">
        <div class="order-detail-id"><span class="order-dot"></span><div><h2>${esc(order.id)}</h2><p>${fmtDateTime(order.createdAt)} · ${orderTypeLabel(order.type)}</p></div></div>
        <div class="flex gap-8">${statusBadge(order.status)}<button class="modal-close" type="button" data-close-modal aria-label="Close">${icon('x')}</button></div>
      </div>
      <div class="modal-body">
        <div class="order-meta-grid">
          <div class="order-meta"><span>Table</span><strong>${esc(order.tableLabel || '—')}</strong></div>
          <div class="order-meta"><span>Guest</span><strong>${esc(order.customer.name)}</strong></div>
          <div class="order-meta"><span>Phone</span><strong>${esc(order.customer.phone || '—')}</strong></div>
          <div class="order-meta"><span>Source</span><strong>${esc(order.source || 'Guest app')}</strong></div>
        </div>
        <div class="order-items">
          ${items.map(item => `
            <div class="order-item">
              <img src="${esc(item.image || 'img/dishes/tagine.jpg')}" alt="">
              <div class="order-item-copy"><strong>${esc(item.name)}</strong><span>${fmtMoney(item.price)} each${item.notes ? ' · ' + esc(item.notes) : ''}</span></div>
              <span class="order-item-qty">× ${item.qty}</span>
              <span class="order-item-price">${fmtMoney(item.price * item.qty)}</span>
            </div>`).join('')}
        </div>
        ${order.note ? `<div class="order-note">${icon('alert', 'icon icon-sm')}<span>${esc(order.note)}</span></div>` : ''}
        <div class="order-summary">
          <div><span>Subtotal</span><span>${fmtMoney(order.totals.subtotal)}</span></div>
          <div><span>Tax</span><span>${fmtMoney(order.totals.tax)}</span></div>
          <div><span>Service</span><span>${fmtMoney(order.totals.service)}</span></div>
          <div class="total"><span>Total</span><span>${fmtMoney(order.totals.total)}</span></div>
        </div>
      </div>
      <div class="modal-foot">
        <span class="pay-method ${order.payment.status === 'paid' ? 'is-paid' : 'is-pending'}">${icon(order.payment.status === 'paid' ? 'check-circle' : 'clock')} ${order.payment.status === 'paid' ? 'Paid by ' + esc(order.payment.method) : 'Payment pending'}</span>
        <button class="btn btn-secondary" type="button" data-close-modal>Close</button>
        ${order.payment.status !== 'paid' ? `<button class="btn btn-primary" type="button" id="markPaidBtn">Mark as paid</button>` : ''}
      </div>`);
    const payBtn = $('#markPaidBtn');
    if (payBtn) {
      payBtn.addEventListener('click', () => {
        try {
          Store.payOrder(order.id, 'card');
          closeModal();
          toast('Payment recorded', `${order.id} is now paid and closed.`);
        } catch (err) { toast('Could not mark as paid', err.message, 'error'); }
      });
    }
  }

  /* ------------------------------------------------------------------ modal / toast / confirm */
  function openModal(html, wide = false) {
    const backdrop = $('#modalBackdrop');
    const modal = $('#modalBox');
    modal.className = 'modal' + (wide ? ' is-wide' : '');
    modal.innerHTML = html;
    backdrop.hidden = false;
    document.body.classList.add('modal-open');
    state.modal = true;
    $$('[data-close-modal]', modal).forEach(btn => btn.addEventListener('click', closeModal));
    setTimeout(() => {
      const focusable = modal.querySelector('input, select, textarea, button:not([data-close-modal])');
      if (focusable) focusable.focus({ preventScroll: true });
    }, 40);
  }

  function closeModal() {
    const backdrop = $('#modalBackdrop');
    if (!backdrop || backdrop.hidden) return;
    backdrop.hidden = true;
    $('#modalBox').innerHTML = '';
    document.body.classList.remove('modal-open');
    state.modal = false;
  }

  function openConfirm({ title, message, confirmLabel = 'Confirm', onConfirm }) {
    openModal(`
      <div class="modal-head">
        <div><h2>${esc(title)}</h2><p>This action cannot be undone.</p></div>
        <button class="modal-close" type="button" data-close-modal aria-label="Close">${icon('x')}</button>
      </div>
      <div class="modal-body">
        <div class="confirm-icon">${icon('alert')}</div>
        <p class="confirm-copy">${esc(message)}</p>
      </div>
      <div class="modal-foot">
        <button class="btn btn-secondary" type="button" data-close-modal>Cancel</button>
        <button class="btn btn-danger" type="button" id="confirmYes">${esc(confirmLabel)}</button>
      </div>`);
    $('#confirmYes').addEventListener('click', () => {
      closeModal();
      try { onConfirm(); } catch (err) { toast('Action failed', err.message, 'error'); }
    });
  }

  function toast(title, message, type = 'success') {
    const stack = $('#toastStack');
    if (!stack) return;
    const el = document.createElement('div');
    el.className = 'toast' + (type === 'error' ? ' is-error' : type === 'info' ? ' is-info' : '');
    el.innerHTML = `
      <span class="toast-icon">${icon(type === 'error' ? 'alert' : type === 'info' ? 'info' : 'check')}</span>
      <div class="toast-copy"><strong>${esc(title)}</strong>${message ? `<span>${esc(message)}</span>` : ''}</div>
      <button class="toast-close" type="button" aria-label="Dismiss">×</button>`;
    el.querySelector('.toast-close').addEventListener('click', () => el.remove());
    stack.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(8px)';
      el.style.transition = 'opacity .2s, transform .2s';
      setTimeout(() => el.remove(), 220);
    }, 4200);
  }

  /* ------------------------------------------------------------------ delegated events once */
  document.addEventListener('DOMContentLoaded', () => {
    // containers exist after the shell renders but before login, so bind once here
    const tables = $('#tableGrid');
    if (tables) {
      tables.addEventListener('click', onTableClick);
      tables.addEventListener('change', onTableChange);
    }
    const menu = $('#menuGrid');
    if (menu) {
      menu.addEventListener('click', onMenuClick);
      menu.addEventListener('change', onMenuChange);
    }
    const accounts = $('#accountRows');
    if (accounts) {
      accounts.addEventListener('click', onAccountClick);
      accounts.addEventListener('change', onAccountChange);
    }
    const themeGrid = $('#themeGrid');
    if (themeGrid) {
      themeGrid.addEventListener('click', (event) => {
        const card = event.target.closest('[data-theme-preset]');
        if (!card) return;
        Store.saveSettings({ theme: { preset: card.dataset.themePreset } });
        renderSettings();
        toast('Palette updated', `${THEMES.find(t => t.id === card.dataset.themePreset).name} is now active.`);
      });
    }
  });

  /* ------------------------------------------------------------------ go */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
