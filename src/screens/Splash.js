import { Icons } from '../components/icons.js';
import { store } from '../state/store.js';

export function renderSplash() {
  return `
    <div class="splash-container">
      <div class="splash-glow-sphere"></div>

      <div class="splash-brand-block">
        <div class="splash-logo-card">
          <img src="/carzoo-logo.png" alt="CarZoo" class="splash-brand-img" />
        </div>
        <p class="splash-tagline" style="margin-top: 14px;">Find Your Next Ride</p>
        <div class="splash-features-pill">
          ${Icons.shieldCheck(14)}
          <span>Certified Showrooms • Quality Inspected</span>
        </div>
      </div>

      <div class="splash-footer">
        <button class="btn btn-primary btn-full" id="splash-get-started-btn" style="font-size: 1rem; padding: 15px; border-radius: 99px;">
          <span>Get Started</span>
          ${Icons.chevronRight(18)}
        </button>
        <span style="font-size: 0.72rem; color: #64748b;">India's Trusted Second-Hand Car & Bike Platform</span>
      </div>
    </div>
  `;
}

export function attachSplashEvents(container) {
  const btn = container.querySelector('#splash-get-started-btn');
  if (btn) {
    btn.addEventListener('click', () => {
      store.navigate('role_select');
    });
  }
}
