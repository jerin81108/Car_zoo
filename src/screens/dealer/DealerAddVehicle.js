import { Icons } from '../../components/icons.js';
import { renderHeader, attachHeaderEvents } from '../../components/Header.js';
import { store } from '../../state/store.js';
import { showToast } from '../../components/Toast.js';

let selectedVehicleType = 'Car';
let uploadedImages = [
  'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=800&q=80'
];

export function renderDealerAddVehicle() {
  const currentYear = new Date().getFullYear();

  return `
    <div class="screen-scroll-container no-nav">
      ${renderHeader({
        title: 'Add New Vehicle',
        subtitle: 'List on CarZoo Marketplace',
        showBack: true,
        fallbackBack: 'dealer_dashboard'
      })}

      <div style="padding: 20px;">
        <!-- Vehicle Type Switcher -->
        <div style="margin-bottom: 20px;">
          <label class="form-label" style="margin-bottom: 8px;">Vehicle Category</label>
          <div class="tab-pills" id="veh-type-pills">
            <button type="button" class="tab-pill ${selectedVehicleType === 'Car' ? 'active' : ''}" data-type="Car">
              🚗 Car Listing
            </button>
            <button type="button" class="tab-pill ${selectedVehicleType === 'Bike' ? 'active' : ''}" data-type="Bike">
              🏍️ Bike Listing
            </button>
          </div>
        </div>

        <form id="add-vehicle-form">
          <!-- 1. BASIC DETAILS -->
          <div style="margin-bottom: 24px; border-bottom: 1px solid var(--border-light); padding-bottom: 16px;">
            <h2 style="font-size: 0.95rem; font-weight: 700; color: var(--primary); margin-bottom: 12px; display: flex; align-items: center; gap: 6px;">
              ${Icons.fileText(16)} Basic Details
            </h2>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="v-brand">Brand</label>
                <input type="text" id="v-brand" class="form-input" placeholder="${selectedVehicleType === 'Car' ? 'e.g. Hyundai' : 'e.g. Royal Enfield'}" value="${selectedVehicleType === 'Car' ? 'Hyundai' : 'Royal Enfield'}" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="v-model">Model</label>
                <input type="text" id="v-model" class="form-input" placeholder="${selectedVehicleType === 'Car' ? 'e.g. Verna' : 'e.g. Hunter 350'}" value="${selectedVehicleType === 'Car' ? 'Verna' : 'Hunter 350'}" required />
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="v-variant">Variant</label>
              <input type="text" id="v-variant" class="form-input" placeholder="e.g. SX (O) Turbo DCT" value="${selectedVehicleType === 'Car' ? 'SX (O) 1.5 Turbo DCT' : 'Metro Dapper White'}" required />
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="v-mfg-year">Manufacturing Year</label>
                <input type="number" id="v-mfg-year" class="form-input" min="2005" max="${currentYear}" value="2023" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="v-reg-year">Registration Year</label>
                <input type="number" id="v-reg-year" class="form-input" min="2005" max="${currentYear}" value="2023" required />
              </div>
            </div>
          </div>

          <!-- 2. VEHICLE DETAILS -->
          <div style="margin-bottom: 24px; border-bottom: 1px solid var(--border-light); padding-bottom: 16px;">
            <h2 style="font-size: 0.95rem; font-weight: 700; color: var(--primary); margin-bottom: 12px; display: flex; align-items: center; gap: 6px;">
              ${Icons.gauge(16)} Vehicle Technical Specs
            </h2>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="v-fuel">Fuel Type</label>
                <select id="v-fuel" class="form-select">
                  <option value="Petrol" selected>Petrol</option>
                  <option value="Diesel">Diesel</option>
                  <option value="CNG">CNG</option>
                  <option value="Electric">Electric</option>
                  <option value="Hybrid">Hybrid</option>
                </select>
              </div>

              <div class="form-group">
                <label class="form-label" for="v-transmission">Transmission</label>
                <select id="v-transmission" class="form-select">
                  <option value="Automatic" selected>Automatic</option>
                  <option value="Manual">Manual</option>
                </select>
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="v-km">KM Driven</label>
                <input type="number" id="v-km" class="form-input" placeholder="e.g. 18500" value="18500" required />
              </div>

              <div class="form-group">
                <label class="form-label" for="v-owners">No. of Owners</label>
                <select id="v-owners" class="form-select">
                  <option value="1" selected>1st Owner</option>
                  <option value="2">2nd Owner</option>
                  <option value="3">3rd Owner</option>
                  <option value="4">4+ Owners</option>
                </select>
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="v-color">Color</label>
                <input type="text" id="v-color" class="form-input" placeholder="e.g. Starry Black" value="Abyss Black" required />
              </div>

              <div class="form-group">
                <label class="form-label" for="v-engine">Engine / CC</label>
                <input type="text" id="v-engine" class="form-input" placeholder="e.g. 1498 cc" value="${selectedVehicleType === 'Car' ? '1482 cc Turbo' : '349 cc J-Series'}" required />
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="v-reg-number">Registration Number</label>
              <input type="text" id="v-reg-number" class="form-input" placeholder="e.g. MH 02 AB 1234" value="MH 02 ER 5566" style="text-transform: uppercase;" required />
            </div>
          </div>

          <!-- 3. PRICING & LOCATION -->
          <div style="margin-bottom: 24px; border-bottom: 1px solid var(--border-light); padding-bottom: 16px;">
            <h2 style="font-size: 0.95rem; font-weight: 700; color: var(--primary); margin-bottom: 12px; display: flex; align-items: center; gap: 6px;">
              ${Icons.tag(16)} Pricing & Showroom Location
            </h2>

            <div class="form-group">
              <label class="form-label" for="v-price">Selling Price (₹)</label>
              <div class="input-addon-wrapper">
                <span class="input-prefix">₹</span>
                <input type="number" id="v-price" class="form-input" placeholder="1250000" value="${selectedVehicleType === 'Car' ? '1350000' : '165000'}" required />
              </div>
            </div>

            <div class="form-group" style="flex-direction: row; align-items: center; justify-content: space-between; background: var(--bg-surface); padding: 12px; border-radius: var(--radius-md); border: 1px solid var(--border-light);">
              <div>
                <div style="font-size: 0.88rem; font-weight: 600; color: var(--text-main);">Price Negotiable?</div>
                <div style="font-size: 0.72rem; color: var(--text-muted);">Displays "Negotiable" badge to attract buyers</div>
              </div>
              <input type="checkbox" id="v-negotiable" checked style="width: 20px; height: 20px; accent-color: var(--primary);" />
            </div>

            <div class="form-row" style="margin-top: 14px;">
              <div class="form-group">
                <label class="form-label" for="v-city">City</label>
                <input type="text" id="v-city" class="form-input" value="${store.getState().currentDealer?.city || 'Mumbai'}" required />
              </div>

              <div class="form-group">
                <label class="form-label" for="v-state">State</label>
                <input type="text" id="v-state" class="form-input" value="${store.getState().currentDealer?.state || 'Maharashtra'}" required />
              </div>
            </div>
          </div>

          <!-- 4. DESCRIPTION -->
          <div class="form-group" style="margin-bottom: 24px;">
            <label class="form-label" for="v-desc">Description</label>
            <textarea id="v-desc" class="form-textarea" placeholder="Highlight vehicle condition, service history, extra accessories, warranty details..." rows="3">Mint condition single owner vehicle with zero accidental record. Complete authorized dealer service records available. Valid bumper to bumper insurance.</textarea>
          </div>

          <!-- 5. IMAGES & VIDEO UPLOAD -->
          <div style="margin-bottom: 24px; border-bottom: 1px solid var(--border-light); padding-bottom: 16px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
              <label class="form-label" style="margin-bottom: 0;">Vehicle Images & Media</label>
              <button type="button" id="v-preset-images-btn" style="background: none; border: none; font-size: 0.76rem; color: var(--primary); font-weight: 600; cursor: pointer;">
                + Add Preset Photos
              </button>
            </div>

            <div style="display: flex; gap: 10px; overflow-x: auto; padding-bottom: 8px;" id="images-preview-row">
              ${uploadedImages
                .map(
                  (url, i) => `
                <div style="position: relative; width: 90px; height: 70px; border-radius: 8px; overflow: hidden; flex-shrink: 0; border: 1px solid var(--border-light);">
                  <img src="${url}" alt="Vehicle" style="width: 100%; height: 100%; object-fit: cover;" />
                  <span style="position: absolute; bottom: 2px; left: 4px; font-size: 0.62rem; color: white; background: rgba(0,0,0,0.6); padding: 1px 4px; border-radius: 3px;">#${i + 1}</span>
                </div>
              `
                )
                .join('')}
              <div id="trigger-add-photo" style="width: 90px; height: 70px; border: 2px dashed var(--border-light); border-radius: 8px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; color: var(--primary); cursor: pointer; flex-shrink: 0; background: var(--bg-surface);">
                ${Icons.plus(20)}
                <span style="font-size: 0.68rem; font-weight: 600;">Add Photos</span>
              </div>
            </div>

            <!-- Optional Video Upload UI -->
            <div style="margin-top: 12px; padding: 10px 14px; background: var(--bg-subtle); border-radius: var(--radius-md); display: flex; align-items: center; justify-content: space-between;">
              <div style="display: flex; align-items: center; gap: 8px;">
                <span style="color: #64748b;">📹</span>
                <div>
                  <div style="font-size: 0.78rem; font-weight: 600;">Walkaround Video (Optional)</div>
                  <div style="font-size: 0.68rem; color: var(--text-muted);">Increase buyer trust by 40%</div>
                </div>
              </div>
              <button type="button" class="btn btn-outline btn-sm" id="btn-upload-video" style="padding: 4px 10px; font-size: 0.72rem;">Upload</button>
            </div>
          </div>

          <!-- 6. DOCUMENTS CHECKLIST -->
          <div style="margin-bottom: 24px;">
            <label class="form-label" style="margin-bottom: 8px;">Vehicle Documents</label>
            <div style="display: flex; flex-direction: column; gap: 8px;">
              <label style="display: flex; align-items: center; gap: 10px; font-size: 0.82rem; background: var(--bg-surface); padding: 10px 12px; border-radius: var(--radius-md); border: 1px solid var(--border-light);">
                <input type="checkbox" id="doc-rc" checked style="accent-color: var(--primary); width: 16px; height: 16px;" />
                <span>Original Registration Certificate (RC) available</span>
              </label>

              <label style="display: flex; align-items: center; gap: 10px; font-size: 0.82rem; background: var(--bg-surface); padding: 10px 12px; border-radius: var(--radius-md); border: 1px solid var(--border-light);">
                <input type="checkbox" id="doc-insurance" checked style="accent-color: var(--primary); width: 16px; height: 16px;" />
                <span>Valid Comprehensive Insurance copy</span>
              </label>

              <label style="display: flex; align-items: center; gap: 10px; font-size: 0.82rem; background: var(--bg-surface); padding: 10px 12px; border-radius: var(--radius-md); border: 1px solid var(--border-light);">
                <input type="checkbox" id="doc-puc" checked style="accent-color: var(--primary); width: 16px; height: 16px;" />
                <span>Pollution Under Control (PUC) Certificate</span>
              </label>
            </div>
          </div>

          <!-- Submission Button -->
          <button type="submit" class="btn btn-dealer btn-full" style="padding: 15px; font-size: 1rem; margin-bottom: 20px;">
            <span>Publish Vehicle Listing</span>
            ${Icons.checkCircle(20)}
          </button>
        </form>
      </div>
    </div>
  `;
}

