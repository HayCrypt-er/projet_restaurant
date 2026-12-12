/*!
 * Dar Zellige — Shared data layer
 * Part 3: Admin & Design
 *
 * Include this file before any page-specific script:
 *   <script src="js/data.js"></script>
 *
 * Everything is stored in localStorage so the client, reception, chef and
 * admin pages all read and write the same demo data.
 *
 * Public API: window.RestaurantStore
 *   Settings ....... getSettings(), saveSettings(patch), applyTheme()
 *   Menu ........... getMenu(), getCategories(), saveDish(dish), deleteDish(id), resetMenu()
 *   Tables ......... getTables(), saveTable(table), deleteTable(id), setTableStatus(id, status)
 *   Accounts ....... getAccounts(), saveAccount(account), deleteAccount(id)
 *   Auth ........... login(username, password), logout(), getSession()
 *   Orders ......... getOrders(), createOrder(payload), updateOrder(id, patch),
 *                    setOrderStatus(id, status), payOrder(id, method)
 *   Calls .......... getCalls(), createCall({ tableId, reason, note }), resolveCall(id)
 *   Stats .......... getStats(days), formatMoney(value)
 *   Backup ......... exportAll(), importAll(data), resetAll()
 *   Reactivity ..... subscribe(callback) -> unsubscribe
 *
 * Fired event: window "dz:store" (CustomEvent, detail.key tells what changed)
 * Also exposes window.RestaurantData with the raw seed constants.
 */
