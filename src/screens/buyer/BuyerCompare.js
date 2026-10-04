import { Icons } from '../../components/icons.js';
import { renderHeader, attachHeaderEvents } from '../../components/Header.js';
import { renderBottomNav, attachBottomNavEvents } from '../../components/BottomNav.js';
import { formatPrice, formatKM } from '../../components/VehicleCard.js';
import { store } from '../../state/store.js';
import { showToast } from '../../components/Toast.js';

export function renderBuyerCompare() {
  const state = store.getState();
  let compareIds = state.compareList;

  // If compareList is empty, prefill with first 2 available vehicles so user instantly sees comparison!
  if (compareIds.length === 0) {
    const avail = state.vehicles.filter((v) => v.status === 'Available');
    if (avail.length >= 2) {
      compareIds = [avail[0].id, avail[1].id];
      state.compareList = [...compareIds];
    }
  }

  const comparedVehicles = compareIds
    .map((id) => state.vehicles.find((v) => v.id === id))
    .filter(Boolean);

  const availableToAdd = state.vehicles.filter(
    (v) => v.status === 'Available' && !compareIds.includes(v.id)
  );

  return `
    <div class="screen-scroll-container">
      ${renderHeader({
        title: 'Compare Vehicles',
        subtitle: `Comparing ${comparedVehicles.length} of 3 Models`,
        showBack: true,
        fallbackBack: 'buyer_home',
        rightAction: comparedVehicles.length > 0 ? `
          <button class="icon-btn" id="clear-compare-btn" title="Clear Comparison" style="color: #dc2626;">
            ${Icons.trash(18)}
          </button>
        ` : ''
      })}

      <div style="padding: 14px 16px 24px;">
        ${
          comparedVehicles.length === 0
            ? `
              <div class="empty-state">
                <div class="empty-icon">${Icons.repeat(32)}</div>
                <h3 class="empty-title">Select up to 3 vehicles to compare</h3>
                <p class="empty-desc">Compare engine specs, transmission, price and ownership side-by-side.</p>
                <button class="btn btn-primary btn-sm" id="empty-add-compare-btn">
                  Browse Vehicles to Compare
                </button>
              </div>
            `
            : `
              <!-- Quick Add Slot if less than 3 -->
              ${
                comparedVehicles.length < 3 && availableToAdd.length > 0
                  ? `
                    <div style="margin-bottom: 16px; background: var(--bg-surface); border: 1px dashed var(--border-light); border-radius: var(--radius-lg); padding: 12px; display: flex; align-items: center; justify-content: space-between;">
                      <div style="font-size: 0.78rem; color: var(--text-muted);">
                        ➕ Add another vehicle (Slot ${comparedVehicles.length + 1} of 3)
                      </div>
                      <select id="quick-add-compare-select" class="form-select" style="width: auto; padding: 6px 10px; font-size: 0.74rem;">
                        <option value="">+ Select Vehicle</option>
                        ${availableToAdd
                          .map((v) => `<option value="${v.id}">${v.year} ${v.brand} ${v.model} (${formatPrice(v.price)})</option>`)
                          .join('')}
                      </select>
                    </div>
                  `
                  : ''
              }

              <!-- Visual Comparison Grid Table -->
              <div style="background: var(--bg-surface); border: 1px solid var(--border-light); border-radius: var(--radius-lg); overflow: hidden; box-shadow: var(--shadow-card);">
                <!-- Top Row: Images & Headers -->
                <div style="display: grid; grid-template-columns: 100px repeat(${comparedVehicles.length}, 1fr); border-bottom: 1.5px solid var(--border-light); background: #f8fafc;">
                  <div style="padding: 10px; font-size: 0.74rem; font-weight: 700; color: var(--text-muted); display: flex; align-items: center;">
                    Vehicle
                  </div>
                  ${comparedVehicles
                    .map(
                      (v) => `
                    <div style="padding: 10px; text-align: center; border-left: 1px solid var(--border-light); position: relative;">
                      <button class="btn-remove-from-compare" data-id="${v.id}" title="Remove" style="position: absolute; top: 6px; right: 6px; background: rgba(0,0,0,0.5); color: white; border: none; border-radius: 50%; width: 20px; height: 20px; display: flex; align-items: center; justify-content: center; cursor: pointer;">
                        ${Icons.x(12)}
                      </button>
                      <img src="${v.images?.[0] || ''}" alt="${v.model}" style="width: 100%; height: 60px; object-fit: cover; border-radius: 6px; margin-bottom: 6px;" />
                      <div style="font-size: 0.8rem; font-weight: 800; color: var(--text-main); line-height: 1.2;">
                        ${v.brand} ${v.model}
                      </div>
                      <div style="font-size: 0.68rem; color: var(--text-muted);">${v.year}</div>
                    </div>
                  `
                    )
                    .join('')}
                </div>

                <!-- Spec Rows -->
                ${renderSpecRow('Selling Price', comparedVehicles, (v) => `<span style="font-weight: 800; color: var(--primary); font-size: 0.85rem;">${formatPrice(v.price)}</span>`)}
                ${renderSpecRow('Brand', comparedVehicles, (v) => v.brand)}
                ${renderSpecRow('Model', comparedVehicles, (v) => v.model)}
                ${renderSpecRow('Mfg. Year', comparedVehicles, (v) => v.year)}
                ${renderSpecRow('KM Driven', comparedVehicles, (v) => formatKM(v.kmDriven))}
                ${renderSpecRow('Fuel', comparedVehicles, (v) => v.fuel)}
                ${renderSpecRow('Transmission', comparedVehicles, (v) => v.transmission)}
                ${renderSpecRow('Owners', comparedVehicles, (v) => `${v.owners} Owner`)}
                ${renderSpecRow('Engine / CC', comparedVehicles, (v) => v.engineCC || '-')}
                ${renderSpecRow('Location', comparedVehicles, (v) => v.city || v.dealerLocation)}
                ${renderSpecRow('Showroom', comparedVehicles, (v) => `<span style="font-size: 0.72rem; color: #059669; font-weight: 600;">${v.dealerName || 'Verified'}</span>`)}
                
                <!-- Bottom CTA row -->
                <div style="display: grid; grid-template-columns: 100px repeat(${comparedVehicles.length}, 1fr); padding: 10px; background: #f8fafc; border-top: 1px solid var(--border-light);">
                  <div style="font-size: 0.74rem; font-weight: 700; color: var(--text-muted); display: flex; align-items: center;">
                    Action
                  </div>
                  ${comparedVehicles
                    .map(
                      (v) => `
                    <div style="padding: 4px; text-align: center; border-left: 1px solid var(--border-light);">
                      <button class="btn btn-primary btn-sm btn-compare-view" data-id="${v.id}" style="width: 100%; font-size: 0.7rem; padding: 6px 4px;">
                        View Details
                      </button>
                    </div>
                  `
                    )
                    .join('')}
                </div>
              </div>
            `
        }
      </div>
    </div>

    ${renderBottomNav('buyer_compare')}
  `;
}

