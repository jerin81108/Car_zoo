import { Icons } from '../../components/icons.js';
import { renderHeader, attachHeaderEvents } from '../../components/Header.js';
import { renderBottomNav, attachBottomNavEvents } from '../../components/BottomNav.js';
import { formatPrice, formatKM } from '../../components/VehicleCard.js';
import { store } from '../../state/store.js';
import { showToast } from '../../components/Toast.js';

export function renderDealerVehicles() {
  const state = store.getState();
  const currentDealer = state.currentDealer || { id: 'DLR-000123' };
  const currentTab = state.screenParams?.tab || 'all'; // 'all' | 'available' | 'sold'

  // Get dealer vehicles
  const allDealerVehicles = state.vehicles.filter((v) => v.dealerId === currentDealer.id || !v.dealerId);

  let filtered = allDealerVehicles;
  if (currentTab === 'available') {
    filtered = allDealerVehicles.filter((v) => v.status === 'Available');
  } else if (currentTab === 'sold') {
    filtered = allDealerVehicles.filter((v) => v.status === 'Sold');
  }

  const allCount = allDealerVehicles.length;
  const availCount = allDealerVehicles.filter((v) => v.status === 'Available').length;
  const soldCount = allDealerVehicles.filter((v) => v.status === 'Sold').length;

  return `
    <div class="screen-scroll-container">
      ${renderHeader({
        title: 'Inventory & Listings',
        subtitle: `${allCount} Total Vehicles`,
        showBack: true,
        fallbackBack: 'dealer_dashboard',
        rightAction: `
          <button class="icon-btn" id="dealer-add-veh-header-btn" title="Add Vehicle">
            ${Icons.plus(20)}
          </button>
        `
      })}

      <!-- Filter Tabs -->
      <div style="padding: 12px 16px 0;">
        <div class="tab-pills" id="dealer-veh-tabs">
          <button class="tab-pill ${currentTab === 'all' ? 'active' : ''}" data-tab="all">
            All (${allCount})
          </button>
          <button class="tab-pill ${currentTab === 'available' ? 'active' : ''}" data-tab="available">
            Available (${availCount})
          </button>
          <button class="tab-pill ${currentTab === 'sold' ? 'active' : ''}" data-tab="sold">
            Sold (${soldCount})
          </button>
        </div>
      </div>

      <!-- Vehicle Cards List -->
      <div style="padding-top: 6px;">
        ${
          filtered.length === 0
            ? `
              <div class="empty-state">
                <div class="empty-icon">${Icons.car(32)}</div>
                <h3 class="empty-title">No ${currentTab} vehicles found</h3>
                <p class="empty-desc">You do not have any vehicles in this tab yet.</p>
                <button class="btn btn-dealer btn-sm" id="empty-add-veh-btn">
                  + Add First Vehicle
                </button>
              </div>
            `
            : filtered
                .map((vehicle) => {
                  const isSold = vehicle.status === 'Sold';
                  const img = vehicle.images?.[0] || 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=600&q=80';

                  return `
                    <div class="dealer-vehicle-card" data-vehicle-id="${vehicle.id}">
                      <div class="dealer-vehicle-top">
                        <img class="dealer-vehicle-thumb" src="${img}" alt="${vehicle.brand}" />
                        
                        <div class="dealer-vehicle-info">
                          <div style="display: flex; justify-content: space-between; align-items: flex-start;">
                            <div class="dealer-vehicle-title">${vehicle.year} ${vehicle.brand} ${vehicle.model}</div>
                            ${
                              isSold
                                ? `<span class="badge badge-sold">🔴 SOLD</span>`
                                : `<span class="badge badge-available">🟢 Available</span>`
                            }
                          </div>

                          <div class="dealer-vehicle-meta">
                            <span>${formatKM(vehicle.kmDriven)}</span>
                            <span>•</span>
                            <span>${vehicle.fuel}</span>
                            <span>•</span>
                            <span>${vehicle.transmission}</span>
                          </div>

                          <div style="display: flex; align-items: baseline; justify-content: space-between;">
                            <span class="dealer-vehicle-price">${formatPrice(vehicle.price)}</span>
                            <span style="font-size: 0.68rem; color: var(--text-muted); font-family: monospace;">
                              ${vehicle.regNumber || ''}
                            </span>
                          </div>
                        </div>
                      </div>

                      <!-- Action Buttons -->
                      <div class="dealer-vehicle-actions">
                        <button class="dealer-action-btn btn-view" data-id="${vehicle.id}">
                          ${Icons.fileText(14)} View
                        </button>
                        <button class="dealer-action-btn btn-edit" data-id="${vehicle.id}">
                          ${Icons.edit(14)} Edit
                        </button>
                        ${
                          !isSold
                            ? `
                              <button class="dealer-action-btn sold-btn btn-mark-sold" data-id="${vehicle.id}">
                                🔴 Mark as Sold
                              </button>
                            `
                            : `
                              <button class="dealer-action-btn btn-reactivate" data-id="${vehicle.id}" style="color: #059669;">
                                🟢 Relist
                              </button>
                            `
                        }
                        <button class="dealer-action-btn btn-delete" data-id="${vehicle.id}" style="color: #64748b;">
                          ${Icons.trash(14)}
                        </button>
                      </div>
                    </div>
                  `;
                })
                .join('')
        }
      </div>
    </div>

    ${renderBottomNav('dealer_vehicles')}
  `;
}

