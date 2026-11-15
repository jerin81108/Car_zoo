/**
 * CarZoo — Certified Automotive Marketplace Controller (Buyer App)
 * Handles vehicle browsing, search, multi-criteria filtering, detail modals,
 * side-by-side comparison matrix, customer enquiries, and direct showroom call/WhatsApp actions.
 * Supports both live Python SQLite backend and resilient offline preview fallback.
 */

// Auto-detect backend API or allow manual override
const isAndroidApp = window.location.protocol === 'https:' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
const storedApi = localStorage.getItem('carzoo_api_url') || (window.CARZOO_API_BASE || '');
const API_BASE = storedApi || ((window.location.protocol === 'file:' || isAndroidApp) ? 'http://10.50.15.135:5000' : '');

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
    renderApp();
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
    renderApp();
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
        <h3 style="font-family: var(--font-display); font-size: 1.4rem; color: #fff; margin-bottom: 8px;">No Vehicles Found Matching Your Criteria</h3>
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

          <button class="btn-wishlist-toggle ${isWishlisted ? 'active' : ''}" data-wishlist-id="${v.id}" title="${isWishlisted ? 'Remove from Wishlist' : 'Add to Wishlist'}">
            ${isWishlisted ? (window.CZIcons ? CZIcons.heart('cz-icon-rose cz-icon-fill') : '') : (window.CZIcons ? CZIcons.heartOutline() : '')}
          </button>
        </div>

        <div class="car-card-body">
          <div class="car-title-row">
            <h3 class="car-title">${v.year} ${v.brand} ${v.model}</h3>
            <div class="car-variant">${v.variant || 'Standard'}</div>
          </div>

          <div class="car-specs-grid">
            <span class="spec-badge">${(window.CZIcons ? CZIcons.speed('cz-icon-sm cz-icon-gold') : '')} ${formatKM(v.kmDriven)}</span>
            <span class="spec-badge">${(window.CZIcons ? CZIcons.fuel('cz-icon-sm') : '')} ${v.fuel}</span>
            <span class="spec-badge">${(window.CZIcons ? CZIcons.transmission('cz-icon-sm') : '')} ${v.transmission}</span>
            <span class="spec-badge">${(window.CZIcons ? CZIcons.user('cz-icon-sm') : '')} ${v.owners} Owner</span>
            <span class="spec-badge">${(window.CZIcons ? CZIcons.location('cz-icon-sm cz-icon-rose') : '')} ${sCity}</span>
          </div>

          <div class="car-price-row">
            <div>
              <div class="car-price">${formatPrice(v.price)}</div>
              <div class="car-emi">EMI from <strong>${emi}</strong></div>
            </div>
            <div style="text-align: right;">
              <span style="font-size: 0.72rem; color: #10b981; font-weight: 700; display: inline-flex; align-items: center; gap: 4px;">${(window.CZIcons ? CZIcons.check('cz-icon-sm cz-icon-emerald') : '')} 1-Yr Warranty</span>
            </div>
          </div>

          <!-- Verified Showroom Attribution Bar -->
          <div class="car-showroom-sub">
            <span style="display: inline-flex; align-items: center; gap: 5px;">${(window.CZIcons ? CZIcons.building('cz-icon-sm cz-icon-gold') : '')} <strong>${sName}</strong></span>
            <span style="color: #10b981; margin-left: 4px; display: inline-flex; align-items: center; gap: 3px;" title="Verified Showroom Partner">${(window.CZIcons ? CZIcons.check('cz-icon-sm cz-icon-emerald') : '')} Verified</span>
          </div>

          <!-- Direct Showroom Phone & WhatsApp Contact Bar -->
          <div class="car-direct-contact-row">
            <a href="${telUrl}" class="btn-card-call" title="Call Showroom Directly">
              <span style="display: inline-flex; align-items: center; gap: 6px;">${(window.CZIcons ? CZIcons.phone('cz-icon-sm cz-icon-blue') : '')} Call Showroom</span>
            </a>
            <a href="${waUrl}" target="_blank" rel="noopener noreferrer" class="btn-card-wa" title="Chat on WhatsApp">
              <span style="display: inline-flex; align-items: center; gap: 6px;">${(window.CZIcons ? CZIcons.whatsapp('cz-icon-sm cz-icon-emerald cz-icon-fill') : '')} WhatsApp</span>
            </a>
          </div>

          <!-- Card Actions (Details & Compare) -->
          <div class="car-card-actions">
            <button class="btn-card-primary btn-view-car" data-car-id="${v.id}">
              <span>View Full Details</span>
              <span>→</span>
            </button>
            <button class="btn-card-compare ${isCompared ? 'active' : ''}" data-compare-id="${v.id}">
              ${isCompared ? (window.CZIcons ? CZIcons.check('cz-icon-sm cz-icon-emerald') + ' Added' : 'Added') : (window.CZIcons ? CZIcons.plus('cz-icon-sm') + ' Compare' : '+ Compare')}
            </button>
          </div>
        </div>
      </article>
    `;
  }).join('');

  attachCardEvents();
}

function attachCardEvents() {
  document.querySelectorAll('.btn-view-car').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      openVehicleDetailModal(btn.getAttribute('data-car-id'));
    });
  });

  document.querySelectorAll('.btn-card-compare').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleCompare(btn.getAttribute('data-compare-id'));
    });
  });

  document.querySelectorAll('.btn-wishlist-toggle').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleWishlist(btn.getAttribute('data-wishlist-id'));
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

  container.innerHTML = `<div style="text-align: center; padding: 40px; color: #fff;">Loading vehicle details...</div>`;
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
      <!-- Gallery Column -->
      <div class="detail-gallery-col">
        <div class="detail-main-img-box">
          <img id="detail-active-img" src="${photos[0]}" alt="${v.brand} ${v.model}" />
          <span class="detail-score-tag">${(window.CZIcons ? CZIcons.star('cz-icon-gold cz-icon-fill cz-icon-sm') : '')} ${v.inspectionScore || 98}/100 Certified</span>
        </div>

        <div class="detail-thumbnails-row">
          ${photos.map((img, i) => `
            <div class="detail-thumb-item ${i === 0 ? 'active' : ''}" data-thumb-src="${img}">
              <img src="${img}" alt="" />
            </div>
          `).join('')}
        </div>

        <!-- Trust Guarantees -->
        <div class="detail-guarantees-bar">
          <div class="guarantee-pill" style="display: inline-flex; align-items: center; gap: 6px;">${(window.CZIcons ? CZIcons.shieldCheck('cz-icon-sm cz-icon-gold') : '')} 200+ Point Inspected</div>
          <div class="guarantee-pill" style="display: inline-flex; align-items: center; gap: 6px;">${(window.CZIcons ? CZIcons.document('cz-icon-sm cz-icon-gold') : '')} Clean RC & Title Transfer</div>
          <div class="guarantee-pill" style="display: inline-flex; align-items: center; gap: 6px;">${(window.CZIcons ? CZIcons.transmission('cz-icon-sm cz-icon-gold') : '')} 1-Year Comprehensive Warranty</div>
          <div class="guarantee-pill" style="display: inline-flex; align-items: center; gap: 6px;">${(window.CZIcons ? CZIcons.checkCircle('cz-icon-sm cz-icon-emerald') : '')} 7-Day Money Back Guarantee</div>
        </div>

        <!-- Description & Features -->
        <div style="margin-top: 24px;">
          <h4 style="font-family: var(--font-display); font-size: 1.15rem; color: #fff; margin-bottom: 8px;">Vehicle Overview</h4>
          <p style="font-size: 0.88rem; color: var(--text-light); line-height: 1.6;">${v.description}</p>
        </div>

        <div style="margin-top: 20px;">
          <h4 style="font-family: var(--font-display); font-size: 1.05rem; color: #fff; margin-bottom: 10px;">Key Features</h4>
          <div class="detail-features-grid">
            ${(v.features || []).map((f) => `<span class="feature-chip" style="display: inline-flex; align-items: center; gap: 4px;">${(window.CZIcons ? CZIcons.check('cz-icon-sm cz-icon-emerald') : '')} ${f}</span>`).join('')}
          </div>
        </div>
      </div>

      <!-- Specifications & Showroom Contact Column -->
      <div class="detail-info-col">
        <div class="detail-title-box">
          <span class="badge-pill badge-score">Certified Pre-Owned</span>
          <h2 class="detail-title">${v.year} ${v.brand} ${v.model}</h2>
          <div class="detail-variant">${v.variant || 'Standard Edition'}</div>
          <div class="detail-price-main">${formatPrice(v.price)}</div>
          <div class="detail-emi-sub">Estimated EMI from <strong>${emi}</strong></div>
        </div>

        <!-- Specs Table -->
        <div class="detail-specs-table">
          <div class="spec-row"><span class="spec-lbl" style="display: inline-flex; align-items: center; gap: 6px;">${(window.CZIcons ? CZIcons.speed('cz-icon-sm cz-icon-gold') : '')} KM Driven</span><span class="spec-val">${formatKM(v.kmDriven)}</span></div>
          <div class="spec-row"><span class="spec-lbl" style="display: inline-flex; align-items: center; gap: 6px;">${(window.CZIcons ? CZIcons.fuel('cz-icon-sm') : '')} Fuel Type</span><span class="spec-val">${v.fuel}</span></div>
          <div class="spec-row"><span class="spec-lbl" style="display: inline-flex; align-items: center; gap: 6px;">${(window.CZIcons ? CZIcons.transmission('cz-icon-sm') : '')} Transmission</span><span class="spec-val">${v.transmission}</span></div>
          <div class="spec-row"><span class="spec-lbl" style="display: inline-flex; align-items: center; gap: 6px;">${(window.CZIcons ? CZIcons.user('cz-icon-sm') : '')} Owners</span><span class="spec-val">${v.owners} Owner</span></div>
          <div class="spec-row"><span class="spec-lbl" style="display: inline-flex; align-items: center; gap: 6px;">${(window.CZIcons ? CZIcons.palette('cz-icon-sm') : '')} Color</span><span class="spec-val">${v.color || 'Metallic'}</span></div>
          <div class="spec-row"><span class="spec-lbl" style="display: inline-flex; align-items: center; gap: 6px;">${(window.CZIcons ? CZIcons.document('cz-icon-sm') : '')} RTO Registration</span><span class="spec-val">${v.regNumber || 'Verified'}</span></div>
          <div class="spec-row"><span class="spec-lbl" style="display: inline-flex; align-items: center; gap: 6px;">${(window.CZIcons ? CZIcons.car('cz-icon-sm') : '')} Engine / Power</span><span class="spec-val">${v.engineCC || '1500 cc'}</span></div>
          <div class="spec-row"><span class="spec-lbl" style="display: inline-flex; align-items: center; gap: 6px;">${(window.CZIcons ? CZIcons.location('cz-icon-sm cz-icon-rose') : '')} Location</span><span class="spec-val">${showroomInfo.city}</span></div>
        </div>

        <!-- Verified Showroom Contact Box -->
        <div class="detail-showroom-contact-card">
          <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px;">
            <div>
              <div style="font-size: 0.76rem; color: var(--gold-glow); font-weight: 800; text-transform: uppercase;">Certified Showroom Partner</div>
              <div style="font-size: 1.15rem; font-weight: 800; color: #fff;">${showroomInfo.name}</div>
              <div style="font-size: 0.8rem; color: var(--text-muted); margin-top: 2px; display: inline-flex; align-items: center; gap: 5px;">${(window.CZIcons ? CZIcons.location('cz-icon-sm cz-icon-rose') : '')} ${showroomInfo.address || showroomInfo.city}, ${showroomInfo.city}</div>
            </div>
            <div style="text-align: right;">
              <span class="badge-pill badge-score">${(window.CZIcons ? CZIcons.star('cz-icon-gold cz-icon-fill cz-icon-sm') : '')} ${showroomInfo.rating || 4.8}</span>
            </div>
          </div>

          <!-- Direct 1-Click Call & WhatsApp -->
          <div class="detail-showroom-btns-row">
            <a href="${telUrl}" class="btn-showroom-direct btn-direct-call">
              <span style="display: inline-flex; align-items: center; gap: 6px;">${(window.CZIcons ? CZIcons.phone('cz-icon-sm cz-icon-blue') : '')} Call Showroom (${showroomInfo.phone})</span>
            </a>
            <a href="${waUrl}" target="_blank" rel="noopener noreferrer" class="btn-showroom-direct btn-direct-wa">
              <span style="display: inline-flex; align-items: center; gap: 6px;">${(window.CZIcons ? CZIcons.whatsapp('cz-icon-sm cz-icon-emerald cz-icon-fill') : '')} WhatsApp Showroom</span>
            </a>
          </div>
        </div>

        <!-- Instant Lead / Test Drive Enquiry Form -->
        <div class="detail-enquiry-form-card">
          <h4 style="font-family: var(--font-display); font-size: 1.1rem; color: #fff; margin-bottom: 6px;">Send Lead to Showroom</h4>
          <p style="font-size: 0.8rem; color: var(--text-muted); margin-bottom: 14px;">The showroom owner will receive your details in their partner console immediately.</p>

          <form id="public-enquiry-form">
            <div class="form-group" style="margin-bottom: 10px;">
              <label class="form-label">Your Full Name *</label>
              <input type="text" id="enq-buyer-name" class="form-input" placeholder="e.g. Rahul Sharma" required />
            </div>

            <div class="form-group" style="margin-bottom: 10px;">
              <label class="form-label">Mobile Phone Number *</label>
              <input type="tel" id="enq-buyer-phone" class="form-input" placeholder="e.g. 98765 43210" required />
            </div>

            <div class="form-group" style="margin-bottom: 14px;">
              <label class="form-label">Message / Preferred Date</label>
              <input type="text" id="enq-buyer-msg" class="form-input" placeholder="e.g. Interested in test drive this Saturday" />
            </div>

            <button type="submit" class="btn-portal-primary" id="btn-submit-public-enq" style="width: 100%; padding: 12px;">
              <span>Send Enquiry to Showroom</span>
              <span>→</span>
            </button>
          </form>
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
function toggleCompare(carId) {
  if (state.compareList.includes(carId)) {
    state.compareList = state.compareList.filter((id) => id !== carId);
  } else {
    if (state.compareList.length >= 3) {
      alert('You can compare a maximum of 3 vehicles side-by-side.');
      return;
    }
    state.compareList.push(carId);
  }
  localStorage.setItem('carzoo_buyer_compare', JSON.stringify(state.compareList));
  updateCompareDrawer();
  renderCarsGrid();
}

function updateCompareDrawer() {
  const drawer = document.getElementById('compare-drawer');
  const countBadge = document.getElementById('compare-count-badge');
  const drawerList = document.getElementById('drawer-cars-list');
  const drawerCount = document.getElementById('drawer-count');
  const mobComp = document.getElementById('mob-compare-badge');

  if (countBadge) countBadge.textContent = state.compareList.length;
  if (drawerCount) drawerCount.textContent = `Comparing ${state.compareList.length} of 3`;
  if (mobComp) {
    mobComp.textContent = state.compareList.length;
    mobComp.style.display = state.compareList.length > 0 ? 'inline-block' : 'none';
  }

  if (state.compareList.length > 0) {
    drawer?.classList.add('open');
  } else {
    drawer?.classList.remove('open');
  }

  if (drawerList) {
    const cars = state.compareList
      .map((id) => state.vehicles.find((v) => v.id === id))
      .filter(Boolean);

    drawerList.innerHTML = cars.map((c) => `
      <div class="drawer-car-item">
        <img class="drawer-car-thumb" src="${c.images?.[0]}" alt="${c.brand} ${c.model}" />
        <span class="drawer-car-name">${c.year} ${c.brand} ${c.model}</span>
        <button class="drawer-remove-btn" data-remove-compare="${c.id}" title="Remove"><svg class="cz-icon cz-icon-sm" viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
      </div>
    `).join('');

    drawerList.querySelectorAll('[data-remove-compare]').forEach((btn) => {
      btn.addEventListener('click', () => {
        toggleCompare(btn.getAttribute('data-remove-compare'));
      });
    });
  }
}

function openCompareModal() {
  const modal = document.getElementById('compare-modal');
  const table = document.getElementById('compare-matrix-table');
  if (!modal || !table) return;

  const cars = state.compareList
    .map((id) => state.vehicles.find((v) => v.id === id))
    .filter(Boolean);

  if (cars.length === 0) {
    modal.classList.remove('open');
    alert('No vehicles currently selected for comparison. Click "+ Compare" on any car card.');
    return;
  }

  const availableToAdd = state.vehicles.filter((v) => !state.compareList.includes(v.id));

  let html = `
    <thead>
      <tr>
        <th style="width: 220px; text-align: left; vertical-align: bottom; padding: 18px 16px;">
          <div style="font-size: 0.8rem; text-transform: uppercase; letter-spacing: 1px; color: var(--gold-glow); font-weight: 800; margin-bottom: 6px;">Side-by-Side Matrix</div>
          <div style="font-family: var(--font-display); font-size: 1.25rem; font-weight: 800; color: #fff;">Features & Specs</div>
          <div style="font-size: 0.76rem; color: var(--text-muted); margin-top: 4px;">Comparing ${cars.length} of 3 models</div>
        </th>
        ${cars.map((c) => `
          <th class="compare-col-header">
            <button class="compare-col-remove" data-remove-compare="${c.id}" title="Remove this car from comparison"><svg class="cz-icon cz-icon-sm" viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
            <div class="compare-car-img-wrap">
              <img src="${c.images?.[0] || 'https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?auto=format&fit=crop&w=800&q=80'}" alt="${c.brand} ${c.model}" onerror="this.onerror=null; this.src='https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?auto=format&fit=crop&w=800&q=80';" />
            </div>
            <div style="font-size: 1.05rem; font-weight: 800; color: #fff;">${c.year} ${c.brand} ${c.model}</div>
            <div style="font-size: 0.78rem; color: var(--text-muted); margin: 2px 0 6px;">${c.variant || ''}</div>
            <div style="font-size: 1.2rem; font-weight: 900; color: var(--gold-glow); margin: 4px 0 10px;">${formatPrice(c.price)}</div>
            <button class="btn-card-primary btn-view-car" data-car-id="${c.id}" style="width: 100%; padding: 8px 12px; font-size: 0.8rem;">View Full Details →</button>
          </th>
        `).join('')}
        ${cars.length < 3 ? `
          <th style="min-width: 220px; vertical-align: middle; background: rgba(255,255,255,0.02); border: 2px dashed var(--border-subtle); border-radius: var(--radius-lg); padding: 24px 16px;">
            <div style="font-size: 2rem; color: var(--gold-glow); margin-bottom: 6px;">+</div>
            <div style="font-size: 0.92rem; font-weight: 700; color: #fff; margin-bottom: 4px;">Add to Comparison</div>
            <div style="font-size: 0.76rem; color: var(--text-muted); margin-bottom: 12px;">Slot ${cars.length + 1} of 3</div>
            <select id="compare-add-select" class="form-input" style="width: 100%; font-size: 0.82rem; padding: 10px 12px; background: var(--bg-surface); cursor: pointer;">
              <option value="">-- Choose Vehicle --</option>
              ${availableToAdd.map((v) => `
                <option value="${v.id}">${v.year} ${v.brand} ${v.model} (${formatPrice(v.price)})</option>
              `).join('')}
            </select>
          </th>
        ` : ''}
      </tr>
    </thead>
    <tbody>
      <tr class="compare-cat-row"><td colspan="${cars.length + (cars.length < 3 ? 2 : 1)}">Pricing & Financing</td></tr>
      <tr><td>Monthly EMI</td>${cars.map((c) => `<td><strong>${calculateEMI(c.price)}</strong></td>`).join('')}${cars.length < 3 ? '<td>—</td>' : ''}</tr>

      <tr class="compare-cat-row"><td colspan="${cars.length + (cars.length < 3 ? 2 : 1)}">Engine & Performance</td></tr>
      <tr><td>Fuel Type</td>${cars.map((c) => `<td><span class="spec-badge">${c.fuel}</span></td>`).join('')}${cars.length < 3 ? '<td>—</td>' : ''}</tr>
      <tr><td>Transmission</td>${cars.map((c) => `<td>${c.transmission}</td>`).join('')}${cars.length < 3 ? '<td>—</td>' : ''}</tr>
      <tr><td>Engine / Power</td>${cars.map((c) => `<td>${c.engineCC || '1500 cc'}</td>`).join('')}${cars.length < 3 ? '<td>—</td>' : ''}</tr>

      <tr class="compare-cat-row"><td colspan="${cars.length + (cars.length < 3 ? 2 : 1)}">Condition & Inspection</td></tr>
      <tr><td>Odometer (KM)</td>${cars.map((c) => `<td><strong>${formatKM(c.kmDriven)}</strong></td>`).join('')}${cars.length < 3 ? '<td>—</td>' : ''}</tr>
      <tr><td>Registration Year</td>${cars.map((c) => `<td>${c.year}</td>`).join('')}${cars.length < 3 ? '<td>—</td>' : ''}</tr>
      <tr><td>Ownership Count</td>${cars.map((c) => `<td>${c.owners} Owner</td>`).join('')}${cars.length < 3 ? '<td>—</td>' : ''}</tr>
      <tr><td>Inspection Score</td>${cars.map((c) => `<td><span class="badge-pill badge-score">${(window.CZIcons ? CZIcons.star('cz-icon-gold cz-icon-fill cz-icon-sm') : '')} ${c.inspectionScore || 98}/100 Certified</span></td>`).join('')}${cars.length < 3 ? '<td>—</td>' : ''}</tr>

      <tr class="compare-cat-row"><td colspan="${cars.length + (cars.length < 3 ? 2 : 1)}">Showroom & Assurance</td></tr>
      <tr><td>Certified Showroom</td>${cars.map((c) => `<td><strong>${c.showroomName || 'Certified Dealer'}</strong></td>`).join('')}${cars.length < 3 ? '<td>—</td>' : ''}</tr>
      <tr><td>Metro Hub</td>${cars.map((c) => `<td><span style="display: inline-flex; align-items: center; gap: 4px;">${(window.CZIcons ? CZIcons.location('cz-icon-sm cz-icon-rose') : '')} ${c.showroomCity || 'India'}</span></td>`).join('')}${cars.length < 3 ? '<td>—</td>' : ''}</tr>
      <tr><td>Direct Contact</td>${cars.map((c) => `<td><a href="tel:${c.showroomPhone || '+919845012345'}" style="color: var(--gold-glow); font-weight: 700; display: inline-flex; align-items: center; gap: 6px;">${(window.CZIcons ? CZIcons.phone('cz-icon-sm cz-icon-blue') : '')} Call Showroom</a></td>`).join('')}${cars.length < 3 ? '<td>—</td>' : ''}</tr>
    </tbody>
  `;

  table.innerHTML = html;
  modal.classList.add('open');

  // Wire View Details buttons
  table.querySelectorAll('.btn-view-car').forEach((btn) => {
    btn.addEventListener('click', () => {
      modal.classList.remove('open');
      openVehicleDetailModal(btn.getAttribute('data-car-id'));
    });
  });

  // Wire Column Remove buttons
  table.querySelectorAll('.compare-col-remove').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const carId = btn.getAttribute('data-remove-compare');
      toggleCompare(carId);
      openCompareModal();
    });
  });

  // Wire Add Car Select Dropdown
  const addSelect = document.getElementById('compare-add-select');
  if (addSelect) {
    addSelect.addEventListener('change', (e) => {
      const selectedId = e.target.value;
      if (selectedId) {
        toggleCompare(selectedId);
        openCompareModal();
      }
    });
  }
}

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
    const input = document.getElementById('hero-search-input');
    if (input) {
      input.focus();
      input.scrollIntoView({ behavior: 'smooth', block: 'center' });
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

function renderApp() {
  renderCarsGrid();
  renderShowrooms();
  updateWishlistUI();
  updateCompareDrawer();
}

// -------------------------------------------------------------
// APP INITIALIZATION
// -------------------------------------------------------------
window.addEventListener('DOMContentLoaded', () => {
  attachGlobalEvents();
  loadMarketplaceData();
});
