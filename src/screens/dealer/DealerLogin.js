import { Icons } from '../../components/icons.js';
import { renderHeader, attachHeaderEvents } from '../../components/Header.js';
import { store } from '../../state/store.js';
import { showToast } from '../../components/Toast.js';

export function renderDealerLogin() {
  return `
    <div class="screen-scroll-container no-nav">
      ${renderHeader({
        title: 'Dealer Login',
        subtitle: 'CarZoo Partner Portal',
        showBack: true,
        fallbackBack: 'role_select'
      })}

      <div style="padding: 24px 20px;">
        <div style="text-align: center; margin-bottom: 24px;">
          <div style="width: 56px; height: 56px; border-radius: 16px; background: #fff7ed; color: #ea580c; display: inline-flex; align-items: center; justify-content: center; font-size: 1.6rem; margin-bottom: 12px; box-shadow: var(--shadow-sm);">
            🏪
          </div>
          <h2 style="font-size: 1.3rem; font-weight: 800; color: var(--text-main);">Welcome, Dealer Partner</h2>
          <p style="font-size: 0.82rem; color: var(--text-muted); margin-top: 4px;">Sign in with your verified Dealer ID to access showroom dashboard.</p>
        </div>

        <form id="dealer-login-form">
          <div class="form-group">
            <label class="form-label" for="dealer-id-input">Dealer ID</label>
            <div class="input-addon-wrapper">
              <input 
                type="text" 
                id="dealer-id-input" 
                class="form-input" 
                placeholder="e.g. DLR-000123" 
                value="DLR-000123" 
                required 
                style="text-transform: uppercase; font-family: monospace; font-weight: 600;"
              />
            </div>
          </div>

          <div class="form-group">
            <div class="form-label">
              <span>Password</span>
              <a href="#" id="dealer-forgot-pwd" style="font-size: 0.76rem; color: var(--primary); text-decoration: none; font-weight: 600;">Forgot Password?</a>
            </div>
            <input 
              type="password" 
              id="dealer-password-input" 
              class="form-input" 
              placeholder="Enter your password" 
              value="demo123" 
              required 
            />
          </div>

          <button type="submit" class="btn btn-dealer btn-full" style="margin-top: 10px; padding: 14px;">
            <span>Login to Dashboard</span>
            ${Icons.chevronRight(18)}
          </button>

          <!-- Quick Demo Fill -->
          <div style="margin-top: 14px; text-align: center;">
            <button type="button" id="dealer-demo-btn" class="btn btn-outline btn-full btn-sm" style="font-size: 0.78rem;">
              ⚡ Quick Fill Demo (ABC Motors - DLR-000123)
            </button>
          </div>
        </form>

        <div style="margin-top: 32px; text-align: center; border-top: 1px solid var(--border-light); padding-top: 20px;">
          <p style="font-size: 0.84rem; color: var(--text-muted); margin-bottom: 12px;">New to CarZoo Marketplace?</p>
          <button id="dealer-to-register-btn" class="btn btn-outline btn-full" style="color: #ea580c; border-color: #ea580c;">
            <span>New Dealer? Register Showroom</span>
          </button>
        </div>
      </div>
    </div>
  `;
}

export function attachDealerLoginEvents(container) {
  attachHeaderEvents(container, 'role_select');

  const form = container.querySelector('#dealer-login-form');
  const idInput = container.querySelector('#dealer-id-input');
  const pwdInput = container.querySelector('#dealer-password-input');
  const demoBtn = container.querySelector('#dealer-demo-btn');
  const forgotBtn = container.querySelector('#dealer-forgot-pwd');
  const regBtn = container.querySelector('#dealer-to-register-btn');

  if (demoBtn) {
    demoBtn.addEventListener('click', () => {
      idInput.value = 'DLR-000123';
      pwdInput.value = 'demo123';
      showToast('Demo Dealer credentials filled!', 'info');
    });
  }

  if (forgotBtn) {
    forgotBtn.addEventListener('click', (e) => {
      e.preventDefault();
      showToast('Password reset link sent to registered owner email & mobile OTP.', 'info');
    });
  }

  if (regBtn) {
    regBtn.addEventListener('click', () => {
      store.navigate('dealer_register');
    });
  }

  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const dealerId = idInput.value.trim();
      const password = pwdInput.value;

      if (!dealerId) {
        showToast('Please enter your Dealer ID', 'error');
        return;
      }

      store.loginDealer(dealerId, password);
      showToast(`Welcome back to ${store.getState().currentDealer?.showroomName || 'Dealer Dashboard'}!`, 'success');
    });
  }
}