export function attachDealerVehiclesEvents(container) {
  attachHeaderEvents(container, 'dealer_dashboard');
  attachBottomNavEvents(container);

  // Add vehicle from header or empty state
  container.querySelector('#dealer-add-veh-header-btn')?.addEventListener('click', () => {
    store.navigate('dealer_add_vehicle');
  });
  container.querySelector('#empty-add-veh-btn')?.addEventListener('click', () => {
    store.navigate('dealer_add_vehicle');
  });

  // Tab switching
  const tabs = container.querySelectorAll('#dealer-veh-tabs .tab-pill');
  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const targetTab = tab.getAttribute('data-tab');
      store.navigate('dealer_vehicles', { tab: targetTab });
    });
  });

  // Card Actions:
  // 1. View Vehicle
  container.querySelectorAll('.btn-view').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = btn.getAttribute('data-id');
      store.navigate('buyer_vehicle_detail', { vehicleId: id });
    });
  });

  // 2. Edit Vehicle
  container.querySelectorAll('.btn-edit').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = btn.getAttribute('data-id');
      const v = store.getState().vehicles.find((item) => item.id === id);
      showToast(`Editing ${v?.brand} ${v?.model} specifications`, 'info');
    });
  });

  // 3. Mark as Sold (Critical Requirement: Status changes to 🔴 SOLD & removed from buyer available listings)
  container.querySelectorAll('.btn-mark-sold').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = btn.getAttribute('data-id');
      store.markVehicleSold(id);
      showToast('Status changed to 🔴 SOLD & removed from buyer listings.', 'success');
      container.innerHTML = renderDealerVehicles();
      attachDealerVehiclesEvents(container);
    });
  });

  // 4. Relist
  container.querySelectorAll('.btn-reactivate').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = btn.getAttribute('data-id');
      store.updateVehicle(id, { status: 'Available' });
      showToast('Vehicle re-listed as Available for buyers!', 'success');
      container.innerHTML = renderDealerVehicles();
      attachDealerVehiclesEvents(container);
    });
  });

  // 5. Delete
  container.querySelectorAll('.btn-delete').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = btn.getAttribute('data-id');
      if (confirm('Are you sure you want to deactivate and remove this listing?')) {
        store.deleteVehicle(id);
        showToast('Vehicle deleted successfully.', 'info');
        container.innerHTML = renderDealerVehicles();
        attachDealerVehiclesEvents(container);
      }
    });
  });
}
