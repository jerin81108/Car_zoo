import { Icons } from '../../components/icons.js';
import { renderHeader, attachHeaderEvents } from '../../components/Header.js';
import { renderBottomNav, attachBottomNavEvents } from '../../components/BottomNav.js';
import { store } from '../../state/store.js';
import { showToast } from '../../components/Toast.js';

export function renderDealerProfile() {
  const state = store.getState();
  const dealer = state.currentDealer || {
    id: 'DLR-000123',
    showroomName: 'ABC Motors',
    ownerName: 'Rajesh Sharma',
    phone: '+91 98765 43210',
    email: 'rajesh@abcmotors.in',
    address: 'Plot 42, Ring Road Auto Market, Mayapuri',
    city: 'New Delhi',
    state: 'Delhi',
    workingHours: '10:00 AM - 8:30 PM (All 7 Days)',
    verified: true,
    description: 'Premier certified pre-owned showroom in Delhi NCR. 200+ point inspection on all vehicles, 1-year complimentary warranty.',
    image: 'https://images.unsplash.com/photo-1562141961-b5d1855d7f1d?auto=format&fit=crop&w=800&q=80'
  };

  return `
    <div class="screen-scroll-container">
      ${renderHeader({
        title: 'Showroom Profile',
        subtitle: `ID: ${dealer.id}`,
        showBack: true,
        fallbackBack: 'dealer_dashboard'
      })}

      <div style="padding: 16px 20px;">
        <!-- Showroom Cover Card -->
        <div style="position: relative; height: 160px; border-radius: var(--radius-lg); overflow: hidden; margin-bottom: 20px; box-shadow: var(--shadow-md);">
          <img src="${dealer.image || 'https://images.unsplash.com/photo-1562141961-b5d1855d7f1d?auto=format&fit=crop&w=800&q=80'}" alt="Showroom" style="width: 100%; height: 100%; object-fit: cover;" />
          <div style="position: absolute; inset: 0; background: linear-gradient(180deg, rgba(0,0,0,0.1) 0%, rgba(0,0,0,0.85) 100%);"></div>
          
          <div style="position: absolute; bottom: 14px; left: 16px; right: 16px; display: flex; align-items: flex-end; justify-content: space-between;">
            <div>
              <div style="display: flex; align-items: center; gap: 8px;">
                <h2 style="font-size: 1.15rem; font-weight: 800; color: white;">${dealer.showroomName}</h2>
              </div>
              <p style="font-size: 0.74rem; color: #cbd5e1; margin-top: 2px;">${dealer.city}, ${dealer.state || ''}</p>
            </div>

            ${
              dealer.verified
                ? `
                  <span class="badge badge-verified" style="background: white; color: #059669; font-weight: 700;">
                    ${Icons.shieldCheck(14)} Verified Dealer
                  </span>
                `
                : ''
            }
          </div>
        </div>

        <!-- Edit Profile Form -->
        <form id="dealer-profile-form">
          <div class="form-group">
            <label class="form-label" for="prof-showroom-name">Showroom Name</label>
            <input type="text" id="prof-showroom-name" class="form-input" value="${dealer.showroomName}" required />
          </div>

          <div class="form-group">
            <label class="form-label" for="prof-owner-name">Owner / Proprietor Name</label>
            <input type="text" id="prof-owner-name" class="form-input" value="${dealer.ownerName || ''}" required />
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="prof-phone">Phone / WhatsApp</label>
              <input type="tel" id="prof-phone" class="form-input" value="${dealer.phone}" required />
            </div>

            <div class="form-group">
              <label class="form-label" for="prof-city">City</label>
              <input type="text" id="prof-city" class="form-input" value="${dealer.city}" required />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="prof-email">Email Address</label>
            <input type="email" id="prof-email" class="form-input" value="${dealer.email || ''}" required />
          </div>

          <div class="form-group">
            <label class="form-label" for="prof-address">Showroom Full Address</label>
            <input type="text" id="prof-address" class="form-input" value="${dealer.address || ''}" required />
          </div>

          <div class="form-group">
            <label class="form-label" for="prof-hours">Working Hours</label>
            <input type="text" id="prof-hours" class="form-input" value="${dealer.workingHours || '10:00 AM - 8:30 PM (All 7 Days)'}" required />
          </div>

          <div class="form-group">
            <label class="form-label" for="prof-desc">Showroom Description</label>
            <textarea id="prof-desc" class="form-textarea" rows="3">${dealer.description || ''}</textarea>
          </div>

          <button type="submit" class="btn btn-dealer btn-full" style="padding: 14px; margin-top: 10px;">
            <span>Save Profile Updates</span>
            ${Icons.checkCircle(18)}
          </button>
        </form>

        <!-- Role Switching / Demo Reset -->
        <div style="margin-top: 24px; padding-top: 20px; border-top: 1px solid var(--border-light); display: flex; flex-direction: column; gap: 10px;">
          <button id="dealer-switch-buyer-btn" class="btn btn-outline btn-full" style="font-size: 0.84rem;">
            Switch to Buyer Marketplace View
          </button>
          <button id="dealer-full-logout-btn" class="btn btn-outline btn-full" style="color: #dc2626; border-color: rgba(220, 38, 38, 0.3); font-size: 0.84rem;">
            ${Icons.logOut(16)} Sign Out of Showroom
          </button>
        </div>
      </div>
    </div>

    ${renderBottomNav('dealer_profile')}
  `;
}

export function attachDealerProfileEvents(container) {
  attachHeaderEvents(container, 'dealer_dashboard');
  attachBottomNavEvents(container);

  // Form Save
  const form = container.querySelector('#dealer-profile-form');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      store.updateDealerProfile({
        showroomName: container.querySelector('#prof-showroom-name').value.trim(),
        ownerName: container.querySelector('#prof-owner-name').value.trim(),
        phone: container.querySelector('#prof-phone').value.trim(),
        email: container.querySelector('#prof-email').value.trim(),
        address: container.querySelector('#prof-address').value.trim(),
        city: container.querySelector('#prof-city').value.trim(),
        workingHours: container.querySelector('#prof-hours').value.trim(),
        description: container.querySelector('#prof-desc').value.trim()
      });
      showToast('Showroom profile updated successfully!', 'success');
    });
  }

  // Switch to Buyer view
  container.querySelector('#dealer-switch-buyer-btn')?.addEventListener('click', () => {
    store.setRole('buyer');
    showToast('Switched to Buyer view!', 'info');
  });

  // Logout
  container.querySelector('#dealer-full-logout-btn')?.addEventListener('click', () => {
    store.logout();
    showToast('Signed out of dealer portal.', 'info');
  });
}
