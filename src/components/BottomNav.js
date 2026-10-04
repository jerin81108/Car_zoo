import { Icons } from './icons.js';
import { store } from '../state/store.js';

export function renderBottomNav(currentScreen) {
  const state = store.getState();
  const role = state.role;

  if (!role || state.activeScreen === 'splash' || state.activeScreen === 'role_select' || 
      state.activeScreen.includes('auth') || state.activeScreen.includes('reg')) {
    return '';
  }

  if (role === 'dealer') {
    const currentDealerId = state.currentDealer?.id;
    const myEnquiries = (state.enquiries || []).filter((e) => e.dealerId === currentDealerId);
    const newEnquiries = myEnquiries.filter((e) => e.status === 'New').length;
    return `
      <nav class="bottom-nav">
        <button class="nav-item ${currentScreen === 'dealer_dashboard' ? 'active' : ''}" data-screen="dealer_dashboard">
          <div class="nav-icon-wrapper">${Icons.home(20)}</div>
          <span>Home</span>
        </button>
        <button class="nav-item ${currentScreen === 'dealer_vehicles' ? 'active' : ''}" data-screen="dealer_vehicles">
          <div class="nav-icon-wrapper">${Icons.car(20)}</div>
          <span>Vehicles</span>
        </button>
        <button class="nav-item ${currentScreen === 'dealer_enquiries' ? 'active' : ''}" data-screen="dealer_enquiries">
          <div class="nav-icon-wrapper">
            ${Icons.messageCircle(20)}
            ${newEnquiries > 0 ? `<span class="nav-badge">${newEnquiries}</span>` : ''}
          </div>
          <span>Enquiries</span>
        </button>
        <button class="nav-item ${currentScreen === 'dealer_subscription' ? 'active' : ''}" data-screen="dealer_subscription">
          <div class="nav-icon-wrapper">${Icons.creditCard(20)}</div>
          <span>Plan</span>
        </button>
        <button class="nav-item ${currentScreen === 'dealer_profile' ? 'active' : ''}" data-screen="dealer_profile">
          <div class="nav-icon-wrapper">${Icons.building(20)}</div>
          <span>Profile</span>
        </button>
      </nav>
    `;
  }

  if (role === 'buyer') {
    const wishlistCount = state.wishlist.length;
    const compareCount = state.compareList.length;

    return `
      <nav class="bottom-nav">
        <button class="nav-item ${currentScreen === 'buyer_home' ? 'active' : ''}" data-screen="buyer_home">
          <div class="nav-icon-wrapper">${Icons.home(20)}</div>
          <span>Home</span>
        </button>
        <button class="nav-item ${currentScreen === 'buyer_search' ? 'active' : ''}" data-screen="buyer_search">
          <div class="nav-icon-wrapper">${Icons.search(20)}</div>
          <span>Search</span>
        </button>
        <button class="nav-item ${currentScreen === 'buyer_wishlist' ? 'active' : ''}" data-screen="buyer_wishlist">
          <div class="nav-icon-wrapper">
            ${Icons.heart(20)}
            ${wishlistCount > 0 ? `<span class="nav-badge">${wishlistCount}</span>` : ''}
          </div>
          <span>Wishlist</span>
        </button>
        <button class="nav-item ${currentScreen === 'buyer_compare' ? 'active' : ''}" data-screen="buyer_compare">
          <div class="nav-icon-wrapper">
            ${Icons.repeat(20)}
            ${compareCount > 0 ? `<span class="nav-badge">${compareCount}</span>` : ''}
          </div>
          <span>Compare</span>
        </button>
        <button class="nav-item ${currentScreen === 'buyer_profile' ? 'active' : ''}" data-screen="buyer_profile">
          <div class="nav-icon-wrapper">${Icons.user(20)}</div>
          <span>Profile</span>
        </button>
      </nav>
    `;
  }

  return '';
}

export function attachBottomNavEvents(container) {
  const items = container.querySelectorAll('.bottom-nav .nav-item');
  items.forEach((item) => {
    item.addEventListener('click', () => {
      const targetScreen = item.getAttribute('data-screen');
      if (targetScreen) {
        store.navigate(targetScreen);
      }
    });
  });
}
