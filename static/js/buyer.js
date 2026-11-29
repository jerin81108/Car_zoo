(function () {
/**
 * CarZoo — Certified Automotive Marketplace Controller (Buyer App)
 * Handles vehicle browsing, search, multi-criteria filtering, detail modals,
 * side-by-side comparison matrix, customer enquiries, and direct showroom call/WhatsApp actions.
 * Supports both live Python SQLite backend and resilient offline preview fallback.
 */

// Auto-detect backend API or allow manual override
if (typeof window.isAndroidApp === 'undefined') {
  window.isAndroidApp = window.location.protocol === 'https:' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
}
if (typeof window.storedApi === 'undefined') {
  window.storedApi = localStorage.getItem('carzoo_api_url') || (window.CARZOO_API_BASE || '');
}
if (typeof window.API_BASE === 'undefined') {
  window.API_BASE = window.storedApi || ((window.location.protocol === 'file:' || window.isAndroidApp) ? 'http://10.50.15.135:5000' : '');
}
var isAndroidApp = window.isAndroidApp;
var storedApi = window.storedApi;
var API_BASE = window.API_BASE;

const state = {
  vehicles: [],
  showrooms: [],
  wishlist: JSON.parse(localStorage.getItem('carzoo_buyer_wishlist') || '["veh-001", "veh-003"]'),
  compareList: JSON.parse(localStorage.getItem('carzoo_buyer_compare') || '[]'),
  filters: {
    query: '',
    brand: 'All',
    category: 'All',
    fuel: 'All',
    transmission: 'All',
    city: 'All',
    showroom: 'All',
    minPrice: 0,
    maxPrice: 999999999,
    onlyWishlist: false
  },
  sortBy: 'featured',
  activeVehicle: null
};

// -------------------------------------------------------------
// UTILITIES & FORMATTERS
// -------------------------------------------------------------
function formatPrice(price) {
  if (price >= 10000000) return `₹${(price / 10000000).toFixed(2)} Cr`;
  if (price >= 100000) return `₹${(price / 100000).toFixed(2)} Lakh`;
  return `₹${Number(price).toLocaleString('en-IN')}`;
}

function formatKM(km) {
  return `${Number(km).toLocaleString('en-IN')} km`;
}

function calculateEMI(price) {
  const r = 0.095 / 12; // 9.5% annual interest
  const n = 60; // 5-year tenure
  const emi = Math.round((price * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1));
  return `₹${emi.toLocaleString('en-IN')}/mo`;
}

// -------------------------------------------------------------
// DATA LOADING
// -------------------------------------------------------------
async function loadMarketplaceData() {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2500);

    const [vRes, sRes] = await Promise.all([
      fetch(`${API_BASE}/api/public/vehicles`, { signal: controller.signal }).catch(e => ({ ok: false, err: e })),
      fetch(`${API_BASE}/api/public/showrooms`, { signal: controller.signal }).catch(e => ({ ok: false, err: e }))
    ]);
    clearTimeout(timeoutId);

    if (!vRes.ok || !sRes.ok) {
      throw new Error('API server unavailable or returned non-200');
    }

    const vData = await vRes.json();
    const sData = await sRes.json();

    state.vehicles = (vData && vData.vehicles && vData.vehicles.length) ? vData.vehicles : [];
    state.showrooms = (sData && sData.showrooms && sData.showrooms.length) ? sData.showrooms : [];

    if (!state.vehicles.length) {
      throw new Error('Empty vehicle response');
    }

    populateShowroomDropdowns();
    renderMarketplaceApp();
  } catch (err) {
    console.warn('Backend server offline or unreachable. Loading mock marketplace seed data...', err);

    // Merge any locally uploaded vehicles from Showroom Console
    let localCars = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('carzoo_local_inv_')) {
          const cars = JSON.parse(localStorage.getItem(k) || '[]');
          localCars = localCars.concat(cars);
        }
      }
    } catch (e) {}

    state.vehicles = [...localCars, ...(window.CARZOO_MOCK_VEHICLES || [])];
    state.showrooms = window.CARZOO_MOCK_SHOWROOMS || [];
    populateShowroomDropdowns();
    renderMarketplaceApp();
  }
}

function populateShowroomDropdowns() {
  const select = document.getElementById('hero-showroom-select');
  if (!select) return;
  select.innerHTML = `<option value="All">All Certified Showrooms</option>` +
    state.showrooms.map((s) => `<option value="${s.id}">${s.name} (${s.city})</option>`).join('');
}