function renderSpecRow(label, vehicles, valFn) {
  return `
    <div style="display: grid; grid-template-columns: 100px repeat(${vehicles.length}, 1fr); border-bottom: 1px solid var(--border-light);">
      <div style="padding: 10px 8px; font-size: 0.72rem; font-weight: 700; color: var(--text-muted); background: #fcfdfe; display: flex; align-items: center;">
        ${label}
      </div>
      ${vehicles
        .map(
          (v) => `
        <div style="padding: 10px 8px; font-size: 0.76rem; text-align: center; border-left: 1px solid var(--border-light); display: flex; align-items: center; justify-content: center;">
          ${valFn(v)}
        </div>
      `
        )
        .join('')}
    </div>
  `;
}

export function attachBuyerCompareEvents(container) {
  attachHeaderEvents(container, 'buyer_home');
  attachBottomNavEvents(container);

  container.querySelector('#empty-add-compare-btn')?.addEventListener('click', () => {
    store.navigate('buyer_search');
  });

  // Clear compare
  container.querySelector('#clear-compare-btn')?.addEventListener('click', () => {
    store.clearCompare();
    showToast('Comparison cleared.', 'info');
    container.innerHTML = renderBuyerCompare();
    attachBuyerCompareEvents(container);
  });

  // Remove single
  container.querySelectorAll('.btn-remove-from-compare').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-id');
      store.removeFromCompare(id);
      container.innerHTML = renderBuyerCompare();
      attachBuyerCompareEvents(container);
    });
  });

  // Quick add from dropdown
  const select = container.querySelector('#quick-add-compare-select');
  if (select) {
    select.addEventListener('change', () => {
      const id = select.value;
      if (id) {
        store.toggleCompare(id);
        container.innerHTML = renderBuyerCompare();
        attachBuyerCompareEvents(container);
      }
    });
  }

  // View details
  container.querySelectorAll('.btn-compare-view').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-id');
      store.navigate('buyer_vehicle_detail', { vehicleId: id });
    });
  });
}
