/*!
 * Dar Zellige — Guest table screen controller
 * Part 1: Client side
 *
 * Uses window.RestaurantStore (js/data.js) and css/theme.css.
 * Supports live EN / FR language toggle and Light / Dark / theme presets.
 */
(function () {
  'use strict';

  const Store = window.RestaurantStore;
  const LANG_KEY = 'dz.v1.lang';
  const GUEST_KEY = 'dz.v1.guest';

  /* ------------------------------------------------------------------ *
   * Bilingual dictionary (EN / FR)
   * ------------------------------------------------------------------ */
  const I18N = {
    en: {
      pageTitle: '{table} · {brand}',
      navCart: 'Order',
      switchTable: 'Change table',
      heroEyebrow: 'Marhba · Welcome to {brand}',
      heroHeadline: 'A modern Moroccan table,<br><em>served at your pace.</em>',
      heroSub: 'Slow-cooked clay tagines, hand-rolled couscous, orange blossom pastries and fresh Atlas mint tea — crafted daily in Casablanca.',
      ctaMenu: 'Request the menu',
      ctaCall: 'Call the manager',
      aboutTitle: 'Our house',
      aboutText: 'Set in a warm courtyard of handcrafted zellige and cedarwood, Dar Zellige celebrates Moroccan family recipes with seasonal produce, freshly ground spices and attentive hospitality.',
      howTitle: 'How it works',
      how1: 'Browse the menu and click any dish to add it to your table order.',
      how2: 'Add specific notes per dish (allergies, no coriander…) and pick card at table or cash at reception.',
      how3: 'Follow every kitchen stage live on your screen or call the manager anytime.',
      sigTitle: "Chef's signatures",
      allCategories: 'All',
      searchPh: 'Search dishes, ingredients...',
      noResults: 'No dishes match your search.',
      resetFilter: 'Show full menu',
      add: 'Add',
      soldOut: 'Sold out',
      inCart: '{n} in order',
      min: 'min',
      cartTitle: 'Your order',
      clearCart: 'Clear',
      cartEmpty: 'Your order is empty. Click any dish on the menu to begin.',
      addNote: '+ Note',
      editNote: 'Edit note',
      hideNote: 'Hide note',
      unitNotePh: 'Note for item #{n} (e.g. no coriander, allergies)...',
      singleNotePh: 'Note for this dish (e.g. no coriander, allergies)...',
      subtotal: 'Subtotal',
      tax: 'Tax ({rate}%)',
      service: 'Service ({rate}%)',
      total: 'Total',
      payMethodLabel: 'Payment method',
      payCard: 'Card (at table)',
      payCardSub: 'Instant payment',
      payCash: 'Cash (reception)',
      payCashSub: 'Pay at counter',
      orderNoteLabel: 'Order note (optional)',
      orderNotePh: 'e.g. Bring drinks first, birthday candle...',
      submitCardBtn: 'Pay by card & order',
      submitCashBtn: 'Place order (pay at reception)',
      payHintCard: 'Pay securely by card right here — your order is sent directly to the kitchen.',
      payHintCash: 'Your order is registered and can be settled in cash at the reception counter.',
      trackTitle: 'Live order tracking',
      trackEmpty: 'No orders yet for this table.',
      paidLabel: 'Paid ({method})',
      pendingLabel: 'To pay at reception ({method})',
      payBillBtn: 'Pay bill by card',
      cancelledLabel: 'Order cancelled',
      callTitle: 'Call the manager',
      callNotePh: 'Optional details (e.g. allergy question, extra chairs)...',
      callSubmitBtn: 'Notify the manager',
      callOpen: 'Manager notified',
      callResolved: 'Handled by {by}',
      callAlreadyOpen: 'A call is already open for this table — someone is on the way.',
      reasons: [
        'Requesting the bill',
        'Allergy or ingredient question',
        'Water or extra cutlery',
        'Speak with the manager'
      ],
      cardModalTitle: 'Card payment',
      cardModalSub: '{table} · {count} items',
      cardModalBillSub: 'Settling order {id}',
      cardHolder: 'Cardholder name',
      cardHolderPh: 'e.g. Nadia Benali',
      cardNumber: 'Card number',
      cardExp: 'Expiry',
      cardCvv: 'CVV',
      fillDemoCard: 'Fill demo card details',
      cancel: 'Cancel',
      confirmPay: 'Confirm payment',
      cardErr: 'Please complete all card fields (or click "Fill demo card details").',
      toastAddedTitle: 'Added to order',
      toastClearedTitle: 'Order cleared',
      toastClearedMsg: 'All items removed from your cart.',
      toastEmptyTitle: 'Empty order',
      toastEmptyMsg: 'Add at least one dish before placing your order.',
      toastOrderedPaid: 'Payment confirmed',
      toastOrderedPaidMsg: 'Order {id} has been sent to the kitchen.',
      toastOrderedCash: 'Order received',
      toastOrderedCashMsg: 'Order {id} placed. Settle in cash at reception.',
      toastBillPaid: 'Bill settled',
      toastBillPaidMsg: 'Thank you! Order {id} is now marked as paid.',
      toastCallSent: 'Manager notified',
      toastCallSentMsg: 'A team member is heading to {table}.',
      seats: 'seats',
      steps: {
        new: 'Received',
        preparing: 'Preparing',
        ready: 'Ready',
        served: 'Served',
        completed: 'Completed',
        cancelled: 'Cancelled'
      },
      payNames: { card: 'Card', cash: 'Cash', online: 'Online' },
      zones: { 'Main Hall': 'Main Hall', Terrace: 'Terrace', Garden: 'Garden' },
      tags: {
        signature: 'Signature',
        vegetarian: 'Vegetarian',
        'gluten-free': 'Gluten-free',
        comfort: 'Comfort',
        new: 'New'
      },
      categories: {
        starters: { name: 'Starters', desc: 'Small plates to open the table' },
        mains: { name: 'Mains', desc: 'Tagine, couscous and fire' },
        desserts: { name: 'Desserts', desc: 'Orange blossom and pistachio' },
        drinks: { name: 'Drinks', desc: 'Tea, fresh juices and spritzes' }
      }
    },
    fr: {
      pageTitle: '{table} · {brand}',
      navCart: 'Panier',
      switchTable: 'Changer de table',
      heroEyebrow: 'Marhba · Bienvenue chez {brand}',
      heroHeadline: 'Une table marocaine moderne,<br><em>servie à votre rythme.</em>',
      heroSub: 'Tajines mijotés en terre cuite, couscous roulé à la main, pâtisseries à la fleur d’oranger et thé à la menthe de l’Atlas — préparés chaque jour à Casablanca.',
      ctaMenu: 'Demander le menu',
      ctaCall: 'Appeler le responsable',
      aboutTitle: 'Notre maison',
      aboutText: 'Dans un patio chaleureux de zellige artisanal et de bois de cèdre, Dar Zellige célèbre les recettes de famille marocaines avec des produits de saison, des épices moulues maison et un accueil attentionné.',
      howTitle: 'Comment ça marche',
      how1: 'Parcourez la carte et cliquez sur un plat pour l’ajouter à votre commande.',
      how2: 'Ajoutez une remarque spécifique par plat (allergies, sans coriandre…) et choisissez carte à table ou espèces à la réception.',
      how3: 'Suivez chaque étape de la cuisine en direct ou appelez le responsable à tout moment.',
      sigTitle: 'Nos signatures',
      allCategories: 'Tous',
      searchPh: 'Rechercher un plat, un ingrédient...',
      noResults: 'Aucun plat ne correspond à votre recherche.',
      resetFilter: 'Afficher tout le menu',
      add: 'Ajouter',
      soldOut: 'Épuisé',
      inCart: '{n} au panier',
      min: 'min',
      cartTitle: 'Ma commande',
      clearCart: 'Vider',
      cartEmpty: 'Votre commande est vide. Cliquez sur un plat du menu pour commencer.',
      addNote: '+ Remarque',
      editNote: 'Modifier remarque',
      hideNote: 'Masquer remarque',
      unitNotePh: 'Remarque exemplaire #{n} (ex. sans coriandre, allergie)...',
      singleNotePh: 'Remarque pour ce plat (ex. sans coriandre, allergie)...',
      subtotal: 'Sous-total',
      tax: 'TVA ({rate}%)',
      service: 'Service ({rate}%)',
      total: 'Total',
      payMethodLabel: 'Mode de paiement',
      payCard: 'Carte (à table)',
      payCardSub: 'Paiement immédiat',
      payCash: 'Espèces (réception)',
      payCashSub: 'Régler au comptoir',
      orderNoteLabel: 'Remarque générale (optionnelle)',
      orderNotePh: 'ex. Servir les boissons en premier, bougie d’anniversaire...',
      submitCardBtn: 'Payer par carte et commander',
      submitCashBtn: 'Valider la commande (espèces)',
      payHintCard: 'Paiement sécurisé par carte sur cet écran — votre commande part directement en cuisine.',
      payHintCash: 'Votre commande est enregistrée et pourra être réglée en espèces à la réception.',
      trackTitle: 'Suivi de mes commandes',
      trackEmpty: 'Aucune commande pour cette table.',
      paidLabel: 'Payée ({method})',
      pendingLabel: 'À régler à la réception ({method})',
      payBillBtn: 'Régler l’addition par carte',
      cancelledLabel: 'Commande annulée',
      callTitle: 'Appeler le responsable',
      callNotePh: 'Précision facultative (ex. question allergie, chaises supplémentaires)...',
      callSubmitBtn: 'Prévenir le responsable',
      callOpen: 'Responsable prévenu',
      callResolved: 'Traité par {by}',
      callAlreadyOpen: 'Un appel est déjà en cours pour cette table — quelqu’un arrive.',
      reasons: [
        'Demander l’addition',
        'Question allergie ou ingrédients',
        'Eau ou couverts',
        'Parler au responsable'
      ],
      cardModalTitle: 'Paiement par carte',
      cardModalSub: '{table} · {count} articles',
      cardModalBillSub: 'Règlement de la commande {id}',
      cardHolder: 'Nom sur la carte',
      cardHolderPh: 'ex. Nadia Benali',
      cardNumber: 'Numéro de carte',
      cardExp: 'Expiration',
      cardCvv: 'CVV',
      fillDemoCard: 'Remplir avec une carte de démonstration',
      cancel: 'Annuler',
      confirmPay: 'Confirmer le paiement',
      cardErr: 'Veuillez compléter tous les champs (ou cliquer sur « Remplir avec une carte de démonstration »).',
      toastAddedTitle: 'Ajouté au panier',
      toastClearedTitle: 'Panier vidé',
      toastClearedMsg: 'Tous les articles ont été retirés.',
      toastEmptyTitle: 'Panier vide',
      toastEmptyMsg: 'Ajoutez au moins un plat avant de valider.',
      toastOrderedPaid: 'Paiement confirmé',
      toastOrderedPaidMsg: 'La commande {id} a été envoyée en cuisine.',
      toastOrderedCash: 'Commande enregistrée',
      toastOrderedCashMsg: 'Commande {id} enregistrée. À régler en espèces à la réception.',
      toastBillPaid: 'Addition réglée',
      toastBillPaidMsg: 'Merci ! La commande {id} est marquée comme payée.',
      toastCallSent: 'Responsable prévenu',
      toastCallSentMsg: 'Un membre de l’équipe arrive à la {table}.',
      seats: 'places',
      steps: {
        new: 'Reçue',
        preparing: 'Préparation',
        ready: 'Prête',
        served: 'Servie',
        completed: 'Terminée',
        cancelled: 'Annulée'
      },
      payNames: { card: 'Carte', cash: 'Espèces', online: 'En ligne' },
      zones: { 'Main Hall': 'Grande Salle', Terrace: 'Terrasse', Garden: 'Jardin' },
      tags: {
        signature: 'Signature',
        vegetarian: 'Végétarien',
        'gluten-free': 'Sans gluten',
        comfort: 'Tradition',
        new: 'Nouveau'
      },
      categories: {
        starters: { name: 'Entrées', desc: 'Petites assiettes à partager' },
        mains: { name: 'Plats', desc: 'Tajines, couscous et grillades' },
        desserts: { name: 'Desserts', desc: 'Fleur d’oranger et pistache' },
        drinks: { name: 'Boissons', desc: 'Thé, jus frais et spritz' }
      }
    }
  };

  // Authentic French translations for the 12 seed dishes (custom admin dishes fall back to dish.name / dish.description)
  const DISH_FR = {
    zaalouk: {
      name: 'Zaalouk & Pain au levain',
      description: 'Aubergines fumées, tomates mûres, cumin et huile d’olive, servis avec du pain au levain tiède.'
    },
    briouat: {
      name: 'Trio de Briouates',
      description: 'Trois feuilletés croustillants — amande, fromage de chèvre et poulet épicé.'
    },
    harira: {
      name: 'Harira',
      description: 'Soupe traditionnelle mijotée de tomates, lentilles et pois chiches au citron et à la coriandre.'
    },
    tagine: {
      name: 'Tajine de poulet au citron confit',
      description: 'Poulet fermier, citron confit, olives vertes et safran, mijoté lentement en terre cuite.'
    },
    lamb: {
      name: 'Tajine d’agneau aux pruneaux',
      description: 'Épaule d’agneau fondante, pruneaux, amandes grillées et graines de sésame.'
    },
    seabass: {
      name: 'Bar grillé à la chermoula',
      description: 'Bar grillé, chermoula maison, citron brûlé et herbes fraîches du jardin.'
    },
    couscous: {
      name: 'Couscous aux sept légumes',
      description: 'Semoule roulée à la main, légumes de saison, pois chiches et bouillon au safran.'
    },
    basbousa: {
      name: 'Basbousa à la fleur d’oranger',
      description: 'Gâteau tiède à la semoule, sirop de fleur d’oranger et pistaches concassées.'
    },
    'date-tart': {
      name: 'Tarte pistache & dattes Medjool',
      description: 'Crème de pistache, caramel de dattes Medjool et touche de feuille d’or.'
    },
    'mint-tea': {
      name: 'Thé à la menthe de l’Atlas',
      description: 'Thé vert gunpowder, menthe fraîche et service traditionnel à la théière en argent.'
    },
    avocado: {
      name: 'Smoothie avocat & amandes',
      description: 'Avocat onctueux, lait d’amande, miel et éclats d’amandes torréfiées.'
    },
    spritz: {
      name: 'Spritz à la grenade',
      description: 'Grenade fraîche, romarin, eau pétillante et note vive d’agrumes.'
    }
  };

  /* ------------------------------------------------------------------ *
   * State & helpers
   * ------------------------------------------------------------------ */
  let lang = localStorage.getItem(LANG_KEY) === 'fr' ? 'fr' : 'en';
  let activeCat = 'all';
  let searchQuery = '';
  let payMethod = 'card';
  let selectedReasonIndex = 0;
  let pendingBillOrderId = null; // null = new order card payment; string = paying existing order

  const cart = {};      // { dishId: qty }
  const itemNotes = {}; // { dishId: ['note1', 'note2'] }
  const openNotes = {}; // { dishId: boolean }

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  }

  function t(key, vars) {
    let str = (I18N[lang] && I18N[lang][key]) || I18N.en[key] || key;
    if (vars && typeof str === 'string') {
      Object.keys(vars).forEach((k) => {
        str = str.replace(new RegExp('\\{' + k + '\\}', 'g'), vars[k]);
      });
    }
    return str;
  }

  function dishName(dish) {
    if (lang === 'fr' && DISH_FR[dish.id]) return DISH_FR[dish.id].name;
    return dish.name;
  }

  function dishDesc(dish) {
    if (lang === 'fr' && DISH_FR[dish.id]) return DISH_FR[dish.id].description;
    return dish.description || '';
  }

  function catLabel(cat) {
    const tr = I18N[lang].categories && I18N[lang].categories[cat.id];
    return tr ? tr.name : cat.name;
  }

  function catDesc(cat) {
    const tr = I18N[lang].categories && I18N[lang].categories[cat.id];
    return tr ? tr.desc : (cat.description || '');
  }

  function resolveTable() {
    const tables = Store.getTables();
    const params = new URLSearchParams(window.location.search);
    let raw = params.get('table');
    if (raw) {
      if (/^\d+$/.test(raw)) raw = 'T' + raw.padStart(2, '0');
      const found = tables.find((tb) => tb.id.toLowerCase() === raw.toLowerCase());
      if (found) return found;
    }
    try {
      const saved = JSON.parse(localStorage.getItem(GUEST_KEY) || 'null');
      if (saved && saved.tableId) {
        const found = tables.find((tb) => tb.id === saved.tableId);
        if (found) return found;
      }
    } catch (e) {}
    return tables.find((tb) => tb.id === 'T03') || tables[0] || { id: 'T01', label: 'Table 1', seats: 2, zone: 'Main Hall' };
  }

  function getGuestName(table) {
    try {
      const saved = JSON.parse(localStorage.getItem(GUEST_KEY) || 'null');
      if (saved && saved.name) return saved.name;
    } catch (e) {}
    return table.label;
  }

  let currentTable = resolveTable();

  /* ------------------------------------------------------------------ *
   * Toasts (uses .toast-stack / .toast from css/theme.css)
   * ------------------------------------------------------------------ */
  function showToast(title, message, variant) {
    const stack = document.getElementById('toastStack');
    const el = document.createElement('div');
    const iconId = variant === 'error' ? '#i-alert' : variant === 'info' ? '#i-info' : '#i-check';
    el.className = 'toast' + (variant === 'error' ? ' is-error' : variant === 'info' ? ' is-info' : '');
    el.innerHTML = `
      <span class="toast-icon"><svg class="icon"><use href="${iconId}"></use></svg></span>
      <div class="toast-copy">
        <strong>${esc(title)}</strong>
        ${message ? `<span>${esc(message)}</span>` : ''}
      </div>
      <button type="button" class="toast-close" aria-label="Close">×</button>
    `;
    const remove = () => { if (el.parentNode) el.parentNode.removeChild(el); };
    el.querySelector('.toast-close').addEventListener('click', remove);
    stack.appendChild(el);
    setTimeout(remove, 3400);
  }

  /* ------------------------------------------------------------------ *
   * Cart helpers
   * ------------------------------------------------------------------ */
  function cartCount() {
    return Object.values(cart).reduce((sum, q) => sum + q, 0);
  }

  function buildCartPayloadItems() {
    const menu = Store.getMenu();
    return Object.entries(cart).map(([dishId, qty]) => {
      const dish = menu.find((d) => d.id === dishId);
      if (!dish) return null;
      const notesArr = (itemNotes[dishId] || [])
        .map((val, idx) => {
          const clean = (val || '').trim();
          if (!clean) return '';
          return qty > 1 ? `#${idx + 1}: ${clean}` : clean;
        })
        .filter(Boolean);
      return {
        dishId: dish.id,
        name: dish.name,
        price: dish.price,
        image: dish.image,
        qty,
        notes: notesArr.join(' · ')
      };
    }).filter(Boolean);
  }

  function addToCart(dishId) {
    const dish = Store.getMenu().find((d) => d.id === dishId);
    if (!dish || !dish.available) return;
    cart[dishId] = (cart[dishId] || 0) + 1;
    if (!itemNotes[dishId]) itemNotes[dishId] = [];
    while (itemNotes[dishId].length < cart[dishId]) itemNotes[dishId].push('');
    renderCart();
    renderMenu();
    showToast(t('toastAddedTitle'), dishName(dish));
  }

  function changeQty(dishId, delta) {
    const next = (cart[dishId] || 0) + delta;
    if (next <= 0) {
      delete cart[dishId];
      delete itemNotes[dishId];
      delete openNotes[dishId];
    } else {
      cart[dishId] = next;
      if (!itemNotes[dishId]) itemNotes[dishId] = [];
      while (itemNotes[dishId].length < next) itemNotes[dishId].push('');
      itemNotes[dishId].length = next;
    }
    renderCart();
    renderMenu();
  }

  function clearCart() {
    Object.keys(cart).forEach((k) => delete cart[k]);
    Object.keys(itemNotes).forEach((k) => delete itemNotes[k]);
    Object.keys(openNotes).forEach((k) => delete openNotes[k]);
    renderCart();
    renderMenu();
  }

  /* ------------------------------------------------------------------ *
   * Render functions
   * ------------------------------------------------------------------ */
  function renderHeaderAndSettings() {
    const settings = Store.getSettings();
    const r = settings.restaurant || {};
    const brand = r.name || 'Dar Zellige';

    currentTable = resolveTable();
    const zoneLabel = (I18N[lang].zones && I18N[lang].zones[currentTable.zone]) || currentTable.zone;
    document.title = t('pageTitle', { table: currentTable.label, brand });
    document.querySelectorAll('[data-brand-name]').forEach((el) => { el.textContent = brand; });
    document.querySelectorAll('[data-brand-tagline]').forEach((el) => { el.textContent = r.tagline || 'Modern Moroccan kitchen'; });
    document.getElementById('tablePillText').textContent = `${currentTable.label} · ${zoneLabel} · ${currentTable.seats} ${t('seats')}`;

    document.getElementById('heroEyebrow').textContent = t('heroEyebrow', { brand });
    document.getElementById('heroHeadline').innerHTML = t('heroHeadline');
    document.getElementById('heroSub').textContent = t('heroSub');
    document.getElementById('infoAddress').textContent = r.address || '';
    document.getElementById('infoHours').textContent = r.hours || '';
    document.getElementById('infoPhone').textContent = r.phone || '';

    const isDark = (settings.theme && settings.theme.mode) === 'dark';
    document.querySelector('#modeToggle use').setAttribute('href', isDark ? '#i-sun' : '#i-moon');
  }

  function renderSignatures() {
    const menu = Store.getMenu();
    const sigs = menu.filter((d) => d.available && Array.isArray(d.tags) && d.tags.includes('signature')).slice(0, 3);
    const list = sigs.length ? sigs : menu.filter((d) => d.available).slice(0, 3);
    document.getElementById('signatureList').innerHTML = list.map((dish) => `
      <div class="spec-row">
        <img src="${esc(dish.image)}" alt="${esc(dishName(dish))}">
        <div class="spec-copy">
          <strong>${esc(dishName(dish))}</strong>
          <span>${esc(Store.formatMoney(dish.price))}</span>
        </div>
        <button type="button" class="btn btn-soft btn-sm" data-add="${esc(dish.id)}" aria-label="${esc(t('add'))}">
          <svg class="icon icon-sm"><use href="#i-plus"></use></svg>
        </button>
      </div>
    `).join('');
  }

  function renderCategoryChips() {
    const menu = Store.getMenu();
    const cats = Store.getCategories();
    const pills = [
      `<button type="button" class="chip ${activeCat === 'all' ? 'is-active' : ''}" data-cat="all">${esc(t('allCategories'))}<span class="count">${menu.length}</span></button>`,
      ...cats.map((c) => {
        const count = menu.filter((d) => d.category === c.id).length;
        return `<button type="button" class="chip ${activeCat === c.id ? 'is-active' : ''}" data-cat="${esc(c.id)}">${esc(catLabel(c))}<span class="count">${count}</span></button>`;
      })
    ];
    document.getElementById('catChips').innerHTML = pills.join('');
  }

  function renderMenu() {
    const menu = Store.getMenu();
    const cats = Store.getCategories();
    const q = searchQuery.trim().toLowerCase();
    const shownCats = activeCat === 'all' ? cats : cats.filter((c) => c.id === activeCat);
    let html = '';

    shownCats.forEach((cat) => {
      const dishes = menu.filter((d) => {
        if (d.category !== cat.id) return false;
        if (!q) return true;
        return (
          dishName(d).toLowerCase().includes(q) ||
          dishDesc(d).toLowerCase().includes(q) ||
          d.name.toLowerCase().includes(q) ||
          (d.tags || []).some((tg) => tg.toLowerCase().includes(q))
        );
      });
      if (!dishes.length) return;

      html += `
        <div class="section-kicker">
          <h2>${esc(catLabel(cat))}</h2>
          <span>${esc(catDesc(cat))}</span>
        </div>
        <div class="menu-grid">
          ${dishes.map((dish) => {
            const qty = cart[dish.id] || 0;
            const avail = dish.available !== false;
            const tagsHtml = (dish.tags || []).map((tg) => {
              const cls = tg === 'signature' ? 'tag tag-gold' : tg === 'new' ? 'tag tag-accent' : 'tag';
              const lbl = (I18N[lang].tags && I18N[lang].tags[tg]) || tg;
              return `<span class="${cls}">${esc(lbl)}</span>`;
            }).join('');
            return `
              <article class="dish-card ${avail ? 'is-clickable' : 'is-unavailable'}" ${avail ? `data-add="${esc(dish.id)}"` : ''}>
                <div class="dish-media">
                  <img src="${esc(dish.image)}" alt="${esc(dishName(dish))}">
                  <span class="dish-cat">${esc(catLabel(cat))}</span>
                  <span class="dish-price">${esc(Store.formatMoney(dish.price))}</span>
                  ${qty > 0 ? `<span class="dish-in-cart">${esc(t('inCart', { n: qty }))}</span>` : ''}
                  ${!avail ? `<div class="dish-unavailable">${esc(t('soldOut'))}</div>` : ''}
                </div>
                <div class="dish-body">
                  <div class="dish-title">
                    <h3>${esc(dishName(dish))}</h3>
                  </div>
                  <p class="dish-desc">${esc(dishDesc(dish))}</p>
                  ${tagsHtml ? `<div class="dish-tags">${tagsHtml}</div>` : ''}
                  <div class="dish-foot">
                    <span class="dish-prep">
                      <svg class="icon"><use href="#i-clock"></use></svg>
                      ${dish.prepTime ? `${dish.prepTime} ${esc(t('min'))}` : '—'}
                    </span>
                    <button type="button" class="btn ${qty > 0 ? 'btn-soft' : 'btn-primary'} btn-sm" ${avail ? `data-add="${esc(dish.id)}"` : 'disabled'}>
                      <svg class="icon icon-sm"><use href="#i-plus"></use></svg>
                      ${esc(t('add'))}
                    </button>
                  </div>
                </div>
              </article>`;
          }).join('')}
        </div>`;
    });

    document.getElementById('menuContainer').innerHTML = html || `
      <div class="empty-menu-box">
        <p>${esc(t('noResults'))}</p>
        <button type="button" class="btn btn-secondary btn-sm" id="resetMenuBtn" style="margin-top:12px">${esc(t('resetFilter'))}</button>
      </div>`;
  }

  function renderCart() {
    const menu = Store.getMenu();
    const ids = Object.keys(cart).filter((id) => menu.some((d) => d.id === id));
    const count = cartCount();
    document.getElementById('navCartCount').textContent = count;
    document.getElementById('clearCartBtn').hidden = !ids.length;

    const itemsEl = document.getElementById('cartItems');
    const totalsEl = document.getElementById('cartTotals');

    if (!ids.length) {
      itemsEl.innerHTML = `<div class="cart-empty">${esc(t('cartEmpty'))}</div>`;
      totalsEl.innerHTML = '';
      updatePaymentUI();
      return;
    }

    itemsEl.innerHTML = ids.map((id) => {
      const dish = menu.find((d) => d.id === id);
      const qty = cart[id];
      const notes = itemNotes[id] || [];
      const hasNote = notes.some((n) => (n || '').trim());
      const isOpen = !!openNotes[id];

      return `
        <div class="cart-line">
          <div class="cart-line-top">
            <img class="cart-thumb" src="${esc(dish.image)}" alt="${esc(dishName(dish))}">
            <div class="cart-line-info">
              <strong>${esc(dishName(dish))}</strong>
              <div class="cart-line-meta">
                <span>${esc(Store.formatMoney(dish.price * qty))}</span>
                <span>·</span>
                <button type="button" class="link" style="font-size:.7rem" data-toggle-note="${esc(id)}">
                  ${esc(isOpen ? t('hideNote') : (hasNote ? t('editNote') : t('addNote')))}
                </button>
              </div>
            </div>
            <div class="qty-ctrl">
              <button type="button" data-dec="${esc(id)}" aria-label="-">−</button>
              <span>${qty}</span>
              <button type="button" data-inc="${esc(id)}" aria-label="+">+</button>
            </div>
          </div>
          ${isOpen ? `
            <div class="unit-notes-box">
              ${Array.from({ length: qty }, (_, idx) => `
                <input
                  type="text"
                  class="input"
                  data-note-id="${esc(id)}"
                  data-note-idx="${idx}"
                  value="${esc(notes[idx] || '')}"
                  placeholder="${esc(qty > 1 ? t('unitNotePh', { n: idx + 1 }) : t('singleNotePh'))}"
                >`).join('')}
            </div>` : ''}
        </div>`;
    }).join('');

    const payloadItems = buildCartPayloadItems();
    const totals = Store.calculateTotals(payloadItems, 'dine-in');
    const billing = Store.getSettings().billing || { taxRate: 10, serviceRate: 5 };

    totalsEl.innerHTML = `
      <div class="cart-totals">
        <div class="cart-totals-row">
          <span>${esc(t('subtotal'))}</span>
          <span>${esc(Store.formatMoney(totals.subtotal))}</span>
        </div>
        <div class="cart-totals-row">
          <span>${esc(t('tax', { rate: billing.taxRate }))}</span>
          <span>${esc(Store.formatMoney(totals.tax))}</span>
        </div>
        <div class="cart-totals-row">
          <span>${esc(t('service', { rate: billing.serviceRate }))}</span>
          <span>${esc(Store.formatMoney(totals.service))}</span>
        </div>
        <div class="cart-totals-row is-total">
          <span>${esc(t('total'))}</span>
          <span>${esc(Store.formatMoney(totals.total))}</span>
        </div>
      </div>`;

    updatePaymentUI();
  }

  function updatePaymentUI() {
    document.querySelectorAll('[data-pay]').forEach((btn) => {
      const active = btn.dataset.pay === payMethod;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-checked', String(active));
    });
    const submitBtn = document.getElementById('submitOrderBtn');
    const payHint = document.getElementById('payHint');
    submitBtn.textContent = payMethod === 'card' ? t('submitCardBtn') : t('submitCashBtn');
    payHint.textContent = payMethod === 'card' ? t('payHintCard') : t('payHintCash');
  }

  const STEP_KEYS = ['new', 'preparing', 'ready', 'served', 'completed'];
  const STATUS_BADGE = {
    new: 'badge-accent',
    preparing: 'badge-info',
    ready: 'badge-gold',
    served: 'badge-success',
    completed: 'badge-success',
    cancelled: 'badge-danger'
  };

  function renderOrderTracker() {
    const orders = Store.getOrders()
      .filter((o) => o.type === 'dine-in' && o.tableId === currentTable.id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    document.getElementById('trackCount').textContent = orders.length;
    const container = document.getElementById('trackList');

    if (!orders.length) {
      container.innerHTML = `<div class="cart-empty" style="padding:12px 0">${esc(t('trackEmpty'))}</div>`;
      return;
    }

    const menu = Store.getMenu();
    container.innerHTML = orders.slice(0, 6).map((o) => {
      const isCancelled = o.status === 'cancelled';
      const stepIdx = Math.max(0, STEP_KEYS.indexOf(o.status));
      const isPaid = o.payment && o.payment.status === 'paid';
      const methodKey = (o.payment && o.payment.method) || 'card';
      const methodName = (I18N[lang].payNames && I18N[lang].payNames[methodKey]) || methodKey;
      const itemsHtml = (o.items || []).map((it) => {
        const dish = menu.find((d) => d.id === it.dishId);
        const label = dish ? dishName(dish) : it.name;
        return `${it.qty} × ${esc(label)}${it.notes ? ` <em>(${esc(it.notes)})</em>` : ''}`;
      }).join(', ');

      const canPayBillNow = !isPaid && o.status === 'served';

      return `
        <div class="track-card">
          <div class="track-top">
            <div>
              <span class="track-id">${esc(o.id)}</span>
              <span class="track-time"> · ${esc(Store.formatTime(o.createdAt))}</span>
            </div>
            <span class="badge ${STATUS_BADGE[o.status] || ''}">${esc(I18N[lang].steps[o.status] || o.status)}</span>
          </div>
          ${isCancelled ? `<div class="track-notes" style="background:var(--danger-soft);color:var(--danger)">${esc(t('cancelledLabel'))}</div>` : `
            <div class="stepper">
              ${STEP_KEYS.map((sk, idx) => {
                const cls = idx < stepIdx || o.status === 'completed' ? 'is-done' : idx === stepIdx ? 'is-current' : '';
                return `<div class="step-cell ${cls}"><div class="step-bar"></div><div class="step-lbl">${esc(I18N[lang].steps[sk])}</div></div>`;
              }).join('')}
            </div>`}
          <div class="track-items">${itemsHtml}</div>
          ${o.note ? `<div class="track-notes">${esc(o.note)}</div>` : ''}
          <div class="track-foot">
            <span>${esc(isPaid ? t('paidLabel', { method: methodName }) : t('pendingLabel', { method: methodName }))}</span>
            <strong>${esc(Store.formatMoney(o.totals ? o.totals.total : 0))}</strong>
          </div>
          ${canPayBillNow ? `
            <button type="button" class="btn btn-soft btn-sm" data-pay-bill="${esc(o.id)}" style="width:100%;margin-top:8px">
              <svg class="icon icon-sm"><use href="#i-card"></use></svg>
              ${esc(t('payBillBtn'))}
            </button>` : ''}
        </div>`;
    }).join('');
  }

  function renderReasons() {
    const reasons = I18N[lang].reasons;
    document.getElementById('reasonChips').innerHTML = reasons.map((r, idx) => `
      <button type="button" class="reason-chip ${idx === selectedReasonIndex ? 'is-active' : ''}" data-reason-idx="${idx}">
        ${esc(r)}
      </button>
    `).join('');
  }

  function renderCalls() {
    const calls = Store.getCalls()
      .filter((c) => c.tableId === currentTable.id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 3);

    document.getElementById('callList').innerHTML = calls.map((c) => {
      const resolved = c.status === 'resolved';
      return `
        <div class="call-item ${resolved ? 'is-resolved' : ''}">
          <div class="call-item-top">
            <span>${esc(resolved ? t('callResolved', { by: c.resolvedBy || 'Staff' }) : t('callOpen'))}</span>
            <span class="track-time">${esc(Store.formatTime(c.createdAt))}</span>
          </div>
          <div class="call-item-sub">${esc(c.reason)}${c.note ? ' — ' + esc(c.note) : ''}</div>
        </div>`;
    }).join('');
  }

  function applyLanguage() {
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-lang]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.lang === lang);
    });
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const k = el.dataset.i18n;
      if (I18N[lang][k]) el.textContent = I18N[lang][k];
    });
    document.getElementById('menuSearch').placeholder = t('searchPh');
    document.getElementById('orderNote').placeholder = t('orderNotePh');
    document.getElementById('callNote').placeholder = t('callNotePh');
    document.getElementById('cardHolder').placeholder = t('cardHolderPh');

    renderHeaderAndSettings();
    renderSignatures();
    renderCategoryChips();
    renderMenu();
    renderCart();
    renderOrderTracker();
    renderReasons();
    renderCalls();
  }

  /* ------------------------------------------------------------------ *
   * Card Payment Modal
   * ------------------------------------------------------------------ */
  const cardModal = document.getElementById('cardModal');
  const cardError = document.getElementById('cardError');

  function openCardModal(totals, subText, existingOrderId) {
    pendingBillOrderId = existingOrderId || null;
    const billing = Store.getSettings().billing || { taxRate: 10, serviceRate: 5 };
    document.getElementById('cardModalSub').textContent = subText;
    document.getElementById('modalTotals').innerHTML = `
      <div><span>${esc(t('subtotal'))}</span><span>${esc(Store.formatMoney(totals.subtotal))}</span></div>
      <div><span>${esc(t('tax', { rate: billing.taxRate }))}</span><span>${esc(Store.formatMoney(totals.tax))}</span></div>
      <div><span>${esc(t('service', { rate: billing.serviceRate }))}</span><span>${esc(Store.formatMoney(totals.service))}</span></div>
      <div class="total"><span>${esc(t('total'))}</span><span>${esc(Store.formatMoney(totals.total))}</span></div>
    `;
    cardError.hidden = true;
    cardError.textContent = '';
    cardModal.hidden = false;
    document.body.classList.add('modal-open');
  }

  function closeCardModal() {
    cardModal.hidden = true;
    document.body.classList.remove('modal-open');
    pendingBillOrderId = null;
  }

  function submitNewOrder(method, paid) {
    const items = buildCartPayloadItems();
    if (!items.length) {
      showToast(t('toastEmptyTitle'), t('toastEmptyMsg'), 'error');
      return;
    }
    const order = Store.createOrder({
      type: 'dine-in',
      tableId: currentTable.id,
      customer: { name: getGuestName(currentTable), phone: '' },
      items,
      note: document.getElementById('orderNote').value.trim(),
      status: 'new',
      source: 'Guest app',
      paid,
      method
    });
    clearCart();
    document.getElementById('orderNote').value = '';
    renderOrderTracker();
    if (paid) {
      showToast(t('toastOrderedPaid'), t('toastOrderedPaidMsg', { id: order.id }));
    } else {
      showToast(t('toastOrderedCash'), t('toastOrderedCashMsg', { id: order.id }), 'info');
    }
  }

  /* ------------------------------------------------------------------ *
   * Event listeners
   * ------------------------------------------------------------------ */
  // Language toggle
  document.querySelectorAll('[data-lang]').forEach((btn) => {
    btn.addEventListener('click', () => {
      lang = btn.dataset.lang;
      try { localStorage.setItem(LANG_KEY, lang); } catch (e) {}
      applyLanguage();
    });
  });

  // Light / Dark toggle synced with RestaurantStore
  document.getElementById('modeToggle').addEventListener('click', () => {
    const cur = Store.getSettings().theme.mode || 'light';
    Store.saveSettings({ theme: { mode: cur === 'dark' ? 'light' : 'dark' } });
    renderHeaderAndSettings();
  });

  // Category chips
  document.getElementById('catChips').addEventListener('click', (e) => {
    const chip = e.target.closest('[data-cat]');
    if (!chip) return;
    activeCat = chip.dataset.cat;
    renderCategoryChips();
    renderMenu();
  });

  // Search
  document.getElementById('menuSearch').addEventListener('input', (e) => {
    searchQuery = e.target.value;
    renderMenu();
  });

  // Add from menu or signature list
  document.getElementById('menuContainer').addEventListener('click', (e) => {
    if (e.target.closest('#resetMenuBtn')) {
      activeCat = 'all';
      searchQuery = '';
      document.getElementById('menuSearch').value = '';
      renderCategoryChips();
      renderMenu();
      return;
    }
    const target = e.target.closest('[data-add]');
    if (target) addToCart(target.dataset.add);
  });

  document.getElementById('signatureList').addEventListener('click', (e) => {
    const target = e.target.closest('[data-add]');
    if (target) addToCart(target.dataset.add);
  });

  // Cart interactions
  document.getElementById('cartItems').addEventListener('click', (e) => {
    const inc = e.target.closest('[data-inc]');
    const dec = e.target.closest('[data-dec]');
    const tog = e.target.closest('[data-toggle-note]');
    if (inc) changeQty(inc.dataset.inc, 1);
    if (dec) changeQty(dec.dataset.dec, -1);
    if (tog) {
      const id = tog.dataset.toggleNote;
      openNotes[id] = !openNotes[id];
      renderCart();
    }
  });

  document.getElementById('cartItems').addEventListener('input', (e) => {
    const inp = e.target.closest('[data-note-id]');
    if (!inp) return;
    const id = inp.dataset.noteId;
    const idx = Number(inp.dataset.noteIdx);
    if (!itemNotes[id]) itemNotes[id] = [];
    itemNotes[id][idx] = inp.value;
  });

  document.getElementById('clearCartBtn').addEventListener('click', () => {
    clearCart();
    showToast(t('toastClearedTitle'), t('toastClearedMsg'), 'info');
  });

  // Payment choice
  document.querySelectorAll('[data-pay]').forEach((btn) => {
    btn.addEventListener('click', () => {
      payMethod = btn.dataset.pay;
      updatePaymentUI();
    });
  });

  // Place order button
  document.getElementById('submitOrderBtn').addEventListener('click', () => {
    const items = buildCartPayloadItems();
    if (!items.length) {
      showToast(t('toastEmptyTitle'), t('toastEmptyMsg'), 'error');
      return;
    }
    if (payMethod === 'card') {
      const totals = Store.calculateTotals(items, 'dine-in');
      openCardModal(totals, t('cardModalSub', { table: currentTable.label, count: cartCount() }), null);
    } else {
      submitNewOrder('cash', false);
    }
  });

  // Pay existing served bill by card
  document.getElementById('trackList').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-pay-bill]');
    if (!btn) return;
    const order = Store.getOrders().find((o) => o.id === btn.dataset.payBill);
    if (!order) return;
    openCardModal(order.totals, t('cardModalBillSub', { id: order.id }), order.id);
  });

  // Card modal handlers
  document.getElementById('closeCardModal').addEventListener('click', closeCardModal);
  document.getElementById('cancelCardModal').addEventListener('click', closeCardModal);
  cardModal.addEventListener('click', (e) => { if (e.target === cardModal) closeCardModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !cardModal.hidden) closeCardModal(); });

  document.getElementById('cardNumber').addEventListener('input', (e) => {
    const digits = e.target.value.replace(/\D/g, '').slice(0, 16);
    e.target.value = digits.replace(/(\d{4})(?=\d)/g, '$1 ');
  });
  document.getElementById('cardExp').addEventListener('input', (e) => {
    const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
    e.target.value = digits.length > 2 ? digits.slice(0, 2) + '/' + digits.slice(2) : digits;
  });
  document.getElementById('fillDemoCard').addEventListener('click', () => {
    document.getElementById('cardHolder').value = getGuestName(currentTable);
    document.getElementById('cardNumber').value = '4532 7810 4421 9012';
    document.getElementById('cardExp').value = '09/28';
    document.getElementById('cardCvv').value = '428';
    cardError.hidden = true;
  });

  document.getElementById('cardPayForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const holder = document.getElementById('cardHolder').value.trim();
    const num = document.getElementById('cardNumber').value.replace(/\s/g, '');
    const exp = document.getElementById('cardExp').value.trim();
    const cvv = document.getElementById('cardCvv').value.trim();

    if (!holder || num.length < 16 || !/^\d{2}\/\d{2}$/.test(exp) || cvv.length < 3) {
      cardError.textContent = t('cardErr');
      cardError.hidden = false;
      return;
    }

    const billOrderId = pendingBillOrderId;
    closeCardModal();
    document.getElementById('cardPayForm').reset();

    if (billOrderId) {
      Store.payOrder(billOrderId, 'card');
      renderOrderTracker();
      showToast(t('toastBillPaid'), t('toastBillPaidMsg', { id: billOrderId }));
    } else {
      submitNewOrder('card', true);
    }
  });

  // Call the manager
  document.getElementById('reasonChips').addEventListener('click', (e) => {
    const chip = e.target.closest('[data-reason-idx]');
    if (!chip) return;
    selectedReasonIndex = Number(chip.dataset.reasonIdx);
    renderReasons();
  });

  document.getElementById('callBtn').addEventListener('click', () => {
    const existingOpen = Store.getCalls().find((c) => c.tableId === currentTable.id && c.status === 'open');
    if (existingOpen) {
      showToast(t('callOpen'), t('callAlreadyOpen'), 'info');
      return;
    }
    const reason = I18N[lang].reasons[selectedReasonIndex] || I18N[lang].reasons[0];
    const note = document.getElementById('callNote').value.trim();
    Store.createCall({ tableId: currentTable.id, reason, note });
    document.getElementById('callNote').value = '';
    renderCalls();
    showToast(t('toastCallSent'), t('toastCallSentMsg', { table: currentTable.label }));
  });

  // Live reactivity across tabs (Admin / Reception / Kitchen updates)
  Store.subscribe(() => {
    renderHeaderAndSettings();
    renderSignatures();
    renderCategoryChips();
    renderMenu();
    renderCart();
    renderOrderTracker();
    renderCalls();
  });

  // Boot
  applyLanguage();
})();
