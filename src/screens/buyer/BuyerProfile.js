import { Icons } from '../../components/icons.js';
import { renderHeader, attachHeaderEvents } from '../../components/Header.js';
import { renderBottomNav, attachBottomNavEvents } from '../../components/BottomNav.js';
import { store } from '../../state/store.js';
import { showToast } from '../../components/Toast.js';

let activeSubTab = 'menu'; // 'menu' | 'test_drives' | 'enquiries'

export function renderBuyerProfile() {
  const state = store.getState();
  const buyer = state.currentBuyer || {
    name: 'Karthik Rao',
    phone: '+91 98450 12345',
    email: 'karthik.rao@example.com',
    city: 'Bengaluru',
    avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80'
  };

  const wishlistCount = state.wishlist.length;
  const myTestDrives = state.testDrives.filter((td) => td.buyerPhone === buyer.phone || true);
  const myEnquiries = state.enquiries.filter((e) => e.buyerPhone === buyer.phone || true);

  return `
    <div class="screen-scroll-container">
      ${renderHeader({
        title: 'Buyer Profile',
        subtitle: 'CarZoo Member',
        showBack: true,
        fallbackBack: 'buyer_home'
      })}

      <div style="padding: 18px 16px;">
        <!-- User Avatar & Bio Card -->
        <div style="background: var(--bg-surface); border: 1px solid var(--border-light); border-radius: var(--radius-lg); padding: 18px; display: flex; align-items: center; gap: 16px; margin-bottom: 20px; box-shadow: var(--shadow-card);">
          <img 
            src="${buyer.avatar}" 
            alt="${buyer.name}" 
            style="width: 60px; height: 60px; border-radius: 50%; object-fit: cover; border: 2px solid var(--primary);" 
          />
          <div style="flex: 1;">
            <div style="font-size: 1.15rem; font-weight: 800; color: var(--text-main); margin-bottom: 2px;">
              ${buyer.name}
            </div>
            <div style="font-size: 0.78rem; color: var(--text-muted); margin-bottom: 2px;">
              ${buyer.phone}
            </div>
            <div style="font-size: 0.74rem; color: var(--text-muted);">
              ${buyer.email}
            </div>
          </div>
        </div>

        ${
          activeSubTab === 'test_drives'
            ? renderMyTestDrivesList(myTestDrives)
            : activeSubTab === 'enquiries'
            ? renderMyEnquiriesList(myEnquiries)
            : renderProfileMenu(wishlistCount, myTestDrives.length, myEnquiries.length)
        }
      </div>
    </div>

    ${renderBottomNav('buyer_profile')}
  `;
}

function renderProfileMenu(wishlistCount, testDriveCount, enquiryCount) {
  return `
    <!-- Menu Links -->
    <div style="background: var(--bg-surface); border: 1px solid var(--border-light); border-radius: var(--radius-lg); overflow: hidden; margin-bottom: 24px; box-shadow: var(--shadow-card);">
      <!-- 1. My Wishlist -->
      <div class="profile-menu-row" id="menu-wishlist" role="button" style="display: flex; align-items: center; justify-content: space-between; padding: 16px; border-bottom: 1px solid var(--border-light); cursor: pointer;">
        <div style="display: flex; align-items: center; gap: 12px;">
          <span style="color: #ef4444;">${Icons.heart(20)}</span>
          <span style="font-size: 0.9rem; font-weight: 600; color: var(--text-main);">My Wishlist</span>
        </div>
        <div style="display: flex; align-items: center; gap: 6px;">
          <span class="badge" style="background: #eff6ff; color: var(--primary); font-size: 0.7rem;">${wishlistCount} Saved</span>
          ${Icons.chevronRight(18)}
        </div>
      </div>

      <!-- 2. My Test Drives -->
      <div class="profile-menu-row" id="menu-test-drives" role="button" style="display: flex; align-items: center; justify-content: space-between; padding: 16px; border-bottom: 1px solid var(--border-light); cursor: pointer;">
        <div style="display: flex; align-items: center; gap: 12px;">
          <span style="color: #10b981;">${Icons.calendar(20)}</span>
          <span style="font-size: 0.9rem; font-weight: 600; color: var(--text-main);">My Test Drives</span>
        </div>
        <div style="display: flex; align-items: center; gap: 6px;">
          <span class="badge" style="background: #f0fdf4; color: #16a34a; font-size: 0.7rem;">${testDriveCount} Booked</span>
          ${Icons.chevronRight(18)}
        </div>
      </div>

      <!-- 3. My Enquiries -->
      <div class="profile-menu-row" id="menu-enquiries" role="button" style="display: flex; align-items: center; justify-content: space-between; padding: 16px; border-bottom: 1px solid var(--border-light); cursor: pointer;">
        <div style="display: flex; align-items: center; gap: 12px;">
          <span style="color: #ea580c;">${Icons.messageCircle(20)}</span>
          <span style="font-size: 0.9rem; font-weight: 600; color: var(--text-main);">My Enquiries</span>
        </div>
        <div style="display: flex; align-items: center; gap: 6px;">
          <span class="badge" style="background: #fff7ed; color: #ea580c; font-size: 0.7rem;">${enquiryCount} Sent</span>
          ${Icons.chevronRight(18)}
        </div>
      </div>

      <!-- 4. Recently Viewed -->
      <div class="profile-menu-row" id="menu-recent" role="button" style="display: flex; align-items: center; justify-content: space-between; padding: 16px; border-bottom: 1px solid var(--border-light); cursor: pointer;">
        <div style="display: flex; align-items: center; gap: 12px;">
          <span style="color: #6366f1;">${Icons.clock(20)}</span>
          <span style="font-size: 0.9rem; font-weight: 600; color: var(--text-main);">Recently Viewed</span>
        </div>
        <div style="display: flex; align-items: center; gap: 6px;">
          ${Icons.chevronRight(18)}
        </div>
      </div>

      <!-- 5. Settings -->
      <div class="profile-menu-row" id="menu-settings" role="button" style="display: flex; align-items: center; justify-content: space-between; padding: 16px; cursor: pointer;">
        <div style="display: flex; align-items: center; gap: 12px;">
          <span style="color: #64748b;">${Icons.sliders(20)}</span>
          <span style="font-size: 0.9rem; font-weight: 600; color: var(--text-main);">Settings & Security</span>
        </div>
        <div style="display: flex; align-items: center; gap: 6px;">
          ${Icons.chevronRight(18)}
        </div>
      </div>
    </div>

    <!-- Quick Role Switcher Banner -->
    <div style="margin-bottom: 16px; background: linear-gradient(135deg, #fff7ed 0%, #ffedd5 100%); border: 1px solid #fed7aa; border-radius: 14px; padding: 14px; display: flex; align-items: center; justify-content: space-between;">
      <div>
        <div style="font-size: 0.88rem; font-weight: 800; color: #c2410c;">Are you a Showroom Dealer?</div>
        <div style="font-size: 0.72rem; color: #9a3412;">Manage inventory, leads & test drives</div>
      </div>
      <button id="profile-switch-dealer-btn" class="btn btn-dealer btn-sm" style="font-size: 0.75rem;">
        Dealer Portal
      </button>
    </div>

    <!-- Logout Button -->
    <button id="buyer-logout-btn" class="btn btn-outline btn-full" style="color: #dc2626; border-color: rgba(220,38,38,0.25);">
      ${Icons.logOut(16)}
      <span>Log Out</span>
    </button>
  `;
}