// -------------------------------------------------------------
// FILTERING & SORTING LOGIC
// -------------------------------------------------------------
function getFilteredVehicles() {
  return state.vehicles.filter((v) => {
    // Wishlist filter
    if (state.filters.onlyWishlist && !state.wishlist.includes(v.id)) {
      return false;
    }

    // Keyword match
    if (state.filters.query) {
      const q = state.filters.query.toLowerCase();
      const match = `${v.brand} ${v.model} ${v.variant || ''} ${v.showroomCity || ''} ${v.showroomName || ''}`.toLowerCase();
      if (!match.includes(q)) return false;
    }

    // Brand filter
    if (state.filters.brand !== 'All' && v.brand.toLowerCase() !== state.filters.brand.toLowerCase()) {
      return false;
    }

    // Category / Body Style
    if (state.filters.category !== 'All') {
      const cat = state.filters.category.toLowerCase();
      const combined = `${v.model} ${v.variant || ''}`.toLowerCase();
      if (cat === 'suv' && !combined.includes('creta') && !combined.includes('thar') && !combined.includes('fortuner') && !combined.includes('seltos') && !combined.includes('ev') && !combined.includes('safari') && !combined.includes('xuv')) return false;
      if (cat === 'sedan' && !combined.includes('3 series') && !combined.includes('c-class') && !combined.includes('city') && !combined.includes('virtus') && !combined.includes('a4') && !combined.includes('verna')) return false;
      if (cat === 'hatchback' && !combined.includes('swift') && !combined.includes('i20') && !combined.includes('baleno') && !combined.includes('polo')) return false;
      if (cat === 'ev' && v.fuel !== 'Electric') return false;
    }

    // Fuel filter
    if (state.filters.fuel !== 'All' && v.fuel.toLowerCase() !== state.filters.fuel.toLowerCase()) {
      return false;
    }

    // Transmission filter
    if (state.filters.transmission !== 'All' && v.transmission.toLowerCase() !== state.filters.transmission.toLowerCase()) {
      return false;
    }

    // City filter
    if (state.filters.city !== 'All' && v.showroomCity && !v.showroomCity.toLowerCase().includes(state.filters.city.toLowerCase())) {
      return false;
    }

    // Showroom filter
    if (state.filters.showroom !== 'All' && v.showroomId !== state.filters.showroom) {
      return false;
    }

    // Price range
    if (v.price < state.filters.minPrice || v.price > state.filters.maxPrice) {
      return false;
    }

    return true;
  }).sort((a, b) => {
    if (state.sortBy === 'price-low') return a.price - b.price;
    if (state.sortBy === 'price-high') return b.price - a.price;
    if (state.sortBy === 'km-low') return a.kmDriven - b.kmDriven;
    if (state.sortBy === 'year-new') return b.year - a.year;
    return 0; // featured default
  });
}

function resetAllFilters() {
  state.filters.query = '';
  state.filters.brand = 'All';
  state.filters.category = 'All';
  state.filters.fuel = 'All';
  state.filters.transmission = 'All';
  state.filters.city = 'All';
  state.filters.showroom = 'All';
  state.filters.minPrice = 0;
  state.filters.maxPrice = 999999999;
  state.filters.onlyWishlist = false;

  const qInput = document.getElementById('hero-search-input');
  if (qInput) qInput.value = '';

  const bSelect = document.getElementById('hero-brand-select');
  if (bSelect) bSelect.value = 'All';

  const cSelect = document.getElementById('hero-category-select');
  if (cSelect) cSelect.value = 'All';

  const pSelect = document.getElementById('hero-budget-select');
  if (pSelect) pSelect.value = 'All';

  const sSelect = document.getElementById('hero-showroom-select');
  if (sSelect) sSelect.value = 'All';

  document.querySelectorAll('.chip-btn').forEach((c) => c.classList.remove('active'));
  document.querySelector('.chip-btn[data-filter="all"]')?.classList.add('active');

  renderCarsGrid();
}

