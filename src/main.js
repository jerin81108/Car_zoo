import './styles/main.css';
import { store } from './state/store.js';
import { Icons } from './components/icons.js';
import { showToast } from './components/Toast.js';

// Screens
import { renderSplash, attachSplashEvents } from './screens/Splash.js';
import { renderRoleSelect, attachRoleSelectEvents } from './screens/RoleSelect.js';

// Dealer Screens
import { renderDealerLogin, attachDealerLoginEvents } from './screens/dealer/DealerLogin.js';
import { renderDealerRegister, attachDealerRegisterEvents } from './screens/dealer/DealerRegister.js';
import { renderDealerDashboard, attachDealerDashboardEvents } from './screens/dealer/DealerDashboard.js';
import { renderDealerAddVehicle, attachDealerAddVehicleEvents } from './screens/dealer/DealerAddVehicle.js';
import { renderDealerVehicles, attachDealerVehiclesEvents } from './screens/dealer/DealerVehicles.js';
import { renderDealerEnquiries, attachDealerEnquiriesEvents } from './screens/dealer/DealerEnquiries.js';
import { renderDealerTestDrives, attachDealerTestDrivesEvents } from './screens/dealer/DealerTestDrives.js';
import { renderDealerProfile, attachDealerProfileEvents } from './screens/dealer/DealerProfile.js';
import { renderDealerSubscription, attachDealerSubscriptionEvents } from './screens/dealer/DealerSubscription.js';

// Buyer Screens
import { renderBuyerLogin, attachBuyerLoginEvents } from './screens/buyer/BuyerLogin.js';
import { renderBuyerRegister, attachBuyerRegisterEvents } from './screens/buyer/BuyerRegister.js';
import { renderBuyerHome, attachBuyerHomeEvents } from './screens/buyer/BuyerHome.js';
import { renderBuyerSearch, attachBuyerSearchEvents } from './screens/buyer/BuyerSearch.js';
import { renderBuyerVehicleDetail, attachBuyerVehicleDetailEvents } from './screens/buyer/BuyerVehicleDetail.js';
import { renderBuyerWishlist, attachBuyerWishlistEvents } from './screens/buyer/BuyerWishlist.js';
import { renderBuyerCompare, attachBuyerCompareEvents } from './screens/buyer/BuyerCompare.js';
import { renderBuyerProfile, attachBuyerProfileEvents } from './screens/buyer/BuyerProfile.js';

// Shared
import { renderNotifications, attachNotificationsEvents } from './screens/Notifications.js';

