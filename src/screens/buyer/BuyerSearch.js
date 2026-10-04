import { Icons } from '../../components/icons.js';
import { renderBottomNav, attachBottomNavEvents } from '../../components/BottomNav.js';
import { renderVehicleCard, attachVehicleCardEvents } from '../../components/VehicleCard.js';
import { store } from '../../state/store.js';

let filterState = {
  query: '',
  type: 'All', // 'All' | 'Car' | 'Bike'
  brand: 'All',
  minPrice: 0,
  maxPrice: 5000000,
  minYear: 2018,
  maxYear: 2026,
  fuel: 'All',
  transmission: 'All',
  kmFilter: 'All', // 'All' | 20000 | 50000 | 100000
  city: 'All'
};

let isFilterDrawerOpen = false;

export function renderBuyerSearch() {
  const state = store.getState();
  const params = state.screenParams || {};

  // Initialize filters from navigation params if present
  if (params.type && filterState.type === 'All') filterState.type = params.type;
  if (params.brand && filterState.brand === 'All') filterState.brand = params.brand;
  if (params.openFilters) {
    isFilterDrawerOpen = true;
    params.openFilters = false;
  }

  // Filter available vehicles only
  const allAvailable = state.vehicles.filter((v) => v.status === 'Available');

  // Apply filters
  const results = allAvailable.filter((veh) => {
    // Search query (Brand, Model, Location)
    if (filterState.query) {
      const q = filterState.query.toLowerCase();
      const match =
        veh.brand.toLowerCase().includes(q) ||
        veh.model.toLowerCase().includes(q) ||
        (veh.variant && veh.variant.toLowerCase().includes(q)) ||
        (veh.city && veh.city.toLowerCase().includes(q)) ||
        (veh.dealerLocation && veh.dealerLocation.toLowerCase().includes(q));
      if (!match) return false;
    }

    // Vehicle Type
    if (filterState.type !== 'All' && veh.type !== filterState.type) {
      return false;
    }

    // Brand
    if (filterState.brand !== 'All' && veh.brand.toLowerCase() !== filterState.brand.toLowerCase()) {
      return false;
    }

    // Price
    if (veh.price < filterState.minPrice || veh.price > filterState.maxPrice) {
      return false;
    }

    // Year
    if (veh.year < filterState.minYear || veh.year > filterState.maxYear) {
      return false;
    }

    // Fuel
    if (filterState.fuel !== 'All' && veh.fuel !== filterState.fuel) {
      return false;
    }

    // Transmission
    if (filterState.transmission !== 'All' && veh.transmission !== filterState.transmission) {
      return false;
    }

    // KM Driven
    if (filterState.kmFilter !== 'All') {
      if (veh.kmDriven > parseInt(filterState.kmFilter)) return false;
    }

    // Location / City
    if (filterState.city !== 'All') {
      if (!veh.city?.toLowerCase().includes(filterState.city.toLowerCase()) &&
          !veh.dealerLocation?.toLowerCase().includes(filterState.city.toLowerCase())) {
        return false;
      }
    }

    return true;
  });

  const brandsList = [
    'Maruti Suzuki',
    'Hyundai',
    'Tata',
    'Honda',
    'Toyota',
    'Mahindra',
    'BMW',
    'Mercedes-Benz',
    'Royal Enfield',
    'Yamaha',
    'KTM'
  ];

  const hasActiveFilters =
    filterState.type !== 'All' ||
    filterState.brand !== 'All' ||
    filterState.fuel !== 'All' ||
    filterState.transmission !== 'All' ||
    filterState.kmFilter !== 'All' ||
    filterState.city !== 'All' ||
    filterState.minPrice > 0 ||
    filterState.maxPrice < 5000000;

  return `
    <div class="screen-scroll-container">
      <!-- Search Header -->
      <div style="background: var(--bg-surface); padding: 12px 16px 8px; border-bottom: 1px solid var(--border-light); position: sticky; top: 0; z-index: 40;">
        <div style="display: flex; align-items: center; gap: 10px;">
          <button class="icon-btn" id="search-back-btn" title="Back">
            ${Icons.arrowLeft(20)}
          </button>
          
          <div class="buyer-search-bar" style="margin: 0; flex: 1;">
            <span style="color: var(--text-muted);">${Icons.search(18)}</span>
            <input 
              type="text" 
              id="search-input-field" 
              placeholder="Search by brand, model, city..." 
              value="${filterState.query}"
              autofocus 
            />
            ${
              filterState.query
                ? `<button id="clear-search-query-btn" style="background:none; border:none; color: var(--text-muted); cursor:pointer;">${Icons.x(16)}</button>`
                : ''
            }
          </div>

          <button class="icon-btn ${hasActiveFilters ? 'has-active' : ''}" id="open-filter-drawer-btn" title="Filter Vehicles" style="${hasActiveFilters ? 'border-color: var(--primary); color: var(--primary); background: #eff6ff;' : ''}">
            ${Icons.sliders(18)}
          </button>
        </div>

        <!-- Quick Category Switch Chips -->
        <div style="display: flex; gap: 8px; padding-top: 10px; overflow-x: auto;">
          <button class="brand-chip ${filterState.type === 'All' ? 'active' : ''}" data-quick-type="All">All Rides</button>
          <button class="brand-chip ${filterState.type === 'Car' ? 'active' : ''}" data-quick-type="Car">🚗 Cars</button>
          <button class="brand-chip ${filterState.type === 'Bike' ? 'active' : ''}" data-quick-type="Bike">🏍️ Bikes</button>
          ${
            hasActiveFilters
              ? `<button class="brand-chip" id="quick-reset-filters" style="background: #fef2f2; color: #dc2626; border-color: #fecaca;">✕ Reset</button>`
              : ''
          }
        </div>
      </div>

      <!-- Results Count & Active Tags -->
      <div style="padding: 12px 16px 4px; display: flex; justify-content: space-between; align-items: center;">
        <span style="font-size: 0.8rem; font-weight: 700; color: var(--text-main);">
          ${results.length} Vehicles Found
        </span>
        <button id="filter-btn-subtext" style="background: none; border: none; font-size: 0.76rem; color: var(--primary); font-weight: 600; cursor: pointer; display: flex; align-items: center; gap: 4px;">
          ${Icons.sliders(14)} Filter Options
        </button>
      </div>

      <!-- Vehicle Cards Grid -->
      <div class="marketplace-grid" style="padding-top: 8px;">
        ${
          results.length === 0
            ? `
              <div class="empty-state">
                <div class="empty-icon">${Icons.search(32)}</div>
                <h3 class="empty-title">No vehicles match filters</h3>
                <p class="empty-desc">Try clearing some filter criteria or searching for different models.</p>
                <button class="btn btn-primary btn-sm" id="empty-reset-filters-btn">
                  Reset All Filters
                </button>
              </div>
            `
            : results.map((v) => renderVehicleCard(v)).join('')
        }
      </div>

      <!-- Full Filter Bottom Sheet / Modal -->
      <div class="modal-backdrop ${isFilterDrawerOpen ? 'open' : ''}" id="filter-modal">
        <div class="bottom-sheet" style="max-height: 88vh;">
          <div class="sheet-handle"></div>

          <div class="sheet-header">
            <h3 class="sheet-title">Filter Vehicles</h3>
            <button class="icon-btn" id="close-filters-btn">
              ${Icons.x(18)}
            </button>
          </div>

          <!-- 1. Vehicle Type -->
          <div class="form-group">
            <label class="form-label">Vehicle Type</label>
            <div class="tab-pills">
              <button type="button" class="tab-pill ${filterState.type === 'All' ? 'active' : ''}" data-filter-type="All">All</button>
              <button type="button" class="tab-pill ${filterState.type === 'Car' ? 'active' : ''}" data-filter-type="Car">🚗 Car</button>
              <button type="button" class="tab-pill ${filterState.type === 'Bike' ? 'active' : ''}" data-filter-type="Bike">🏍️ Bike</button>
            </div>
          </div>

          <!-- 2. Brand -->
          <div class="form-group">
            <label class="form-label">Brand</label>
            <select id="filter-brand-select" class="form-select">
              <option value="All" ${filterState.brand === 'All' ? 'selected' : ''}>All Brands</option>
              ${brandsList
                .map(
                  (b) => `
                <option value="${b}" ${filterState.brand === b ? 'selected' : ''}>${b}</option>
              `
                )
                .join('')}
            </select>
          </div>

          <!-- 3. Price Range -->
          <div class="form-group">
            <div class="form-label">
              <span>Price Range</span>
              <span id="price-range-label" style="color: var(--primary); font-weight: 700;">
                Up to ₹${(filterState.maxPrice / 100000).toFixed(1)} Lakh
              </span>
            </div>
            <input 
              type="range" 
              id="filter-max-price-range" 
              min="50000" 
              max="5000000" 
              step="50000" 
              value="${filterState.maxPrice}" 
              style="width: 100%; accent-color: var(--primary);" 
            />
            <div style="display: flex; justify-content: space-between; font-size: 0.7rem; color: var(--text-muted); margin-top: 4px;">
              <span>₹50K</span>
              <span>₹25 Lakh</span>
              <span>₹50 Lakh</span>
            </div>
          </div>

          <!-- 4. Manufacturing Year -->
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Min Year</label>
              <select id="filter-min-year-select" class="form-select">
                <option value="2015" ${filterState.minYear === 2015 ? 'selected' : ''}>2015</option>
                <option value="2018" ${filterState.minYear === 2018 ? 'selected' : ''}>2018</option>
                <option value="2020" ${filterState.minYear === 2020 ? 'selected' : ''}>2020</option>
                <option value="2022" ${filterState.minYear === 2022 ? 'selected' : ''}>2022</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Max Year</label>
              <select id="filter-max-year-select" class="form-select">
                <option value="2026" selected>2026</option>
              </select>
            </div>
          </div>

          <!-- 5. Fuel Type -->
          <div class="form-group">
            <label class="form-label">Fuel Type</label>
            <select id="filter-fuel-select" class="form-select">
              <option value="All" ${filterState.fuel === 'All' ? 'selected' : ''}>All Fuel Types</option>
              <option value="Petrol" ${filterState.fuel === 'Petrol' ? 'selected' : ''}>Petrol</option>
              <option value="Diesel" ${filterState.fuel === 'Diesel' ? 'selected' : ''}>Diesel</option>
              <option value="CNG" ${filterState.fuel === 'CNG' ? 'selected' : ''}>CNG</option>
              <option value="Electric" ${filterState.fuel === 'Electric' ? 'selected' : ''}>Electric</option>
              <option value="Hybrid" ${filterState.fuel === 'Hybrid' ? 'selected' : ''}>Hybrid</option>
            </select>
          </div>

          <!-- 6. Transmission -->
          <div class="form-group">
            <label class="form-label">Transmission</label>
            <div class="tab-pills">
              <button type="button" class="tab-pill ${filterState.transmission === 'All' ? 'active' : ''}" data-filter-trans="All">All</button>
              <button type="button" class="tab-pill ${filterState.transmission === 'Manual' ? 'active' : ''}" data-filter-trans="Manual">Manual</button>
              <button type="button" class="tab-pill ${filterState.transmission === 'Automatic' ? 'active' : ''}" data-filter-trans="Automatic">Automatic</button>
            </div>
          </div>

          <!-- 7. KM Driven -->
          <div class="form-group">
            <label class="form-label">KM Driven</label>
            <select id="filter-km-select" class="form-select">
              <option value="All" ${filterState.kmFilter === 'All' ? 'selected' : ''}>Any KM</option>
              <option value="20000" ${filterState.kmFilter === '20000' ? 'selected' : ''}>Under 20,000 km</option>
              <option value="50000" ${filterState.kmFilter === '50000' ? 'selected' : ''}>Under 50,000 km</option>
              <option value="100000" ${filterState.kmFilter === '100000' ? 'selected' : ''}>Under 1,00,000 km</option>
            </select>
          </div>

          <!-- 8. Location / City -->
          <div class="form-group">
            <label class="form-label">Showroom Location</label>
            <select id="filter-city-select" class="form-select">
              <option value="All" ${filterState.city === 'All' ? 'selected' : ''}>All Locations</option>
              <option value="New Delhi" ${filterState.city === 'New Delhi' ? 'selected' : ''}>New Delhi</option>
              <option value="Mumbai" ${filterState.city === 'Mumbai' ? 'selected' : ''}>Mumbai</option>
              <option value="Bengaluru" ${filterState.city === 'Bengaluru' ? 'selected' : ''}>Bengaluru</option>
              <option value="Chennai" ${filterState.city === 'Chennai' ? 'selected' : ''}>Chennai</option>
            </select>
          </div>

          <!-- Buttons: Apply Filters & Reset -->
          <div style="display: flex; gap: 12px; margin-top: 20px;">
            <button type="button" id="reset-filters-btn" class="btn btn-outline" style="flex: 1;">
              Reset
            </button>
            <button type="button" id="apply-filters-btn" class="btn btn-primary" style="flex: 2;">
              Apply Filters
            </button>
          </div>
        </div>
      </div>
    </div>

    ${renderBottomNav('buyer_search')}
  `;
}