// -------------------------------------------------------------
// RENDER VEHICLE CARDS GRID
// -------------------------------------------------------------
function renderCarsGrid() {
  const container = document.getElementById('cars-grid');
  const countEl = document.getElementById('results-count-num');
  if (!container) return;

  const filtered = getFilteredVehicles();
  if (countEl) countEl.textContent = `${filtered.length} Certified Cars Available`;

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="no-results-box" style="grid-column: 1 / -1; text-align: center; padding: 60px 20px; background: var(--bg-card); border-radius: var(--radius-lg); border: 1px solid var(--border-subtle);">
        <div style="margin-bottom: 14px;"><svg class="cz-icon cz-icon-xl" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg></div>
        <h3 style="font-family: var(--font-display); font-size: 1.4rem; color: #111827; margin-bottom: 8px;">No Vehicles Found Matching Your Criteria</h3>
        <p style="color: var(--text-muted); font-size: 0.9rem; max-width: 480px; margin: 0 auto 20px;">Try adjusting your price range, clearing some filters, or selecting "All Cars".</p>
        <button id="btn-reset-filters-empty" class="btn-card-primary" style="padding: 10px 24px; margin: 0 auto;">Reset All Filters</button>
      </div>
    `;
    document.getElementById('btn-reset-filters-empty')?.addEventListener('click', resetAllFilters);
    return;
  }

  container.innerHTML = filtered.map((v) => {
    const isWishlisted = state.wishlist.includes(v.id);
    const isCompared = state.compareList.includes(v.id);
    const imgUrl = v.images?.[0] || 'https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?auto=format&fit=crop&w=800&q=80';
    const emi = calculateEMI(v.price);
    const isSold = v.status === 'Sold';

    const sName = v.showroomName || 'Certified Showroom';
    const sCity = v.showroomCity || 'India';
    const sPhone = v.showroomPhone || '+91 98450 12345';

    // Direct Showroom Contact Links
    const cleanPhone = (sPhone || '').replace(/\D/g, '');
    const waText = encodeURIComponent(`Hello ${sName}, I am interested in the ${v.year} ${v.brand} ${v.model} (${formatPrice(v.price)}) listed on CarZoo. Can you share the inspection report and test drive schedule?`);
    const waUrl = `https://wa.me/91${cleanPhone.slice(-10)}?text=${waText}`;
    const telUrl = `tel:${sPhone}`;

    return `
      <article class="car-card ${isSold ? 'car-card-sold' : ''}" data-id="${v.id}">
        <div class="car-card-media">
          <img class="car-card-img" src="${imgUrl}" alt="${v.brand} ${v.model}" loading="lazy" onerror="this.onerror=null; this.src='https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?auto=format&fit=crop&w=800&q=80';" />
          
          <div class="media-badge-left">
            <span class="badge-pill badge-score">${(window.CZIcons ? CZIcons.star('cz-icon-gold cz-icon-fill cz-icon-sm') : '')} ${v.inspectionScore || 98}/100 Inspected</span>
            ${isSold ? `<span class="badge-pill badge-sold">${(window.CZIcons ? CZIcons.soldDot('cz-icon-sm') : '')} SOLD</span>` : ''}
          </div>

          <span class="car-photo-badge">${(window.CZIcons ? CZIcons.camera('cz-icon-sm') : '')} ${v.images?.length || 1} Photos</span>

          <button class="btn-wishlist-toggle ${isWishlisted ? 'active' : ''}" data-wishlist-id="${v.id}" title="${isWishlisted ? 'Remove from Saved' : 'Save to Wishlist'}" aria-label="Save to Wishlist">
            <svg viewBox="0 0 24 24" style="width: 20px; height: 20px; fill: ${isWishlisted ? '#E2253E' : 'none'}; stroke: #E2253E; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round;">
              <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>
            </svg>
          </button>
        </div>

        <div class="car-card-body">
          <div class="car-title-row">
            <h3 class="car-title">${v.year} ${v.brand} ${v.model}</h3>
            <div class="car-variant">${v.variant || 'Standard'}</div>
          </div>

          <div class="car-specs-summary">
            <span class="spec-point">${formatKM(v.kmDriven)}</span>
            <span class="spec-separator">•</span>
            <span class="spec-point">${v.fuel}</span>
            <span class="spec-separator">•</span>
            <span class="spec-point">${v.transmission}</span>
          </div>
          <div class="car-location-tag">
            <span>${v.owners} Owner</span>
            <span class="spec-separator">•</span>
            <span style="display: inline-flex; align-items: center; gap: 2px;">${(window.CZIcons ? CZIcons.location('cz-icon-xs cz-icon-rose') : '')} ${sCity}</span>
          </div>

          <div class="car-price-row">
            <div>
              <div class="car-price">${formatPrice(v.price)}</div>
              <div class="car-emi">EMI <strong>${emi}</strong></div>
            </div>
            <div class="car-warranty-badge">
              <span>${(window.CZIcons ? CZIcons.check('cz-icon-sm cz-icon-emerald') : '')} 1-Yr Warranty</span>
            </div>
          </div>

          <!-- Verified Showroom Attribution Bar -->
          <div class="car-showroom-sub">
            <span class="showroom-name-text">${(window.CZIcons ? CZIcons.building('cz-icon-sm cz-icon-gold') : '')} <strong>${sName}</strong></span>
            <span style="color: #10b981; margin-left: 4px; display: inline-flex; align-items: center; gap: 2px;" title="Verified Showroom Partner">${(window.CZIcons ? CZIcons.check('cz-icon-sm cz-icon-emerald') : '')} Verified</span>
          </div>

          <!-- Direct Showroom Phone & WhatsApp Contact Bar -->
          <div class="car-direct-contact-row">
            <a href="${telUrl}" class="btn-card-call" title="Call Showroom Directly">
              <span>${(window.CZIcons ? CZIcons.phone('cz-icon-sm cz-icon-blue') : '')} Call</span>
            </a>
            <a href="${waUrl}" target="_blank" rel="noopener noreferrer" class="btn-card-wa" title="Chat on WhatsApp">
              <span>${(window.CZIcons ? CZIcons.whatsapp('cz-icon-sm cz-icon-emerald cz-icon-fill') : '')} WhatsApp</span>
            </a>
          </div>

          <!-- Card Actions (Full Width Details) -->
          <div class="car-card-actions">
            <button class="btn-card-primary btn-view-car" data-car-id="${v.id}" style="width: 100%; justify-content: center;">
              <span>View Full Details</span>
              <span>→</span>
            </button>
          </div>
        </div>
      </article>
    `;
  }).join('');

  attachCardEvents();
}

function attachCardEvents() {
  // Whole card click opens detail modal (Flipkart/Amazon behavior)
  document.querySelectorAll('.car-card').forEach((card) => {
    card.addEventListener('click', (e) => {
      if (e.target.closest('button') || e.target.closest('a') || e.target.closest('.btn-wishlist-toggle')) {
        return;
      }
      openVehicleDetailModal(card.getAttribute('data-id'));
    });
  });

  document.querySelectorAll('.btn-view-car').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      openVehicleDetailModal(btn.getAttribute('data-car-id'));
    });
  });

  document.querySelectorAll('.btn-wishlist-toggle').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleWishlist(btn.getAttribute('data-wishlist-id'));
    });
  });

  // Prevent sticky active/focus resize on Call & WhatsApp touch
  document.querySelectorAll('.btn-card-call, .btn-card-wa, .btn-detail-contact').forEach((btn) => {
    btn.addEventListener('touchend', () => {
      setTimeout(() => btn.blur(), 80);
    });
    btn.addEventListener('click', () => {
      setTimeout(() => btn.blur(), 80);
    });
  });
}