function renderMyTestDrivesList(testDrives) {
  return `
    <div>
      <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px;">
        <button id="sub-back-to-menu" class="btn btn-outline btn-sm">
          ${Icons.arrowLeft(14)} Back to Profile
        </button>
        <span style="font-size: 0.85rem; font-weight: 700;">My Test Drives</span>
      </div>

      <div style="display: flex; flex-direction: column; gap: 12px;">
        ${testDrives
          .map(
            (td) => `
          <div class="td-card" style="margin: 0;">
            <div class="card-status-header">
              <span style="font-size: 0.72rem; color: var(--text-muted);">${td.requestedDate} • ${td.requestedTime}</span>
              <span class="badge ${td.status === 'Approved' ? 'badge-approved' : td.status === 'Completed' ? 'badge-verified' : 'badge-pending'}">
                ${td.status}
              </span>
            </div>
            <div style="font-size: 0.95rem; font-weight: 700; color: var(--text-main); margin-bottom: 4px;">
              ${td.vehicleTitle}
            </div>
            <div style="font-size: 0.74rem; color: var(--text-muted);">
              Showroom will call your mobile: <strong>${td.buyerPhone}</strong>
            </div>
          </div>
        `
          )
          .join('')}
      </div>
    </div>
  `;
}

function renderMyEnquiriesList(enquiries) {
  return `
    <div>
      <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px;">
        <button id="sub-back-to-menu" class="btn btn-outline btn-sm">
          ${Icons.arrowLeft(14)} Back to Profile
        </button>
        <span style="font-size: 0.85rem; font-weight: 700;">My Enquiries</span>
      </div>

      <div style="display: flex; flex-direction: column; gap: 12px;">
        ${enquiries
          .map(
            (e) => `
          <div class="enquiry-card" style="margin: 0;">
            <div class="card-status-header">
              <span style="font-size: 0.72rem; color: var(--text-muted);">${e.date}</span>
              <span class="badge badge-available">${e.status}</span>
            </div>
            <div style="font-size: 0.95rem; font-weight: 700; color: var(--text-main); margin-bottom: 4px;">
              ${e.vehicleTitle}
            </div>
            <div class="enquiry-message-bubble">
              "${e.message}"
            </div>
          </div>
        `
          )
          .join('')}
      </div>
    </div>
  `;
}

export function attachBuyerProfileEvents(container) {
  attachHeaderEvents(container, 'buyer_home');
  attachBottomNavEvents(container);

  // Subtab back
  container.querySelector('#sub-back-to-menu')?.addEventListener('click', () => {
    activeSubTab = 'menu';
    container.innerHTML = renderBuyerProfile();
    attachBuyerProfileEvents(container);
  });

  // Menu items
  container.querySelector('#menu-wishlist')?.addEventListener('click', () => {
    store.navigate('buyer_wishlist');
  });

  container.querySelector('#menu-test-drives')?.addEventListener('click', () => {
    activeSubTab = 'test_drives';
    container.innerHTML = renderBuyerProfile();
    attachBuyerProfileEvents(container);
  });

  container.querySelector('#menu-enquiries')?.addEventListener('click', () => {
    activeSubTab = 'enquiries';
    container.innerHTML = renderBuyerProfile();
    attachBuyerProfileEvents(container);
  });

  container.querySelector('#menu-recent')?.addEventListener('click', () => {
    store.navigate('buyer_search');
  });

  container.querySelector('#menu-settings')?.addEventListener('click', () => {
    showToast('Profile settings are synchronized.', 'info');
  });

  // Switch role to dealer
  container.querySelector('#profile-switch-dealer-btn')?.addEventListener('click', () => {
    store.setRole('dealer');
  });

  // Logout
  container.querySelector('#buyer-logout-btn')?.addEventListener('click', () => {
    store.logout();
    showToast('Logged out of buyer account.', 'info');
  });
}
