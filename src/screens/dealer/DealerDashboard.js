import { Icons } from '../../components/icons.js';
import { renderBottomNav, attachBottomNavEvents } from '../../components/BottomNav.js';
import { store } from '../../state/store.js';

export function renderDealerDashboard() {
  const state = store.getState();
  const dealer = state.currentDealer || {
    id: 'DLR-000123',
    showroomName: 'ABC Motors',
    city: 'New Delhi'
  };

  // Filter vehicles belonging to this dealer or all if single showroom view
  const myVehicles = state.vehicles.filter((v) => v.dealerId === dealer.id || !v.dealerId);
  const totalVehicles = myVehicles.length;
  const availableVehicles = myVehicles.filter((v) => v.status === 'Available').length;
  const soldVehicles = myVehicles.filter((v) => v.status === 'Sold').length;

  const myEnquiries = state.enquiries.filter((e) => e.dealerId === dealer.id);
  const totalEnquiries = myEnquiries.length;
  const newEnquiries = myEnquiries.filter((e) => e.status === 'New').length;

  const myTestDrives = state.testDrives.filter((td) => td.dealerId === dealer.id);
  const pendingTestDrives = myTestDrives.filter((td) => td.status === 'Pending').length;

  const unreadNotifs = state.notifications.filter((n) => n.forRole === 'dealer' && n.unread && (!n.dealerId || n.dealerId === dealer.id)).length;

  return `
    <div class="screen-scroll-container">
      <!-- Dealer Hero Banner -->
      <div class="dealer-hero">
        <div class="dealer-hero-top">
          <div class="dealer-header-badge">
            ${Icons.building(14)}
            <span>Showroom Partner</span>
          </div>

          <div style="display: flex; gap: 8px;">
            <button class="icon-btn" id="dealer-notif-btn" style="background: rgba(255,255,255,0.12); border-color: rgba(255,255,255,0.2); color: white;" aria-label="Notifications">
              ${Icons.bell(18)}
              ${unreadNotifs > 0 ? `<span class="badge-dot"></span>` : ''}
            </button>
            <button class="icon-btn" id="dealer-logout-btn" style="background: rgba(255,255,255,0.12); border-color: rgba(255,255,255,0.2); color: #fca5a5;" title="Switch Role / Logout">
              ${Icons.logOut(18)}
            </button>
          </div>
        </div>

        <div class="dealer-showroom-name">
          <span>Welcome, ${dealer.showroomName}</span>
          ${dealer.verified ? `<span title="Verified Dealer" style="color: #10b981;">${Icons.shieldCheck(20)}</span>` : ''}
        </div>

        <div style="display: flex; align-items: center; justify-content: space-between; margin-top: 8px;">
          <span class="dealer-id-tag">ID: ${dealer.id}</span>
          <span style="font-size: 0.74rem; color: #94a3b8; display: flex; align-items: center; gap: 4px;">
            ${Icons.mapPin(12)} ${dealer.city}
          </span>
        </div>
      </div>

      <!-- 4 Summary Stat Cards -->
      <div class="dealer-stats-grid">
        <div class="stat-card" id="card-total-vehicles">
          <div class="stat-icon total">${Icons.car(20)}</div>
          <div class="stat-val">${totalVehicles}</div>
          <div class="stat-lbl">Total Vehicles</div>
        </div>

        <div class="stat-card" id="card-avail-vehicles">
          <div class="stat-icon available">${Icons.checkCircle(20)}</div>
          <div class="stat-val">${availableVehicles}</div>
          <div class="stat-lbl">Available Vehicles</div>
        </div>

        <div class="stat-card" id="card-sold-vehicles">
          <div class="stat-icon sold">${Icons.tag(20)}</div>
          <div class="stat-val">${soldVehicles}</div>
          <div class="stat-lbl">Sold Vehicles</div>
        </div>

        <div class="stat-card" id="card-enquiries">
          <div class="stat-icon enquiries">${Icons.messageCircle(20)}</div>
          <div class="stat-val">${totalEnquiries}</div>
          <div class="stat-lbl">
            Enquiries
            ${newEnquiries > 0 ? `<span style="color: #ea580c; font-weight: 700;"> (${newEnquiries} New)</span>` : ''}
          </div>
        </div>
      </div>

      <!-- Main Actions Grid -->
      <div class="section-title-row">
        <h2 class="section-title">Showroom Management</h2>
        <span style="font-size: 0.72rem; color: var(--text-muted); font-weight: 600;">8 Tools</span>
      </div>

      <div class="action-menu-grid">
        <!-- 1. Add Vehicle -->
        <div class="action-card" id="action-add-vehicle" role="button">
          <div class="action-card-icon" style="background: #fff7ed; color: #ea580c;">
            ${Icons.plus(22)}
          </div>
          <div>
            <div class="action-card-title">Add Vehicle</div>
            <div class="action-card-desc">List Car or Bike</div>
          </div>
        </div>

        <!-- 2. My Vehicles -->
        <div class="action-card" id="action-my-vehicles" role="button">
          <div class="action-card-icon" style="background: #eff6ff; color: #2563eb;">
            ${Icons.car(22)}
          </div>
          <div>
            <div class="action-card-title">My Vehicles</div>
            <div class="action-card-desc">${availableVehicles} Active</div>
          </div>
        </div>

        <!-- 3. Sold Vehicles -->
        <div class="action-card" id="action-sold-vehicles" role="button">
          <div class="action-card-icon" style="background: #fef2f2; color: #dc2626;">
            ${Icons.tag(22)}
          </div>
          <div>
            <div class="action-card-title">Sold Vehicles</div>
            <div class="action-card-desc">${soldVehicles} Completed</div>
          </div>
        </div>

        <!-- 4. Customer Enquiries -->
        <div class="action-card" id="action-enquiries" role="button">
          <div class="action-card-icon" style="background: #fdf2f8; color: #db2777;">
            ${Icons.messageCircle(22)}
          </div>
          <div>
            <div class="action-card-title">Customer Enquiries</div>
            <div class="action-card-desc">${newEnquiries} Unattended</div>
          </div>
        </div>

        <!-- 5. Test Drive Requests -->
        <div class="action-card" id="action-test-drives" role="button">
          <div class="action-card-icon" style="background: #f0fdf4; color: #16a34a;">
            ${Icons.calendar(22)}
          </div>
          <div>
            <div class="action-card-title">Test Drive Requests</div>
            <div class="action-card-desc">${pendingTestDrives} Pending</div>
          </div>
        </div>

        <!-- 6. Showroom Profile -->
        <div class="action-card" id="action-profile" role="button">
          <div class="action-card-icon" style="background: #f5f3ff; color: #7c3aed;">
            ${Icons.building(22)}
          </div>
          <div>
            <div class="action-card-title">Showroom Profile</div>
            <div class="action-card-desc">Working Hours & Info</div>
          </div>
        </div>

        <!-- 7. Subscription -->
        <div class="action-card" id="action-subscription" role="button">
          <div class="action-card-icon" style="background: #ecfdf5; color: #059669;">
            ${Icons.creditCard(22)}
          </div>
          <div>
            <div class="action-card-title">Subscription</div>
            <div class="action-card-desc">${state.dealerSubscription.status}</div>
          </div>
        </div>

        <!-- 8. Settings -->
        <div class="action-card" id="action-settings" role="button">
          <div class="action-card-icon" style="background: #f1f5f9; color: #475569;">
            ${Icons.sliders(22)}
          </div>
          <div>
            <div class="action-card-title">Settings</div>
            <div class="action-card-desc">Notifications & Sync</div>
          </div>
        </div>
      </div>

      <!-- Quick Add Banner -->
      <div style="margin: 0 16px 20px; background: linear-gradient(135deg, #f97316 0%, #ea580c 100%); border-radius: 16px; padding: 18px; color: white; display: flex; align-items: center; justify-content: space-between; box-shadow: 0 4px 14px rgba(249, 115, 22, 0.3);">
        <div>
          <h3 style="font-size: 1rem; font-weight: 800; margin-bottom: 2px;">Have a new vehicle in stock?</h3>
          <p style="font-size: 0.74rem; opacity: 0.9;">Reach 10,000+ local buyers in minutes</p>
        </div>
        <button id="quick-add-vehicle-btn" class="btn" style="background: white; color: #ea580c; padding: 8px 16px; font-size: 0.8rem; border-radius: 99px;">
          + Add Now
        </button>
      </div>
    </div>

    ${renderBottomNav('dealer_dashboard')}
  `;
}

