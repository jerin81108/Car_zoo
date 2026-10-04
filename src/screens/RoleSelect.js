import { Icons } from '../components/icons.js';
import { store } from '../state/store.js';

export function renderRoleSelect() {
  return `
    <div class="role-select-screen">
      <div>
        <div style="display: flex; justify-content: center; margin-bottom: 20px; margin-top: 10px;">
          <img src="/carzoo-logo-transparent.png" alt="CarZoo" style="height: 48px; width: auto; object-fit: contain;" />
        </div>

        <div class="role-header-area">
          <h1 class="role-header-title">How do you want to continue?</h1>
          <p class="role-header-sub">Choose your account type to proceed</p>
        </div>

        <div class="role-cards-container">
          <!-- Dealer Card -->
          <div class="role-card-item dealer" id="role-dealer-card" role="button" tabindex="0">
            <div class="role-card-icon-wrap">
              🏪
            </div>
            <div class="role-card-details">
              <div class="role-card-name">
                <span>Dealer</span>
                <span class="badge" style="background: #fff7ed; color: #ea580c; font-size: 0.65rem;">Showrooms</span>
              </div>
              <p class="role-card-subtext">Manage vehicle inventory, leads, test drive requests, and sales pipeline.</p>
            </div>
            <div class="role-card-arrow">
              ${Icons.chevronRight(22)}
            </div>
          </div>

          <!-- Buyer Card -->
          <div class="role-card-item buyer" id="role-buyer-card" role="button" tabindex="0">
            <div class="role-card-icon-wrap">
              👤
            </div>
            <div class="role-card-details">
              <div class="role-card-name">
                <span>Buyer</span>
                <span class="badge" style="background: #eff6ff; color: #2563eb; font-size: 0.65rem;">Customer</span>
              </div>
              <p class="role-card-subtext">Explore certified used cars & bikes, compare specs, and book test drives.</p>
            </div>
            <div class="role-card-arrow">
              ${Icons.chevronRight(22)}
            </div>
          </div>
        </div>
      </div>

      <div style="text-align: center; padding: 12px 0;">
        <p style="font-size: 0.74rem; color: var(--text-muted); display: flex; align-items: center; justify-content: center; gap: 6px;">
          ${Icons.shieldCheck(14)}
          <span>100% Verified Second-Hand Marketplace</span>
        </p>
      </div>
    </div>
  `;
}

export function attachRoleSelectEvents(container) {
  const dealerCard = container.querySelector('#role-dealer-card');
  if (dealerCard) {
    dealerCard.addEventListener('click', () => {
      // Go to Dealer Login
      store.navigate('dealer_login');
    });
  }

  const buyerCard = container.querySelector('#role-buyer-card');
  if (buyerCard) {
    buyerCard.addEventListener('click', () => {
      // Go to Buyer Login
      store.navigate('buyer_login');
    });
  }
}
