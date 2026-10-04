import { Icons } from '../../components/icons.js';
import { renderBottomNav, attachBottomNavEvents } from '../../components/BottomNav.js';
import { renderVehicleCard, attachVehicleCardEvents, formatPrice, formatKM } from '../../components/VehicleCard.js';
import { store } from '../../state/store.js';

export function renderBuyerHome() {
  const state = store.getState();
  const unreadNotifs = state.notifications.filter((n) => n.forRole === 'buyer' && n.unread).length;

  // Available vehicles only for buyer
  const availableVehicles = state.vehicles.filter((v) => v.status === 'Available');
  const carCount = availableVehicles.filter((v) => v.type === 'Car').length;
  const bikeCount = availableVehicles.filter((v) => v.type === 'Bike').length;

  // Featured vehicles (first 4)
  const featuredVehicles = availableVehicles.filter((v) => v.featured).slice(0, 5);
  // Latest vehicles (up to 6)
  const latestVehicles = availableVehicles.slice(0, 6);

  const popularBrands = [
    { name: 'Hyundai', type: 'Car', icon: '🚗' },
    { name: 'Maruti Suzuki', type: 'Car', icon: '🚗' },
    { name: 'Royal Enfield', type: 'Bike', icon: '🏍️' },
    { name: 'Tata', type: 'Car', icon: '🚗' },
    { name: 'Yamaha', type: 'Bike', icon: '🏍️' },
    { name: 'Mahindra', type: 'Car', icon: '🚗' },
    { name: 'BMW', type: 'Car', icon: '🚗' },
    { name: 'KTM', type: 'Bike', icon: '🏍️' }
  ];

  return `
    <div class="screen-scroll-container">
      <!-- Buyer Top Bar -->
      <div style="background: var(--bg-surface); padding: 16px 16px 8px; border-bottom: 1px solid var(--border-light); position: sticky; top: 0; z-index: 40;">
        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px;">
          <div style="display: flex; align-items: center; gap: 10px;">
            <img src="/carzoo-logo-transparent.png" alt="CarZoo" style="height: 38px; width: auto; object-fit: contain;" />
            <div>
              <div style="font-size: 0.68rem; color: var(--text-muted); font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;">Marketplace</div>
              <h1 style="font-size: 1.15rem; font-weight: 800; color: var(--text-main); margin: 0; line-height: 1.1;">Find your next ride</h1>
            </div>
          </div>
          
          <div style="display: flex; align-items: center; gap: 8px;">
            <button class="icon-btn" id="buyer-home-notif-btn" aria-label="Notifications">
              ${Icons.bell(18)}
              ${unreadNotifs > 0 ? `<span class="badge-dot"></span>` : ''}
            </button>
            <button class="icon-btn" id="buyer-switch-role-btn" title="Switch to Dealer Portal" style="color: #ea580c;">
              🏪
            </button>
          </div>
        </div>

        <!-- Interactive Search Bar -->
        <div class="buyer-search-bar" id="buyer-home-search-bar" role="button" tabindex="0">
          <span style="color: var(--text-muted);">${Icons.search(18)}</span>
          <input type="text" placeholder="Search cars or bikes (e.g. Creta, Classic 350)" readonly />
          <button class="filter-btn-trigger" id="home-filter-btn" title="Open Filters">
            ${Icons.sliders(16)}
          </button>
        </div>
      </div>

      <!-- Vehicle Category Cards (Cars / Bikes) -->
      <div style="padding-top: 14px;">
        <div class="category-row">
          <div class="category-card" id="cat-cars-btn" role="button">
            <div class="category-icon-box" style="background: #fff7ed; color: #ea580c;">
              🚗
            </div>
            <div>
              <div class="category-label">Cars</div>
              <div class="category-count">${carCount} Available</div>
            </div>
          </div>

          <div class="category-card" id="cat-bikes-btn" role="button">
            <div class="category-icon-box" style="background: #f5f3ff; color: #7c3aed;">
              🏍️
            </div>
            <div>
              <div class="category-label">Bikes</div>
              <div class="category-count">${bikeCount} Available</div>
            </div>
          </div>
        </div>
      </div>

      <!-- Featured Vehicles (Horizontal Carousel) -->
      <div style="margin-bottom: 24px;">
        <div class="section-title-row">
          <h2 class="section-title">Featured Vehicles</h2>
          <a href="#" id="see-all-featured" style="font-size: 0.78rem; color: var(--primary); font-weight: 700; text-decoration: none;">View All</a>
        </div>

        <div class="horizontal-scroll-list">
          ${featuredVehicles
            .map((veh) => {
              const isWishlisted = store.isInWishlist(veh.id);
              const img = veh.images?.[0] || 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=600&q=80';

              return `
                <div class="featured-card" data-vehicle-id="${veh.id}">
                  <div class="featured-img-box">
                    <img class="featured-img" src="${img}" alt="${veh.brand} ${veh.model}" loading="lazy" />
                    <span class="badge ${veh.type === 'Car' ? 'badge-car' : 'badge-bike'}" style="position: absolute; top: 8px; left: 8px;">
                      ${veh.type === 'Car' ? '🚗 Car' : '🏍️ Bike'}
                    </span>
                    <button class="card-wishlist-btn ${isWishlisted ? 'active' : ''}" data-wishlist-id="${veh.id}" style="width: 30px; height: 30px;">
                      ${Icons.heart(14, isWishlisted)}
                    </button>
                  </div>
                  
                  <div class="featured-content">
                    <div style="font-size: 0.9rem; font-weight: 700; color: var(--text-main); margin-bottom: 2px;">
                      ${veh.year} ${veh.brand} ${veh.model}
                    </div>
                    <div style="font-size: 0.72rem; color: var(--text-muted); margin-bottom: 8px;">
                      ${formatKM(veh.kmDriven)} • ${veh.fuel} • ${veh.city}
                    </div>
                    <div style="display: flex; align-items: baseline; justify-content: space-between;">
                      <span style="font-size: 1.05rem; font-weight: 800; color: var(--primary);">${formatPrice(veh.price)}</span>
                      <span class="badge badge-verified" style="font-size: 0.65rem;">
                        ${Icons.shieldCheck(12)} Verified
                      </span>
                    </div>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>
      </div>

      <!-- Popular Brands -->
      <div style="margin-bottom: 24px;">
        <div class="section-title-row">
          <h2 class="section-title">Popular Brands</h2>
        </div>
        <div class="brand-chips-row">
          ${popularBrands
            .map(
              (b) => `
            <button class="brand-chip" data-brand="${b.name}">
              ${b.icon} ${b.name}
            </button>
          `
            )
            .join('')}
        </div>
      </div>

      <!-- Nearby Showrooms -->
      <div style="margin-bottom: 24px;">
        <div class="section-title-row">
          <h2 class="section-title">Nearby Verified Showrooms</h2>
          <span style="font-size: 0.74rem; color: var(--text-muted);">${state.dealers.length} Showrooms</span>
        </div>

        <div class="horizontal-scroll-list">
          ${state.dealers
            .map((dealer) => {
              const showroomVehicles = state.vehicles.filter((v) => v.dealerId === dealer.id && v.status === 'Available');

              return `
                <div class="showroom-mini-card" data-dealer-id="${dealer.id}">
                  <img class="showroom-thumb" src="${dealer.image || 'https://images.unsplash.com/photo-1562141961-b5d1855d7f1d?auto=format&fit=crop&w=400&q=80'}" alt="${dealer.showroomName}" />
                  <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 4px;">
                    <div style="font-size: 0.88rem; font-weight: 700; color: var(--text-main);">${dealer.showroomName}</div>
                    <span class="badge badge-verified" style="font-size: 0.62rem;">${Icons.shieldCheck(12)}</span>
                  </div>
                  <div style="font-size: 0.72rem; color: var(--text-muted); margin-bottom: 6px;">
                    ${Icons.mapPin(12)} ${dealer.city}
                  </div>
                  <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid var(--border-light); padding-top: 6px; font-size: 0.72rem;">
                    <span style="color: #f59e0b; font-weight: 700; display: flex; align-items: center; gap: 3px;">
                      ★ ${dealer.rating} (${dealer.reviewsCount || 50}+)
                    </span>
                    <span style="color: var(--primary); font-weight: 600;">
                      ${showroomVehicles.length} Vehicles
                    </span>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>
      </div>

      <!-- Latest Vehicles Listings -->
      <div style="margin-bottom: 20px;">
        <div class="section-title-row">
          <h2 class="section-title">Latest Vehicles</h2>
          <span style="font-size: 0.74rem; color: var(--text-muted);">${availableVehicles.length} Total</span>
        </div>

        <div class="marketplace-grid">
          ${latestVehicles.map((v) => renderVehicleCard(v)).join('')}
        </div>
      </div>
    </div>

    ${renderBottomNav('buyer_home')}
  `;
}

export function attachBuyerHomeEvents(container) {
  attachBottomNavEvents(container);
  attachVehicleCardEvents(container);

  // Search Bar tap
  const searchBar = container.querySelector('#buyer-home-search-bar');
  if (searchBar) {
    searchBar.addEventListener('click', () => {
      store.navigate('buyer_search');
    });
  }

  // Filter button
  const filterBtn = container.querySelector('#home-filter-btn');
  if (filterBtn) {
    filterBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      store.navigate('buyer_search', { openFilters: true });
    });
  }

  // Notif
  container.querySelector('#buyer-home-notif-btn')?.addEventListener('click', () => {
    store.navigate('notifications');
  });

  // Switch role to dealer
  container.querySelector('#buyer-switch-role-btn')?.addEventListener('click', () => {
    store.setRole('dealer');
  });

  // Category quick filter
  container.querySelector('#cat-cars-btn')?.addEventListener('click', () => {
    store.navigate('buyer_search', { type: 'Car' });
  });
  container.querySelector('#cat-bikes-btn')?.addEventListener('click', () => {
    store.navigate('buyer_search', { type: 'Bike' });
  });

  // See all featured
  container.querySelector('#see-all-featured')?.addEventListener('click', (e) => {
    e.preventDefault();
    store.navigate('buyer_search');
  });

  // Popular Brands click
  container.querySelectorAll('.brand-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      const brand = chip.getAttribute('data-brand');
      store.navigate('buyer_search', { brand });
    });
  });

  // Featured cards click
  container.querySelectorAll('.featured-card').forEach((card) => {
    card.addEventListener('click', (e) => {
      if (e.target.closest('.card-wishlist-btn')) {
        const id = card.getAttribute('data-vehicle-id');
        store.toggleWishlist(id);
        container.innerHTML = renderBuyerHome();
        attachBuyerHomeEvents(container);
        return;
      }
      const id = card.getAttribute('data-vehicle-id');
      store.navigate('buyer_vehicle_detail', { vehicleId: id });
    });
  });

  // Nearby Showrooms click
  container.querySelectorAll('.showroom-mini-card').forEach((card) => {
    card.addEventListener('click', () => {
      const dealerId = card.getAttribute('data-dealer-id');
      store.navigate('buyer_search', { dealerId });
    });
  });
}
