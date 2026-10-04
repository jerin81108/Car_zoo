import { Icons } from './icons.js';
import { store } from '../state/store.js';

export function formatPrice(price) {
  if (price >= 10000000) {
    return `₹${(price / 10000000).toFixed(2)} Cr`;
  }
  if (price >= 100000) {
    return `₹${(price / 100000).toFixed(2)} Lakh`;
  }
  return `₹${price.toLocaleString('en-IN')}`;
}

export function formatKM(km) {
  return `${(km).toLocaleString('en-IN')} km`;
}

export function renderVehicleCard(vehicle, { showWishlist = true, compact = false } = {}) {
  const isWishlisted = store.isInWishlist(vehicle.id);
  const isSold = vehicle.status === 'Sold';
  const imgUrl = vehicle.images?.[0] || 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=600&q=80';

  return `
    <div class="vehicle-card" data-vehicle-id="${vehicle.id}">
      <div class="card-img-wrap">
        <img class="card-img" src="${imgUrl}" alt="${vehicle.brand} ${vehicle.model}" loading="lazy" />
        
        <div class="card-floating-badge">
          ${
            isSold
              ? `<span class="badge badge-sold">🔴 SOLD</span>`
              : vehicle.type === 'Car'
              ? `<span class="badge badge-car">🚗 Car</span>`
              : `<span class="badge badge-bike">🏍️ Bike</span>`
          }
        </div>

        ${
          showWishlist && !isSold
            ? `<button class="card-wishlist-btn ${isWishlisted ? 'active' : ''}" data-wishlist-id="${vehicle.id}" title="Wishlist">
                ${Icons.heart(18, isWishlisted)}
              </button>`
            : ''
        }
      </div>

      <div class="vehicle-card-body">
        <div class="vehicle-card-title">${vehicle.year} ${vehicle.brand} ${vehicle.model}</div>
        <div class="vehicle-card-variant">${vehicle.variant || ''}</div>

        <div class="vehicle-spec-pills">
          <span class="spec-pill">${Icons.gauge(13)} ${formatKM(vehicle.kmDriven)}</span>
          <span class="spec-pill">${Icons.fuel(13)} ${vehicle.fuel}</span>
          <span class="spec-pill">${vehicle.transmission}</span>
        </div>

        <div class="card-footer-row">
          <div>
            <div class="vehicle-card-price">${formatPrice(vehicle.price)}</div>
            ${vehicle.isNegotiable ? `<span style="font-size: 0.68rem; color: #059669; font-weight: 600;">Negotiable</span>` : ''}
          </div>
          <div class="dealer-tag-small">
            ${Icons.mapPin(12)}
            <span>${vehicle.city || vehicle.dealerLocation}</span>
            ${vehicle.verifiedDealer ? `<span title="Verified Dealer" style="color: #059669;">${Icons.shieldCheck(14)}</span>` : ''}
          </div>
        </div>
      </div>
    </div>
  `;
}

export function attachVehicleCardEvents(container) {
  // Click on card to view vehicle details
  container.querySelectorAll('.vehicle-card').forEach((card) => {
    card.addEventListener('click', (e) => {
      if (e.target.closest('.card-wishlist-btn')) return;
      const id = card.getAttribute('data-vehicle-id');
      if (id) {
        store.navigate('buyer_vehicle_detail', { vehicleId: id });
      }
    });
  });

  // Click on wishlist button
  container.querySelectorAll('.card-wishlist-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = btn.getAttribute('data-wishlist-id');
      if (id) {
        store.toggleWishlist(id);
      }
    });
  });
}