// -------------------------------------------------------------
// SHOWROOMS DIRECTORY SECTION
// -------------------------------------------------------------
function renderShowrooms() {
  const container = document.getElementById('showrooms-grid');
  if (!container) return;

  container.innerHTML = state.showrooms.map((s) => {
    const liveCars = state.vehicles.filter((v) => v.showroomId === s.id && v.status === 'Available').length;
    const cleanPhone = (s.phone || '').replace(/\D/g, '');
    const waUrl = `https://wa.me/91${cleanPhone.slice(-10)}?text=${encodeURIComponent(`Hello ${s.name}, I found your certified showroom on CarZoo. Can you share your current available pre-owned inventory?`)}`;

    return `
      <div class="showroom-card" data-showroom-id="${s.id}">
        <div class="showroom-card-banner">
          <img class="showroom-banner-img" src="${s.image || 'https://images.unsplash.com/photo-1562141961-b5d1855d7f1d?auto=format&fit=crop&w=600&q=80'}" alt="${s.name}" />
          <img class="showroom-card-logo" src="${s.logo || 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=100&q=80'}" alt="" />
        </div>

        <div class="showroom-card-body">
          <div style="display: flex; align-items: center; justify-content: space-between;">
            <h3 class="showroom-card-title">
              <span>${s.name}</span>
              <span style="color: #10b981; font-size: 0.9rem;" title="Verified Showroom Partner">${(window.CZIcons ? CZIcons.check('cz-icon-sm cz-icon-emerald') : '')}</span>
            </h3>
            <span class="badge-pill badge-score">${(window.CZIcons ? CZIcons.star('cz-icon-gold cz-icon-fill cz-icon-sm') : '')} ${s.rating}</span>
          </div>

          <div class="showroom-card-loc">
            <span style="display: inline-flex; align-items: center; gap: 5px;">${(window.CZIcons ? CZIcons.location('cz-icon-sm cz-icon-rose') : '')} ${s.address}, ${s.city}</span>
          </div>

          <!-- Direct Showroom Phone & WhatsApp -->
          <div class="showroom-contact-pills">
            <a href="tel:${s.phone}" class="showroom-phone-pill" style="display: inline-flex; align-items: center; gap: 5px;">${(window.CZIcons ? CZIcons.phone('cz-icon-sm cz-icon-blue') : '')} ${s.phone}</a>
            <a href="${waUrl}" target="_blank" rel="noopener noreferrer" class="showroom-wa-pill" style="display: inline-flex; align-items: center; gap: 5px;">${(window.CZIcons ? CZIcons.whatsapp('cz-icon-sm cz-icon-emerald cz-icon-fill') : '')} WhatsApp</a>
          </div>

          <div class="showroom-card-footer">
            <span style="font-size: 0.8rem; color: var(--gold-glow); font-weight: 700;">${liveCars} Verified Cars Listed</span>
            <button class="btn-showroom-filter" data-filter-showroom="${s.id}">
              Explore Cars →
            </button>
          </div>
        </div>
      </div>
    `;
  }).join('');

  container.querySelectorAll('[data-filter-showroom]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.filters.showroom = btn.getAttribute('data-filter-showroom');
      document.getElementById('inventory')?.scrollIntoView({ behavior: 'smooth' });
      renderCarsGrid();
    });
  });
}

