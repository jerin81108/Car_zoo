import { Icons } from '../../components/icons.js';
import { renderHeader, attachHeaderEvents } from '../../components/Header.js';
import { store } from '../../state/store.js';
import { showToast } from '../../components/Toast.js';

export function renderBuyerLogin() {
  return `
    <div class="screen-scroll-container no-nav">
      ${renderHeader({
        title: 'Buyer Login',
        subtitle: 'CarZoo Marketplace',
        showBack: true,
        fallbackBack: 'role_select'
      })}

      <div style="padding: 24px 20px;">
        <div style="text-align: center; margin-bottom: 24px;">
          <div style="width: 56px; height: 56px; border-radius: 16px; background: #eff6ff; color: #2563eb; display: inline-flex; align-items: center; justify-content: center; font-size: 1.6rem; margin-bottom: 12px; box-shadow: var(--shadow-sm);">
            👤
          </div>
          <h2 style="font-size: 1.3rem; font-weight: 800; color: var(--text-main);">Welcome Back, Buyer</h2>
          <p style="font-size: 0.82rem; color: var(--text-muted); margin-top: 4px;">Sign in to save wishlist, book test drives, and contact verified dealers.</p>
        </div>

        <form id="buyer-login-form">
          <div class="form-group">
            <label class="form-label" for="buyer-id-input">Mobile Number / Email</label>
            <input 
              type="text" 
              id="buyer-id-input" 
              class="form-input" 
              placeholder="e.g. 9845012345 or buyer@email.com" 
              value="98450 12345" 
              required 
            />
          </div>

          <div class="form-group">
            <div class="form-label">
              <span>Password</span>
              <a href="#" id="buyer-forgot-pwd" style="font-size: 0.76rem; color: var(--primary); text-decoration: none; font-weight: 600;">Forgot Password?</a>
            </div>
            <input 
              type="password" 
              id="buyer-password-input" 
              class="form-input" 
              placeholder="Enter your password" 
              value="buyer123" 
              required 
            />
          </div>

          <button type="submit" class="btn btn-primary btn-full" style="margin-top: 10px; padding: 14px;">
            <span>Login to CarZoo</span>
            ${Icons.chevronRight(18)}
          </button>

          <!-- Quick Demo Fill -->
          <div style="margin-top: 14px; text-align: center;">
            <button type="button" id="buyer-demo-btn" class="btn btn-outline btn-full btn-sm" style="font-size: 0.78rem;">
              ⚡ Quick Fill Demo (Karthik Rao)
            </button>
          </div>
        </form>

        <div style="margin-top: 32px; text-align: center; border-top: 1px solid var(--border-light); padding-top: 20px;">
          <p style="font-size: 0.84rem; color: var(--text-muted); margin-bottom: 12px;">Don't have an account yet?</p>
          <button id="buyer-to-register-btn" class="btn btn-outline btn-full" style="color: var(--primary); border-color: var(--primary);">
            <span>New Buyer? Create Account</span>
          </button>
        </div>
      </div>
    </div>
  `;
}

export function attachBuyerLoginEvents(container) {
  attachHeaderEvents(container, 'role_select');

  const form = container.querySelector('#buyer-login-form');
  const idInput = container.querySelector('#buyer-id-input');
  const pwdInput = container.querySelector('#buyer-password-input');
  const demoBtn = container.querySelector('#buyer-demo-btn');
  const forgotBtn = container.querySelector('#buyer-forgot-pwd');
  const regBtn = container.querySelector('#buyer-to-register-btn');

  if (demoBtn) {
    demoBtn.addEventListener('click', () => {
      idInput.value = '98450 12345';
      pwdInput.value = 'buyer123';
      showToast('Demo Buyer credentials filled!', 'info');
    });
  }

  if (forgotBtn) {
    forgotBtn.addEventListener('click', (e) => {
      e.preventDefault();
      showToast('Password recovery OTP sent to registered phone number.', 'info');
    });
  }

  if (regBtn) {
    regBtn.addEventListener('click', () => {
      store.navigate('buyer_register');
    });
  }

  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const identifier = idInput.value.trim();
      const password = pwdInput.value;

      store.loginBuyer(identifier, password);
      showToast('Welcome to CarZoo Marketplace!', 'success');
    });
  }
}