export function attachDealerAddVehicleEvents(container) {
  attachHeaderEvents(container, 'dealer_dashboard');

  // Switch Car/Bike
  const pills = container.querySelectorAll('#veh-type-pills .tab-pill');
  pills.forEach((pill) => {
    pill.addEventListener('click', () => {
      selectedVehicleType = pill.getAttribute('data-type');
      if (selectedVehicleType === 'Bike') {
        uploadedImages = [
          'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=800&q=80',
          'https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?auto=format&fit=crop&w=800&q=80'
        ];
      } else {
        uploadedImages = [
          'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=800&q=80',
          'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=800&q=80'
        ];
      }
      container.innerHTML = renderDealerAddVehicle();
      attachDealerAddVehicleEvents(container);
    });
  });

  // Photo addition trigger
  container.querySelector('#trigger-add-photo')?.addEventListener('click', () => {
    showToast('Photo added from camera roll', 'success');
  });

  container.querySelector('#v-preset-images-btn')?.addEventListener('click', () => {
    uploadedImages.push('https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=800&q=80');
    showToast('Interior & engine photos added', 'info');
    container.innerHTML = renderDealerAddVehicle();
    attachDealerAddVehicleEvents(container);
  });

  container.querySelector('#btn-upload-video')?.addEventListener('click', () => {
    showToast('Walkaround 4K video attached successfully', 'success');
  });

  // Form submission
  const form = container.querySelector('#add-vehicle-form');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();

      const newVehicle = store.addVehicle({
        type: selectedVehicleType,
        brand: container.querySelector('#v-brand').value.trim(),
        model: container.querySelector('#v-model').value.trim(),
        variant: container.querySelector('#v-variant').value.trim(),
        year: container.querySelector('#v-mfg-year').value,
        regYear: container.querySelector('#v-reg-year').value,
        fuel: container.querySelector('#v-fuel').value,
        transmission: container.querySelector('#v-transmission').value,
        kmDriven: container.querySelector('#v-km').value,
        owners: container.querySelector('#v-owners').value,
        color: container.querySelector('#v-color').value.trim(),
        engineCC: container.querySelector('#v-engine').value.trim(),
        regNumber: container.querySelector('#v-reg-number').value.trim(),
        price: container.querySelector('#v-price').value,
        isNegotiable: container.querySelector('#v-negotiable').checked,
        city: container.querySelector('#v-city').value.trim(),
        state: container.querySelector('#v-state').value.trim(),
        description: container.querySelector('#v-desc').value.trim(),
        hasRC: container.querySelector('#doc-rc').checked,
        insuranceDetails: 'Comprehensive Valid',
        images: uploadedImages
      });

      showToast('Vehicle listed successfully.', 'success');
      store.navigate('dealer_vehicles', { tab: 'available' });
    });
  }
}