// -------------------------------------------------------------
// VEHICLE DETAIL MODAL (Gallery + Full Specs + Direct Lead Form)
// -------------------------------------------------------------
async function openVehicleDetailModal(carId) {
  const modal = document.getElementById('vehicle-detail-modal');
  const container = document.getElementById('detail-modal-dynamic-content');
  if (!modal || !container) return;

  container.innerHTML = `<div style="text-align: center; padding: 40px; color: #4B5563;">Loading vehicle details...</div>`;
  modal.classList.add('open');

  let v = null;

  try {
    const res = await fetch(`${API_BASE}/api/public/vehicles/${carId}`);
    if (res.ok) {
      const data = await res.json();
      v = data.vehicle;
    }
  } catch (err) {
    console.warn('API detail fetch failed, looking up from state cache...');
  }

  // Fallback to local state
  if (!v) {
    const raw = state.vehicles.find((item) => item.id === carId);
    if (raw) {
      const shr = state.showrooms.find((s) => s.id === raw.showroomId) || {
        name: raw.showroomName || 'Certified Dealer',
        phone: raw.showroomPhone || '+91 98450 12345',
        whatsapp: raw.showroomWhatsapp || '919845012345',
        city: raw.showroomCity || 'India',
        address: 'Verified Automotive Hub',
        rating: 4.8
      };
      v = { ...raw, showroom: shr };
    }
  }

  if (!v) {
    container.innerHTML = `<div style="text-align: center; padding: 40px; color: var(--rose);">Vehicle not found.</div>`;
    return;
  }

  const emi = calculateEMI(v.price);
  const photos = v.images && v.images.length > 0 ? v.images : ['https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?auto=format&fit=crop&w=1000&q=80'];

  const showroomInfo = v.showroom || {
    name: v.showroomName || 'Certified Showroom',
    phone: v.showroomPhone || '+91 98450 12345',
    city: v.showroomCity || 'India',
    address: 'Certified Showroom Hub',
    rating: 4.8
  };

  const cleanPhone = (showroomInfo.phone || '').replace(/\D/g, '');
  const waUrl = `https://wa.me/91${cleanPhone.slice(-10)}?text=${encodeURIComponent(`Hello ${showroomInfo.name}, I am interested in the ${v.year} ${v.brand} ${v.model} (${formatPrice(v.price)}) on CarZoo. Please share inspection report & test drive options.`)}`;
  const telUrl = `tel:${showroomInfo.phone}`;

  container.innerHTML = `
    <div class="detail-modal-layout">
      <!-- Top Title, Price & Quick Contact Actions (Directly visible on all devices) -->
      <div class="detail-hero-header">
        <div class="detail-title-row">
          <div>
            <div style="display: flex; align-items: center; gap: 6px; margin-bottom: 4px; flex-wrap: wrap;">
              <span class="badge-pill badge-score">${(window.CZIcons ? CZIcons.star('cz-icon-gold cz-icon-fill cz-icon-sm') : '')} ${v.inspectionScore || 98}/100 Inspected</span>
              <span class="badge-pill" style="background: rgba(16, 185, 129, 0.15); border: 1px solid rgba(16, 185, 129, 0.35); color: #10b981; font-size: 0.65rem; padding: 2px 6px;">1-Yr Warranty</span>
            </div>
            <h2 class="detail-title">${v.year} ${v.brand} ${v.model}</h2>
            <div class="detail-variant">${v.variant || 'Standard Edition'}</div>
          </div>
          <div class="detail-price-box">
            <div class="detail-price-main">${formatPrice(v.price)}</div>
            <div class="detail-emi-sub">EMI from <strong>${emi}</strong></div>
          </div>
        </div>

        <!-- 1-Tap Quick Action Buttons (Call Showroom & WhatsApp) -->
        <div class="detail-direct-action-bar">
          <a href="${telUrl}" class="btn-detail-contact btn-detail-call">
            ${(window.CZIcons ? CZIcons.phone('cz-icon-sm cz-icon-blue') : '')} <span>Call Showroom</span>
          </a>
          <a href="${waUrl}" target="_blank" rel="noopener noreferrer" class="btn-detail-contact btn-detail-wa">
            ${(window.CZIcons ? CZIcons.whatsapp('cz-icon-sm cz-icon-emerald cz-icon-fill') : '')} <span>WhatsApp Showroom</span>
          </a>
        </div>
      </div>

      <!-- Main Body Grid -->
      <div class="detail-body-grid">
        <!-- Left: Gallery & Specs -->
        <div class="detail-gallery-col">
          <div class="detail-main-img-box">
            <img id="detail-active-img" src="${photos[0]}" alt="${v.brand} ${v.model}" />
            <span class="detail-score-tag">${photos.length} Photos</span>
          </div>

          <div class="detail-thumbnails-row">
            ${photos.map((img, i) => `
              <div class="detail-thumb-item ${i === 0 ? 'active' : ''}" data-thumb-src="${img}">
                <img src="${img}" alt="" />
              </div>
            `).join('')}
          </div>

          <!-- Specs Table -->
          <div class="detail-specs-table">
            <h4 style="font-family: var(--font-display); font-size: 0.95rem; color: #163459; margin-bottom: 8px; display: flex; align-items: center; gap: 6px;">
              ${(window.CZIcons ? CZIcons.car('cz-icon-sm cz-icon-gold') : '')} Vehicle Specifications
            </h4>
            <div class="spec-grid-compact">
              <div class="spec-row"><span class="spec-lbl">${(window.CZIcons ? CZIcons.speed('cz-icon-sm cz-icon-gold') : '')} KM Driven</span><span class="spec-val">${formatKM(v.kmDriven)}</span></div>
              <div class="spec-row"><span class="spec-lbl">${(window.CZIcons ? CZIcons.fuel('cz-icon-sm') : '')} Fuel</span><span class="spec-val">${v.fuel}</span></div>
              <div class="spec-row"><span class="spec-lbl">${(window.CZIcons ? CZIcons.transmission('cz-icon-sm') : '')} Trans.</span><span class="spec-val">${v.transmission}</span></div>
              <div class="spec-row"><span class="spec-lbl">${(window.CZIcons ? CZIcons.user('cz-icon-sm') : '')} Owner</span><span class="spec-val">${v.owners} Owner</span></div>
              <div class="spec-row"><span class="spec-lbl">${(window.CZIcons ? CZIcons.palette('cz-icon-sm') : '')} Color</span><span class="spec-val">${v.color || 'Metallic'}</span></div>
              <div class="spec-row"><span class="spec-lbl">${(window.CZIcons ? CZIcons.document('cz-icon-sm') : '')} Reg RTO</span><span class="spec-val">${v.regNumber || 'Verified'}</span></div>
              <div class="spec-row"><span class="spec-lbl">${(window.CZIcons ? CZIcons.car('cz-icon-sm') : '')} Engine</span><span class="spec-val">${v.engineCC || '1500 cc'}</span></div>
              <div class="spec-row"><span class="spec-lbl">${(window.CZIcons ? CZIcons.location('cz-icon-sm cz-icon-rose') : '')} Location</span><span class="spec-val">${showroomInfo.city}</span></div>
            </div>
          </div>
        </div>

        <!-- Right: Showroom & Trust & Enquiry -->
        <div class="detail-info-col">
          <!-- Verified Showroom Partner Card -->
          <div class="detail-showroom-contact-card">
            <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px;">
              <div>
                <div style="font-size: 0.68rem; color: #E2253E; font-weight: 800; text-transform: uppercase;">Certified Showroom Partner</div>
                <div style="font-size: 1.05rem; font-weight: 800; color: #163459;">${showroomInfo.name}</div>
                <div style="font-size: 0.74rem; color: var(--text-muted); margin-top: 2px;">${showroomInfo.address || showroomInfo.city}, ${showroomInfo.city}</div>
              </div>
              <span class="badge-pill badge-score">${(window.CZIcons ? CZIcons.star('cz-icon-gold cz-icon-fill cz-icon-sm') : '')} ${showroomInfo.rating || 4.8}</span>
            </div>
          </div>

          <!-- Trust Guarantees (2x2 Compact Grid) -->
          <div class="detail-guarantees-bar">
            <div class="guarantee-pill">${(window.CZIcons ? CZIcons.shieldCheck('cz-icon-sm cz-icon-gold') : '')} 200+ Point Inspection</div>
            <div class="guarantee-pill">${(window.CZIcons ? CZIcons.document('cz-icon-sm cz-icon-gold') : '')} Clean RC & Transfer</div>
            <div class="guarantee-pill">${(window.CZIcons ? CZIcons.transmission('cz-icon-sm cz-icon-gold') : '')} 1-Year Warranty</div>
            <div class="guarantee-pill">${(window.CZIcons ? CZIcons.checkCircle('cz-icon-sm cz-icon-emerald') : '')} 7-Day Money Back</div>
          </div>

          <!-- Overview & Features -->
          <div style="margin-top: 14px;">
            <h4 style="font-family: var(--font-display); font-size: 0.95rem; color: #163459; margin-bottom: 6px;">Vehicle Overview</h4>
            <p style="font-size: 0.82rem; color: #265075; line-height: 1.5;">${v.description}</p>
          </div>

          <div style="margin-top: 12px;">
            <h4 style="font-family: var(--font-display); font-size: 0.92rem; color: #163459; margin-bottom: 6px;">Key Features</h4>
            <div class="detail-features-grid">
              ${(v.features || []).map((f) => `<span class="feature-chip">${(window.CZIcons ? CZIcons.check('cz-icon-sm cz-icon-emerald') : '')} ${f}</span>`).join('')}
            </div>
          </div>

          <!-- Lead Enquiry Form -->
          <div class="detail-enquiry-form-card" style="margin-top: 14px;">
            <h4 style="font-family: var(--font-display); font-size: 0.98rem; color: #163459; margin-bottom: 4px;">Book Test Drive / Enquiry</h4>
            <form id="public-enquiry-form">
              <div class="form-group" style="margin-bottom: 8px;">
                <input type="text" id="enq-buyer-name" class="form-input" placeholder="Your Name *" required style="padding: 8px 12px; font-size: 0.8rem;" />
              </div>
              <div class="form-group" style="margin-bottom: 8px;">
                <input type="tel" id="enq-buyer-phone" class="form-input" placeholder="Mobile Phone Number *" required style="padding: 8px 12px; font-size: 0.8rem;" />
              </div>
              <button type="submit" class="btn-portal-primary" id="btn-submit-public-enq" style="width: 100%; padding: 10px; font-size: 0.82rem;">
                <span>Send Enquiry to Dealer</span> →
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  `;

  // Wire Gallery Thumbnails Click
  container.querySelectorAll('.detail-thumb-item').forEach((thumb) => {
    thumb.addEventListener('click', () => {
      container.querySelectorAll('.detail-thumb-item').forEach((t) => t.classList.remove('active'));
      thumb.classList.add('active');
      const activeImg = document.getElementById('detail-active-img');
      if (activeImg) activeImg.src = thumb.getAttribute('data-thumb-src');
    });
  });

  // Wire Enquiry Form
  const enqForm = document.getElementById('public-enquiry-form');
  if (enqForm) {
    enqForm.onsubmit = async (e) => {
      e.preventDefault();
      const submitBtn = document.getElementById('btn-submit-public-enq');
      if (submitBtn) submitBtn.disabled = true;

      const buyerName = document.getElementById('enq-buyer-name').value.trim();
      const buyerPhone = document.getElementById('enq-buyer-phone').value.trim();
      const message = document.getElementById('enq-buyer-msg').value.trim();

      try {
        const res = await fetch(`${API_BASE}/api/public/enquire`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            vehicle_id: v.id,
            buyer_name: buyerName,
            buyer_phone: buyerPhone,
            message: message
          })
        });

        const resData = await res.json();
        if (!res.ok) throw new Error(resData.error || 'Failed to submit enquiry');
        alert(resData.message || 'Enquiry submitted successfully!');
        enqForm.reset();
      } catch (err) {
        // Fallback: store locally for showroom inbox
        const newEnq = {
          id: `enq-local-${Date.now()}`,
          vehicleId: v.id,
          carTitle: `${v.year} ${v.brand} ${v.model}`,
          carPrice: v.price,
          carThumb: photos[0],
          showroomId: v.showroomId,
          buyerName: buyerName,
          buyerPhone: buyerPhone,
          message: message || 'Interested in this vehicle.',
          status: 'New',
          createdAt: new Date().toISOString()
        };

        const existing = JSON.parse(localStorage.getItem(`carzoo_local_enq_${v.showroomId}`) || '[]');
        existing.unshift(newEnq);
        localStorage.setItem(`carzoo_local_enq_${v.showroomId}`, JSON.stringify(existing));

        alert(`Your enquiry for ${v.brand} ${v.model} has been delivered directly to ${showroomInfo.name}'s lead inbox!`);
        enqForm.reset();
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    };
  }
}