// Render Top Navigation Bar for Laptop / Desktop Screen View
function renderDesktopHeader(role, activeScreen) {
  const state = store.getState();
  const isEntry = !role || activeScreen === 'splash' || activeScreen === 'role_select';

  if (isEntry) {
    return `
      <header class="desktop-header">
        <div class="desktop-nav-container">
          <div class="desktop-brand" id="desktop-brand-logo" role="button" tabindex="0" title="CarZoo Home">
            <img src="/carzoo-logo-transparent.png" class="desktop-brand-img" alt="CarZoo" />
            <span class="desktop-brand-tag">Marketplace</span>
          </div>
          <div class="desktop-header-right">
            <button class="btn btn-outline btn-sm" id="desktop-reset-btn" title="Reset sample test data">
              ↺ Reset Data
            </button>
          </div>
        </div>
      </header>
    `;
  }

  const unreadNotifs = state.notifications.filter((n) => {
    if (n.forRole !== role || !n.unread) return false;
    if (role === 'dealer' && n.dealerId && state.currentDealer?.id) {
      return n.dealerId === state.currentDealer.id;
    }
    if (role === 'buyer' && n.buyerPhone && state.currentBuyer?.phone) {
      return n.buyerPhone === state.currentBuyer.phone;
    }
    return true;
  }).length;
  let navItemsHtml = '';

  if (role === 'buyer') {
    const wishlistCount = state.wishlist?.length || 0;
    const compareCount = state.compareList?.length || 0;

    navItemsHtml = `
      <nav class="desktop-nav-pillbar" aria-label="Buyer Navigation">
        <button class="desktop-nav-link ${activeScreen === 'buyer_home' ? 'active' : ''}" data-screen="buyer_home">
          ${Icons.home(16)}
          <span>Home</span>
        </button>
        <button class="desktop-nav-link ${activeScreen === 'buyer_search' ? 'active' : ''}" data-screen="buyer_search">
          ${Icons.search(16)}
          <span>Browse</span>
        </button>
        <button class="desktop-nav-link ${activeScreen === 'buyer_wishlist' ? 'active' : ''}" data-screen="buyer_wishlist">
          ${Icons.heart(16)}
          <span>Wishlist</span>
          ${wishlistCount > 0 ? `<span class="desktop-nav-badge">${wishlistCount}</span>` : ''}
        </button>
        <button class="desktop-nav-link ${activeScreen === 'buyer_compare' ? 'active' : ''}" data-screen="buyer_compare">
          ${Icons.repeat(16)}
          <span>Compare</span>
          ${compareCount > 0 ? `<span class="desktop-nav-badge">${compareCount}</span>` : ''}
        </button>
        <button class="desktop-nav-link ${activeScreen === 'buyer_profile' ? 'active' : ''}" data-screen="buyer_profile">
          ${Icons.user(16)}
          <span>Profile</span>
        </button>
      </nav>
    `;
  } else if (role === 'dealer') {
    const currentDealerId = state.currentDealer?.id;
    const myEnquiries = (state.enquiries || []).filter((e) => e.dealerId === currentDealerId);
    const newEnquiries = myEnquiries.filter((e) => e.status === 'New').length;
    const myTestDrives = (state.testDrives || []).filter((td) => td.dealerId === currentDealerId);
    const pendingTestDrives = myTestDrives.filter((td) => td.status === 'Pending').length;

    navItemsHtml = `
      <div class="desktop-nav-center-group">
        <nav class="desktop-nav-pillbar" aria-label="Dealer Navigation">
          <button class="desktop-nav-link ${activeScreen === 'dealer_dashboard' ? 'active' : ''}" data-screen="dealer_dashboard">
            ${Icons.home(16)}
            <span>Dashboard</span>
          </button>
          <button class="desktop-nav-link ${activeScreen === 'dealer_vehicles' ? 'active' : ''}" data-screen="dealer_vehicles">
            ${Icons.car(16)}
            <span>Inventory</span>
          </button>
          <button class="desktop-nav-link ${activeScreen === 'dealer_enquiries' ? 'active' : ''}" data-screen="dealer_enquiries">
            ${Icons.messageCircle(16)}
            <span>Enquiries</span>
            ${newEnquiries > 0 ? `<span class="desktop-nav-badge">${newEnquiries}</span>` : ''}
          </button>
          <button class="desktop-nav-link ${activeScreen === 'dealer_test_drives' ? 'active' : ''}" data-screen="dealer_test_drives">
            ${Icons.calendar(16)}
            <span>Test Drives</span>
            ${pendingTestDrives > 0 ? `<span class="desktop-nav-badge">${pendingTestDrives}</span>` : ''}
          </button>
          <button class="desktop-nav-link ${activeScreen === 'dealer_subscription' ? 'active' : ''}" data-screen="dealer_subscription">
            ${Icons.creditCard(16)}
            <span>Plans</span>
          </button>
          <button class="desktop-nav-link ${activeScreen === 'dealer_profile' ? 'active' : ''}" data-screen="dealer_profile">
            ${Icons.building(16)}
            <span>Showroom</span>
          </button>
        </nav>

        <button class="desktop-nav-add-btn ${activeScreen === 'dealer_add_vehicle' ? 'active' : ''}" data-screen="dealer_add_vehicle" title="Add New Car or Bike">
          ${Icons.plus(16)}
          <span>Add Vehicle</span>
        </button>
      </div>
    `;
  }

  return `
    <header class="desktop-header">
      <div class="desktop-nav-container">
        <div class="desktop-brand" id="desktop-brand-logo" role="button" tabindex="0" title="CarZoo Home">
          <img src="/carzoo-logo-transparent.png" class="desktop-brand-img" alt="CarZoo" />
          <span class="desktop-brand-tag ${role}">
            ${role === 'dealer' ? 'Dealer Portal' : 'Marketplace'}
          </span>
        </div>

        ${navItemsHtml}

        <div class="desktop-header-right">
          <button class="icon-btn" id="desktop-notif-btn" aria-label="Notifications" title="Notifications">
            ${Icons.bell(18)}
            ${unreadNotifs > 0 ? `<span class="badge-dot"></span>` : ''}
          </button>
          <button class="icon-btn" id="desktop-reset-btn" title="Reset sample test data">
            ↺
          </button>
        </div>
      </div>
    </header>
  `;
}

