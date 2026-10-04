import { Icons } from '../../components/icons.js';
import { renderHeader, attachHeaderEvents } from '../../components/Header.js';
import { store } from '../../state/store.js';
import { showToast } from '../../components/Toast.js';

export function renderBuyerRegister() {
  return `
    <div class="screen-scroll-container no-nav">
      ${renderHeader({
        title: 'Create Buyer Account',
        subtitle: 'Join CarZoo Marketplace',
        showBack: true,
        fallbackBack: 'buyer_login'
      })}

      <div style="padding: 24px 20px;">
        <div style="margin-bottom: 22px;">
          <h2 style="font-size: 1.25rem; font-weight: 800; color: var(--text-main);">Find Your Dream Ride 🚗🏍️</h2>
          <p style="font-size: 0.82rem; color: var(--text-muted); margin-top: 4px;">Sign up in 30 seconds to connect directly with verified showrooms.</p>
        </div>

        <form id="buyer-register-form">
          <div class="form-group">
            <label class="form-label" for="buyer-fullname">Full Name</label>
            <input type="text" id="buyer-fullname" class="form-input" placeholder="e.g. Karthik Rao" value="Karthik Rao" required />
          </div>

          <div class="form-group">
            <label class="form-label" for="buyer-reg-mobile">Mobile Number</label>
            <div class="input-addon-wrapper">
              <span class="input-prefix">+91</span>
              <input type="tel" id="buyer-reg-mobile" class="form-input" placeholder="98450 12345" value="98450 12345" required />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="buyer-reg-email">Email Address</label>
            <input type="email" id="buyer-reg-email" class="form-input" placeholder="karthik.rao@example.com" value="karthik.rao@example.com" required />
          </div>

          <div class="form-group">
            <label class="form-label" for="buyer-reg-pwd">Password</label>
            <input type="password" id="buyer-reg-pwd" class="form-input" placeholder="At least 6 characters" value="buyer123" required minlength="6" />
          </div>

          <div class="form-group">
            <label class="form-label" for="buyer-reg-confirm-pwd">Confirm Password</label>
            <input type="password" id="buyer-reg-confirm-pwd" class="form-input" placeholder="Re-enter password" value="buyer123" required minlength="6" />
          </div>

          <button type="submit" class="btn btn-primary btn-full" style="padding: 14px; margin-top: 12px;">
            <span>Create Account & Start Exploring</span>
            ${Icons.chevronRight(18)}
          </button>
        </form>

        <div style="margin-top: 24px; text-align: center;">
          <p style="font-size: 0.82rem; color: var(--text-muted);">
            Already have an account? 
            <a href="#" id="buyer-go-login" style="color: var(--primary); font-weight: 700; text-decoration: none;">Login</a>
          </p>
        </div>
      </div>
    </div>
  `;
}

export function attachBuyerRegisterEvents(container) {
  attachHeaderEvents(container, 'buyer_login');

  const form = container.querySelector('#buyer-register-form');
  const goLogin = container.querySelector('#buyer-go-login');

  if (goLogin) {
    goLogin.addEventListener('click', (e) => {
      e.preventDefault();
      store.navigate('buyer_login');
    });
  }

  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = container.querySelector('#buyer-fullname').value.trim();
      const phone = container.querySelector('#buyer-reg-mobile').value.trim();
      const email = container.querySelector('#buyer-reg-email').value.trim();
      const pwd = container.querySelector('#buyer-reg-pwd').value;
      const confirmPwd = container.querySelector('#buyer-reg-confirm-pwd').value;

      if (pwd !== confirmPwd) {
        showToast('Passwords do not match. Please verify.', 'error');
        return;
      }

      store.registerBuyer({ name, phone, email });
      showToast(`Welcome, ${name}! Your buyer profile is ready.`, 'success');
    });
  }
}
