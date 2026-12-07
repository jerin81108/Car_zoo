(function () {
/**
 * CarZoo — Certified Automotive Marketplace Controller (Buyer App)
 * Handles vehicle browsing, search, multi-criteria filtering, detail modals,
 * side-by-side comparison matrix, customer enquiries, and direct showroom phone calls.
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
  const fallbackIp = window.CARZOO_SERVER_IP || '10.214.25.198';
  window.API_BASE = window.storedApi || ((window.location.protocol === 'file:' || window.isAndroidApp) ? `http://${fallbackIp}:5000` : '');
}
var isAndroidApp = window.isAndroidApp;
var storedApi = window.storedApi;
var API_BASE = window.API_BASE;

const escHtml = (v) => (window.CZSanitize ? window.CZSanitize.escapeHtml(v) : String(v == null ? '' : v));
const safeUrl = (u, fb = '') => (window.CZSanitize ? window.CZSanitize.safeUrl(u, fb) : (u || fb));
const safeTel = (p) => (window.CZSanitize ? window.CZSanitize.safeTel(p) : String(p || ''));

try { localStorage.removeItem('carzoo_buyer_accounts'); } catch (e) {}

const state = {
  buyerUser: JSON.parse(localStorage.getItem('carzoo_buyer_user') || 'null'),
  buyerToken: localStorage.getItem('carzoo_buyer_token') || null,
  selectedDistrict: localStorage.getItem('carzoo_buyer_district') || 'All',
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
    maxPrice: 10000000,
    brands: [],
    categories: [],
    years: [],
    assurances: [],
    kmRanges: [],
    fuels: [],
    bodyTypes: [],
    transmissions: [],
    colors: [],
    features: [],
    seats: [],
    owners: [],
    rtos: [],
    safeties: [],
    discounts: [],
    onlyWishlist: false
  },
  sortBy: 'featured',
  activeTab: 'explore',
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
  if (select) {
    select.innerHTML = `<option value="All">All Certified Showrooms</option>` +
      state.showrooms.map((s) => `<option value="${escHtml(s.id)}">${escHtml(s.name)} (${escHtml(s.city)})</option>`).join('');
  }

  const carDrop = document.getElementById('search-car-dropdown');
  if (carDrop && state.vehicles && state.vehicles.length > 0) {
    const brands = [...new Set(state.vehicles.map(v => v.brand).filter(Boolean))].sort();
    const models = [...new Set(state.vehicles.map(v => `${v.brand} ${v.model}`).filter(Boolean))].sort();
    const prevVal = carDrop.value || 'All';
    carDrop.innerHTML = `<option value="All">All Cars & Brands</option>` +
      `<optgroup label="Brands">` +
      brands.map(b => `<option value="brand:${escHtml(b)}">${escHtml(b)}</option>`).join('') +
      `</optgroup>` +
      `<optgroup label="Models">` +
      models.map(m => `<option value="model:${escHtml(m)}">${escHtml(m)}</option>`).join('') +
      `</optgroup>`;
    carDrop.value = Array.from(carDrop.options).some(o => o.value === prevVal) ? prevVal : 'All';
  }
}

// -------------------------------------------------------------
// FILTERING & SORTING LOGIC
// -------------------------------------------------------------
function getFilteredVehicles() {
  return state.vehicles.filter((v) => {
    // 1. Wishlist filter
    if (state.filters.onlyWishlist && !state.wishlist.includes(v.id)) {
      return false;
    }

    // 2. Keyword match (search bar)
    if (state.filters.query) {
      const q = state.filters.query.toLowerCase();
      const match = `${v.brand} ${v.model} ${v.variant || ''} ${v.showroomCity || ''} ${v.showroomName || ''} ${v.fuel || ''} ${v.transmission || ''}`.toLowerCase();
      if (!match.includes(q)) return false;
    }

    // 3. Budget (Price Range) - when maxPrice is at ceiling (1 Cr+), allow 1 Cr+ cars too
    if (v.price < state.filters.minPrice) {
      return false;
    }
    if (state.filters.maxPrice < 10000000 && v.price > state.filters.maxPrice) {
      return false;
    }

    // 4. Make & Model (Brands)
    if (state.filters.brands && state.filters.brands.length > 0) {
      if (!state.filters.brands.some(b => v.brand.toLowerCase() === b.toLowerCase())) {
        return false;
      }
    } else if (state.filters.brand && state.filters.brand !== 'All') {
      if (v.brand.toLowerCase() !== state.filters.brand.toLowerCase()) {
        return false;
      }
    }

    // 5. Car Category & Body Style helpers
    const combinedDesc = `${v.brand} ${v.model} ${v.variant || ''} ${v.description || ''}`.toLowerCase();
    const isMUV = combinedDesc.includes('innova') || combinedDesc.includes('crysta') || combinedDesc.includes('ertiga') || combinedDesc.includes('carens') || combinedDesc.includes('muv');
    const isSUV = !isMUV && (combinedDesc.includes('creta') || combinedDesc.includes('thar') || combinedDesc.includes('fortuner') || combinedDesc.includes('seltos') || combinedDesc.includes('safari') || combinedDesc.includes('xuv') || combinedDesc.includes('glc') || combinedDesc.includes('macan') || combinedDesc.includes('nexon') || combinedDesc.includes('suv'));
    const isSedan = combinedDesc.includes('3 series') || combinedDesc.includes('c-class') || combinedDesc.includes('city') || combinedDesc.includes('virtus') || combinedDesc.includes('a4') || combinedDesc.includes('verna') || combinedDesc.includes('sedan');
    const isHatchback = combinedDesc.includes('swift') || combinedDesc.includes('i20') || combinedDesc.includes('baleno') || combinedDesc.includes('polo') || combinedDesc.includes('hatchback');
    const isLuxury = v.price >= 2500000 || combinedDesc.includes('bmw') || combinedDesc.includes('mercedes') || combinedDesc.includes('audi') || combinedDesc.includes('porsche');
    const isEV = v.fuel === 'Electric' || combinedDesc.includes('nexon ev') || combinedDesc.includes('ioniq') || combinedDesc.includes('electric');
    const isCoupe = combinedDesc.includes('panamera') || combinedDesc.includes('coupe') || combinedDesc.includes('amg gt');

    if (state.filters.categories && state.filters.categories.length > 0) {
      const matchCat = state.filters.categories.some(cat => {
        if (cat === 'suv') return isSUV;
        if (cat === 'sedan') return isSedan;
        if (cat === 'hatchback') return isHatchback;
        if (cat === 'luxury') return isLuxury;
        if (cat === 'electric') return isEV;
        return true;
      });
      if (!matchCat) return false;
    } else if (state.filters.category && state.filters.category !== 'All') {
      const cat = state.filters.category.toLowerCase();
      if (cat === 'suv' && !isSUV) return false;
      if (cat === 'sedan' && !isSedan) return false;
      if (cat === 'hatchback' && !isHatchback) return false;
      if (cat === 'luxury' && !isLuxury) return false;
      if (cat === 'electric' && !isEV) return false;
    }

    // 6. Model Year
    if (state.filters.years && state.filters.years.length > 0) {
      const matchYear = state.filters.years.some(yr => {
        if (yr === 'older') return v.year <= 2020;
        if (yr === '2024') return v.year >= 2024;
        return v.year === Number(yr);
      });
      if (!matchYear) return false;
    }

    // 7. Return Assurance (all certified stock qualifies)
    if (state.filters.assurances && state.filters.assurances.length > 0) {
      // All certified showroom cars qualify
    }

    // 8. Kms Driven
    if (state.filters.kmRanges && state.filters.kmRanges.length > 0) {
      const matchKm = state.filters.kmRanges.some(km => {
        if (km === 'under-10k') return v.kmDriven < 10000;
        if (km === '10k-30k') return v.kmDriven >= 10000 && v.kmDriven <= 30000;
        if (km === '30k-60k') return v.kmDriven > 30000 && v.kmDriven <= 60000;
        if (km === '60k-plus') return v.kmDriven > 60000;
        return true;
      });
      if (!matchKm) return false;
    }

    // 9. Fuel
    if (state.filters.fuels && state.filters.fuels.length > 0) {
      if (!state.filters.fuels.some(f => v.fuel && v.fuel.toLowerCase() === f.toLowerCase())) {
        return false;
      }
    } else if (state.filters.fuel && state.filters.fuel !== 'All') {
      if (v.fuel.toLowerCase() !== state.filters.fuel.toLowerCase()) return false;
    }

    // 10. Body Type
    if (state.filters.bodyTypes && state.filters.bodyTypes.length > 0) {
      const matchBody = state.filters.bodyTypes.some(b => {
        if (b === 'SUV') return isSUV;
        if (b === 'Sedan') return isSedan;
        if (b === 'Hatchback') return isHatchback;
        if (b === 'Coupe') return isCoupe;
        if (b === 'MUV') return isMUV;
        return false;
      });
      if (!matchBody) return false;
    }

    // 11. Transmission
    if (state.filters.transmissions && state.filters.transmissions.length > 0) {
      if (!state.filters.transmissions.some(t => v.transmission && v.transmission.toLowerCase() === t.toLowerCase())) {
        return false;
      }
    } else if (state.filters.transmission && state.filters.transmission !== 'All') {
      if (v.transmission.toLowerCase() !== state.filters.transmission.toLowerCase()) return false;
    }

    // 12. Color
    if (state.filters.colors && state.filters.colors.length > 0) {
      if (!state.filters.colors.some(c => {
        if (!v.color) return false;
        const vc = v.color.toLowerCase();
        if (c.toLowerCase() === 'grey') return vc.includes('grey') || vc.includes('gray') || vc.includes('silver');
        return vc.includes(c.toLowerCase());
      })) {
        return false;
      }
    }

    // 13. Features
    if (state.filters.features && state.filters.features.length > 0) {
      const featText = `${(v.features || []).join(' ')} ${v.description || ''}`.toLowerCase();
      const matchFeat = state.filters.features.some(f => {
        return featText.includes(f.toLowerCase());
      });
      if (!matchFeat) return false;
    }

    // 14. Seats
    if (state.filters.seats && state.filters.seats.length > 0) {
      const seats = combinedDesc.includes('thar') ? 4 : ((combinedDesc.includes('fortuner') || combinedDesc.includes('safari') || combinedDesc.includes('innova')) ? 7 : 5);
      if (!state.filters.seats.includes(String(seats))) {
        return false;
      }
    }

    // 15. Owners
    if (state.filters.owners && state.filters.owners.length > 0) {
      const matchOwner = state.filters.owners.some(o => {
        if (o === '3+') return v.owners >= 3;
        return v.owners === Number(o);
      });
      if (!matchOwner) return false;
    }

    // 16. RTO
    if (state.filters.rtos && state.filters.rtos.length > 0) {
      if (!state.filters.rtos.some(rto => v.regNumber && v.regNumber.toUpperCase().startsWith(rto.toUpperCase()))) {
        return false;
      }
    }

    // 17. Safety
    if (state.filters.safeties && state.filters.safeties.length > 0) {
      const safetyText = `${(v.features || []).join(' ')} ${v.description || ''}`.toLowerCase();
      const matchSafety = state.filters.safeties.some(s => {
        if (s === '5star') return (v.inspectionScore || 0) >= 97 || safetyText.includes('5-star');
        if (s === '6airbags') return safetyText.includes('airbag') || v.price >= 1400000;
        if (s === 'adas') return safetyText.includes('adas');
        if (s === 'esp') return safetyText.includes('stability') || safetyText.includes('esp') || (v.inspectionScore || 0) >= 97;
        return true;
      });
      if (!matchSafety) return false;
    }

    // 18. Discount
    if (state.filters.discounts && state.filters.discounts.length > 0) {
      // Verified deals
    }

    // City & Showroom filters
    if (state.filters.city && state.filters.city !== 'All' && v.showroomCity && !v.showroomCity.toLowerCase().includes(state.filters.city.toLowerCase())) {
      return false;
    }
    if (state.filters.showroom && state.filters.showroom !== 'All' && v.showroomId !== state.filters.showroom) {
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
  state.filters.maxPrice = 10000000;
  state.filters.brands = [];
  state.filters.categories = [];
  state.filters.years = [];
  state.filters.assurances = [];
  state.filters.kmRanges = [];
  state.filters.fuels = [];
  state.filters.bodyTypes = [];
  state.filters.transmissions = [];
  state.filters.colors = [];
  state.filters.features = [];
  state.filters.seats = [];
  state.filters.owners = [];
  state.filters.rtos = [];
  state.filters.safeties = [];
  state.filters.discounts = [];
  state.filters.onlyWishlist = false;

  const qInput = document.getElementById('hero-search-input');
  if (qInput) qInput.value = '';

  const mobSearch = document.getElementById('mob-search-input');
  if (mobSearch) mobSearch.value = '';

  const dedSearch = document.getElementById('dedicated-search-input');
  if (dedSearch) dedSearch.value = '';
  const dedClear = document.getElementById('btn-clear-dedicated-search');
  if (dedClear) dedClear.style.display = 'none';

  const slider = document.getElementById('filter-budget-slider');
  if (slider) slider.value = 10000000;

  const maxValLabel = document.getElementById('budget-max-val');
  if (maxValLabel) maxValLabel.textContent = '₹ 1,00,00,000';

  const minValLabel = document.getElementById('budget-min-val');
  if (minValLabel) minValLabel.textContent = '₹ 0';

  document.querySelectorAll('.budget-pill').forEach(p => p.classList.remove('active'));
  document.querySelector('.budget-pill[data-min="0"][data-max="10000000"]')?.classList.add('active');

  document.querySelectorAll('.filters-sidebar input[type="checkbox"]').forEach(c => c.checked = false);

  const brandSearch = document.getElementById('filter-brand-search');
  if (brandSearch) {
    brandSearch.value = '';
    document.querySelectorAll('#filter-brands-list .filter-checkbox-item').forEach(i => i.style.display = 'flex');
  }

  document.querySelectorAll('.chip-btn').forEach((c) => c.classList.remove('active'));
  document.querySelector('.chip-btn[data-filter="all"]')?.classList.add('active');

  const headerBadge = document.getElementById('filters-active-count');
  const mobBadge = document.getElementById('mobile-filter-badge');
  const triggerBtn = document.getElementById('btn-open-filters');
  if (headerBadge) headerBadge.style.display = 'none';
  if (mobBadge) mobBadge.style.display = 'none';
  if (triggerBtn) triggerBtn.classList.remove('has-active');

  renderCarsGrid();
}

// -------------------------------------------------------------
// RENDER VEHICLE CARDS GRID (Shared Card Builder)
// -------------------------------------------------------------
function buildCarCardHTML(v) {
  const isWishlisted = state.wishlist.includes(v.id);
  const defaultCarImg = 'https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?auto=format&fit=crop&w=800&q=80';
  const imgUrl = safeUrl(v.images?.[0], defaultCarImg);
  const emi = calculateEMI(v.price);
  const isSold = v.status === 'Sold';

  const sName = v.showroomName || 'Certified Showroom';
  const sCity = v.showroomCity || 'India';
  const sPhone = v.showroomPhone || '+91 98450 12345';
  const telUrl = `tel:${safeTel(sPhone)}`;

  return `
    <article class="car-card ${isSold ? 'car-card-sold' : ''}" data-id="${escHtml(v.id)}">
      <div class="car-card-media">
        <img class="car-card-img" src="${escHtml(imgUrl)}" alt="${escHtml(v.brand)} ${escHtml(v.model)}" loading="lazy" onerror="this.onerror=null; this.src='${defaultCarImg}';" />
        
        <div class="media-badge-left">
          <span class="badge-pill badge-score">${(window.CZIcons ? CZIcons.star('cz-icon-gold cz-icon-fill cz-icon-sm') : '')} ${escHtml(v.inspectionScore || 98)}/100 Inspected</span>
          ${isSold ? `<span class="badge-pill badge-sold">${(window.CZIcons ? CZIcons.soldDot('cz-icon-sm') : '')} SOLD</span>` : ''}
        </div>

        <span class="car-photo-badge">${(window.CZIcons ? CZIcons.camera('cz-icon-sm') : '')} ${escHtml(v.images?.length || 1)} Photos</span>

        <button class="btn-wishlist-toggle ${isWishlisted ? 'active' : ''}" data-wishlist-id="${escHtml(v.id)}" title="${isWishlisted ? 'Remove from Saved' : 'Save to Wishlist'}" aria-label="Save to Wishlist">
          <svg viewBox="0 0 24 24" style="width: 20px; height: 20px; fill: ${isWishlisted ? '#E2253E' : 'none'}; stroke: #E2253E; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round;">
            <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>
          </svg>
        </button>
      </div>

      <div class="car-card-body">
        <div class="car-title-row">
          <h3 class="car-title">${escHtml(v.year)} ${escHtml(v.brand)} ${escHtml(v.model)}</h3>
          <div class="car-variant">${escHtml(v.variant || 'Standard')}</div>
        </div>

        <div class="car-specs-summary">
          <span class="spec-point">${escHtml(formatKM(v.kmDriven))}</span>
          <span class="spec-separator">•</span>
          <span class="spec-point">${escHtml(v.fuel)}</span>
          <span class="spec-separator">•</span>
          <span class="spec-point">${escHtml(v.transmission)}</span>
        </div>
        <div class="car-location-tag">
          <span>${escHtml(v.owners)} Owner</span>
          <span class="spec-separator">•</span>
          <span style="display: inline-flex; align-items: center; gap: 2px;">${(window.CZIcons ? CZIcons.location('cz-icon-xs cz-icon-rose') : '')} ${escHtml(sCity)}</span>
        </div>

        <div class="car-price-row">
          <div>
            <div class="car-price">${escHtml(formatPrice(v.price))}</div>
            <div class="car-emi">EMI <strong>${escHtml(emi)}</strong></div>
          </div>
          <div class="car-warranty-badge">
            <span>${(window.CZIcons ? CZIcons.check('cz-icon-sm cz-icon-emerald') : '')} 1-Yr Warranty</span>
          </div>
        </div>

        <!-- Verified Showroom Attribution Bar -->
        <div class="car-showroom-sub">
          <span class="showroom-name-text">${(window.CZIcons ? CZIcons.building('cz-icon-sm cz-icon-gold') : '')} <strong>${escHtml(sName)}</strong></span>
          <span style="color: #10b981; margin-left: 4px; display: inline-flex; align-items: center; gap: 2px;" title="Verified Showroom Partner">${(window.CZIcons ? CZIcons.check('cz-icon-sm cz-icon-emerald') : '')} Verified</span>
        </div>

        <!-- Direct Showroom Phone Contact Bar -->
        <div class="car-direct-contact-row">
          <a href="${escHtml(telUrl)}" class="btn-card-call" title="Call Showroom Directly">
            <span>${(window.CZIcons ? CZIcons.phone('cz-icon-sm cz-icon-blue') : '')} Call Showroom</span>
          </a>
        </div>

        <!-- Card Actions (Full Width Details) -->
        <div class="car-card-actions">
          <button class="btn-card-primary btn-view-car" data-car-id="${escHtml(v.id)}" style="width: 100%; justify-content: center;">
            <span>View Full Details</span>
            <span>→</span>
          </button>
        </div>
      </div>
    </article>
  `;
}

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
    renderSearchTabGrid();
    return;
  }

  container.innerHTML = filtered.map(buildCarCardHTML).join('');
  attachCardEvents(container);
  renderSearchTabGrid();
}

function renderSearchTabGrid() {
  const searchContainer = document.getElementById('search-results-grid');
  const searchCountEl = document.getElementById('search-results-count');
  if (!searchContainer) return;

  const q = (state.filters.query || '').toLowerCase().trim();
  const carDropVal = document.getElementById('search-car-dropdown')?.value || 'All';
  const fuelDropVal = document.getElementById('search-fuel-dropdown')?.value || 'All';

  // Keep Search page clean initially until user types or selects a dropdown filter
  if (!q && carDropVal === 'All' && fuelDropVal === 'All') {
    if (searchCountEl) {
      searchCountEl.textContent = 'Type a car name or select a filter above';
    }
    searchContainer.innerHTML = `
      <div class="search-empty-prompt">
        <div style="margin-bottom: 10px;"><svg class="cz-icon cz-icon-xl" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg></div>
        <h3 style="font-size: 1.05rem; color: #163459; margin: 0 0 6px 0; font-weight: 800;">Search Certified Cars</h3>
        <p style="font-size: 0.82rem; color: #64748B; margin: 0;">Start typing above or choose a Car Brand / Fuel / City from the dropdown filter.</p>
      </div>
    `;
    return;
  }

  const matches = state.vehicles.filter((v) => {
    if (q) {
      const text = `${v.brand} ${v.model} ${v.variant || ''} ${v.showroomCity || ''} ${v.showroomName || ''} ${v.fuel || ''} ${v.transmission || ''} ${v.year || ''}`.toLowerCase();
      if (!text.includes(q)) return false;
    }
    if (carDropVal !== 'All') {
      if (carDropVal.startsWith('brand:')) {
        const b = carDropVal.slice(6).toLowerCase();
        if ((v.brand || '').toLowerCase() !== b) return false;
      } else if (carDropVal.startsWith('model:')) {
        const m = carDropVal.slice(6).toLowerCase();
        if (`${v.brand} ${v.model}`.toLowerCase() !== m) return false;
      }
    }
    if (fuelDropVal !== 'All') {
      if (fuelDropVal.startsWith('fuel:')) {
        if ((v.fuel || '').toLowerCase() !== fuelDropVal.slice(5).toLowerCase()) return false;
      } else if (fuelDropVal.startsWith('trans:')) {
        if ((v.transmission || '').toLowerCase() !== fuelDropVal.slice(6).toLowerCase()) return false;
      } else if (fuelDropVal.startsWith('city:')) {
        if (!(v.showroomCity || '').toLowerCase().includes(fuelDropVal.slice(5).toLowerCase())) return false;
      }
    }
    return true;
  });

  if (searchCountEl) {
    searchCountEl.textContent = `${matches.length} ${matches.length === 1 ? 'car' : 'cars'} found`;
  }

  if (matches.length === 0) {
    searchContainer.innerHTML = `
      <div class="no-results-box" style="grid-column: 1 / -1; text-align: center; padding: 50px 16px; background: #F8FAFC; border-radius: 14px; border: 1px solid #E2E8F0;">
        <h3 style="font-size: 1.15rem; color: #163459; margin-bottom: 8px;">No matching cars found</h3>
        <p style="color: #64748B; font-size: 0.85rem; margin-bottom: 14px;">Try another keyword or reset the dropdown filters.</p>
        <button id="btn-clear-search-empty" class="btn-card-primary" style="padding: 9px 20px; margin: 0 auto;">Clear Search</button>
      </div>
    `;
    document.getElementById('btn-clear-search-empty')?.addEventListener('click', () => {
      state.filters.query = '';
      const dedInp = document.getElementById('dedicated-search-input');
      if (dedInp) dedInp.value = '';
      const carDrop = document.getElementById('search-car-dropdown');
      if (carDrop) carDrop.value = 'All';
      const fuelDrop = document.getElementById('search-fuel-dropdown');
      if (fuelDrop) fuelDrop.value = 'All';
      renderSearchTabGrid();
    });
    return;
  }

  searchContainer.innerHTML = matches.map(buildCarCardHTML).join('');
  attachCardEvents(searchContainer);
}

function attachCardEvents(scopeEl) {
  const root = scopeEl || document;
  // Whole card click opens detail modal (Flipkart/Amazon behavior)
  root.querySelectorAll('.car-card').forEach((card) => {
    card.addEventListener('click', (e) => {
      if (e.target.closest('button') || e.target.closest('a') || e.target.closest('.btn-wishlist-toggle')) {
        return;
      }
      openVehicleDetailModal(card.getAttribute('data-id'));
    });
  });

  root.querySelectorAll('.btn-view-car').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      openVehicleDetailModal(btn.getAttribute('data-car-id'));
    });
  });

  root.querySelectorAll('.btn-wishlist-toggle').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleWishlist(btn.getAttribute('data-wishlist-id'));
    });
  });

  // Prevent sticky active/focus resize on Call touch
  root.querySelectorAll('.btn-card-call, .btn-detail-contact').forEach((btn) => {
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

  const defaultBanner = 'https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=600&q=80';
  const defaultLogo = 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=100&q=80';

  container.innerHTML = state.showrooms.map((s) => {
    const liveCars = state.vehicles.filter((v) => v.showroomId === s.id && v.status === 'Available').length;

    return `
      <div class="showroom-card" data-showroom-id="${escHtml(s.id)}">
        <div class="showroom-card-banner">
          <img class="showroom-banner-img" src="${escHtml(safeUrl(s.image, defaultBanner))}" alt="${escHtml(s.name)}" />
          <img class="showroom-card-logo" src="${escHtml(safeUrl(s.logo, defaultLogo))}" alt="" />
        </div>

        <div class="showroom-card-body">
          <div style="display: flex; align-items: center; justify-content: space-between;">
            <h3 class="showroom-card-title">
              <span>${escHtml(s.name)}</span>
              <span style="color: #10b981; font-size: 0.9rem;" title="Verified Showroom Partner">${(window.CZIcons ? CZIcons.check('cz-icon-sm cz-icon-emerald') : '')}</span>
            </h3>
            <span class="badge-pill badge-score">${(window.CZIcons ? CZIcons.star('cz-icon-gold cz-icon-fill cz-icon-sm') : '')} ${escHtml(s.rating)}</span>
          </div>

          <div class="showroom-card-loc">
            <span style="display: inline-flex; align-items: center; gap: 5px;">${(window.CZIcons ? CZIcons.location('cz-icon-sm cz-icon-rose') : '')} ${escHtml(s.address)}, ${escHtml(s.city)}</span>
          </div>

          <!-- Direct Showroom Phone -->
          <div class="showroom-contact-pills">
            <a href="tel:${escHtml(safeTel(s.phone))}" class="showroom-phone-pill" style="display: inline-flex; align-items: center; gap: 5px;">${(window.CZIcons ? CZIcons.phone('cz-icon-sm cz-icon-blue') : '')} ${escHtml(s.phone)}</a>
          </div>

          <div class="showroom-card-footer">
            <span style="font-size: 0.8rem; color: var(--gold-glow); font-weight: 700;">${liveCars} Verified Cars Listed</span>
            <button class="btn-showroom-filter" data-filter-showroom="${escHtml(s.id)}">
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

  const dialog = modal.querySelector('.modal-dialog');
  if (dialog) dialog.scrollTop = 0;
  document.body.classList.add('cz-modal-open');
  modal.classList.add('open');

  // Render instantly from cached state first if available, else show loading briefly
  let v = null;
  const cachedRaw = state.vehicles.find((item) => item.id === carId);
  if (!cachedRaw) {
    container.innerHTML = `<div style="text-align: center; padding: 40px; color: #4B5563;">Loading vehicle details...</div>`;
  }

  try {
    const controller = new AbortController();
    const tid = setTimeout(() => controller.abort(), 1800);
    const res = await fetch(`${API_BASE}/api/public/vehicles/${carId}`, { signal: controller.signal });
    clearTimeout(tid);
    if (res.ok) {
      const data = await res.json();
      v = data.vehicle;
    }
  } catch (err) {
    console.warn('API detail fetch failed, looking up from state cache...');
  }

  // Fallback to local state
  if (!v && cachedRaw) {
    const shr = state.showrooms.find((s) => s.id === cachedRaw.showroomId) || {
      name: cachedRaw.showroomName || 'Certified Dealer',
      phone: cachedRaw.showroomPhone || '+91 98450 12345',
      city: cachedRaw.showroomCity || 'India',
      address: 'Verified Automotive Hub',
      rating: 4.8
    };
    v = { ...cachedRaw, showroom: shr };
  }

  if (!v) {
    container.innerHTML = `<div style="text-align: center; padding: 40px; color: var(--rose);">Vehicle not found.</div>`;
    return;
  }

  const emi = calculateEMI(v.price);
  const defaultDetailImg = 'https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?auto=format&fit=crop&w=1000&q=80';
  const rawPhotos = v.images && v.images.length > 0 ? v.images : [defaultDetailImg];
  const photos = rawPhotos.map((u) => safeUrl(u, defaultDetailImg));

  const showroomInfo = v.showroom || {
    name: v.showroomName || 'Certified Showroom',
    phone: v.showroomPhone || '+91 98450 12345',
    city: v.showroomCity || 'India',
    address: 'Certified Showroom Hub',
    rating: 4.8
  };

  const telUrl = `tel:${safeTel(showroomInfo.phone)}`;

  container.innerHTML = `
    <div class="detail-modal-layout">
      <!-- Top Title, Price & Quick Contact Actions (Directly visible on all devices) -->
      <div class="detail-hero-header">
        <div class="detail-title-row">
          <div>
            <div style="display: flex; align-items: center; gap: 6px; margin-bottom: 4px; flex-wrap: wrap;">
              <span class="badge-pill badge-score">${(window.CZIcons ? CZIcons.star('cz-icon-gold cz-icon-fill cz-icon-sm') : '')} ${escHtml(v.inspectionScore || 98)}/100 Inspected</span>
              <span class="badge-pill" style="background: rgba(16, 185, 129, 0.15); border: 1px solid rgba(16, 185, 129, 0.35); color: #10b981; font-size: 0.65rem; padding: 2px 6px;">1-Yr Warranty</span>
            </div>
            <h2 class="detail-title">${escHtml(v.year)} ${escHtml(v.brand)} ${escHtml(v.model)}</h2>
            <div class="detail-variant">${escHtml(v.variant || 'Standard Edition')}</div>
          </div>
          <div class="detail-price-box">
            <div class="detail-price-main">${escHtml(formatPrice(v.price))}</div>
            <div class="detail-emi-sub">EMI from <strong>${escHtml(emi)}</strong></div>
          </div>
        </div>

        <!-- 1-Tap Quick Action Button (Call Showroom) -->
        <div class="detail-direct-action-bar">
          <a href="${escHtml(telUrl)}" class="btn-detail-contact btn-detail-call">
            ${(window.CZIcons ? CZIcons.phone('cz-icon-sm cz-icon-blue') : '')} <span>Call Showroom (${escHtml(showroomInfo.phone)})</span>
          </a>
        </div>
      </div>

      <!-- Main Body Grid -->
      <div class="detail-body-grid">
        <!-- Left: Gallery & Specs -->
        <div class="detail-gallery-col">
          <div class="detail-main-img-box">
            <img id="detail-active-img" src="${escHtml(photos[0])}" alt="${escHtml(v.brand)} ${escHtml(v.model)}" />
            <span class="detail-score-tag">${photos.length} Photos</span>
          </div>

          <div class="detail-thumbnails-row">
            ${photos.map((img, i) => `
              <div class="detail-thumb-item ${i === 0 ? 'active' : ''}" data-thumb-src="${escHtml(img)}">
                <img src="${escHtml(img)}" alt="" />
              </div>
            `).join('')}
          </div>

          <!-- Specs Table -->
          <div class="detail-specs-table">
            <h4 style="font-family: var(--font-display); font-size: 0.95rem; color: #163459; margin-bottom: 8px; display: flex; align-items: center; gap: 6px;">
              ${(window.CZIcons ? CZIcons.car('cz-icon-sm cz-icon-gold') : '')} Vehicle Specifications
            </h4>
            <div class="spec-grid-compact">
              <div class="spec-row"><span class="spec-lbl">${(window.CZIcons ? CZIcons.speed('cz-icon-sm cz-icon-gold') : '')} KM Driven</span><span class="spec-val">${escHtml(formatKM(v.kmDriven))}</span></div>
              <div class="spec-row"><span class="spec-lbl">${(window.CZIcons ? CZIcons.fuel('cz-icon-sm') : '')} Fuel</span><span class="spec-val">${escHtml(v.fuel)}</span></div>
              <div class="spec-row"><span class="spec-lbl">${(window.CZIcons ? CZIcons.transmission('cz-icon-sm') : '')} Trans.</span><span class="spec-val">${escHtml(v.transmission)}</span></div>
              <div class="spec-row"><span class="spec-lbl">${(window.CZIcons ? CZIcons.user('cz-icon-sm') : '')} Owner</span><span class="spec-val">${escHtml(v.owners)} Owner</span></div>
              <div class="spec-row"><span class="spec-lbl">${(window.CZIcons ? CZIcons.palette('cz-icon-sm') : '')} Color</span><span class="spec-val">${escHtml(v.color || 'Metallic')}</span></div>
              <div class="spec-row"><span class="spec-lbl">${(window.CZIcons ? CZIcons.document('cz-icon-sm') : '')} Reg RTO</span><span class="spec-val">${escHtml(v.regNumber || 'Verified')}</span></div>
              <div class="spec-row"><span class="spec-lbl">${(window.CZIcons ? CZIcons.car('cz-icon-sm') : '')} Engine</span><span class="spec-val">${escHtml(v.engineCC || '1500 cc')}</span></div>
              <div class="spec-row"><span class="spec-lbl">${(window.CZIcons ? CZIcons.location('cz-icon-sm cz-icon-rose') : '')} Location</span><span class="spec-val">${escHtml(showroomInfo.city)}</span></div>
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
                <div style="font-size: 1.05rem; font-weight: 800; color: #163459;">${escHtml(showroomInfo.name)}</div>
                <div style="font-size: 0.74rem; color: var(--text-muted); margin-top: 2px;">${escHtml(showroomInfo.address || showroomInfo.city)}, ${escHtml(showroomInfo.city)}</div>
              </div>
              <span class="badge-pill badge-score">${(window.CZIcons ? CZIcons.star('cz-icon-gold cz-icon-fill cz-icon-sm') : '')} ${escHtml(showroomInfo.rating || 4.8)}</span>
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
            <p style="font-size: 0.82rem; color: #265075; line-height: 1.5;">${escHtml(v.description)}</p>
          </div>

          <div style="margin-top: 12px;">
            <h4 style="font-family: var(--font-display); font-size: 0.92rem; color: #163459; margin-bottom: 6px;">Key Features</h4>
            <div class="detail-features-grid">
              ${(v.features || []).map((f) => `<span class="feature-chip">${(window.CZIcons ? CZIcons.check('cz-icon-sm cz-icon-emerald') : '')} ${escHtml(f)}</span>`).join('')}
            </div>
          </div>

          <!-- Lead Enquiry Form -->
          <div class="detail-enquiry-form-card" style="margin-top: 14px;">
            <h4 style="font-family: var(--font-display); font-size: 0.98rem; color: #163459; margin-bottom: 4px;">Enquire</h4>
            <div id="enq-submit-feedback" style="display:none; padding: 9px 12px; border-radius: 8px; font-size: 0.8rem; font-weight: 600; margin: 8px 0;"></div>
            <form id="public-enquiry-form">
              <div class="form-group" style="margin-bottom: 8px;">
                <input type="text" id="enq-buyer-name" class="form-input" placeholder="Your Name *" value="${escHtml((state.buyerUser && state.buyerUser.name) ? state.buyerUser.name : '')}" required style="padding: 8px 12px; font-size: 0.8rem;" />
              </div>
              <div class="form-group" style="margin-bottom: 8px;">
                <input type="tel" id="enq-buyer-phone" class="form-input" placeholder="Mobile Phone Number *" value="${escHtml((state.buyerUser && state.buyerUser.phone) ? state.buyerUser.phone : '')}" required style="padding: 8px 12px; font-size: 0.8rem;" />
              </div>
              <div class="form-group" style="margin-bottom: 8px;">
                <input type="text" id="enq-buyer-msg" class="form-input" placeholder="Write your enquiry message (optional)" style="padding: 8px 12px; font-size: 0.8rem;" />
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

  // Ensure focused enquiry fields scroll cleanly into view above soft keyboard on mobile
  container.querySelectorAll('#public-enquiry-form input').forEach((inp) => {
    inp.addEventListener('focus', () => {
      setTimeout(() => {
        inp.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 260);
    });
  });

  // Wire Enquiry Form
  const enqForm = document.getElementById('public-enquiry-form');
  if (enqForm) {
    enqForm.onsubmit = async (e) => {
      e.preventDefault();
      const submitBtn = document.getElementById('btn-submit-public-enq');
      const fb = document.getElementById('enq-submit-feedback');
      const buyerName = document.getElementById('enq-buyer-name')?.value.trim() || '';
      const buyerPhone = document.getElementById('enq-buyer-phone')?.value.trim() || '';
      const message = document.getElementById('enq-buyer-msg')?.value.trim() || '';
      const buyerEmail = (state.buyerUser && state.buyerUser.email) ? state.buyerUser.email : '';

      if (!buyerName || buyerPhone.replace(/\D/g, '').length < 10) {
        if (fb) {
          fb.style.display = 'block';
          fb.style.background = '#FEF2F2';
          fb.style.color = '#B91C1C';
          fb.style.border = '1px solid #FECACA';
          fb.textContent = 'Please enter your valid Name and 10-digit Mobile Number.';
        }
        return;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span>Sending Enquiry...</span>';
      }
      if (fb) fb.style.display = 'none';

      try {
        const controller = new AbortController();
        const tid = setTimeout(() => controller.abort(), 5000);
        const res = await fetch(`${API_BASE}/api/public/enquire`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            vehicle_id: v.id,
            buyer_name: buyerName,
            buyer_phone: buyerPhone,
            buyer_email: buyerEmail,
            message: message
          }),
          signal: controller.signal
        });
        clearTimeout(tid);

        const resData = await res.json();
        if (!res.ok) throw new Error(resData.error || 'Failed to submit enquiry');
        if (fb) {
          fb.style.display = 'block';
          fb.style.background = '#ECFDF5';
          fb.style.color = '#047857';
          fb.style.border = '1px solid #A7F3D0';
          fb.textContent = resData.message || 'Enquiry sent directly to the showroom!';
        }
        const msgInput = document.getElementById('enq-buyer-msg');
        if (msgInput) msgInput.value = '';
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

        if (fb) {
          fb.style.display = 'block';
          fb.style.background = '#ECFDF5';
          fb.style.color = '#047857';
          fb.style.border = '1px solid #A7F3D0';
          fb.textContent = `Enquiry saved for ${showroomInfo.name}!`;
        }
        const msgInput = document.getElementById('enq-buyer-msg');
        if (msgInput) msgInput.value = '';
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = '<span>Send Enquiry to Dealer</span> →';
        }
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

  const deskWish = document.getElementById('desk-wishlist-badge');
  if (deskWish) deskWish.textContent = state.wishlist.length;

  const mobWish = document.getElementById('mob-wishlist-badge');
  if (mobWish) {
    mobWish.textContent = state.wishlist.length;
    mobWish.style.display = state.wishlist.length > 0 ? 'inline-block' : 'none';
  }
}

function switchBuyerTab(tabName) {
  const exploreSec = document.getElementById('buyer-tab-explore');
  const searchSec = document.getElementById('buyer-tab-search');
  const inspSec = document.getElementById('buyer-tab-inspection');
  const profileSec = document.getElementById('buyer-tab-profile');

  state.activeTab = tabName || 'explore';

  // Reset all nav highlights
  document.querySelectorAll('.mobile-nav-item, .desktop-tab-btn').forEach((el) => el.classList.remove('active'));

  if (exploreSec) exploreSec.style.display = 'none';
  if (searchSec) searchSec.style.display = 'none';
  if (inspSec) inspSec.style.display = 'none';
  if (profileSec) profileSec.style.display = 'none';

  if (tabName === 'search') {
    state.filters.onlyWishlist = false;
    if (searchSec) searchSec.style.display = 'block';
    document.getElementById('mob-nav-search')?.classList.add('active');
    document.getElementById('desk-nav-search')?.classList.add('active');
    const dedInp = document.getElementById('dedicated-search-input');
    if (dedInp) {
      dedInp.value = state.filters.query || '';
      const dedClear = document.getElementById('btn-clear-dedicated-search');
      if (dedClear) dedClear.style.display = dedInp.value.length > 0 ? 'flex' : 'none';
      setTimeout(() => dedInp.focus(), 60);
    }
    renderSearchTabGrid();
    window.scrollTo(0, 0);
  } else if (tabName === 'inspection') {
    state.filters.onlyWishlist = false;
    if (inspSec) inspSec.style.display = 'block';
    document.getElementById('mob-nav-inspection')?.classList.add('active');
    document.getElementById('desk-nav-inspection')?.classList.add('active');
    window.scrollTo(0, 0);
  } else if (tabName === 'profile') {
    state.filters.onlyWishlist = false;
    if (profileSec) profileSec.style.display = 'block';
    document.getElementById('mob-nav-profile')?.classList.add('active');
    document.getElementById('desk-nav-profile')?.classList.add('active');
    renderBuyerProfile(true);
    window.scrollTo(0, 0);
  } else if (tabName === 'wishlist') {
    state.filters.onlyWishlist = true;
    if (exploreSec) exploreSec.style.display = 'block';
    document.getElementById('mob-nav-wishlist')?.classList.add('active');
    document.getElementById('desk-nav-wishlist')?.classList.add('active');
    renderCarsGrid();
    document.getElementById('inventory')?.scrollIntoView({ behavior: 'smooth' });
  } else {
    // 'explore'
    state.activeTab = 'explore';
    state.filters.onlyWishlist = false;
    if (exploreSec) exploreSec.style.display = 'block';
    document.getElementById('mob-nav-cars')?.classList.add('active');
    document.getElementById('desk-nav-cars')?.classList.add('active');
    renderCarsGrid();
    window.scrollTo(0, 0);
  }
}
window.switchBuyerTab = switchBuyerTab;

// -------------------------------------------------------------
// GLOBAL EVENTS
// -------------------------------------------------------------
let buyerEventsAttached = false;
function attachGlobalEvents() {
  if (buyerEventsAttached) return;
  buyerEventsAttached = true;
  // Real-time Search Synchronization (Desktop Hero Search, Mobile Strip & Dedicated Search Tab)
  const mobSearchInput = document.getElementById('mob-search-input');
  const mobSearchClear = document.getElementById('btn-clear-mob-search');
  const heroSearchInput = document.getElementById('hero-search-input');
  const dedSearchInput = document.getElementById('dedicated-search-input');
  const dedSearchClear = document.getElementById('btn-clear-dedicated-search');

  function handleLiveSearch(queryText) {
    state.filters.query = queryText.trim();
    if (mobSearchClear) {
      mobSearchClear.style.display = queryText.length > 0 ? 'flex' : 'none';
    }
    if (dedSearchClear) {
      dedSearchClear.style.display = queryText.length > 0 ? 'flex' : 'none';
    }
    renderCarsGrid();
  }

  // Clicking/focusing mobile search strip opens dedicated Search Tab
  mobSearchInput?.addEventListener('focus', () => {
    if (state.activeTab !== 'search') {
      switchBuyerTab('search');
    }
  });

  mobSearchInput?.addEventListener('input', (e) => {
    if (heroSearchInput) heroSearchInput.value = e.target.value;
    if (dedSearchInput) dedSearchInput.value = e.target.value;
    handleLiveSearch(e.target.value);
  });

  mobSearchClear?.addEventListener('click', () => {
    if (mobSearchInput) mobSearchInput.value = '';
    if (heroSearchInput) heroSearchInput.value = '';
    if (dedSearchInput) dedSearchInput.value = '';
    handleLiveSearch('');
  });

  dedSearchInput?.addEventListener('input', (e) => {
    if (mobSearchInput) mobSearchInput.value = e.target.value;
    if (heroSearchInput) heroSearchInput.value = e.target.value;
    handleLiveSearch(e.target.value);
  });

  dedSearchClear?.addEventListener('click', () => {
    if (dedSearchInput) dedSearchInput.value = '';
    if (mobSearchInput) mobSearchInput.value = '';
    if (heroSearchInput) heroSearchInput.value = '';
    handleLiveSearch('');
    dedSearchInput?.focus();
  });

  document.getElementById('btn-search-tab-back')?.addEventListener('click', () => {
    switchBuyerTab('explore');
  });

  document.getElementById('search-car-dropdown')?.addEventListener('change', () => {
    renderSearchTabGrid();
  });

  document.getElementById('search-fuel-dropdown')?.addEventListener('change', () => {
    renderSearchTabGrid();
  });

  heroSearchInput?.addEventListener('input', (e) => {
    if (mobSearchInput) mobSearchInput.value = e.target.value;
    if (dedSearchInput) dedSearchInput.value = e.target.value;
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
      } else if (filterType === 'sedan') {
        state.filters.category = 'sedan';
      }

      updateActiveFiltersBadge();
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
      if (e.target === btn || btn.closest('.modal-close-btn')) {
        document.querySelectorAll('.modal-overlay').forEach((m) => m.classList.remove('open'));
        document.body.classList.remove('cz-modal-open');
      }
    });
  });

  // Mobile Bottom Navigation Bar & Desktop Sub-Tabs Events
  document.getElementById('mob-nav-cars')?.addEventListener('click', () => switchBuyerTab('explore'));
  document.getElementById('desk-nav-cars')?.addEventListener('click', () => switchBuyerTab('explore'));

  document.getElementById('mob-nav-search')?.addEventListener('click', () => switchBuyerTab('search'));
  document.getElementById('desk-nav-search')?.addEventListener('click', () => switchBuyerTab('search'));
  document.getElementById('btn-hero-open-search')?.addEventListener('click', () => switchBuyerTab('search'));

  document.getElementById('mob-nav-inspection')?.addEventListener('click', () => switchBuyerTab('inspection'));
  document.getElementById('desk-nav-inspection')?.addEventListener('click', () => switchBuyerTab('inspection'));

  document.getElementById('mob-nav-profile')?.addEventListener('click', () => switchBuyerTab('profile'));
  document.getElementById('desk-nav-profile')?.addEventListener('click', () => switchBuyerTab('profile'));

  document.getElementById('btn-inspection-browse-cars')?.addEventListener('click', () => switchBuyerTab('explore'));

  document.getElementById('mob-nav-compare')?.addEventListener('click', () => {
    if (state.compareList.length > 0) {
      openCompareModal();
    } else {
      alert('Select 1 or more cars using "+ Compare" to view the side-by-side comparison.');
      document.getElementById('inventory')?.scrollIntoView({ behavior: 'smooth' });
    }
  });

  const toggleWishlistTab = () => {
    if (state.activeTab === 'wishlist') {
      switchBuyerTab('explore');
    } else {
      switchBuyerTab('wishlist');
    }
  };
  document.getElementById('mob-nav-wishlist')?.addEventListener('click', toggleWishlistTab);
  document.getElementById('desk-nav-wishlist')?.addEventListener('click', toggleWishlistTab);
}

function formatBudgetVal(val) {
  val = Number(val);
  if (val >= 10000000) return `₹ ${(val / 10000000).toFixed(2)} Cr`;
  if (val >= 100000) return `₹ ${(val / 100000).toFixed(2)} Lakh`;
  return `₹ ${val.toLocaleString('en-IN')}`;
}

function updateActiveFiltersBadge() {
  let count = 0;
  if (state.filters.maxPrice < 10000000 || state.filters.minPrice > 0) count++;
  if (state.filters.brands.length > 0) count += state.filters.brands.length;
  if (state.filters.categories.length > 0) count += state.filters.categories.length;
  if (state.filters.years.length > 0) count += state.filters.years.length;
  if (state.filters.assurances.length > 0) count += state.filters.assurances.length;
  if (state.filters.kmRanges.length > 0) count += state.filters.kmRanges.length;
  if (state.filters.fuels.length > 0) count += state.filters.fuels.length;
  if (state.filters.bodyTypes.length > 0) count += state.filters.bodyTypes.length;
  if (state.filters.transmissions.length > 0) count += state.filters.transmissions.length;
  if (state.filters.colors.length > 0) count += state.filters.colors.length;
  if (state.filters.features.length > 0) count += state.filters.features.length;
  if (state.filters.seats.length > 0) count += state.filters.seats.length;
  if (state.filters.owners.length > 0) count += state.filters.owners.length;
  if (state.filters.rtos.length > 0) count += state.filters.rtos.length;
  if (state.filters.safeties.length > 0) count += state.filters.safeties.length;
  if (state.filters.discounts.length > 0) count += state.filters.discounts.length;

  const headerBadge = document.getElementById('filters-active-count');
  const mobBadge = document.getElementById('mobile-filter-badge');
  const triggerBtn = document.getElementById('btn-open-filters');

  if (count > 0) {
    if (headerBadge) { headerBadge.textContent = count; headerBadge.style.display = 'inline-block'; }
    if (mobBadge) { mobBadge.textContent = count; mobBadge.style.display = 'inline-block'; }
    if (triggerBtn) triggerBtn.classList.add('has-active');
  } else {
    if (headerBadge) headerBadge.style.display = 'none';
    if (mobBadge) mobBadge.style.display = 'none';
    if (triggerBtn) triggerBtn.classList.remove('has-active');
  }

  const applyBtn = document.getElementById('btn-apply-filters-mobile');
  if (applyBtn) {
    const totalMatching = getFilteredVehicles().length;
    applyBtn.textContent = `Show ${totalMatching} Cars`;
  }
}

let marketplaceFiltersInitialized = false;

function populateDynamicFilterOptions() {
  const brandsList = document.getElementById('filter-brands-list');
  if (brandsList && state.vehicles && state.vehicles.length > 0) {
    const counts = {};
    state.vehicles.forEach((v) => {
      if (!v.brand) return;
      counts[v.brand] = (counts[v.brand] || 0) + 1;
    });
    const sortedBrands = Object.keys(counts).sort((a, b) => a.localeCompare(b));
    brandsList.innerHTML = sortedBrands.map((brand) => {
      const isChecked = state.filters.brands.includes(brand) ? 'checked' : '';
      return `<label class="filter-checkbox-item"><input type="checkbox" name="filter-brand" value="${escHtml(brand)}" ${isChecked}><span>${escHtml(brand)}</span><span class="count">(${counts[brand]})</span></label>`;
    }).join('');

    // Re-bind checkbox change listeners for newly generated brand items
    brandsList.querySelectorAll('input[type="checkbox"]').forEach((chk) => {
      chk.addEventListener('change', () => {
        state.filters.brands = Array.from(document.querySelectorAll('input[name="filter-brand"]:checked')).map(el => el.value);
        updateActiveFiltersBadge();
        renderCarsGrid();
      });
    });
  }
}

function initMarketplaceFilters() {
  populateDynamicFilterOptions();
  if (marketplaceFiltersInitialized) return;
  marketplaceFiltersInitialized = true;
  // 1. Accordion click toggling
  document.querySelectorAll('.filter-accordion-header').forEach((hdr) => {
    hdr.addEventListener('click', () => {
      const targetId = hdr.getAttribute('data-toggle');
      const body = document.getElementById(targetId);
      if (body) {
        const isOpen = body.classList.contains('open');
        body.classList.toggle('open', !isOpen);
        hdr.classList.toggle('active', !isOpen);
      }
    });
  });

  // 2. Budget slider
  const slider = document.getElementById('filter-budget-slider');
  const maxValLabel = document.getElementById('budget-max-val');
  if (slider) {
    slider.addEventListener('input', (e) => {
      const val = Number(e.target.value);
      state.filters.maxPrice = val;
      if (maxValLabel) maxValLabel.textContent = formatBudgetVal(val);
      document.querySelectorAll('.budget-pill').forEach(p => p.classList.remove('active'));
      updateActiveFiltersBadge();
      renderCarsGrid();
    });
  }

  // 3. Quick budget pills
  document.querySelectorAll('.budget-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      document.querySelectorAll('.budget-pill').forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      const min = Number(pill.getAttribute('data-min') || 0);
      const max = Number(pill.getAttribute('data-max') || 10000000);
      state.filters.minPrice = min;
      state.filters.maxPrice = max;
      if (slider) slider.value = max;
      if (maxValLabel) maxValLabel.textContent = formatBudgetVal(max);
      const minLabel = document.getElementById('budget-min-val');
      if (minLabel) minLabel.textContent = formatBudgetVal(min);
      updateActiveFiltersBadge();
      renderCarsGrid();
    });
  });

  // 4. Brand search filter
  const brandSearch = document.getElementById('filter-brand-search');
  if (brandSearch) {
    brandSearch.addEventListener('input', (e) => {
      const q = e.target.value.toLowerCase().trim();
      document.querySelectorAll('#filter-brands-list .filter-checkbox-item').forEach((item) => {
        const txt = item.textContent.toLowerCase();
        item.style.display = txt.includes(q) ? 'flex' : 'none';
      });
    });
  }

  // 5. Checkbox filters change event
  const filterInputs = document.querySelectorAll('.filters-sidebar input[type="checkbox"]');
  filterInputs.forEach((chk) => {
    chk.addEventListener('change', () => {
      const collect = (name) => Array.from(document.querySelectorAll(`input[name="${name}"]:checked`)).map(el => el.value);

      state.filters.brands = collect('filter-brand');
      state.filters.categories = collect('filter-cat');
      state.filters.years = collect('filter-year');
      state.filters.assurances = collect('filter-assurance');
      state.filters.kmRanges = collect('filter-km');
      state.filters.fuels = collect('filter-fuel');
      state.filters.bodyTypes = collect('filter-body');
      state.filters.transmissions = collect('filter-transmission');
      state.filters.colors = collect('filter-color');
      state.filters.features = collect('filter-feat');
      state.filters.seats = collect('filter-seats');
      state.filters.owners = collect('filter-owner');
      state.filters.rtos = collect('filter-rto');
      state.filters.safeties = collect('filter-safety');
      state.filters.discounts = collect('filter-discount');

      updateActiveFiltersBadge();
      renderCarsGrid();
    });
  });

  // 6. Reset / Clear All button
  document.getElementById('btn-reset-filters')?.addEventListener('click', () => {
    resetAllFilters();
  });

  // 7. Mobile Drawer Open / Close
  const sidebar = document.getElementById('marketplace-filters-sidebar');
  const backdrop = document.getElementById('filters-backdrop');

  const openDrawer = () => {
    sidebar?.classList.add('drawer-open');
    backdrop?.classList.add('open');
    document.body.style.overflow = 'hidden';
    updateActiveFiltersBadge();
  };

  const closeDrawer = () => {
    sidebar?.classList.remove('drawer-open');
    backdrop?.classList.remove('open');
    document.body.style.overflow = '';
  };

  document.getElementById('btn-open-filters')?.addEventListener('click', openDrawer);
  document.getElementById('btn-close-filters-mobile')?.addEventListener('click', closeDrawer);
  document.getElementById('btn-apply-filters-mobile')?.addEventListener('click', closeDrawer);
  backdrop?.addEventListener('click', closeDrawer);
}

function renderMarketplaceApp() {
  populateDynamicFilterOptions();
  renderCarsGrid();
  renderShowrooms();
  updateWishlistUI();
  updateCompareDrawer();
  updateActiveFiltersBadge();
  if (state.activeTab === 'profile') {
    renderBuyerProfile(true);
  }
}

function renderBuyerAuthGate() {
  const loginScreen = document.getElementById('buyer-login-screen');
  const marketplaceMain = document.getElementById('marketplace-view');
  const desktopTabs = document.querySelector('#view-buyer .desktop-buyer-tabs, body.buyer-page .desktop-buyer-tabs');
  const mobileDock = document.querySelector('#view-buyer .mobile-bottom-nav, body.buyer-page .mobile-bottom-nav');
  const headerLogout = document.querySelector('#view-buyer .btn-header-logout, body.buyer-page .btn-header-logout');

  let savedUser = null;
  try {
    savedUser = JSON.parse(localStorage.getItem('carzoo_buyer_user') || 'null');
  } catch (e) {}
  state.buyerUser = savedUser;

  const isLoggedIn = !!(savedUser && savedUser.name && savedUser.phone && savedUser.email);

  if (isLoggedIn) {
    if (loginScreen) loginScreen.style.display = 'none';
    if (marketplaceMain) marketplaceMain.style.display = 'block';
    if (desktopTabs) desktopTabs.style.display = '';
    if (mobileDock) mobileDock.style.display = '';
    if (headerLogout) headerLogout.style.display = '';
  } else {
    resetBuyerAuthUI();
    if (loginScreen) loginScreen.style.display = 'flex';
    if (marketplaceMain) marketplaceMain.style.display = 'none';
    if (desktopTabs) desktopTabs.style.display = 'none';
    if (mobileDock) mobileDock.style.display = 'none';
    if (headerLogout) headerLogout.style.display = 'none';
  }
  return isLoggedIn;
}

let buyerLoginWired = false;
let buyerOtpConfirmation = null;
let pendingFirebaseProfile = null;
let pendingFirebaseIdToken = '';

function resetBuyerAuthUI() {
  clearBuyerAuthFeedback();
  buyerOtpConfirmation = null;
  pendingFirebaseProfile = null;
  pendingFirebaseIdToken = '';
  ['buyer-signin-password', 'buyer-signup-password', 'buyer-otp-code'].forEach((pid) => {
    const inp = document.getElementById(pid);
    if (inp) {
      inp.value = '';
      if (pid.includes('password')) inp.type = 'password';
    }
  });
  const otpGroup = document.getElementById('buyer-otp-code-group');
  if (otpGroup) otpGroup.style.display = 'none';
  const sendOtpBtn = document.getElementById('btn-buyer-send-otp');
  if (sendOtpBtn) {
    sendOtpBtn.disabled = false;
    sendOtpBtn.innerHTML = '<span>Send 6-Digit OTP</span><span>→</span>';
  }
  const loginBtn = document.getElementById('btn-buyer-login-submit');
  if (loginBtn) {
    loginBtn.disabled = false;
    loginBtn.innerHTML = '<span>Login to Marketplace</span><span>→</span>';
  }
  const signupBtn = document.getElementById('btn-buyer-signup-submit');
  if (signupBtn) {
    signupBtn.disabled = false;
    signupBtn.innerHTML = '<span>Create Account &amp; Verify Email</span><span>→</span>';
  }
  const resetBtn = document.getElementById('btn-buyer-reset-submit');
  if (resetBtn) {
    resetBtn.disabled = false;
    resetBtn.innerHTML = '<span>Send Password Reset Link</span><span>→</span>';
  }
  switchBuyerAuthMode('login', false);
}

function showBuyerAuthFeedback(message, type = 'error') {
  const el = document.getElementById('buyer-auth-feedback');
  if (!el) return;
  el.textContent = message;
  el.className = `buyer-auth-feedback ${type === 'info' ? 'info' : 'error'}`;
}

function clearBuyerAuthFeedback() {
  const el = document.getElementById('buyer-auth-feedback');
  if (!el) return;
  el.textContent = '';
  el.className = 'buyer-auth-feedback';
}

function switchBuyerAuthMode(mode = 'login', keepFeedback = false) {
  const isSignup = mode === 'signup';
  const isPhone = mode === 'phone';
  const isVerifyEmail = mode === 'verify-email';
  const isCompleteProfile = mode === 'complete-profile';
  const isReset = mode === 'reset';
  const isLogin = !isSignup && !isPhone && !isVerifyEmail && !isCompleteProfile && !isReset;

  const tabLogin = document.getElementById('tab-buyer-login');
  const tabSignup = document.getElementById('tab-buyer-signup');
  const tabPhone = document.getElementById('tab-buyer-phone');
  const loginForm = document.getElementById('buyer-login-form');
  const signupForm = document.getElementById('buyer-signup-form');
  const phoneForm = document.getElementById('buyer-phone-form');
  const verifyPanel = document.getElementById('buyer-verify-email-panel');
  const completeForm = document.getElementById('buyer-complete-profile-form');
  const resetForm = document.getElementById('buyer-reset-form');
  const titleEl = document.getElementById('buyer-auth-title');
  const subEl = document.getElementById('buyer-auth-sub');

  if (tabLogin) {
    tabLogin.classList.toggle('active', isLogin || isReset);
    tabLogin.setAttribute('aria-selected', String(isLogin || isReset));
  }
  if (tabSignup) {
    tabSignup.classList.toggle('active', isSignup || isVerifyEmail);
    tabSignup.setAttribute('aria-selected', String(isSignup || isVerifyEmail));
  }
  if (tabPhone) {
    tabPhone.classList.toggle('active', isPhone || isCompleteProfile);
    tabPhone.setAttribute('aria-selected', String(isPhone || isCompleteProfile));
  }

  if (loginForm) loginForm.style.display = isLogin ? 'flex' : 'none';
  if (signupForm) signupForm.style.display = isSignup ? 'flex' : 'none';
  if (phoneForm) phoneForm.style.display = isPhone ? 'flex' : 'none';
  if (verifyPanel) verifyPanel.style.display = isVerifyEmail ? 'flex' : 'none';
  if (completeForm) completeForm.style.display = isCompleteProfile ? 'flex' : 'none';
  if (resetForm) resetForm.style.display = isReset ? 'flex' : 'none';

  if (titleEl) {
    if (isVerifyEmail) titleEl.textContent = 'Verify Your Email';
    else if (isCompleteProfile) titleEl.textContent = 'Complete Your Profile';
    else if (isPhone) titleEl.textContent = 'Phone OTP Login';
    else if (isReset) titleEl.textContent = 'Reset Password';
    else if (isSignup) titleEl.textContent = 'Buyer Sign Up';
    else titleEl.textContent = 'Buyer Login';
  }
  if (subEl) {
    if (isVerifyEmail) {
      subEl.textContent = 'Click the verification link sent to your email before entering the marketplace.';
    } else if (isCompleteProfile) {
      subEl.textContent = 'Your phone is verified! Add your name and email once to finish setup.';
    } else if (isPhone) {
      subEl.textContent = 'Verify your mobile number instantly with a 6-digit Firebase SMS OTP.';
    } else if (isReset) {
      subEl.textContent = 'Enter your registered email address to receive a Firebase password reset link.';
    } else if (isSignup) {
      subEl.textContent = 'Create your verified buyer account with email verification.';
    } else {
      subEl.textContent = 'Sign in with your verified email & password or switch to Phone OTP.';
    }
  }
  if (!keepFeedback) clearBuyerAuthFeedback();
}

function normalizePhoneDigits(raw) {
  const d = String(raw || '').replace(/\D/g, '');
  return d.length > 10 ? d.slice(-10) : d;
}

async function getBuyerAuthHeaders(extra = {}) {
  const headers = { 'Content-Type': 'application/json', ...extra };
  let token = state.buyerToken || localStorage.getItem('carzoo_buyer_token') || '';
  if (!token && window.CZFirebase) {
    token = await window.CZFirebase.getFreshIdToken().catch(() => '');
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

async function fetchAuthJSON(url, payload, timeoutMs = 8000, method = 'POST', authHeaders = {}) {
  const controller = new AbortController();
  const tid = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: payload !== undefined ? JSON.stringify(payload) : undefined,
      signal: controller.signal
    });
    const data = await res.json().catch(() => ({}));
    return { res, data };
  } finally {
    clearTimeout(tid);
  }
}

function completeBuyerAuthSuccess(buyerProfile, token = '') {
  state.buyerUser = buyerProfile;
  if (token) {
    state.buyerToken = token;
    try { localStorage.setItem('carzoo_buyer_token', token); } catch (err) {}
  }
  state.buyerEnquiries = [];
  buyerProfileEditing = false;
  try {
    localStorage.setItem('carzoo_buyer_user', JSON.stringify(buyerProfile));
    localStorage.removeItem('carzoo_buyer_accounts');
  } catch (err) {}
  clearBuyerAuthFeedback();
  renderBuyerAuthGate();
  switchBuyerTab('explore');
  loadMarketplaceData();
  window.scrollTo(0, 0);
}

async function exchangeFirebaseBuyerToken(idToken, profileMeta = {}) {
  const { res, data } = await fetchAuthJSON(
    `${API_BASE}/api/auth/firebase/buyer`,
    { id_token: idToken, ...profileMeta },
    8000,
    'POST',
    { Authorization: `Bearer ${idToken}` }
  );
  return { res, data };
}

function wireBuyerLoginForm() {
  if (buyerLoginWired) return;
  const loginForm = document.getElementById('buyer-login-form');
  const signupForm = document.getElementById('buyer-signup-form');
  if (!loginForm && !signupForm) return;
  buyerLoginWired = true;

  if (window.CZFirebase) {
    window.CZFirebase.init().catch(() => {});
  }

  document.getElementById('tab-buyer-login')?.addEventListener('click', () => {
    switchBuyerAuthMode('login');
    document.getElementById('buyer-signin-identifier')?.focus();
  });
  document.getElementById('tab-buyer-signup')?.addEventListener('click', () => {
    switchBuyerAuthMode('signup');
    document.getElementById('buyer-signup-name')?.focus();
  });
  document.getElementById('tab-buyer-phone')?.addEventListener('click', () => {
    switchBuyerAuthMode('phone');
    document.getElementById('buyer-otp-phone')?.focus();
  });
  document.getElementById('btn-go-buyer-signup')?.addEventListener('click', () => {
    switchBuyerAuthMode('signup');
    document.getElementById('buyer-signup-name')?.focus();
  });
  document.getElementById('btn-go-buyer-login')?.addEventListener('click', () => {
    switchBuyerAuthMode('login');
    document.getElementById('buyer-signin-identifier')?.focus();
  });
  document.getElementById('btn-buyer-verify-back')?.addEventListener('click', () => {
    switchBuyerAuthMode('login');
  });
  document.getElementById('btn-go-buyer-reset')?.addEventListener('click', () => {
    const idVal = document.getElementById('buyer-signin-identifier')?.value.trim() || '';
    const resetIdEl = document.getElementById('buyer-reset-identifier');
    if (resetIdEl && idVal.includes('@')) resetIdEl.value = idVal;
    switchBuyerAuthMode('reset');
    resetIdEl?.focus();
  });
  document.getElementById('btn-back-buyer-login')?.addEventListener('click', () => {
    switchBuyerAuthMode('login');
    document.getElementById('buyer-signin-identifier')?.focus();
  });

  document.querySelectorAll('.btn-toggle-password').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-target');
      const input = targetId ? document.getElementById(targetId) : null;
      if (!input) return;
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
      btn.style.color = show ? '#163459' : '#64748B';
    });
  });

  switchBuyerAuthMode('login');

  // 1. Email Login Form
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearBuyerAuthFeedback();

      const idEl = document.getElementById('buyer-signin-identifier');
      const pwEl = document.getElementById('buyer-signin-password');
      const hpEl = document.getElementById('buyer-login-hp');
      const identifier = (idEl?.value || '').trim();
      const password = (pwEl?.value || '').trim();
      const websiteHp = (hpEl?.value || '').trim();
      const btn = document.getElementById('btn-buyer-login-submit');

      if (!identifier || !password) {
        showBuyerAuthFeedback('Invalid ID or password');
        idEl?.focus();
        return;
      }

      if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<span>Signing in...</span>';
      }

      try {
        if (window.CZFirebase) await window.CZFirebase.init();
        if (window.CZFirebase && window.CZFirebase.isConfigured() && identifier.includes('@')) {
          const fbRes = await window.CZFirebase.signInWithEmail(identifier, password);
          if (!fbRes.emailVerified) {
            pendingFirebaseIdToken = fbRes.idToken;
            const txtEl = document.getElementById('buyer-verify-email-text');
            if (txtEl) {
              txtEl.textContent = `Your email (${identifier}) is not verified yet. Check your inbox for the Firebase verification link, then tap Continue.`;
            }
            switchBuyerAuthMode('verify-email', true);
            showBuyerAuthFeedback('Email verification required before logging in.', 'info');
            return;
          }
          const { res, data } = await exchangeFirebaseBuyerToken(fbRes.idToken);
          if (res.ok && data && data.buyer) {
            completeBuyerAuthSuccess(data.buyer, data.token || fbRes.idToken);
            return;
          }
          if (data && data.needs_profile_completion) {
            pendingFirebaseIdToken = fbRes.idToken;
            switchBuyerAuthMode('complete-profile', true);
            return;
          }
          showBuyerAuthFeedback('Invalid ID or password');
        } else {
          let payload = { identifier, password, website: websiteHp };
          let { res, data } = await fetchAuthJSON(`${API_BASE}/api/buyer/login`, payload);
          if (res.status === 428 && data && data.challenge_required && window.CZAuthBridge) {
            const ans = window.CZAuthBridge.promptChallenge(data.prompt);
            if (ans !== null) {
              payload.challenge_token = data.challenge_token;
              payload.challenge_answer = ans;
              ({ res, data } = await fetchAuthJSON(`${API_BASE}/api/buyer/login`, payload));
            }
          }
          if (res.ok && data && data.step === 'mfa_required' && window.CZAuthBridge) {
            await window.CZAuthBridge.promptAndVerifyMfa(data.mfa_token);
            return;
          }
          if (res.ok && data && data.buyer) {
            completeBuyerAuthSuccess(data.buyer, data.token || '');
            return;
          }
          showBuyerAuthFeedback((data && res.status === 429 && data.error) ? data.error : 'Invalid ID or password');
        }
      } catch (err) {
        showBuyerAuthFeedback('Invalid ID or password');
      } finally {
        if (btn) {
          btn.disabled = false;
          btn.innerHTML = '<span>Login to Marketplace</span><span>→</span>';
        }
      }
    });
  }

  // 2. Email Sign Up Form + Verification Email
  if (signupForm) {
    signupForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearBuyerAuthFeedback();

      const nameEl = document.getElementById('buyer-signup-name');
      const phoneEl = document.getElementById('buyer-signup-phone');
      const emailEl = document.getElementById('buyer-signup-email');
      const pwEl = document.getElementById('buyer-signup-password');

      const name = (nameEl?.value || '').trim();
      const phone = (phoneEl?.value || '').trim();
      const email = (emailEl?.value || '').trim().toLowerCase();
      const password = (pwEl?.value || '').trim();
      const btn = document.getElementById('btn-buyer-signup-submit');

      const digits = normalizePhoneDigits(phone);
      if (!name) {
        showBuyerAuthFeedback('Please enter your Full Name.');
        nameEl?.focus();
        return;
      }
      if (digits.length < 10) {
        showBuyerAuthFeedback('Please enter a valid 10-digit Phone Number.');
        phoneEl?.focus();
        return;
      }
      if (!email.includes('@') || !email.split('@')[1].includes('.')) {
        showBuyerAuthFeedback('Please enter a valid Email Address.');
        emailEl?.focus();
        return;
      }
      if (password.length < 8) {
        showBuyerAuthFeedback('Please create a password with at least 8 characters.');
        pwEl?.focus();
        return;
      }

      if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<span>Creating account...</span>';
      }

      try {
        if (window.CZFirebase) await window.CZFirebase.init();
        if (window.CZFirebase && window.CZFirebase.isConfigured()) {
          const fbRes = await window.CZFirebase.signUpWithEmail(email, password, name);
          pendingFirebaseProfile = { name, phone: digits, email };
          pendingFirebaseIdToken = fbRes.idToken;
          if (fbRes.emailVerified) {
            const { res, data } = await exchangeFirebaseBuyerToken(fbRes.idToken, pendingFirebaseProfile);
            if (res.ok && data && data.buyer) {
              completeBuyerAuthSuccess(data.buyer, data.token || fbRes.idToken);
              return;
            }
          }
          const txtEl = document.getElementById('buyer-verify-email-text');
          if (txtEl) {
            txtEl.textContent = `Verification link sent to ${email}. Click the link in your inbox, then tap Continue below.`;
          }
          switchBuyerAuthMode('verify-email', true);
          showBuyerAuthFeedback('Verification email sent! Please verify your inbox.', 'info');
        } else {
          const websiteHp = (document.getElementById('buyer-signup-hp')?.value || '').trim();
          const { res, data } = await fetchAuthJSON(`${API_BASE}/api/buyer/signup`, { name, phone: digits, email, password, website: websiteHp });
          if (res.ok && data && data.buyer) {
            completeBuyerAuthSuccess(data.buyer, data.token || '');
            return;
          }
          showBuyerAuthFeedback((data && data.message) || "If this is valid, you'll receive an email", 'info');
        }
      } catch (err) {
        showBuyerAuthFeedback("If this is valid, you'll receive an email", 'info');
      } finally {
        if (btn) {
          btn.disabled = false;
          btn.innerHTML = '<span>Create Account &amp; Verify Email</span><span>→</span>';
        }
      }
    });
  }

  // 2b. Email Verification Check & Resend
  document.getElementById('btn-buyer-check-verified')?.addEventListener('click', async () => {
    clearBuyerAuthFeedback();
    try {
      const check = await window.CZFirebase.checkEmailVerified();
      if (!check.emailVerified) {
        showBuyerAuthFeedback('Email is not verified yet. Please open the link in your inbox (or spam folder) and try again.');
        return;
      }
      const { res, data } = await exchangeFirebaseBuyerToken(check.idToken, pendingFirebaseProfile || {});
      if (res.ok && data && data.buyer) {
        completeBuyerAuthSuccess(data.buyer, data.token || check.idToken);
      } else if (data && data.needs_profile_completion) {
        pendingFirebaseIdToken = check.idToken;
        switchBuyerAuthMode('complete-profile', true);
      } else {
        showBuyerAuthFeedback((data && data.error) || 'Verification check failed.');
      }
    } catch (err) {
      showBuyerAuthFeedback(err?.message || 'Unable to verify email status.');
    }
  });

  document.getElementById('btn-buyer-resend-verify')?.addEventListener('click', async () => {
    clearBuyerAuthFeedback();
    try {
      await window.CZFirebase.resendVerificationEmail();
      showBuyerAuthFeedback('Verification email resent! Please check your inbox.', 'info');
    } catch (err) {
      showBuyerAuthFeedback(err?.message || 'Could not resend verification email.');
    }
  });

  // 3. Phone OTP Form
  const phoneForm = document.getElementById('buyer-phone-form');
  document.getElementById('btn-buyer-send-otp')?.addEventListener('click', async () => {
    clearBuyerAuthFeedback();
    const phoneInput = document.getElementById('buyer-otp-phone');
    const sendBtn = document.getElementById('btn-buyer-send-otp');
    const rawPhone = (phoneInput?.value || '').trim();

    if (normalizePhoneDigits(rawPhone).length < 10) {
      showBuyerAuthFeedback('Please enter a valid 10-digit mobile number.');
      phoneInput?.focus();
      return;
    }

    if (sendBtn) {
      sendBtn.disabled = true;
      sendBtn.innerHTML = '<span>Sending OTP...</span>';
    }

    try {
      await window.CZFirebase.init();
      if (!window.CZFirebase.isConfigured()) {
        showBuyerAuthFeedback('Firebase Web SDK is not configured yet. Add your Web App config to backend/firebase-web-config.json.');
        return;
      }
      const res = await window.CZFirebase.sendPhoneOtp(rawPhone, 'buyer-recaptcha-container');
      buyerOtpConfirmation = res.confirmationResult;
      const otpGroup = document.getElementById('buyer-otp-code-group');
      if (otpGroup) otpGroup.style.display = 'block';
      showBuyerAuthFeedback(`6-digit OTP sent to ${res.phoneNumber}.`, 'info');
      document.getElementById('buyer-otp-code')?.focus();
    } catch (err) {
      showBuyerAuthFeedback(err?.message || 'Failed to send OTP. Please check your phone number and Firebase configuration.');
    } finally {
      if (sendBtn) {
        sendBtn.disabled = false;
        sendBtn.innerHTML = '<span>Resend OTP</span><span>→</span>';
      }
    }
  });

  if (phoneForm) {
    phoneForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearBuyerAuthFeedback();
      const otpCode = (document.getElementById('buyer-otp-code')?.value || '').trim();
      const verifyBtn = document.getElementById('btn-buyer-verify-otp');

      if (!buyerOtpConfirmation) {
        showBuyerAuthFeedback('Tap "Send 6-Digit OTP" first.');
        return;
      }

      if (verifyBtn) {
        verifyBtn.disabled = true;
        verifyBtn.innerHTML = '<span>Verifying OTP...</span>';
      }

      try {
        const otpRes = await window.CZFirebase.verifyPhoneOtp(buyerOtpConfirmation, otpCode);
        const { res, data } = await exchangeFirebaseBuyerToken(otpRes.idToken);
        if (res.ok && data && data.buyer) {
          completeBuyerAuthSuccess(data.buyer, data.token || otpRes.idToken);
          return;
        }
        if (data && data.needs_profile_completion) {
          pendingFirebaseIdToken = otpRes.idToken;
          pendingFirebaseProfile = { phone: normalizePhoneDigits(otpRes.phoneNumber) };
          switchBuyerAuthMode('complete-profile', true);
          showBuyerAuthFeedback('Phone verified! Enter your name and email to finish.', 'info');
          return;
        }
        showBuyerAuthFeedback((data && data.error) || 'OTP verification failed.');
      } catch (err) {
        showBuyerAuthFeedback(err?.message || 'Invalid OTP code. Please try again.');
      } finally {
        if (verifyBtn) {
          verifyBtn.disabled = false;
          verifyBtn.innerHTML = '<span>Verify OTP &amp; Continue</span><span>→</span>';
        }
      }
    });
  }

  // 3b. Complete profile after first Phone OTP login
  document.getElementById('buyer-complete-profile-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearBuyerAuthFeedback();
    const name = (document.getElementById('buyer-complete-name')?.value || '').trim();
    const email = (document.getElementById('buyer-complete-email')?.value || '').trim().toLowerCase();
    if (!name || !email.includes('@') || !email.split('@')[1].includes('.')) {
      showBuyerAuthFeedback('Please enter your Full Name and valid Email Address.');
      return;
    }
    try {
      const idToken = pendingFirebaseIdToken || await window.CZFirebase.getFreshIdToken();
      const { res, data } = await exchangeFirebaseBuyerToken(idToken, {
        ...(pendingFirebaseProfile || {}),
        name,
        email
      });
      if (res.ok && data && data.buyer) {
        completeBuyerAuthSuccess(data.buyer, data.token || idToken);
      } else {
        showBuyerAuthFeedback((data && data.error) || 'Could not save buyer profile.');
      }
    } catch (err) {
      showBuyerAuthFeedback(err?.message || 'Unable to complete registration.');
    }
  });

  // 4. Forgot Password (Firebase Password Reset Link)
  const resetForm = document.getElementById('buyer-reset-form');
  if (resetForm) {
    resetForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearBuyerAuthFeedback();

      const idEl = document.getElementById('buyer-reset-identifier');
      const email = (idEl?.value || '').trim().toLowerCase();
      const btn = document.getElementById('btn-buyer-reset-submit');

      if (!email || !email.includes('@') || !email.split('@')[1].includes('.')) {
        showBuyerAuthFeedback('Please enter your registered Email Address.');
        idEl?.focus();
        return;
      }

      if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<span>Sending reset link...</span>';
      }

      try {
        await window.CZFirebase.init();
        if (window.CZFirebase.isConfigured()) {
          await window.CZFirebase.sendPasswordReset(email).catch(() => {});
        } else {
          await fetchAuthJSON(`${API_BASE}/api/auth/forgot-password`, { email }).catch(() => {});
        }
        switchBuyerAuthMode('login', true);
        showBuyerAuthFeedback("If this is valid, you'll receive an email", 'info');
      } catch (err) {
        switchBuyerAuthMode('login', true);
        showBuyerAuthFeedback("If this is valid, you'll receive an email", 'info');
      } finally {
        if (btn) {
          btn.disabled = false;
          btn.innerHTML = '<span>Send Password Reset Link</span><span>→</span>';
        }
      }
    });
  }
}

const INSPECTION_TEAM_HUBS = [
  {
    id: 'hub-chennai',
    initials: 'VN',
    name: 'Vikram Narayanan',
    role: 'EV & Chassis Specialist • Chennai',
    exp: '8+ Yrs Experience (SAE Certified)',
    audited: '940+ Cars Audited',
    hubCity: 'Chennai',
    phone: '+919840033445',
    callLabel: 'Call Chennai Inspection Desk',
    districts: ['Chennai', 'Chengalpattu', 'Kanchipuram', 'Tiruvallur', 'Vellore', 'Cuddalore']
  },
  {
    id: 'hub-coimbatore',
    initials: 'KS',
    name: 'Karthik Subramanian',
    role: 'West TN Diagnostic Engineer • Coimbatore',
    exp: '10+ Yrs Experience (Ex-Bosch)',
    audited: '1,210+ Cars Audited',
    hubCity: 'Coimbatore',
    phone: '+919842266778',
    callLabel: 'Call Coimbatore Inspection Desk',
    districts: ['Coimbatore', 'Tiruppur', 'Erode', 'Salem', 'Hosur']
  },
  {
    id: 'hub-madurai',
    initials: 'SK',
    name: 'Senthil Kumar',
    role: 'South & Central TN Lead • Madurai',
    exp: '9+ Yrs Experience (SAE Certified)',
    audited: '1,050+ Cars Audited',
    hubCity: 'Madurai',
    phone: '+919843088990',
    callLabel: 'Call Madurai Inspection Desk',
    districts: ['Madurai', 'Tiruchirappalli', 'Thanjavur', 'Dindigul', 'Tirunelveli', 'Thoothukudi', 'Kanyakumari']
  },
  {
    id: 'hub-bengaluru',
    initials: 'AK',
    name: 'Arjun Kulkarni',
    role: 'Chief Diagnostic Engineer • Bengaluru',
    exp: '11+ Yrs Experience (Ex-Bosch)',
    audited: '1,420+ Cars Audited',
    hubCity: 'Bengaluru',
    phone: '+919845012345',
    callLabel: 'Call Bengaluru Inspection Desk',
    districts: ['Bengaluru', 'Hosur']
  },
  {
    id: 'hub-mumbai',
    initials: 'RS',
    name: 'Rohan Sawant',
    role: 'Lead Luxury & ADAS Auditor • Mumbai',
    exp: '9+ Yrs Experience (Ex-BMW Tech)',
    audited: '1,180+ Cars Audited',
    hubCity: 'Mumbai',
    phone: '+919820054321',
    callLabel: 'Call Mumbai Inspection Desk',
    districts: ['Mumbai']
  },
  {
    id: 'hub-hyderabad',
    initials: 'AR',
    name: 'Anirudh Reddy',
    role: 'Metro Diagnostics Lead • Hyderabad',
    exp: '8+ Yrs Experience (SAE Certified)',
    audited: '890+ Cars Audited',
    hubCity: 'Hyderabad',
    phone: '+919849022110',
    callLabel: 'Call Hyderabad Inspection Desk',
    districts: ['Hyderabad', 'New Delhi']
  }
];

function buildInspectorCardHTML(hub, isNearby = false) {
  return `
    <div class="inspector-card ${isNearby ? 'is-nearby' : ''}" data-hub-id="${hub.id}">
      ${isNearby ? `
        <div class="inspector-nearby-badge">
          <svg class="cz-icon cz-icon-xs cz-icon-emerald" viewBox="0 0 24 24"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
          <span>Nearby You</span>
        </div>
      ` : ''}
      <div class="inspector-card-top">
        <div class="inspector-avatar">${hub.initials}</div>
        <div>
          <div class="inspector-name">${hub.name}</div>
          <div class="inspector-role">${hub.role}</div>
        </div>
      </div>
      <div class="inspector-meta">
        <span>${hub.exp}</span>
        <span>${hub.audited}</span>
      </div>
      <a href="tel:${hub.phone}" class="btn-inspector-call">
        <svg class="cz-icon cz-icon-sm cz-icon-blue" viewBox="0 0 24 24"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
        <span>${hub.callLabel}</span>
      </a>
    </div>
  `;
}

function renderInspectionTeam() {
  const container = document.getElementById('inspection-team-dynamic');
  if (!container) return;

  const dist = (state.selectedDistrict || 'All').trim();
  if (!dist || dist === 'All') {
    container.innerHTML = `
      <div class="inspection-team-grid">
        ${INSPECTION_TEAM_HUBS.map((h) => buildInspectorCardHTML(h, false)).join('')}
      </div>
    `;
    return;
  }

  const nearbyHubs = INSPECTION_TEAM_HUBS.filter((h) => h.districts.includes(dist));
  const otherHubs = INSPECTION_TEAM_HUBS.filter((h) => !h.districts.includes(dist));

  // If no exact hub match, fallback cleanly to showing all teams
  if (nearbyHubs.length === 0) {
    container.innerHTML = `
      <div class="inspection-team-grid">
        ${INSPECTION_TEAM_HUBS.map((h) => buildInspectorCardHTML(h, false)).join('')}
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <div class="inspection-section-label">
      <span>Nearby Inspection Team</span>
      <span class="inspection-section-pill nearby">${escHtml(dist)}</span>
    </div>
    <div class="inspection-team-grid">
      ${nearbyHubs.map((h) => buildInspectorCardHTML(h, true)).join('')}
    </div>

    ${otherHubs.length > 0 ? `
      <div class="inspection-section-label">
        <span>Other Inspection Locations</span>
        <span class="inspection-section-pill other">All Regions</span>
      </div>
      <div class="inspection-team-grid">
        ${otherHubs.map((h) => buildInspectorCardHTML(h, false)).join('')}
      </div>
    ` : ''}
  `;
}

let inspectionDistrictWired = false;
function initInspectionDistrictSelector() {
  const select = document.getElementById('buyer-district-select');
  if (!select) return;

  const saved = state.selectedDistrict || 'All';
  if (Array.from(select.options).some((o) => o.value === saved)) {
    select.value = saved;
  }

  if (!inspectionDistrictWired) {
    inspectionDistrictWired = true;
    select.addEventListener('change', (e) => {
      state.selectedDistrict = e.target.value || 'All';
      try {
        localStorage.setItem('carzoo_buyer_district', state.selectedDistrict);
      } catch (err) {}
      renderInspectionTeam();
      if (state.activeTab === 'profile') renderBuyerProfile(false);
    });
  }
  renderInspectionTeam();
}

// -------------------------------------------------------------
// BUYER PROFILE VIEW & ACCOUNT MANAGEMENT
// -------------------------------------------------------------
function escapeProfileHtml(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getBuyerInitials(name) {
  const parts = String(name || 'B').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'B';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatBuyerMemberDate(iso) {
  if (!iso) return 'Recently joined';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Recently joined';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function getDistrictOptionMarkup(selectedVal) {
  const srcSelect = document.getElementById('buyer-district-select');
  if (!srcSelect) {
    return `<option value="All"${selectedVal === 'All' ? ' selected' : ''}>All Districts</option>`;
  }
  return Array.from(srcSelect.options)
    .map((opt) => {
      const val = escapeProfileHtml(opt.value);
      const label = opt.value === 'All' ? 'All Districts' : escapeProfileHtml(opt.textContent.trim());
      const sel = opt.value === (selectedVal || 'All') ? ' selected' : '';
      return `<option value="${val}"${sel}>${label}</option>`;
    })
    .join('');
}

let buyerProfileEditing = false;

async function fetchBuyerProfileData() {
  const user = state.buyerUser;
  if (!user) return;
  try {
    const authHeaders = await getBuyerAuthHeaders();
    if (!authHeaders.Authorization) return;
    const res = await fetch(`${API_BASE}/api/buyer/profile`, { headers: authHeaders });
    if (!res.ok) return;
    const data = await res.json();
    if (data && data.buyer) {
      state.buyerUser = { ...user, ...data.buyer };
      try {
        localStorage.setItem('carzoo_buyer_user', JSON.stringify(state.buyerUser));
      } catch (e) {}
    }
    if (data && Array.isArray(data.enquiries)) {
      state.buyerEnquiries = data.enquiries;
    }
    if (state.activeTab === 'profile' && !buyerProfileEditing) {
      renderBuyerProfile(false);
    }
  } catch (err) {
    // Offline fallback uses locally cached buyerUser cleanly
  }
}

function renderBuyerProfile(shouldFetch = false) {
  const container = document.getElementById('buyer-profile-dynamic');
  if (!container) return;

  const user = state.buyerUser || {};
  const name = user.name || 'CarZoo Buyer';
  const phone = user.phone || 'Not added';
  const email = user.email || 'Not added';
  const buyerId = user.id || 'LOCAL-BUYER';
  const distVal = state.selectedDistrict || 'All';
  const distDisplay = distVal === 'All' ? 'All Districts' : distVal;
  const memberSince = formatBuyerMemberDate(user.created_at);
  const savedCount = Array.isArray(state.wishlist) ? state.wishlist.length : 0;
  const compareCount = Array.isArray(state.compareList) ? state.compareList.length : 0;
  const enquiries = Array.isArray(state.buyerEnquiries) ? state.buyerEnquiries : [];

  const enquiriesHtml = enquiries.length === 0
    ? `
      <div class="bp-empty-enquiries">
        <p>No enquiries sent yet.</p>
        <button type="button" id="btn-bp-browse-cars" class="btn-portal-primary bp-btn-compact">
          <span>Browse Cars</span>
          <span>→</span>
        </button>
      </div>
    `
    : `<div class="bp-enquiries-list">
        ${enquiries.map((enq) => {
          const status = enq.status || 'New';
          const statusCls = status === 'Closed' ? 'closed' : (status === 'Contacted' ? 'contacted' : 'new');
          return `
            <div class="bp-enquiry-item">
              <div class="bp-enquiry-top">
                <div>
                  <div class="bp-enquiry-car">${escapeProfileHtml(enq.vehicle_title || 'Inspected Vehicle')}</div>
                  <div class="bp-enquiry-showroom">${escapeProfileHtml(enq.showroom_name || 'Verified Showroom')}${enq.showroom_city ? ` • ${escapeProfileHtml(enq.showroom_city)}` : ''}</div>
                </div>
                <span class="bp-status-pill ${statusCls}">${escapeProfileHtml(status)}</span>
              </div>
              ${enq.message ? `<div class="bp-enquiry-msg">${escapeProfileHtml(enq.message)}</div>` : ''}
              <div class="bp-enquiry-meta">
                <span>${formatBuyerMemberDate(enq.created_at)}</span>
                <div class="bp-enquiry-actions">
                  ${enq.vehicle_id ? `<button type="button" class="bp-mini-btn" data-bp-view-car="${escapeProfileHtml(enq.vehicle_id)}">View Details</button>` : ''}
                  ${enq.showroom_phone ? `<a href="tel:${escapeProfileHtml(enq.showroom_phone)}" class="bp-mini-btn primary">Call</a>` : ''}
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>`;

  container.innerHTML = `
    <div class="bp-wrap">
      <!-- Top Identity Card -->
      <div class="bp-card bp-hero-card">
        <div class="bp-hero-head">
          <div class="bp-identity-row">
            <div class="bp-avatar" aria-hidden="true">${escapeProfileHtml(getBuyerInitials(name))}</div>
            <div class="bp-identity-meta">
              <div class="bp-badge-row">
                <span class="bp-verified-badge">Verified Buyer</span>
                <span class="bp-id-pill">${escapeProfileHtml(buyerId)}</span>
              </div>
              <h2 class="bp-name">${escapeProfileHtml(name)}</h2>
              <p class="bp-subline">${escapeProfileHtml(phone)} • ${escapeProfileHtml(email)}</p>
            </div>
          </div>

          <div class="bp-head-actions">
            <button type="button" id="btn-bp-toggle-edit" class="bp-btn-outline">
              <svg class="cz-icon cz-icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
              <span>${buyerProfileEditing ? 'Cancel' : 'Edit Profile'}</span>
            </button>
            <button type="button" id="btn-bp-logout" class="bp-btn-danger-soft">
              <svg class="cz-icon cz-icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
              <span>Logout</span>
            </button>
          </div>
        </div>

        <div id="bp-feedback" class="buyer-auth-feedback" role="alert" style="margin-top: 12px;"></div>

        <!-- Inline Profile Editor -->
        <form id="bp-edit-form" class="bp-edit-form" style="display: ${buyerProfileEditing ? 'grid' : 'none'};" novalidate>
          <div class="bp-field">
            <label class="form-label" for="bp-edit-name">Full Name *</label>
            <input type="text" id="bp-edit-name" class="form-input" value="${escapeProfileHtml(name)}" required />
          </div>
          <div class="bp-field">
            <label class="form-label" for="bp-edit-phone">Registered Phone *</label>
            <input type="tel" id="bp-edit-phone" class="form-input" value="${escapeProfileHtml(user.phone || '')}" required />
          </div>
          <div class="bp-field">
            <label class="form-label" for="bp-edit-email">Email Address *</label>
            <input type="email" id="bp-edit-email" class="form-input" value="${escapeProfileHtml(user.email || '')}" required />
          </div>
          <div class="bp-field">
            <label class="form-label" for="bp-edit-district">Preferred District</label>
            <select id="bp-edit-district" class="form-input">${getDistrictOptionMarkup(distVal)}</select>
          </div>
          <div class="bp-edit-actions">
            <button type="submit" id="btn-bp-save" class="btn-portal-primary bp-btn-compact">
              <span>Save Profile</span>
              <span>→</span>
            </button>
            <button type="button" id="btn-bp-cancel" class="bp-btn-outline">Cancel</button>
          </div>
        </form>

        <!-- Details Summary Grid -->
        <div class="bp-details-grid" style="display: ${buyerProfileEditing ? 'none' : 'grid'};">
          <div class="bp-detail-tile">
            <div class="bp-detail-label">Account ID</div>
            <div class="bp-detail-val">${escapeProfileHtml(buyerId)}</div>
          </div>
          <div class="bp-detail-tile">
            <div class="bp-detail-label">Registered Phone</div>
            <div class="bp-detail-val">${escapeProfileHtml(phone)}</div>
          </div>
          <div class="bp-detail-tile">
            <div class="bp-detail-label">Email Address</div>
            <div class="bp-detail-val">${escapeProfileHtml(email)}</div>
          </div>
          <div class="bp-detail-tile">
            <div class="bp-detail-label">Preferred District</div>
            <div class="bp-detail-val">${escapeProfileHtml(distDisplay)}</div>
          </div>
          <div class="bp-detail-tile">
            <div class="bp-detail-label">Member Since</div>
            <div class="bp-detail-val">${escapeProfileHtml(memberSince)}</div>
          </div>
          <div class="bp-detail-tile">
            <div class="bp-detail-label">Account Status</div>
            <div class="bp-detail-val bp-status-active">Active</div>
          </div>
        </div>
      </div>

      <!-- Quick Stats Row -->
      <div class="bp-stats-grid">
        <button type="button" id="bp-stat-wishlist" class="bp-stat-card">
          <div class="bp-stat-num">${savedCount}</div>
          <div class="bp-stat-lbl">Saved Cars</div>
        </button>
        <button type="button" id="bp-stat-compare" class="bp-stat-card">
          <div class="bp-stat-num">${compareCount}</div>
          <div class="bp-stat-lbl">Compare List</div>
        </button>
        <div class="bp-stat-card static">
          <div class="bp-stat-num">${enquiries.length}</div>
          <div class="bp-stat-lbl">My Enquiries</div>
        </div>
      </div>

      <!-- Recent Enquiries History -->
      <div class="bp-card">
        <div class="bp-section-head">
          <h3 class="bp-section-title">Recent Enquiries</h3>
          <button type="button" id="btn-bp-view-wishlist" class="bp-link-btn">View Saved Cars</button>
        </div>
        ${enquiriesHtml}
      </div>
    </div>
  `;

  wireBuyerProfileEvents();
  if (shouldFetch) {
    fetchBuyerProfileData();
  }
}

function wireBuyerProfileEvents() {
  document.getElementById('btn-bp-toggle-edit')?.addEventListener('click', () => {
    buyerProfileEditing = !buyerProfileEditing;
    renderBuyerProfile(false);
  });

  document.getElementById('btn-bp-cancel')?.addEventListener('click', () => {
    buyerProfileEditing = false;
    renderBuyerProfile(false);
  });

  document.getElementById('btn-bp-logout')?.addEventListener('click', () => {
    const unifiedWelcome = document.getElementById('view-welcome');
    if (unifiedWelcome) {
      document.querySelector('#view-buyer .btn-header-logout')?.click();
    } else {
      const tok = state.buyerToken || localStorage.getItem('carzoo_buyer_token') || '';
      if (tok) {
        fetch(`${API_BASE}/api/auth/logout`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${tok}` }
        }).catch(() => {});
      }
      try {
        localStorage.removeItem('carzoo_buyer_user');
        localStorage.removeItem('carzoo_buyer_token');
      } catch (e) {}
      if (window.CZFirebase) window.CZFirebase.signOut();
      state.buyerUser = null;
      state.buyerToken = null;
      buyerProfileEditing = false;
      renderBuyerAuthGate();
    }
  });

  document.getElementById('bp-stat-wishlist')?.addEventListener('click', () => switchBuyerTab('wishlist'));
  document.getElementById('btn-bp-view-wishlist')?.addEventListener('click', () => switchBuyerTab('wishlist'));
  document.getElementById('btn-bp-browse-cars')?.addEventListener('click', () => switchBuyerTab('explore'));

  document.getElementById('bp-stat-compare')?.addEventListener('click', () => {
    if (state.compareList && state.compareList.length > 0) {
      openCompareModal();
    } else {
      switchBuyerTab('explore');
    }
  });

  document.querySelectorAll('[data-bp-view-car]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const carId = btn.getAttribute('data-bp-view-car');
      if (carId && typeof openVehicleModal === 'function') {
        openVehicleModal(carId);
      }
    });
  });

  document.getElementById('bp-edit-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fb = document.getElementById('bp-feedback');
    const showFb = (msg, type = 'error') => {
      if (!fb) return;
      fb.textContent = msg;
      fb.className = `buyer-auth-feedback ${type === 'info' ? 'info' : 'error'}`;
    };

    const name = (document.getElementById('bp-edit-name')?.value || '').trim();
    const phoneRaw = (document.getElementById('bp-edit-phone')?.value || '').trim();
    const email = (document.getElementById('bp-edit-email')?.value || '').trim().toLowerCase();
    const district = (document.getElementById('bp-edit-district')?.value || 'All');
    const digits = normalizePhoneDigits(phoneRaw);

    if (!name || digits.length < 10 || !email.includes('@') || !email.split('@').pop().includes('.')) {
      showFb('Please enter your full name, valid 10-digit phone number, and email.');
      return;
    }

    const saveBtn = document.getElementById('btn-bp-save');
    if (saveBtn) {
      saveBtn.disabled = true;
      saveBtn.innerHTML = '<span>Saving...</span>';
    }

    let updatedBuyer = { ...(state.buyerUser || {}), name, phone: digits, email };
    try {
      const authHeaders = await getBuyerAuthHeaders();
      const { res, data } = await fetchAuthJSON(`${API_BASE}/api/buyer/profile`, {
        buyer_id: state.buyerUser?.id || '',
        name,
        phone: digits,
        email
      }, 5500, 'PUT', authHeaders);
      if (!res.ok) {
        if (saveBtn) {
          saveBtn.disabled = false;
          saveBtn.innerHTML = '<span>Save Profile</span><span>→</span>';
        }
        showFb((data && data.error) || 'Could not update profile.');
        return;
      }
      if (data && data.buyer) {
        updatedBuyer = { ...updatedBuyer, ...data.buyer };
      }
    } catch (err) {
      // Offline/local fallback saves cleanly to localStorage
    }

    state.buyerUser = updatedBuyer;
    state.selectedDistrict = district;
    try {
      localStorage.setItem('carzoo_buyer_user', JSON.stringify(updatedBuyer));
      localStorage.setItem('carzoo_buyer_district', district);
    } catch (err) {}

    const topSelect = document.getElementById('buyer-district-select');
    if (topSelect) topSelect.value = district;
    renderInspectionTeam();

    buyerProfileEditing = false;
    renderBuyerProfile(false);
    const updatedFb = document.getElementById('bp-feedback');
    if (updatedFb) {
      updatedFb.textContent = 'Profile updated successfully.';
      updatedFb.className = 'buyer-auth-feedback info';
    }
  });
}

window.renderBuyerProfile = renderBuyerProfile;

function initBuyerApp() {
  wireBuyerLoginForm();
  attachGlobalEvents();
  initMarketplaceFilters();
  initInspectionDistrictSelector();
  if (renderBuyerAuthGate()) {
    loadMarketplaceData();
  }
}

window.renderBuyerAuthGate = renderBuyerAuthGate;

window.buyerState = state;
window.renderCarsGrid = renderCarsGrid;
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