function renderApp() {
  const state = store.getState();
  const appContainer = document.getElementById('app');
  if (!appContainer) return;

  const role = state.role;
  const activeScreen = state.activeScreen || 'splash';

  // Render the current active screen component
  let screenHtml = '';
  switch (activeScreen) {
    case 'splash':
      screenHtml = renderSplash();
      break;
    case 'role_select':
      screenHtml = renderRoleSelect();
      break;

    // Dealer Flow
    case 'dealer_login':
      screenHtml = renderDealerLogin();
      break;
    case 'dealer_register':
      screenHtml = renderDealerRegister();
      break;
    case 'dealer_dashboard':
      screenHtml = renderDealerDashboard();
      break;
    case 'dealer_add_vehicle':
      screenHtml = renderDealerAddVehicle();
      break;
    case 'dealer_vehicles':
      screenHtml = renderDealerVehicles();
      break;
    case 'dealer_enquiries':
      screenHtml = renderDealerEnquiries();
      break;
    case 'dealer_test_drives':
      screenHtml = renderDealerTestDrives();
      break;
    case 'dealer_profile':
      screenHtml = renderDealerProfile();
      break;
    case 'dealer_subscription':
      screenHtml = renderDealerSubscription();
      break;

    // Buyer Flow
    case 'buyer_login':
      screenHtml = renderBuyerLogin();
      break;
    case 'buyer_register':
      screenHtml = renderBuyerRegister();
      break;
    case 'buyer_home':
      screenHtml = renderBuyerHome();
      break;
    case 'buyer_search':
      screenHtml = renderBuyerSearch();
      break;
    case 'buyer_vehicle_detail':
      screenHtml = renderBuyerVehicleDetail();
      break;
    case 'buyer_wishlist':
      screenHtml = renderBuyerWishlist();
      break;
    case 'buyer_compare':
      screenHtml = renderBuyerCompare();
      break;
    case 'buyer_profile':
      screenHtml = renderBuyerProfile();
      break;

    // Shared
    case 'notifications':
      screenHtml = renderNotifications();
      break;

    default:
      screenHtml = renderSplash();
  }

  // Render root: top desktop navbar on desktop, direct edge-to-edge native layout on Android
  appContainer.innerHTML = `
    <div class="autohub-root">
      ${renderDesktopHeader(role, activeScreen)}
      <main class="app-viewport" id="app-viewport">
        ${screenHtml}
      </main>
    </div>
  `;

  // Attach active screen event listeners
  const viewport = document.getElementById('app-viewport');
  if (viewport) {
    switch (activeScreen) {
      case 'splash':
        attachSplashEvents(viewport);
        break;
      case 'role_select':
        attachRoleSelectEvents(viewport);
        break;

      // Dealer
      case 'dealer_login':
        attachDealerLoginEvents(viewport);
        break;
      case 'dealer_register':
        attachDealerRegisterEvents(viewport);
        break;
      case 'dealer_dashboard':
        attachDealerDashboardEvents(viewport);
        break;
      case 'dealer_add_vehicle':
        attachDealerAddVehicleEvents(viewport);
        break;
      case 'dealer_vehicles':
        attachDealerVehiclesEvents(viewport);
        break;
      case 'dealer_enquiries':
        attachDealerEnquiriesEvents(viewport);
        break;
      case 'dealer_test_drives':
        attachDealerTestDrivesEvents(viewport);
        break;
      case 'dealer_profile':
        attachDealerProfileEvents(viewport);
        break;
      case 'dealer_subscription':
        attachDealerSubscriptionEvents(viewport);
        break;

      // Buyer
      case 'buyer_login':
        attachBuyerLoginEvents(viewport);
        break;
      case 'buyer_register':
        attachBuyerRegisterEvents(viewport);
        break;
      case 'buyer_home':
        attachBuyerHomeEvents(viewport);
        break;
      case 'buyer_search':
        attachBuyerSearchEvents(viewport);
        break;
      case 'buyer_vehicle_detail':
        attachBuyerVehicleDetailEvents(viewport);
        break;
      case 'buyer_wishlist':
        attachBuyerWishlistEvents(viewport);
        break;
      case 'buyer_compare':
        attachBuyerCompareEvents(viewport);
        break;
      case 'buyer_profile':
        attachBuyerProfileEvents(viewport);
        break;

      // Shared
      case 'notifications':
        attachNotificationsEvents(viewport);
        break;
    }
  }

  // Attach Desktop Header Navigation Events
  attachDesktopHeaderEvents();
}

function attachDesktopHeaderEvents() {
  // Brand logo click
  document.getElementById('desktop-brand-logo')?.addEventListener('click', () => {
    const role = store.getState().role;
    if (role === 'dealer') {
      store.navigate('dealer_dashboard');
    } else if (role === 'buyer') {
      store.navigate('buyer_home');
    } else {
      store.navigate('role_select');
    }
  });

  // Desktop navigation links and buttons
  document.querySelectorAll('.desktop-nav-link, .desktop-nav-add-btn').forEach((link) => {
    link.addEventListener('click', () => {
      const targetScreen = link.getAttribute('data-screen');
      if (targetScreen) {
        store.navigate(targetScreen);
      }
    });
  });

  // Desktop notifications button
  document.getElementById('desktop-notif-btn')?.addEventListener('click', () => {
    store.navigate('notifications');
  });

  // Reset sample test data
  document.getElementById('desktop-reset-btn')?.addEventListener('click', () => {
    if (confirm('Reset CarZoo state to initial sample dealers & listings?')) {
      store.resetToDefaults();
      showToast('Sample marketplace data restored!', 'success');
    }
  });
}

// Initial mount
document.addEventListener('DOMContentLoaded', () => {
  renderApp();
  store.subscribe(() => {
    renderApp();
  });
});
