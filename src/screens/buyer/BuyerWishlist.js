import { Icons } from '../../components/icons.js';
import { renderHeader, attachHeaderEvents } from '../../components/Header.js';
import { renderBottomNav, attachBottomNavEvents } from '../../components/BottomNav.js';
import { formatPrice } from '../../components/VehicleCard.js';
import { store } from '../../state/store.js';
import { showToast } from '../../components/Toast.js';

export function renderBuyerWishlist() {
  const state = store.getState();
  const wishlistIds = state.wishlist;
  const wishlistedVehicles = state.vehicles.filter((v) => wishlistIds.includes(v.id));

  return `
    <div class="screen-scroll-container">
      ${renderHeader({
        title: 'My Wishlist',
        subtitle: `${wishlistedVehicles.length} Saved Vehicles`,
        showBack: true,
        fallbackBack: 'buyer_home',
        rightAction: wishlistedVehicles.length > 1 ? `
          <button class="icon-btn" id="wishlist-compare-all-btn" title="Compare All">
            ${Icons.repeat(18)}
          </button>
        ` : ''
      })}

      <div style="padding-top: 14px;">
        ${
          wishlistedVehicles.length === 0
            ? `
              <div class="empty-state">
                <div class="empty-icon" style="color: #ef4444;">${Icons.heart(32)}</div>
                <h3 class="empty-title">Your wishlist is empty</h3>
                <p class="empty-desc">Explore cars and bikes in the marketplace and tap the heart icon to save them here.</p>
                <button class="btn btn-primary btn-sm" id="empty-explore-btn">
                  Explore Marketplace
                </button>
              </div>
            `
            : `
              <!-- Compare Banner if 2 or more items -->
              ${
                wishlistedVehicles.length >= 2
                  ? `
                    <div style="margin: 0 16px 14px; background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 12px; padding: 12px; display: flex; align-items: center; justify-content: space-between;">
                      <div style="font-size: 0.8rem; color: var(--primary); font-weight: 600;">
                        💡 You have ${wishlistedVehicles.length} saved vehicles. Compare them side-by-side!
                      </div>
                      <button id="compare-saved-vehicles-btn" class="btn btn-primary btn-sm" style="font-size: 0.74rem; padding: 6px 12px;">
                        ${Icons.repeat(14)} Compare
                      </button>
                    </div>
                  `
                  : ''
              }

              <div style="display: flex; flex-direction: column; gap: 12px; padding: 0 16px 20px;">
                ${wishlistedVehicles
                  .map((veh) => {
                    const img = veh.images?.[0] || 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=600&q=80';
                    const isInCompare = store.isInCompare(veh.id);

                    return `
                      <div class="dealer-vehicle-card" style="margin: 0;" data-wishlist-card="${veh.id}">
                        <div class="dealer-vehicle-top">
                          <img class="dealer-vehicle-thumb" src="${img}" alt="${veh.brand} ${veh.model}" />
                          
                          <div class="dealer-vehicle-info">
                            <div class="dealer-vehicle-title">${veh.year} ${veh.brand} ${veh.model}</div>
                            
                            <div class="dealer-vehicle-meta">
                              <span>${veh.dealerName}</span>
                              <span>•</span>
                              <span>${veh.city}</span>
                            </div>

                            <div style="display: flex; align-items: baseline; justify-content: space-between;">
                              <span class="dealer-vehicle-price">${formatPrice(veh.price)}</span>
                              <span class="badge ${veh.type === 'Car' ? 'badge-car' : 'badge-bike'}" style="font-size: 0.65rem;">
                                ${veh.type}
                              </span>
                            </div>
                          </div>
                        </div>

                        <!-- Actions: View Details, Compare, Remove -->
                        <div class="dealer-vehicle-actions">
                          <button class="dealer-action-btn btn-wishlist-view" data-id="${veh.id}">
                            ${Icons.fileText(14)} View Details
                          </button>
                          
                          <button class="dealer-action-btn btn-wishlist-compare" data-id="${veh.id}" style="${isInCompare ? 'color: var(--primary); font-weight: 700;' : ''}">
                            ${Icons.repeat(14)} ${isInCompare ? 'In Compare' : 'Compare'}
                          </button>

                          <button class="dealer-action-btn btn-wishlist-remove" data-id="${veh.id}" style="color: #ef4444;">
                            ${Icons.trash(14)} Remove
                          </button>
                        </div>
                      </div>
                    `;
                  })
                  .join('')}
              </div>
            `
        }
      </div>
    </div>

    ${renderBottomNav('buyer_wishlist')}
  `;
}

export function attachBuyerWishlistEvents(container) {
  attachHeaderEvents(container, 'buyer_home');
  attachBottomNavEvents(container);

  container.querySelector('#empty-explore-btn')?.addEventListener('click', () => {
    store.navigate('buyer_search');
  });

  // Compare banner trigger
  const compBannerBtn = container.querySelector('#compare-saved-vehicles-btn');
  const compHeaderBtn = container.querySelector('#wishlist-compare-all-btn');

  const openComparison = () => {
    const list = store.getState().wishlist.slice(0, 3);
    list.forEach((id) => store.toggleCompare(id));
    store.navigate('buyer_compare');
  };

  if (compBannerBtn) compBannerBtn.addEventListener('click', openComparison);
  if (compHeaderBtn) compHeaderBtn.addEventListener('click', openComparison);

  // View Details
  container.querySelectorAll('.btn-wishlist-view').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-id');
      store.navigate('buyer_vehicle_detail', { vehicleId: id });
    });
  });

  // Toggle Compare
  container.querySelectorAll('.btn-wishlist-compare').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-id');
      const res = store.toggleCompare(id);
      if (!res.success) {
        showToast(res.message, 'error');
      } else {
        showToast(store.isInCompare(id) ? 'Added to Comparison table' : 'Removed from Comparison', 'info');
        container.innerHTML = renderBuyerWishlist();
        attachBuyerWishlistEvents(container);
      }
    });
  });

  // Remove from wishlist
  container.querySelectorAll('.btn-wishlist-remove').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-id');
      store.toggleWishlist(id);
      showToast('Removed from Wishlist', 'info');
      container.innerHTML = renderBuyerWishlist();
      attachBuyerWishlistEvents(container);
    });
  });
}