(function (global) {
  'use strict';

  const VERSION = '1.0.0';
  const PREFIX = 'dz.v1.';
  const KEYS = {
    settings: PREFIX + 'settings',
    menu: PREFIX + 'menu',
    tables: PREFIX + 'tables',
    accounts: PREFIX + 'accounts',
    orders: PREFIX + 'orders',
    calls: PREFIX + 'calls',
    session: PREFIX + 'session'
  };
  const EVENT = 'dz:store';
  const ORDER_STATUSES = ['new', 'preparing', 'ready', 'served', 'completed', 'cancelled'];
  const TABLE_STATUSES = ['free', 'occupied', 'reserved', 'cleaning'];
  const ROLES = ['admin', 'manager', 'reception', 'chef', 'waiter'];
  const ACTIVE_ORDER = ['new', 'preparing', 'ready', 'served'];

  const clone = (value) => JSON.parse(JSON.stringify(value));
  const nowIso = () => new Date().toISOString();
  const slugify = (value) =>
    String(value || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

  /* ------------------------------------------------------------------ *
   * Storage (with an in-memory fallback for private browsing / file://)
   * ------------------------------------------------------------------ */
  const memory = {};
  const storage = (function () {
    try {
      const probe = '__dz_probe__';
      global.localStorage.setItem(probe, '1');
      global.localStorage.removeItem(probe);
      return global.localStorage;
    } catch (error) {
      return {
        getItem: (key) => (key in memory ? memory[key] : null),
        setItem: (key, value) => { memory[key] = String(value); },
        removeItem: (key) => { delete memory[key]; }
      };
    }
  })();

  function read(key, fallback) {
    try {
      const raw = storage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (error) {
      return fallback;
    }
  }

  function rawWrite(key, value) {
    storage.setItem(key, JSON.stringify(value));
  }

  function emit(key) {
    if (typeof global.dispatchEvent !== 'function' || typeof global.CustomEvent !== 'function') return;
    global.dispatchEvent(new CustomEvent(EVENT, { detail: { key: key, at: Date.now() } }));
  }

  function write(key, value) {
    rawWrite(key, value);
    emit(key);
  }

  /* ------------------------------------------------------------------ *
   * Seed data
   * ------------------------------------------------------------------ */
  const SETTINGS = {
    restaurant: {
      name: 'Dar Zellige',
      tagline: 'Modern Moroccan kitchen',
      phone: '+212 5 22 45 89 10',
      email: 'bonjour@darzellige.ma',
      address: '12 Rue des Orangers, Gauthier, Casablanca',
      hours: 'Mon – Sun · 12:00 – 23:00',
      instagram: '@darzellige'
    },
    billing: {
      currency: 'MAD',
      taxRate: 10,
      serviceRate: 5
    },
    theme: {
      preset: 'zellige',
      mode: 'light'
    },
    updatedAt: nowIso()
  };

  const CATEGORIES = [
    { id: 'starters', name: 'Starters', description: 'Small plates to open the table' },
    { id: 'mains', name: 'Mains', description: 'Tagine, couscous and fire' },
    { id: 'desserts', name: 'Desserts', description: 'Orange blossom and pistachio' },
    { id: 'drinks', name: 'Drinks', description: 'Tea, fresh juices and spritzes' }
  ];

  const DISHES = [
    {
      id: 'zaalouk',
      name: 'Zaalouk & Sourdough',
      category: 'starters',
      price: 48,
      cost: 14,
      description: 'Smoky aubergine, ripe tomato, cumin and olive oil with warm sourdough.',
      image: 'img/dishes/zaalouk.jpg',
      tags: ['vegetarian', 'signature'],
      prepTime: 10,
      available: true
    },
    {
      id: 'briouat',
      name: 'Briouat Trio',
      category: 'starters',
      price: 56,
      cost: 18,
      description: 'Three crisp filo parcels — almond, goat cheese and spiced chicken.',
      image: 'img/dishes/briouat.jpg',
      tags: ['signature'],
      prepTime: 12,
      available: true
    },
    {
      id: 'harira',
      name: 'Harira',
      category: 'starters',
      price: 42,
      cost: 11,
      description: 'Slow-simmered tomato, lentil and chickpea soup with lemon and coriander.',
      image: 'img/dishes/harira.jpg',
      tags: ['comfort'],
      prepTime: 8,
      available: true
    },
    {
      id: 'tagine',
      name: 'Chicken Tagine',
      category: 'mains',
      price: 118,
      cost: 38,
      description: 'Free-range chicken, preserved lemon, green olives and saffron, slow-cooked in clay.',
      image: 'img/dishes/tagine.jpg',
      tags: ['signature', 'gluten-free'],
      prepTime: 25,
      available: true
    },
    {
      id: 'lamb',
      name: 'Lamb & Prune Tagine',
      category: 'mains',
      price: 148,
      cost: 52,
      description: 'Falling-apart lamb shoulder, prunes, toasted almonds and sesame.',
      image: 'img/dishes/lamb.jpg',
      tags: ['signature'],
      prepTime: 30,
      available: true
    },
    {
      id: 'seabass',
      name: 'Sea Bass Chermoula',
      category: 'mains',
      price: 132,
      cost: 46,
      description: 'Grilled sea bass, chermoula, charred lemon and garden herbs.',
      image: 'img/dishes/seabass.jpg',
      tags: ['gluten-free'],
      prepTime: 20,
      available: true
    },
    {
      id: 'couscous',
      name: 'Seven Vegetable Couscous',
      category: 'mains',
      price: 104,
      cost: 26,
      description: 'Hand-rolled couscous, seasonal vegetables, chickpeas and saffron broth.',
      image: 'img/dishes/couscous.jpg',
      tags: ['vegetarian'],
      prepTime: 18,
      available: true
    },
    {
      id: 'basbousa',
      name: 'Orange Blossom Basbousa',
      category: 'desserts',
      price: 46,
      cost: 12,
      description: 'Warm semolina cake, orange blossom syrup and crushed pistachio.',
      image: 'img/dishes/basbousa.jpg',
      tags: ['vegetarian', 'signature'],
      prepTime: 8,
      available: true
    },
    {
      id: 'date-tart',
      name: 'Pistachio & Date Tart',
      category: 'desserts',
      price: 52,
      cost: 15,
      description: 'Pistachio cream, Medjool date caramel and a whisper of gold leaf.',
      image: 'img/dishes/date-tart.jpg',
      tags: ['vegetarian', 'new'],
      prepTime: 6,
      available: true
    },
    {
      id: 'mint-tea',
      name: 'Atlas Mint Tea',
      category: 'drinks',
      price: 28,
      cost: 5,
      description: 'Gunpowder green tea, fresh mint and a slow pour from the silver teapot.',
      image: 'img/dishes/mint-tea.jpg',
      tags: ['vegetarian', 'signature'],
      prepTime: 5,
      available: true
    },
    {
      id: 'avocado',
      name: 'Avocado & Almond Smoothie',
      category: 'drinks',
      price: 34,
      cost: 9,
      description: 'Silky avocado, almond milk, honey and a toasted almond crumble.',
      image: 'img/dishes/avocado.jpg',
      tags: ['vegetarian'],
      prepTime: 5,
      available: true
    },
    {
      id: 'spritz',
      name: 'Pomegranate Spritz',
      category: 'drinks',
      price: 42,
      cost: 10,
      description: 'Pomegranate, rosemary, sparkling water and a bright citrus lift.',
      image: 'img/dishes/spritz.jpg',
      tags: ['new', 'vegetarian'],
      prepTime: 5,
      available: true
    }
  ];

  const TABLES = [
    { id: 'T01', label: 'Table 1', seats: 2, zone: 'Main Hall', status: 'free', note: '' },
    { id: 'T02', label: 'Table 2', seats: 2, zone: 'Main Hall', status: 'occupied', note: '' },
    { id: 'T03', label: 'Table 3', seats: 4, zone: 'Main Hall', status: 'occupied', note: '' },
    { id: 'T04', label: 'Table 4', seats: 4, zone: 'Main Hall', status: 'reserved', note: 'Benali · 20:30' },
    { id: 'T05', label: 'Table 5', seats: 2, zone: 'Terrace', status: 'occupied', note: '' },
    { id: 'T06', label: 'Table 6', seats: 4, zone: 'Terrace', status: 'free', note: '' },
    { id: 'T07', label: 'Table 7', seats: 6, zone: 'Terrace', status: 'occupied', note: '' },
    { id: 'T08', label: 'Table 8', seats: 4, zone: 'Garden', status: 'free', note: '' },
    { id: 'T09', label: 'Table 9', seats: 6, zone: 'Garden', status: 'cleaning', note: '' },
    { id: 'T10', label: 'Table 10', seats: 8, zone: 'Garden', status: 'reserved', note: 'El Fassi · 21:00' }
  ];

  const ACCOUNTS = [
    {
      id: 'acc_admin',
      name: 'Yasmine El Amrani',
      username: 'admin',
      password: 'admin123',
      role: 'admin',
      active: true,
      createdAt: '2025-09-01T09:00:00.000Z',
      lastLoginAt: null
    },
    {
      id: 'acc_manager',
      name: 'Karim Benali',
      username: 'manager',
      password: 'manager123',
      role: 'manager',
      active: true,
      createdAt: '2025-09-03T09:00:00.000Z',
      lastLoginAt: null
    },
    {
      id: 'acc_reception',
      name: 'Salma Idrissi',
      username: 'reception',
      password: 'reception123',
      role: 'reception',
      active: true,
      createdAt: '2025-09-05T09:00:00.000Z',
      lastLoginAt: null
    },
    {
      id: 'acc_chef',
      name: 'Omar Tazi',
      username: 'chef',
      password: 'chef123',
      role: 'chef',
      active: true,
      createdAt: '2025-09-05T09:05:00.000Z',
      lastLoginAt: null
    },
    {
      id: 'acc_waiter',
      name: 'Mehdi Alaoui',
      username: 'waiter',
      password: 'waiter123',
      role: 'waiter',
      active: false,
      createdAt: '2025-10-12T09:05:00.000Z',
      lastLoginAt: null
    }
  ];

  /* ------------------------------------------------------------------ *
   * Deterministic demo orders (so the dashboard looks alive)
   * ------------------------------------------------------------------ */
  const CUSTOMERS = [
    ['Nadia R.', '0661 22 34 56'],
    ['Youssef B.', '0662 11 78 90'],
    ['Inès M.', '0663 45 12 09'],
    ['Adam K.', '0664 90 21 33'],
    ['Sofia L.', '0665 17 44 82'],
    ['Rayan A.', '0666 30 55 18']
  ];

  function mulberry32(seed) {
    return function () {
      seed |= 0;
      seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function pickWeighted(rand, items, weights) {
    const total = weights.reduce((sum, weight) => sum + weight, 0);
    let point = rand() * total;
    for (let i = 0; i < items.length; i += 1) {
      point -= weights[i];
      if (point <= 0) return items[i];
    }
    return items[items.length - 1];
  }

  function calculateTotals(items, type) {
    const settings = read(KEYS.settings, SETTINGS) || SETTINGS;
    const subtotal = items.reduce((sum, item) => sum + Number(item.price) * Number(item.qty), 0);
    const tax = Math.round(subtotal * (Number(settings.billing.taxRate) || 0)) / 100;
    const service = type === 'dine-in'
      ? Math.round(subtotal * (Number(settings.billing.serviceRate) || 0)) / 100
      : 0;
    return {
      subtotal: Math.round(subtotal * 100) / 100,
      tax: Math.round(tax * 100) / 100,
      service: Math.round(service * 100) / 100,
      total: Math.round((subtotal + tax + service) * 100) / 100
    };
  }

  function snapshotItems(menu, picks) {
    return picks.map(({ dish, qty, notes }) => ({
      dishId: dish.id,
      name: dish.name,
      price: dish.price,
      image: dish.image,
      qty,
      notes: notes || ''
    }));
  }

  function buildSeedData() {
    const rand = mulberry32(20261207);
    const menu = clone(DISHES);
    const byId = Object.fromEntries(menu.map((dish) => [dish.id, dish]));
    const weights = {
      zaalouk: 4, briouat: 4, harira: 5, tagine: 9, lamb: 5, seabass: 3,
      couscous: 7, basbousa: 3, 'date-tart': 2, 'mint-tea': 10, avocado: 3, spritz: 2
    };
    const dishIds = menu.map((dish) => dish.id);
    const dishWeights = dishIds.map((id) => weights[id] || 1);
    const typePool = ['dine-in', 'dine-in', 'dine-in', 'dine-in', 'takeaway', 'takeaway', 'drive'];
    const tables = clone(TABLES);
    const orders = [];
    let sequence = 1001;
    const now = new Date();

    function makeItems(count) {
      const chosen = new Set();
      const picks = [];
      while (picks.length < count) {
        const id = pickWeighted(rand, dishIds, dishWeights);
        if (chosen.has(id)) continue;
        chosen.add(id);
        const roll = rand();
        const qty = roll > 0.95 ? 3 : roll > 0.7 ? 2 : 1;
        picks.push({ dish: byId[id], qty });
      }
      return snapshotItems(menu, picks);
    }

    function makeOrder(options) {
      const customer = options.customer || CUSTOMERS[Math.floor(rand() * CUSTOMERS.length)];
      const items = options.items || makeItems(1 + Math.floor(rand() * 3));
      const totals = calculateTotals(items, options.type);
      const table = options.tableId ? tables.find((item) => item.id === options.tableId) : null;
      return {
        id: 'DZ-' + sequence++,
        createdAt: options.createdAt,
        updatedAt: options.createdAt,
        type: options.type,
        tableId: options.tableId || null,
        tableLabel: table ? table.label : '',
        customer: { name: customer[0], phone: customer[1] },
        items,
        note: options.note || '',
        status: options.status || 'completed',
        source: options.source || 'Guest app',
        payment: {
          status: options.paid ? 'paid' : 'pending',
          method: options.method || 'card',
          paidAt: options.paid ? options.createdAt : null
        },
        totals
      };
    }

    for (let offset = 6; offset >= 1; offset -= 1) {
      const count = 5 + Math.floor(rand() * 5);
      for (let i = 0; i < count; i += 1) {
        const type = typePool[Math.floor(rand() * typePool.length)];
        const date = new Date(now);
        date.setDate(now.getDate() - offset);
        date.setHours(12 + Math.floor(rand() * 10), Math.floor(rand() * 60), 0, 0);
        const table = type === 'dine-in' ? tables[Math.floor(rand() * 7)] : null;
        const method = rand() > 0.55 ? 'card' : rand() > 0.4 ? 'cash' : 'online';
        orders.push(makeOrder({
          createdAt: date.toISOString(),
          type,
          tableId: table ? table.id : null,
          status: 'completed',
          paid: true,
          method,
          source: type === 'drive' ? 'Drive-thru' : type === 'takeaway' ? 'Counter' : 'Guest app'
        }));
      }
    }

    // Four completed orders earlier today.
    const earlier = [
      { minutes: 210, type: 'dine-in', tableId: 'T06' },
      { minutes: 150, type: 'takeaway', tableId: null },
      { minutes: 95, type: 'dine-in', tableId: 'T08' },
      { minutes: 55, type: 'drive', tableId: null }
    ];
    earlier.forEach((entry, index) => {
      const at = new Date(now.getTime() - entry.minutes * 60000);
      orders.push(makeOrder({
        createdAt: at.toISOString(),
        type: entry.type,
        tableId: entry.tableId,
        status: 'completed',
        paid: true,
        method: index % 2 ? 'card' : 'cash',
        source: entry.type === 'drive' ? 'Drive-thru' : entry.type === 'takeaway' ? 'Counter' : 'Guest app'
      }));
    });

    // Live orders for the service screens.
    const activeOrders = [
      {
        minutes: 5, type: 'dine-in', tableId: 'T07', status: 'new', paid: false,
        items: [
          { dish: byId.tagine, qty: 1, notes: 'No coriander' },
          { dish: byId['mint-tea'], qty: 2 }
        ],
        note: 'Guest is celebrating — candle on the dessert if possible.'
      },
      {
        minutes: 8, type: 'drive', tableId: null, status: 'new', paid: true, method: 'online',
        customer: ['Nadia R.', '0661 22 34 56'],
        items: [
          { dish: byId.lamb, qty: 1 },
          { dish: byId.spritz, qty: 1 }
        ],
        note: 'Green light on arrival.'
      },
      {
        minutes: 16, type: 'dine-in', tableId: 'T03', status: 'preparing', paid: false,
        items: [
          { dish: byId.couscous, qty: 2, notes: 'One without chickpeas' },
          { dish: byId.harira, qty: 1 },
          { dish: byId['mint-tea'], qty: 2 }
        ]
      },
      {
        minutes: 21, type: 'takeaway', tableId: null, status: 'preparing', paid: true, method: 'card',
        customer: ['Youssef B.', '0662 11 78 90'],
        items: [
          { dish: byId.seabass, qty: 1 },
          { dish: byId.basbousa, qty: 1 }
        ]
      },
      {
        minutes: 27, type: 'dine-in', tableId: 'T05', status: 'ready', paid: false,
        items: [
          { dish: byId.briouat, qty: 1 },
          { dish: byId.tagine, qty: 2 },
          { dish: byId.spritz, qty: 2 }
        ]
      },
      {
        minutes: 48, type: 'dine-in', tableId: 'T02', status: 'served', paid: false,
        items: [
          { dish: byId.zaalouk, qty: 1 },
          { dish: byId.lamb, qty: 2 },
          { dish: byId['date-tart'], qty: 2 },
          { dish: byId['mint-tea'], qty: 2 }
        ]
      }
    ];

    activeOrders.forEach((entry) => {
      const at = new Date(now.getTime() - entry.minutes * 60000);
      orders.push(makeOrder({
        createdAt: at.toISOString(),
        type: entry.type,
        tableId: entry.tableId,
        status: entry.status,
        paid: entry.paid,
        method: entry.method,
        customer: entry.customer,
        items: entry.items,
        note: entry.note,
        source: entry.type === 'drive' ? 'Drive-thru' : entry.type === 'takeaway' ? 'Counter' : 'Guest app'
      }));
    });

    orders.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

    const calls = [
      {
        id: 'CALL-201',
        tableId: 'T05',
        tableLabel: 'Table 5',
        reason: 'Guest would like to speak with the manager',
        note: 'A question about the wine pairing.',
        status: 'open',
        createdAt: new Date(now.getTime() - 3 * 60000).toISOString(),
        resolvedAt: null,
        resolvedBy: null
      },
      {
        id: 'CALL-200',
        tableId: 'T03',
        tableLabel: 'Table 3',
        reason: 'Requesting the bill',
        note: '',
        status: 'resolved',
        createdAt: new Date(now.getTime() - 75 * 60000).toISOString(),
        resolvedAt: new Date(now.getTime() - 58 * 60000).toISOString(),
        resolvedBy: 'Salma Idrissi'
      }
    ];

    return { menu, tables, accounts: clone(ACCOUNTS), orders, calls };
  }

  let seeded = false;
  function ensureSeed() {
    if (seeded) return;
    seeded = true;
    if (!read(KEYS.settings, null)) rawWrite(KEYS.settings, clone(SETTINGS));
    if (!read(KEYS.menu, null)) rawWrite(KEYS.menu, clone(DISHES));
    if (!read(KEYS.tables, null)) rawWrite(KEYS.tables, clone(TABLES));
    if (!read(KEYS.accounts, null)) rawWrite(KEYS.accounts, clone(ACCOUNTS));
    if (!read(KEYS.calls, null) || !read(KEYS.orders, null)) {
      const seed = buildSeedData();
      if (!read(KEYS.calls, null)) rawWrite(KEYS.calls, seed.calls);
      if (!read(KEYS.orders, null)) rawWrite(KEYS.orders, seed.orders);
    }
  }

  /* ------------------------------------------------------------------ *
   * Settings / theme
   * ------------------------------------------------------------------ */
  function getSettings() {
    ensureSeed();
    return read(KEYS.settings, clone(SETTINGS));
  }

  function mergeDeep(base, patch) {
    const output = clone(base);
    Object.keys(patch || {}).forEach((key) => {
      const value = patch[key];
      if (value && typeof value === 'object' && !Array.isArray(value) && output[key] && typeof output[key] === 'object') {
        output[key] = mergeDeep(output[key], value);
      } else {
        output[key] = value;
      }
    });
    return output;
  }

  function saveSettings(patch) {
    const next = mergeDeep(getSettings(), patch);
    next.updatedAt = nowIso();
    write(KEYS.settings, next);
    applyTheme();
    return next;
  }

  function applyTheme() {
    if (typeof document === 'undefined') return;
    const settings = getSettings();
    const root = document.documentElement;
    root.setAttribute('data-theme', settings.theme.preset || 'zellige');
    root.setAttribute('data-mode', settings.theme.mode || 'light');
    root.style.colorScheme = settings.theme.mode === 'dark' ? 'dark' : 'light';
  }

  /* ------------------------------------------------------------------ *
   * Menu
   * ------------------------------------------------------------------ */
  function getMenu() {
    ensureSeed();
    return read(KEYS.menu, clone(DISHES));
  }

  function getCategories() {
    return clone(CATEGORIES);
  }

  function saveDish(dish) {
    const menu = getMenu();
    const price = Number(dish.price);
    if (!dish.name || !String(dish.name).trim()) throw new Error('Dish name is required.');
    if (!Number.isFinite(price) || price < 0) throw new Error('A valid price is required.');
    const existingIndex = dish.id ? menu.findIndex((item) => item.id === dish.id) : -1;
    if (!dish.category) dish.category = 'mains';
    let id = dish.id || slugify(dish.name);
    if (!id) id = 'dish-' + Date.now();
    if (existingIndex === -1 && menu.some((item) => item.id === id)) id = id + '-' + Date.now().toString(36);
    const record = {
      id,
      name: String(dish.name).trim(),
      category: dish.category,
      price: Math.round(price * 100) / 100,
      cost: Number(dish.cost) || 0,
      description: String(dish.description || '').trim(),
      image: String(dish.image || 'img/dishes/tagine.jpg').trim(),
      tags: Array.isArray(dish.tags) ? dish.tags.filter(Boolean) : [],
      prepTime: Math.max(0, Number(dish.prepTime) || 0),
      available: dish.available !== false,
      updatedAt: nowIso(),
      createdAt: existingIndex >= 0 ? menu[existingIndex].createdAt || nowIso() : nowIso()
    };
    if (existingIndex >= 0) menu[existingIndex] = record;
    else menu.unshift(record);
    write(KEYS.menu, menu);
    return record;
  }

  function deleteDish(id) {
    const menu = getMenu().filter((dish) => dish.id !== id);
    write(KEYS.menu, menu);
    return true;
  }

  function resetMenu() {
    write(KEYS.menu, clone(DISHES));
  }

  /* ------------------------------------------------------------------ *
   * Tables
   * ------------------------------------------------------------------ */
  function getTables() {
    ensureSeed();
    return read(KEYS.tables, clone(TABLES));
  }

  function saveTable(table) {
    const tables = getTables();
    const seats = Number(table.seats);
    if (!table.label || !String(table.label).trim()) throw new Error('Table label is required.');
    if (!Number.isFinite(seats) || seats < 1 || seats > 20) throw new Error('Seats must be between 1 and 20.');
    const status = TABLE_STATUSES.includes(table.status) ? table.status : 'free';
    const existingIndex = table.id ? tables.findIndex((item) => item.id === table.id) : -1;
    let id = table.id;
    if (!id) {
      let next = 1;
      while (tables.some((item) => item.id === 'T' + String(next).padStart(2, '0'))) next += 1;
      id = 'T' + String(next).padStart(2, '0');
    }
    const record = {
      id,
      label: String(table.label).trim(),
      seats: Math.round(seats),
      zone: String(table.zone || 'Main Hall').trim(),
      status,
      note: String(table.note || '').trim()
    };
    if (existingIndex >= 0) tables[existingIndex] = record;
    else tables.push(record);
    write(KEYS.tables, tables);
    return record;
  }

  function deleteTable(id) {
    const active = getOrders().find((order) => order.tableId === id && ACTIVE_ORDER.includes(order.status));
    if (active) throw new Error('This table has a live order. Close the order before deleting it.');
    write(KEYS.tables, getTables().filter((table) => table.id !== id));
    return true;
  }

  function setTableStatus(id, status) {
    if (!TABLE_STATUSES.includes(status)) throw new Error('Unknown table status.');
    const tables = getTables();
    const table = tables.find((item) => item.id === id);
    if (!table) throw new Error('Table not found.');
    table.status = status;
    write(KEYS.tables, tables);
    return table;
  }

  /* ------------------------------------------------------------------ *
   * Accounts / auth
   * ------------------------------------------------------------------ */
  function getAccounts() {
    ensureSeed();
    return read(KEYS.accounts, clone(ACCOUNTS));
  }

  function saveAccount(account) {
    const accounts = getAccounts();
    const username = String(account.username || '').trim().toLowerCase();
    if (!account.name || !String(account.name).trim()) throw new Error('Full name is required.');
    if (!username) throw new Error('Username is required.');
    if (!ROLES.includes(account.role)) throw new Error('Choose a valid role.');
    const existingIndex = account.id ? accounts.findIndex((item) => item.id === account.id) : -1;
    if (accounts.some((item, index) => item.username.toLowerCase() === username && index !== existingIndex)) {
      throw new Error('That username is already taken.');
    }
    const current = existingIndex >= 0 ? accounts[existingIndex] : null;
    const password = String(account.password || '').trim();
    if (!current && !password) throw new Error('A password is required for a new account.');
    if (password && password.length < 6) throw new Error('Password must be at least 6 characters.');
    const record = {
      id: current ? current.id : 'acc_' + slugify(account.name) + '_' + Date.now().toString(36),
      name: String(account.name).trim(),
      username,
      password: password || current.password,
      role: account.role,
      active: account.active !== false,
      createdAt: current ? current.createdAt : nowIso(),
      lastLoginAt: current ? current.lastLoginAt : null
    };
    if (current && current.active && !record.active && current.role === 'admin') {
      const activeAdmins = accounts.filter((item) => item.role === 'admin' && item.active && item.id !== current.id);
      if (activeAdmins.length === 0) throw new Error('Keep at least one active administrator.');
    }
    if (existingIndex >= 0) accounts[existingIndex] = record;
    else accounts.push(record);
    write(KEYS.accounts, accounts);
    return record;
  }

  function deleteAccount(id) {
    const accounts = getAccounts();
    const target = accounts.find((item) => item.id === id);
    if (!target) throw new Error('Account not found.');
    if (target.role === 'admin' && accounts.filter((item) => item.role === 'admin' && item.active && item.id !== id).length === 0) {
      throw new Error('Keep at least one active administrator.');
    }
    const session = getSession();
    if (session && session.id === id) throw new Error('You cannot delete the account you are signed in with.');
    write(KEYS.accounts, accounts.filter((item) => item.id !== id));
    return true;
  }

  function login(username, password) {
    ensureSeed();
    const accounts = getAccounts();
    const account = accounts.find(
      (item) => item.username.toLowerCase() === String(username || '').trim().toLowerCase()
    );
    if (!account || account.password !== String(password || '')) {
      return { ok: false, error: 'Wrong username or password.' };
    }
    if (!account.active) {
      return { ok: false, error: 'This account has been deactivated. Contact an administrator.' };
    }
    account.lastLoginAt = nowIso();
    rawWrite(KEYS.accounts, accounts);
    const session = { id: account.id, name: account.name, username: account.username, role: account.role, at: nowIso() };
    write(KEYS.session, session);
    return { ok: true, account };
  }

  function logout() {
    storage.removeItem(KEYS.session);
    emit(KEYS.session);
  }

  function getSession() {
    const session = read(KEYS.session, null);
    if (!session) return null;
    const account = getAccounts().find((item) => item.id === session.id);
    if (!account || !account.active) {
      storage.removeItem(KEYS.session);
      return null;
    }
    return {
      id: account.id,
      name: account.name,
      username: account.username,
      role: account.role,
      at: session.at
    };
  }

  /* ------------------------------------------------------------------ *
   * Orders
   * ------------------------------------------------------------------ */
  function getOrders() {
    ensureSeed();
    return read(KEYS.orders, []);
  }

  function nextOrderNumber(orders) {
    const max = orders.reduce((highest, order) => {
      const match = String(order.id || '').match(/(\d+)$/);
      return match ? Math.max(highest, Number(match[1])) : highest;
    }, 1000);
    return 'DZ-' + (max + 1);
  }

  function createOrder(payload) {
    const menu = getMenu();
    const tables = getTables();
    const items = (payload.items || []).map((item) => {
      const dish = menu.find((entry) => entry.id === item.dishId) || null;
      return {
        dishId: item.dishId || null,
        name: dish ? dish.name : item.name || 'Dish',
        price: dish ? dish.price : Number(item.price) || 0,
        image: dish ? dish.image : item.image || '',
        qty: Math.max(1, Number(item.qty) || 1),
        notes: String(item.notes || '')
      };
    });
    if (!items.length) throw new Error('An order needs at least one item.');
    const type = ['dine-in', 'takeaway', 'drive'].includes(payload.type) ? payload.type : 'dine-in';
    const table = payload.tableId ? tables.find((item) => item.id === payload.tableId) : null;
    if (type === 'dine-in' && !table) throw new Error('Choose a table for a dine-in order.');
    const orders = getOrders();
    const totals = calculateTotals(items, type);
    const createdAt = payload.createdAt || nowIso();
    const paid = Boolean(payload.paid || (payload.payment && payload.payment.status === 'paid'));
    const method = (payload.payment && payload.payment.method) || payload.method || 'card';
    const order = {
      id: nextOrderNumber(orders),
      createdAt,
      updatedAt: createdAt,
      type,
      tableId: table ? table.id : null,
      tableLabel: table ? table.label : '',
      customer: {
        name: String((payload.customer && payload.customer.name) || 'Guest').trim(),
        phone: String((payload.customer && payload.customer.phone) || '').trim()
      },
      items,
      note: String(payload.note || '').trim(),
      status: ORDER_STATUSES.includes(payload.status) ? payload.status : 'new',
      source: payload.source || 'Guest app',
      payment: { status: paid ? 'paid' : 'pending', method, paidAt: paid ? createdAt : null },
      totals
    };
    orders.push(order);
    write(KEYS.orders, orders);
    if (table && table.status !== 'occupied') setTableStatus(table.id, 'occupied');
    return order;
  }

  function updateOrder(id, patch) {
    const orders = getOrders();
    const order = orders.find((item) => item.id === id);
    if (!order) throw new Error('Order not found.');
    if (patch.items) {
      order.items = patch.items.map((item) => ({
        dishId: item.dishId || null,
        name: item.name,
        price: Number(item.price) || 0,
        image: item.image || '',
        qty: Math.max(1, Number(item.qty) || 1),
        notes: item.notes || ''
      }));
      order.totals = calculateTotals(order.items, patch.type || order.type);
    }
    ['type', 'tableId', 'tableLabel', 'customer', 'note', 'status', 'payment'].forEach((key) => {
      if (patch[key] !== undefined) order[key] = patch[key];
    });
    order.updatedAt = nowIso();
    write(KEYS.orders, orders);
    return order;
  }

  function setOrderStatus(id, status) {
    if (!ORDER_STATUSES.includes(status)) throw new Error('Unknown order status.');
    const orders = getOrders();
    const order = orders.find((item) => item.id === id);
    if (!order) throw new Error('Order not found.');
    order.status = status;
    order.updatedAt = nowIso();
    if (status === 'completed') {
      order.payment.status = 'paid';
      order.payment.paidAt = order.payment.paidAt || nowIso();
    }
    write(KEYS.orders, orders);
    if (status === 'completed' || status === 'cancelled') {
      freeTableIfDone(order);
    }
    return order;
  }

  function payOrder(id, method) {
    const orders = getOrders();
    const order = orders.find((item) => item.id === id);
    if (!order) throw new Error('Order not found.');
    order.payment = {
      status: 'paid',
      method: method || order.payment.method || 'card',
      paidAt: nowIso()
    };
    order.status = 'completed';
    order.updatedAt = nowIso();
    write(KEYS.orders, orders);
    freeTableIfDone(order);
    return order;
  }

  function freeTableIfDone(order) {
    if (!order.tableId) return;
    const stillActive = getOrders().some(
      (item) => item.tableId === order.tableId && item.id !== order.id && ACTIVE_ORDER.includes(item.status)
    );
    if (!stillActive) {
      const tables = getTables();
      const table = tables.find((item) => item.id === order.tableId);
      if (table && table.status === 'occupied') {
        table.status = 'cleaning';
        write(KEYS.tables, tables);
      }
    }
  }

  /* ------------------------------------------------------------------ *
   * Guest calls
   * ------------------------------------------------------------------ */
  function getCalls() {
    ensureSeed();
    return read(KEYS.calls, []);
  }

  function createCall(payload) {
    const table = getTables().find((item) => item.id === payload.tableId);
    if (!table) throw new Error('Table not found.');
    const calls = getCalls();
    const existing = calls.find((call) => call.tableId === table.id && call.status === 'open');
    if (existing) return existing;
    const call = {
      id: 'CALL-' + Date.now().toString(36).toUpperCase(),
      tableId: table.id,
      tableLabel: table.label,
      reason: String(payload.reason || 'Calling the manager').trim(),
      note: String(payload.note || '').trim(),
      status: 'open',
      createdAt: nowIso(),
      resolvedAt: null,
      resolvedBy: null
    };
    calls.unshift(call);
    write(KEYS.calls, calls);
    return call;
  }

  function resolveCall(id) {
    const calls = getCalls();
    const call = calls.find((item) => item.id === id);
    if (!call) throw new Error('Call not found.');
    call.status = 'resolved';
    call.resolvedAt = nowIso();
    const session = getSession();
    call.resolvedBy = session ? session.name : 'Admin';
    write(KEYS.calls, calls);
    return call;
  }

  /* ------------------------------------------------------------------ *
   * Statistics
   * ------------------------------------------------------------------ */
  function startOfDay(date) {
    const copy = new Date(date);
    copy.setHours(0, 0, 0, 0);
    return copy;
  }

  function dayKey(date) {
    const copy = new Date(date);
    return [copy.getFullYear(), String(copy.getMonth() + 1).padStart(2, '0'), String(copy.getDate()).padStart(2, '0')].join('-');
  }

  function paidAmount(order) {
    return order.status !== 'cancelled' && order.payment && order.payment.status === 'paid' ? Number(order.totals.total) || 0 : 0;
  }

  function getStats(days) {
    ensureSeed();
    const range = Math.max(1, Number(days) || 7);
    const orders = getOrders();
    const tables = getTables();
    const calls = getCalls();
    const menu = getMenu();
    const today = startOfDay(new Date());
    const tomorrow = new Date(today); tomorrow.setDate(today.getDate() + 1);
    const yesterday = new Date(today); yesterday.setDate(today.getDate() - 1);
    const dayMs = 86400000;

    const inRange = (order, from, to) => {
      const at = new Date(order.createdAt).getTime();
      return at >= from.getTime() && at < to.getTime();
    };

    const todayOrders = orders.filter((order) => inRange(order, today, tomorrow) && order.status !== 'cancelled');
    const yesterdayOrders = orders.filter((order) => inRange(order, yesterday, today) && order.status !== 'cancelled');
    const todayPaid = todayOrders.filter((order) => order.payment && order.payment.status === 'paid');
    const yesterdayPaid = yesterdayOrders.filter((order) => order.payment && order.payment.status === 'paid');
    const todayRevenue = todayPaid.reduce((sum, order) => sum + paidAmount(order), 0);
    const yesterdayRevenue = yesterdayPaid.reduce((sum, order) => sum + paidAmount(order), 0);
    const avgCheck = todayPaid.length ? todayRevenue / todayPaid.length : 0;
    const yesterdayAvg = yesterdayPaid.length ? yesterdayRevenue / yesterdayPaid.length : 0;

    const trend = [];
    for (let i = range - 1; i >= 0; i -= 1) {
      const date = new Date(today); date.setDate(today.getDate() - i);
      const next = new Date(date); next.setDate(date.getDate() + 1);
      const daily = orders.filter((order) => inRange(order, date, next) && order.status !== 'cancelled');
      trend.push({
        date: dayKey(date),
        label: date.toLocaleDateString('en-GB', { weekday: 'short' }),
        fullLabel: date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }),
        revenue: daily.filter((order) => order.payment && order.payment.status === 'paid').reduce((sum, order) => sum + paidAmount(order), 0),
        orders: daily.length
      });
    }

    const previousStart = new Date(today); previousStart.setDate(today.getDate() - range * 2);
    const previousEnd = new Date(today); previousEnd.setDate(today.getDate() - range);
    const previousOrders = orders.filter((order) => inRange(order, previousStart, previousEnd) && order.status !== 'cancelled');
    const previousRevenue = previousOrders.filter((order) => order.payment && order.payment.status === 'paid')
      .reduce((sum, order) => sum + paidAmount(order), 0);

    // Product performance over the last 30 days.
    const cutoff = new Date(today.getTime() - 29 * dayMs);
    const recent = orders.filter((order) => new Date(order.createdAt) >= cutoff && order.status !== 'cancelled');
    const sales = Object.fromEntries(menu.map((dish) => [dish.id, { dish, qty: 0, revenue: 0 }]));
    recent.forEach((order) => {
      (order.items || []).forEach((item) => {
        if (!sales[item.dishId]) {
          sales[item.dishId] = {
            dish: { id: item.dishId, name: item.name, image: item.image, available: true, price: item.price },
            qty: 0,
            revenue: 0
          };
        }
        sales[item.dishId].qty += Number(item.qty) || 0;
        sales[item.dishId].revenue += (Number(item.price) || 0) * (Number(item.qty) || 0);
      });
    });
    const ranked = Object.values(sales).sort((a, b) => b.qty - a.qty || a.dish.name.localeCompare(b.dish.name));
    const best = ranked.slice(0, 5);
    const worst = ranked.slice().reverse().slice(0, 5);

    const statusCounts = { new: 0, preparing: 0, ready: 0, served: 0, completed: 0, cancelled: 0 };
    todayOrders.forEach((order) => { statusCounts[order.status] = (statusCounts[order.status] || 0) + 1; });
    const typeCounts = { 'dine-in': 0, takeaway: 0, drive: 0 };
    todayOrders.forEach((order) => { typeCounts[order.type] = (typeCounts[order.type] || 0) + 1; });

    const occupied = tables.filter((table) => table.status === 'occupied');
    const seatsInService = occupied.reduce((sum, table) => sum + table.seats, 0);
    const totalSeats = tables.reduce((sum, table) => sum + table.seats, 0);

    const recentOrders = orders.slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 6);
    const myOrders = orders.filter((order) => inRange(order, today, tomorrow)).slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    return {
      generatedAt: nowIso(),
      today: {
        revenue: todayRevenue,
        orders: todayOrders.length,
        paidOrders: todayPaid.length,
        avgCheck,
        live: todayOrders.filter((order) => ACTIVE_ORDER.includes(order.status)).length
      },
      yesterday: {
        revenue: yesterdayRevenue,
        orders: yesterdayOrders.length,
        avgCheck: yesterdayAvg
      },
      week: {
        revenue: trend.reduce((sum, day) => sum + day.revenue, 0),
        orders: trend.reduce((sum, day) => sum + day.orders, 0)
      },
      previousWeek: { revenue: previousRevenue, orders: previousOrders.length },
      trend,
      best,
      worst,
      statusCounts,
      typeCounts,
      tables: {
        total: tables.length,
        occupied: occupied.length,
        free: tables.filter((table) => table.status === 'free').length,
        reserved: tables.filter((table) => table.status === 'reserved').length,
        cleaning: tables.filter((table) => table.status === 'cleaning').length,
        seatsInService,
        totalSeats
      },
      calls: {
        open: calls.filter((call) => call.status === 'open').length,
        list: calls.filter((call) => call.status === 'open').sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      },
      recentOrders,
      todayOrders: myOrders
    };
  }

  /* ------------------------------------------------------------------ *
   * Formatting helpers (shared by all pages)
   * ------------------------------------------------------------------ */
  function currency() {
    const settings = getSettings();
    return (settings.billing && settings.billing.currency) || 'MAD';
  }

  function formatMoney(value) {
    const code = currency();
    const symbols = { MAD: 'MAD', EUR: '€', USD: '$', GBP: '£' };
    const symbol = symbols[code] || code;
    const amount = Number(value) || 0;
    const formatted = amount.toLocaleString('en-US', {
      minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
      maximumFractionDigits: 2
    });
    return code === 'MAD' ? symbol + ' ' + formatted : symbol + formatted;
  }

  function formatNumber(value) {
    return (Number(value) || 0).toLocaleString('en-US');
  }

  function timeAgo(value) {
    const seconds = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000));
    if (seconds < 45) return 'just now';
    if (seconds < 3600) return Math.floor(seconds / 60) + ' min ago';
    if (seconds < 86400) return Math.floor(seconds / 3600) + ' h ago';
    if (seconds < 172800) return 'yesterday';
    return Math.floor(seconds / 86400) + ' days ago';
  }

  function formatTime(value) {
    return new Date(value).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  }

  function formatDate(value) {
    return new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  /* ------------------------------------------------------------------ *
   * Backup / reset
   * ------------------------------------------------------------------ */
  function exportAll() {
    return {
      app: 'Dar Zellige',
      version: VERSION,
      exportedAt: nowIso(),
      data: {
        settings: getSettings(),
        menu: getMenu(),
        tables: getTables(),
        accounts: getAccounts(),
        orders: getOrders(),
        calls: getCalls()
      }
    };
  }

  function importAll(input) {
    const payload = input && input.data ? input.data : input;
    if (!payload || typeof payload !== 'object') throw new Error('This file is not a valid backup.');
    if (!Array.isArray(payload.menu) || !Array.isArray(payload.orders) || !Array.isArray(payload.tables) || !Array.isArray(payload.accounts)) {
      throw new Error('Backup is missing menu, tables, accounts or orders.');
    }
    if (!payload.settings || typeof payload.settings !== 'object') throw new Error('Backup is missing settings.');
    rawWrite(KEYS.settings, payload.settings);
    rawWrite(KEYS.menu, payload.menu);
    rawWrite(KEYS.tables, payload.tables);
    rawWrite(KEYS.accounts, payload.accounts);
    rawWrite(KEYS.orders, payload.orders);
    rawWrite(KEYS.calls, Array.isArray(payload.calls) ? payload.calls : []);
    applyTheme();
    emit('import');
    return true;
  }

  function resetAll() {
    Object.keys(KEYS).forEach((key) => storage.removeItem(KEYS[key]));
    seeded = false;
    ensureSeed();
    applyTheme();
    emit('reset');
    return true;
  }

  /* ------------------------------------------------------------------ *
   * Reactivity
   * ------------------------------------------------------------------ */
  function subscribe(callback) {
    if (typeof callback !== 'function') return function () {};
    const onLocal = (event) => callback(event.detail || {});
    const onStorage = (event) => {
      if (event.key && event.key.indexOf(PREFIX) === 0) callback({ key: event.key, external: true });
    };
    global.addEventListener(EVENT, onLocal);
    global.addEventListener('storage', onStorage);
    return function unsubscribe() {
      global.removeEventListener(EVENT, onLocal);
      global.removeEventListener('storage', onStorage);
    };
  }

  /* ------------------------------------------------------------------ *
   * Boot
   * ------------------------------------------------------------------ */
  ensureSeed();
  applyTheme();
  global.addEventListener(EVENT, (event) => {
    const key = event.detail && event.detail.key;
    if (key === KEYS.settings) applyTheme();
  });
  global.addEventListener('storage', (event) => {
    if (event.key === KEYS.settings) applyTheme();
  });

  global.RestaurantData = {
    version: VERSION,
    settings: SETTINGS,
    categories: CATEGORIES,
    dishes: DISHES,
    tables: TABLES,
    accounts: ACCOUNTS,
    keys: KEYS,
    roles: ROLES,
    orderStatuses: ORDER_STATUSES,
    tableStatuses: TABLE_STATUSES
  };

  global.RestaurantStore = {
    version: VERSION,
    keys: KEYS,
    roles: ROLES,
    orderStatuses: ORDER_STATUSES,
    tableStatuses: TABLE_STATUSES,
    getSettings,
    saveSettings,
    applyTheme,
    getMenu,
    getCategories,
    saveDish,
    deleteDish,
    resetMenu,
    getTables,
    saveTable,
    deleteTable,
    setTableStatus,
    getAccounts,
    saveAccount,
    deleteAccount,
    login,
    logout,
    getSession,
    getOrders,
    createOrder,
    updateOrder,
    setOrderStatus,
    payOrder,
    getCalls,
    createCall,
    resolveCall,
    getStats,
    calculateTotals,
    formatMoney,
    formatNumber,
    timeAgo,
    formatTime,
    formatDate,
    exportAll,
    importAll,
    resetAll,
    subscribe
  };
})(typeof window !== 'undefined' ? window : globalThis);