export function attachBuyerSearchEvents(container) {
  attachBottomNavEvents(container);
  attachVehicleCardEvents(container);

  // Back button
  container.querySelector('#search-back-btn')?.addEventListener('click', () => {
    store.goBack('buyer_home');
  });

  // Search input change
  const searchInput = container.querySelector('#search-input-field');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      filterState.query = e.target.value;
      container.innerHTML = renderBuyerSearch();
      attachBuyerSearchEvents(container);
      const newInput = container.querySelector('#search-input-field');
      if (newInput) {
        newInput.focus();
        newInput.setSelectionRange(newInput.value.length, newInput.value.length);
      }
    });
  }

  // Clear query button
  container.querySelector('#clear-search-query-btn')?.addEventListener('click', () => {
    filterState.query = '';
    container.innerHTML = renderBuyerSearch();
    attachBuyerSearchEvents(container);
  });

  // Quick category switch
  container.querySelectorAll('[data-quick-type]').forEach((btn) => {
    btn.addEventListener('click', () => {
      filterState.type = btn.getAttribute('data-quick-type');
      container.innerHTML = renderBuyerSearch();
      attachBuyerSearchEvents(container);
    });
  });

  // Quick reset
  container.querySelector('#quick-reset-filters')?.addEventListener('click', () => {
    resetFilters();
    container.innerHTML = renderBuyerSearch();
    attachBuyerSearchEvents(container);
  });
  container.querySelector('#empty-reset-filters-btn')?.addEventListener('click', () => {
    resetFilters();
    container.innerHTML = renderBuyerSearch();
    attachBuyerSearchEvents(container);
  });

  // Filter drawer toggle
  const openFilterBtn = container.querySelector('#open-filter-drawer-btn');
  const filterSubtext = container.querySelector('#filter-btn-subtext');
  const closeFilterBtn = container.querySelector('#close-filters-btn');

  if (openFilterBtn) openFilterBtn.addEventListener('click', () => toggleFilterModal(true, container));
  if (filterSubtext) filterSubtext.addEventListener('click', () => toggleFilterModal(true, container));
  if (closeFilterBtn) closeFilterBtn.addEventListener('click', () => toggleFilterModal(false, container));

  // Range slider label
  const rangeInput = container.querySelector('#filter-max-price-range');
  const rangeLabel = container.querySelector('#price-range-label');
  if (rangeInput && rangeLabel) {
    rangeInput.addEventListener('input', (e) => {
      rangeLabel.textContent = `Up to ₹${(e.target.value / 100000).toFixed(1)} Lakh`;
    });
  }

  // Filter Type pills in modal
  container.querySelectorAll('[data-filter-type]').forEach((pill) => {
    pill.addEventListener('click', () => {
      container.querySelectorAll('[data-filter-type]').forEach((p) => p.classList.remove('active'));
      pill.classList.add('active');
    });
  });

  // Filter Transmission pills in modal
  container.querySelectorAll('[data-filter-trans]').forEach((pill) => {
    pill.addEventListener('click', () => {
      container.querySelectorAll('[data-filter-trans]').forEach((p) => p.classList.remove('active'));
      pill.classList.add('active');
    });
  });

  // Reset in Modal
  container.querySelector('#reset-filters-btn')?.addEventListener('click', () => {
    resetFilters();
    toggleFilterModal(false, container);
  });

  // Apply in Modal
  container.querySelector('#apply-filters-btn')?.addEventListener('click', () => {
    const activeTypePill = container.querySelector('[data-filter-type].active');
    if (activeTypePill) filterState.type = activeTypePill.getAttribute('data-filter-type');

    const brandSelect = container.querySelector('#filter-brand-select');
    if (brandSelect) filterState.brand = brandSelect.value;

    const maxPriceInput = container.querySelector('#filter-max-price-range');
    if (maxPriceInput) filterState.maxPrice = parseInt(maxPriceInput.value);

    const minYearSelect = container.querySelector('#filter-min-year-select');
    if (minYearSelect) filterState.minYear = parseInt(minYearSelect.value);

    const fuelSelect = container.querySelector('#filter-fuel-select');
    if (fuelSelect) filterState.fuel = fuelSelect.value;

    const activeTransPill = container.querySelector('[data-filter-trans].active');
    if (activeTransPill) filterState.transmission = activeTransPill.getAttribute('data-filter-trans');

    const kmSelect = container.querySelector('#filter-km-select');
    if (kmSelect) filterState.kmFilter = kmSelect.value;

    const citySelect = container.querySelector('#filter-city-select');
    if (citySelect) filterState.city = citySelect.value;

    toggleFilterModal(false, container);
  });
}

function toggleFilterModal(open, container) {
  isFilterDrawerOpen = open;
  container.innerHTML = renderBuyerSearch();
  attachBuyerSearchEvents(container);
}

function resetFilters() {
  filterState = {
    query: '',
    type: 'All',
    brand: 'All',
    minPrice: 0,
    maxPrice: 5000000,
    minYear: 2018,
    maxYear: 2026,
    fuel: 'All',
    transmission: 'All',
    kmFilter: 'All',
    city: 'All'
  };
}