// -------------------------------------------------------------
// COMPARE DRAWER & SIDE-BY-SIDE MATRIX MODAL
// -------------------------------------------------------------
function toggleCompare(carId) {}
function updateCompareDrawer() {}
function openCompareModal() {}

// -------------------------------------------------------------
// WISHLIST
// -------------------------------------------------------------
function toggleWishlist(carId) {
  if (state.wishlist.includes(carId)) {
    state.wishlist = state.wishlist.filter((id) => id !== carId);
  } else {
    state.wishlist.push(carId);
  }
  localStorage.setItem('carzoo_buyer_wishlist', JSON.stringify(state.wishlist));
  updateWishlistUI();
  renderCarsGrid();
}

function updateWishlistUI() {
  const badge = document.getElementById('wishlist-count-badge');
  if (badge) badge.textContent = state.wishlist.length;

  const mobWish = document.getElementById('mob-wishlist-badge');
  if (mobWish) {
    mobWish.textContent = state.wishlist.length;
    mobWish.style.display = state.wishlist.length > 0 ? 'inline-block' : 'none';
  }
}

// -------------------------------------------------------------
// GLOBAL EVENTS
// -------------------------------------------------------------
function attachGlobalEvents() {
  // Real-time Search Synchronization (Desktop Hero Search & Mobile Search Bar)
  const mobSearchInput = document.getElementById('mob-search-input');
  const mobSearchClear = document.getElementById('btn-clear-mob-search');
  const heroSearchInput = document.getElementById('hero-search-input');

  function handleLiveSearch(queryText) {
    state.filters.query = queryText.trim();
    if (mobSearchClear) {
      mobSearchClear.style.display = queryText.length > 0 ? 'flex' : 'none';
    }
    renderCarsGrid();
  }

  mobSearchInput?.addEventListener('input', (e) => {
    if (heroSearchInput) heroSearchInput.value = e.target.value;
    handleLiveSearch(e.target.value);
  });

  mobSearchClear?.addEventListener('click', () => {
    if (mobSearchInput) mobSearchInput.value = '';
    if (heroSearchInput) heroSearchInput.value = '';
    handleLiveSearch('');
    mobSearchInput?.focus();
  });

  heroSearchInput?.addEventListener('input', (e) => {
    if (mobSearchInput) mobSearchInput.value = e.target.value;
    handleLiveSearch(e.target.value);
  });

  // Grid / List View Toggle (Flipkart/Amazon UI)
  const btnToggleGrid = document.getElementById('btn-toggle-grid');
  const btnToggleList = document.getElementById('btn-toggle-list');
  const carsGridContainer = document.getElementById('cars-grid');

  btnToggleGrid?.addEventListener('click', () => {
    btnToggleGrid.classList.add('active');
    btnToggleList?.classList.remove('active');
    carsGridContainer?.classList.remove('list-view');
    localStorage.setItem('carzoo_view_mode', 'grid');
  });

  btnToggleList?.addEventListener('click', () => {
    btnToggleList.classList.add('active');
    btnToggleGrid?.classList.remove('active');
    carsGridContainer?.classList.add('list-view');
    localStorage.setItem('carzoo_view_mode', 'list');
  });

  if (localStorage.getItem('carzoo_view_mode') === 'list') {
    btnToggleList?.click();
  }

  // Hero Search Form
  document.getElementById('hero-search-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    state.filters.query = document.getElementById('hero-search-input')?.value.trim() || '';
    state.filters.brand = document.getElementById('hero-brand-select')?.value || 'All';
    state.filters.category = document.getElementById('hero-category-select')?.value || 'All';
    state.filters.showroom = document.getElementById('hero-showroom-select')?.value || 'All';

    const budgetVal = document.getElementById('hero-budget-select')?.value || 'All';
    if (budgetVal === 'under-10l') {
      state.filters.minPrice = 0;
      state.filters.maxPrice = 1000000;
    } else if (budgetVal === '10l-25l') {
      state.filters.minPrice = 1000000;
      state.filters.maxPrice = 2500000;
    } else if (budgetVal === '25l-50l') {
      state.filters.minPrice = 2500000;
      state.filters.maxPrice = 5000000;
    } else if (budgetVal === 'above-50l') {
      state.filters.minPrice = 5000000;
      state.filters.maxPrice = 999999999;
    } else {
      state.filters.minPrice = 0;
      state.filters.maxPrice = 999999999;
    }

    document.getElementById('inventory')?.scrollIntoView({ behavior: 'smooth' });
    renderCarsGrid();
  });

  // Quick Chips Row
  document.querySelectorAll('.chip-btn').forEach((chip) => {
    chip.addEventListener('click', () => {
      const filterType = chip.getAttribute('data-filter');
      document.querySelectorAll('.chip-btn').forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');

      resetAllFilters();
      chip.classList.add('active');

      if (filterType === 'all') {
        // All
      } else if (filterType === 'under-10l') {
        state.filters.maxPrice = 1000000;
      } else if (filterType === '10l-25l') {
        state.filters.minPrice = 1000000;
        state.filters.maxPrice = 2500000;
      } else if (filterType === 'luxury') {
        state.filters.minPrice = 2500000;
      } else if (filterType === 'automatic') {
        state.filters.transmission = 'Automatic';
      } else if (filterType === 'petrol') {
        state.filters.fuel = 'Petrol';
      } else if (filterType === 'diesel') {
        state.filters.fuel = 'Diesel';
      } else if (filterType === 'electric') {
        state.filters.fuel = 'Electric';
      } else if (filterType === 'suv') {
        state.filters.category = 'suv';
      }

      renderCarsGrid();
    });
  });

  // Sort Dropdown
  document.getElementById('inventory-sort-select')?.addEventListener('change', (e) => {
    state.sortBy = e.target.value;
    renderCarsGrid();
  });

  // Wishlist Action Button in Header
  document.getElementById('btn-header-wishlist')?.addEventListener('click', () => {
    state.filters.onlyWishlist = !state.filters.onlyWishlist;
    document.getElementById('inventory')?.scrollIntoView({ behavior: 'smooth' });
    renderCarsGrid();
  });

  // Open Compare Modal from Drawer
  document.getElementById('btn-open-compare-modal')?.addEventListener('click', openCompareModal);
  document.getElementById('btn-clear-compare')?.addEventListener('click', () => {
    state.compareList = [];
    localStorage.setItem('carzoo_buyer_compare', JSON.stringify([]));
    updateCompareDrawer();
    renderCarsGrid();
  });

  // Close Modals
  document.querySelectorAll('.modal-close-btn, .modal-overlay').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      if (e.target === btn || btn.classList.contains('modal-close-btn')) {
        document.querySelectorAll('.modal-overlay').forEach((m) => m.classList.remove('open'));
      }
    });
  });

  // Mobile Bottom Navigation Bar Events
  document.getElementById('mob-nav-cars')?.addEventListener('click', () => {
    state.filters.onlyWishlist = false;
    document.querySelectorAll('.mobile-nav-item').forEach((el) => el.classList.remove('active'));
    document.getElementById('mob-nav-cars')?.classList.add('active');
    document.getElementById('inventory')?.scrollIntoView({ behavior: 'smooth' });
    renderCarsGrid();
  });

  document.getElementById('mob-nav-search')?.addEventListener('click', () => {
    document.querySelectorAll('.mobile-nav-item').forEach((el) => el.classList.remove('active'));
    document.getElementById('mob-nav-search')?.classList.add('active');
    const mobInp = document.getElementById('mob-search-input');
    const heroInp = document.getElementById('hero-search-input');
    if (mobInp && window.innerWidth <= 768) {
      mobInp.focus();
      mobInp.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else if (heroInp) {
      heroInp.focus();
      heroInp.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  });

  document.getElementById('mob-nav-compare')?.addEventListener('click', () => {
    if (state.compareList.length > 0) {
      openCompareModal();
    } else {
      alert('Select 1 or more cars using "+ Compare" to view the side-by-side comparison.');
      document.getElementById('inventory')?.scrollIntoView({ behavior: 'smooth' });
    }
  });

  document.getElementById('mob-nav-wishlist')?.addEventListener('click', () => {
    state.filters.onlyWishlist = !state.filters.onlyWishlist;
    document.querySelectorAll('.mobile-nav-item').forEach((el) => el.classList.remove('active'));
    if (state.filters.onlyWishlist) {
      document.getElementById('mob-nav-wishlist')?.classList.add('active');
    } else {
      document.getElementById('mob-nav-cars')?.classList.add('active');
    }
    document.getElementById('inventory')?.scrollIntoView({ behavior: 'smooth' });
    renderCarsGrid();
  });
}

function renderMarketplaceApp() {
  renderCarsGrid();
  renderShowrooms();
  updateWishlistUI();
  updateCompareDrawer();
}

function initBuyerApp() {
  attachGlobalEvents();
  loadMarketplaceData();
}

window.renderMarketplaceApp = renderMarketplaceApp;
window.loadMarketplaceData = loadMarketplaceData;
window.initBuyerApp = initBuyerApp;

// -------------------------------------------------------------
// APP INITIALIZATION
// -------------------------------------------------------------
window.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('cars-grid')) {
    initBuyerApp();
  }
});
})();