export function attachDealerDashboardEvents(container) {
  attachBottomNavEvents(container);

  // Top header actions
  const notifBtn = container.querySelector('#dealer-notif-btn');
  if (notifBtn) {
    notifBtn.addEventListener('click', () => store.navigate('notifications'));
  }

  const logoutBtn = container.querySelector('#dealer-logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => store.logout());
  }

  // Cards click triggers
  container.querySelector('#card-total-vehicles')?.addEventListener('click', () => store.navigate('dealer_vehicles', { tab: 'all' }));
  container.querySelector('#card-avail-vehicles')?.addEventListener('click', () => store.navigate('dealer_vehicles', { tab: 'available' }));
  container.querySelector('#card-sold-vehicles')?.addEventListener('click', () => store.navigate('dealer_vehicles', { tab: 'sold' }));
  container.querySelector('#card-enquiries')?.addEventListener('click', () => store.navigate('dealer_enquiries'));

  // Main 8 tools click
  container.querySelector('#action-add-vehicle')?.addEventListener('click', () => store.navigate('dealer_add_vehicle'));
  container.querySelector('#quick-add-vehicle-btn')?.addEventListener('click', () => store.navigate('dealer_add_vehicle'));
  container.querySelector('#action-my-vehicles')?.addEventListener('click', () => store.navigate('dealer_vehicles', { tab: 'available' }));
  container.querySelector('#action-sold-vehicles')?.addEventListener('click', () => store.navigate('dealer_vehicles', { tab: 'sold' }));
  container.querySelector('#action-enquiries')?.addEventListener('click', () => store.navigate('dealer_enquiries'));
  container.querySelector('#action-test-drives')?.addEventListener('click', () => store.navigate('dealer_test_drives'));
  container.querySelector('#action-profile')?.addEventListener('click', () => store.navigate('dealer_profile'));
  container.querySelector('#action-subscription')?.addEventListener('click', () => store.navigate('dealer_subscription'));
  container.querySelector('#action-settings')?.addEventListener('click', () => store.navigate('dealer_profile'));
}
