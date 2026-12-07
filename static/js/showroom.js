(function () {
/**
 * CarZoo Partner — Showroom Management Console Controller
 * Dedicated to verified second-hand car showroom owners to manage inventory,
 * capture/compress photos, and handle buyer leads.
 * Supports both live Python SQLite backend and resilient offline preview fallback.
 */

// Auto-detect backend API or allow manual override
if (typeof window.isAndroidApp === 'undefined') {
  window.isAndroidApp = window.location.protocol === 'https:' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
}
if (typeof window.storedApi === 'undefined') {
  window.storedApi = localStorage.getItem('carzoo_api_url') || (window.CARZOO_API_BASE || '');
}
if (typeof window.API_BASE === 'undefined') {
  const fallbackIp = window.CARZOO_SERVER_IP || '10.214.25.198';
  window.API_BASE = window.storedApi || ((window.location.protocol === 'file:' || window.isAndroidApp) ? `http://${fallbackIp}:5000` : '');
}
var isAndroidApp = window.isAndroidApp;
var storedApi = window.storedApi;
var API_BASE = window.API_BASE;

const escHtml = (v) => (window.CZSanitize ? window.CZSanitize.escapeHtml(v) : String(v == null ? '' : v));
const safeUrl = (u, fb = '') => (window.CZSanitize ? window.CZSanitize.safeUrl(u, fb) : (u || fb));
const safeTel = (p) => (window.CZSanitize ? window.CZSanitize.safeTel(p) : String(p || ''));

const showroomState = {
  token: localStorage.getItem('carzoo_showroom_token') || null,
  showroom: JSON.parse(localStorage.getItem('carzoo_showroom_data') || 'null'),
  inventory: [],
  enquiries: [],
  subscription: null,
  plans: [],
  razorpayConfigured: false,
  activeTab: 'inventory', // 'inventory' | 'add-car' | 'enquiries' | 'subscription' | 'profile'
  editingVehicleId: null,
  uploadedPhotos: [],
  isOffline: false
};

async function getShowroomAuthHeaders(extra = {}) {
  const headers = { ...extra };
  let token = showroomState.token || localStorage.getItem('carzoo_showroom_token') || '';
  if (!token && window.CZFirebase) {
    token = await window.CZFirebase.getFreshIdToken().catch(() => '');
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

// Utilities
function formatPrice(price) {
  if (price >= 10000000) return `₹${(price / 10000000).toFixed(2)} Cr`;
  if (price >= 100000) return `₹${(price / 100000).toFixed(2)} Lakh`;
  return `₹${Number(price).toLocaleString('en-IN')}`;
}

function formatDate(isoStr) {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function showToast(msg) {
  const toast = document.getElementById('portal-toast');
  if (!toast) return;
  toast.textContent = String(msg || '').replace(/<[^>]*>/g, '').trim();
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3500);
}

// -------------------------------------------------------------
// AUTHENTICATION
// -------------------------------------------------------------
function setShowroomLoginFeedback(message, type = 'error') {
  const fb = document.getElementById('showroom-login-feedback');
  if (fb) {
    fb.textContent = message;
    fb.className = `buyer-auth-feedback ${type === 'info' ? 'info' : 'error'}`;
  }
}

async function loginShowroom(showroom_id, password, websiteHp = '', challengeExtra = {}) {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    const payload = { showroom_id, password, website: websiteHp, ...challengeExtra };
    const res = await fetch(`${API_BASE}/api/showroom/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal
    });
    clearTimeout(timeoutId);

    if (res.status === 404 || res.status === 502 || res.status === 503) {
      throw new TypeError('API endpoint offline');
    }

    const data = await res.json();
    if (res.status === 428 && data && data.challenge_required && window.CZAuthBridge) {
      const ans = window.CZAuthBridge.promptChallenge(data.prompt);
      if (ans !== null) {
        return loginShowroom(showroom_id, password, websiteHp, { challenge_token: data.challenge_token, challenge_answer: ans });
      }
    }
    if (res.ok && data && data.step === 'mfa_required' && window.CZAuthBridge) {
      await window.CZAuthBridge.promptAndVerifyMfa(data.mfa_token);
      return;
    }
    if (!res.ok) throw new Error(res.status === 429 && data.error ? data.error : 'Invalid ID or password');

    showroomState.token = data.token;
    showroomState.showroom = data.showroom;
    showroomState.isOffline = false;
    localStorage.setItem('carzoo_showroom_token', data.token);
    localStorage.setItem('carzoo_showroom_data', JSON.stringify(data.showroom));

    showToast(`Welcome, ${data.showroom.name}!`);
    renderShowroomApp();
    loadDashboardData();
  } catch (err) {
    const isNetworkErr = err.name === 'AbortError' || err.name === 'TypeError' || (err.message && err.message.toLowerCase().includes('fetch'));

    if (isNetworkErr) {
      showConnectionHelpModal(showroom_id);
    } else {
      setShowroomLoginFeedback(err.message || 'Invalid ID or password');
    }
  }
}

async function loginShowroomWithFirebase(idToken, linkCreds = {}) {
  const res = await fetch(`${API_BASE}/api/auth/firebase/showroom`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`
    },
    body: JSON.stringify({ id_token: idToken, ...linkCreds })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || 'Showroom verification failed.');
    err.code = data.code;
    throw err;
  }
  showroomState.token = data.token;
  showroomState.showroom = data.showroom;
  showroomState.isOffline = false;
  localStorage.setItem('carzoo_showroom_token', data.token);
  localStorage.setItem('carzoo_showroom_data', JSON.stringify(data.showroom));
  showToast(`Verified & logged in as ${data.showroom.name}!`);
  renderShowroomApp();
  loadDashboardData();
}

function showConnectionHelpModal(attemptedId) {
  document.getElementById('connection-help-modal')?.remove();

  const modal = document.createElement('div');
  modal.id = 'connection-help-modal';
  modal.className = 'modal-overlay open';
  modal.innerHTML = `
    <div class="modal-dialog" style="max-width: 540px; padding: 28px; text-align: left;">
      <button class="modal-close-btn" onclick="document.getElementById('connection-help-modal')?.remove()"><svg class="cz-icon cz-icon-sm" viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
      
      <div style="display: flex; align-items: center; gap: 14px; margin-bottom: 16px;">
        <span style="display: inline-flex; align-items: center;">${(window.CZIcons ? CZIcons.plug('cz-icon-xl cz-icon-blue') : '')}</span>
        <div>
          <h3 style="font-family: var(--font-display); font-size: 1.35rem; color: #111827;">Python Server Not Connected</h3>
          <p style="font-size: 0.8rem; color: var(--orange); font-weight: 700;">Backend server is currently offline</p>
        </div>
      </div>

      <div style="font-size: 0.86rem; color: #374151; line-height: 1.6; margin-bottom: 20px;">
        <p style="margin-bottom: 12px;">
          The browser could not reach <code>${escHtml(API_BASE || 'http://127.0.0.1:5000')}/api/showroom/login</code>. Start the Python backend server to authenticate securely.
        </p>

        <div style="background: #F9FAFB; border: 1px solid #E5E7EB; border-radius: var(--radius-sm); padding: 14px 16px; margin-bottom: 14px;">
          <strong style="color: #111827;">To connect the live SQLite backend:</strong>
          <ol style="margin-left: 20px; margin-top: 8px;">
            <li>Double-click <strong style="color: #1D4ED8;">run_server.bat</strong> in your project folder.</li>
            <li>Ensure phone &amp; PC share the same Wi-Fi/hotspot and open <strong style="color: #EA580C;">${escHtml(API_BASE || 'http://127.0.0.1:5000')}/dealer</strong>.</li>
          </ol>
          <div style="margin-top: 10px; display: flex; gap: 8px; align-items: center;">
            <input type="url" id="custom-api-url-input" class="form-input" style="padding: 8px 10px; font-size: 0.8rem;" value="${escHtml(API_BASE || 'http://127.0.0.1:5000')}" placeholder="http://192.168.x.x:5000" />
            <button type="button" id="btn-save-custom-api" class="btn-portal-outline" style="white-space: nowrap; padding: 8px 12px; font-size: 0.78rem;">Save URL</button>
          </div>
        </div>
      </div>

      <button class="btn-portal-primary" style="width: 100%;" onclick="document.getElementById('connection-help-modal')?.remove()">
        Back to Login Screen
      </button>
    </div>
  `;
  document.body.appendChild(modal);
  document.getElementById('btn-save-custom-api')?.addEventListener('click', () => {
    const val = (document.getElementById('custom-api-url-input')?.value || '').trim().replace(/\/+$/, '');
    if (val && /^https?:\/\//i.test(val)) {
      localStorage.setItem('carzoo_api_url', val);
      window.API_BASE = val;
      API_BASE = val;
      modal.remove();
      showToast(`Server URL updated to ${val}`);
    }
  });
}

function logoutShowroom() {
  const tok = showroomState.token || localStorage.getItem('carzoo_showroom_token') || '';
  if (tok) {
    fetch(`${API_BASE}/api/auth/logout`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tok}` }
    }).catch(() => {});
  }
  showroomState.token = null;
  showroomState.showroom = null;
  showroomState.inventory = [];
  showroomState.enquiries = [];
  showroomState.uploadedPhotos = [];
  showroomState.isOffline = false;
  localStorage.removeItem('carzoo_showroom_token');
  localStorage.removeItem('carzoo_showroom_data');
  if (window.CZFirebase) window.CZFirebase.signOut();
  const mobDock = document.getElementById('showroom-mobile-dock');
  if (mobDock) mobDock.style.display = 'none';
  renderShowroomApp();
}

// -------------------------------------------------------------
// DATA LOADING
// -------------------------------------------------------------
async function loadDashboardData() {
  if (!showroomState.showroom) return;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3500);
    const authHeaders = await getShowroomAuthHeaders();
    if (!authHeaders.Authorization) {
      logoutShowroom();
      return;
    }

    const [invRes, enqRes, subRes] = await Promise.all([
      fetch(`${API_BASE}/api/showroom/inventory`, { headers: authHeaders, signal: controller.signal }),
      fetch(`${API_BASE}/api/showroom/enquiries`, { headers: authHeaders, signal: controller.signal }),
      fetch(`${API_BASE}/api/showroom/subscription`, { headers: authHeaders, signal: controller.signal }).catch(() => ({ ok: false }))
    ]);
    clearTimeout(timeoutId);

    if (invRes.status === 401 || invRes.status === 403 || enqRes.status === 401 || enqRes.status === 403) {
      logoutShowroom();
      return;
    }

    if (!invRes.ok || !enqRes.ok) {
      throw new Error('Showroom API offline or returned non-200');
    }

    const invData = await invRes.json();
    const enqData = await enqRes.json();
    showroomState.inventory = invData.vehicles || [];
    showroomState.enquiries = enqData.enquiries || [];
    if (subRes && subRes.ok) {
      const subData = await subRes.json();
      showroomState.subscription = subData.subscription || null;
      showroomState.plans = subData.plans || [];
      showroomState.razorpayConfigured = Boolean(subData.razorpay_configured);
    }
    showroomState.isOffline = false;
  } catch (err) {
    console.warn('Backend server offline. Loading mock showroom inventory & enquiries...', err);
    showroomState.isOffline = true;

    // Load any locally saved inventory
    const localSaved = JSON.parse(localStorage.getItem(`carzoo_local_inv_${showroomState.showroom.id}`) || '[]');
    const mockCars = (window.CARZOO_MOCK_VEHICLES || []).filter(v => v.showroomId === showroomState.showroom.id);
    showroomState.inventory = [...localSaved, ...mockCars];

    // Load enquiries
    const localEnqs = JSON.parse(localStorage.getItem(`carzoo_local_enq_${showroomState.showroom.id}`) || '[]');
    const mockEnqs = (window.CARZOO_MOCK_ENQUIRIES || []).filter(e => e.showroomId === showroomState.showroom.id);
    showroomState.enquiries = [...localEnqs, ...mockEnqs];

    // Offline subscription fallback
    const localSub = JSON.parse(localStorage.getItem(`carzoo_local_sub_${showroomState.showroom.id}`) || 'null');
    showroomState.subscription = localSub || {
      showroom_id: showroomState.showroom.id,
      plan_code: 'yearly',
      plan_name: 'Yearly Plan',
      billing_cycle: 'Yearly',
      price_inr: 1500,
      max_listings: 250,
      status: 'Active',
      started_at: '2026-01-01',
      renews_at: '2027-01-01'
    };
  }

  renderDashboard();
}

// -------------------------------------------------------------
// RENDER ROOT (Login or Dashboard)
// -------------------------------------------------------------
function renderShowroomApp() {
  const root = document.getElementById('showroom-portal-root');
  if (!root) return;

  if (!showroomState.showroom) {
    renderLoginView(root);
  } else {
    renderDashboard();
  }
}
window.renderShowroomApp = renderShowroomApp;
window.showroomState = showroomState;
window.loginShowroom = loginShowroom;
window.logoutShowroom = logoutShowroom;

function renderLoginView(container) {
  const mobDock = document.getElementById('showroom-mobile-dock');
  if (mobDock) mobDock.style.display = 'none';
  document.body.classList.remove('has-bottom-dock');

  if (window.CZFirebase) {
    window.CZFirebase.init().catch(() => {});
  }

  container.innerHTML = `
    <div class="portal-login-card">
      <div class="portal-login-header">
        <div class="portal-badge-shield" style="display: inline-flex; align-items: center; gap: 6px;">
          ${(window.CZIcons ? CZIcons.shieldCheck('cz-icon-sm cz-icon-gold') : '')} VERIFIED SHOWROOM NETWORK
        </div>
        <h2 class="portal-login-title">Showroom Partner Login</h2>
        <p class="portal-login-sub">
          Authorized console for pre-vetted second-hand car showrooms. Authenticate via Showroom ID or Firebase Email / Phone OTP verification.
        </p>
      </div>

      <!-- Anti-Fake Security Notice -->
      <div class="portal-security-notice">
        <span style="display: inline-flex; align-items: center;">${(window.CZIcons ? CZIcons.lock('cz-icon-gold') : '')}</span>
        <div>
          <strong>Anti-Fraud Security Policy:</strong> Access requires a pre-audited Showroom ID issued by CarZoo and verified dealer credentials.
        </div>
      </div>

      <!-- Auth Mode Tabs -->
      <div class="buyer-auth-tabs" role="tablist" aria-label="Showroom Authentication Mode">
        <button type="button" id="tab-shr-id" class="buyer-auth-tab active" role="tab" aria-selected="true">Showroom ID</button>
        <button type="button" id="tab-shr-email" class="buyer-auth-tab" role="tab" aria-selected="false">Firebase Email</button>
        <button type="button" id="tab-shr-otp" class="buyer-auth-tab" role="tab" aria-selected="false">Phone OTP</button>
      </div>

      <div id="showroom-login-feedback" class="buyer-auth-feedback" role="alert"></div>

      <!-- Mode 1: Showroom ID + Password -->
      <form id="showroom-login-form" class="portal-form" novalidate>
        <div class="cz-hp-wrap" aria-hidden="true">
          <label for="login-showroom-hp">Website</label>
          <input type="text" id="login-showroom-hp" name="website" tabindex="-1" autocomplete="new-password" />
        </div>
        <div class="form-group">
          <label class="form-label">Showroom Partner ID</label>
          <input type="text" id="login-showroom-id" class="form-input" placeholder="e.g. SHR-BLR-01" required autocomplete="username" />
        </div>

        <div class="form-group">
          <label class="form-label">Password</label>
          <div class="buyer-password-wrap">
            <input type="password" id="login-showroom-password" class="form-input" placeholder="••••••••" required autocomplete="current-password" />
            <button type="button" id="btn-toggle-showroom-pw" class="btn-toggle-password" aria-label="Show password">
              <svg class="cz-icon cz-icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
            </button>
          </div>
        </div>

        <button type="submit" class="btn-portal-primary" id="btn-portal-login-submit">
          <span>Authorize & Enter Console</span>
          <span>→</span>
        </button>
      </form>

      <!-- Mode 2: Firebase Verified Email Login (+ Optional 1-Time Link) -->
      <form id="showroom-fb-email-form" class="portal-form" style="display: none;" novalidate>
        <div class="form-group">
          <label class="form-label">Verified Dealership Email *</label>
          <input type="email" id="shr-fb-email" class="form-input" placeholder="concierge@heritageluxury.in" required autocomplete="email" />
        </div>
        <div class="form-group">
          <label class="form-label">Firebase Account Password *</label>
          <input type="password" id="shr-fb-password" class="form-input" placeholder="Enter your Firebase password" required autocomplete="current-password" />
        </div>
        <div id="shr-fb-link-fields" style="display: none;">
          <div class="form-group">
            <label class="form-label">Showroom Partner ID (First-time link) *</label>
            <input type="text" id="shr-link-id" class="form-input" placeholder="e.g. SHR-BLR-01" />
          </div>
          <div class="form-group">
            <label class="form-label">Showroom Password *</label>
            <input type="password" id="shr-link-pass" class="form-input" placeholder="Issued showroom password" />
          </div>
        </div>
        <button type="submit" class="btn-portal-primary" id="btn-shr-fb-email-submit">
          <span>Verify Email &amp; Sign In</span>
          <span>→</span>
        </button>
      </form>

      <!-- Mode 3: Firebase Phone OTP Verification -->
      <form id="showroom-fb-otp-form" class="portal-form" style="display: none;" novalidate>
        <div class="form-group">
          <label class="form-label">Dealership Phone Number *</label>
          <input type="tel" id="shr-otp-phone" class="form-input" placeholder="e.g. 98450 12345 or +919845012345" required autocomplete="tel" />
        </div>
        <div id="showroom-recaptcha-container"></div>
        <button type="button" id="btn-shr-send-otp" class="btn-portal-primary" style="width: 100%; margin-bottom: 10px;">
          <span>Send 6-Digit OTP</span>
          <span>→</span>
        </button>
        <div id="shr-otp-code-wrap" style="display: none;">
          <div class="form-group">
            <label class="form-label">Enter 6-Digit OTP *</label>
            <input type="text" id="shr-otp-code" class="form-input" inputmode="numeric" maxlength="6" placeholder="123456" />
          </div>
          <button type="submit" class="btn-portal-primary" id="btn-shr-verify-otp" style="width: 100%;">
            <span>Verify OTP &amp; Enter Console</span>
            <span>→</span>
          </button>
        </div>
      </form>

      <div class="portal-login-footer">
        <div>Want to register your second-hand showroom?</div>
        <button type="button" id="btn-open-onboarding" class="btn-link-gold">
          + Apply for Showroom Vetting & Credentials
        </button>
      </div>
    </div>
  `;

  const switchShowroomAuthTab = (mode) => {
    setShowroomLoginFeedback('', 'error');
    const fb = document.getElementById('showroom-login-feedback');
    if (fb) fb.className = 'buyer-auth-feedback';
    const fId = document.getElementById('showroom-login-form');
    const fEmail = document.getElementById('showroom-fb-email-form');
    const fOtp = document.getElementById('showroom-fb-otp-form');
    document.getElementById('tab-shr-id')?.classList.toggle('active', mode === 'id');
    document.getElementById('tab-shr-email')?.classList.toggle('active', mode === 'email');
    document.getElementById('tab-shr-otp')?.classList.toggle('active', mode === 'otp');
    if (fId) fId.style.display = mode === 'id' ? 'flex' : 'none';
    if (fEmail) fEmail.style.display = mode === 'email' ? 'flex' : 'none';
    if (fOtp) fOtp.style.display = mode === 'otp' ? 'flex' : 'none';
  };

  document.getElementById('tab-shr-id')?.addEventListener('click', () => switchShowroomAuthTab('id'));
  document.getElementById('tab-shr-email')?.addEventListener('click', () => switchShowroomAuthTab('email'));
  document.getElementById('tab-shr-otp')?.addEventListener('click', () => switchShowroomAuthTab('otp'));

  document.getElementById('btn-toggle-showroom-pw')?.addEventListener('click', (e) => {
    const inp = document.getElementById('login-showroom-password');
    if (!inp) return;
    const show = inp.type === 'password';
    inp.type = show ? 'text' : 'password';
    e.currentTarget.style.color = show ? '#163459' : '#64748B';
  });

  // Login form handler (Showroom ID + Password)
  document.getElementById('showroom-login-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const fb = document.getElementById('showroom-login-feedback');
    if (fb) fb.className = 'buyer-auth-feedback';
    const id = document.getElementById('login-showroom-id').value.trim();
    const pwd = document.getElementById('login-showroom-password').value.trim();
    const hp = (document.getElementById('login-showroom-hp')?.value || '').trim();
    if (!id || !pwd) {
      setShowroomLoginFeedback('Invalid ID or password');
      return;
    }
    loginShowroom(id, pwd, hp);
  });

  // Firebase Email Login (+ optional 1-time showroom link)
  document.getElementById('showroom-fb-email-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = (document.getElementById('shr-fb-email')?.value || '').trim();
    const pwd = (document.getElementById('shr-fb-password')?.value || '').trim();
    const linkId = (document.getElementById('shr-link-id')?.value || '').trim();
    const linkPass = (document.getElementById('shr-link-pass')?.value || '').trim();
    if (!email || !pwd) {
      setShowroomLoginFeedback('Enter your dealership email and Firebase password.');
      return;
    }
    try {
      await window.CZFirebase.init();
      if (!window.CZFirebase.isConfigured()) {
        setShowroomLoginFeedback('Firebase Web SDK is not configured yet. Add Web App config in backend/firebase-web-config.json.');
        return;
      }
      const fbRes = await window.CZFirebase.signInWithEmail(email, pwd);
      if (!fbRes.emailVerified) {
        await window.CZFirebase.resendVerificationEmail().catch(() => {});
        setShowroomLoginFeedback('Your dealership email is not verified yet. A Firebase verification link was sent to your inbox.', 'info');
        return;
      }
      await loginShowroomWithFirebase(fbRes.idToken, linkId && linkPass ? { showroom_id: linkId, password: linkPass } : {});
    } catch (err) {
      if (err.code === 'SHOWROOM_LINK_REQUIRED') {
        const linkBox = document.getElementById('shr-fb-link-fields');
        if (linkBox) linkBox.style.display = 'block';
      }
      setShowroomLoginFeedback(err?.message || 'Firebase dealership login failed.');
    }
  });

  // Firebase Phone OTP Login for Showrooms
  let shrOtpConf = null;
  document.getElementById('btn-shr-send-otp')?.addEventListener('click', async () => {
    const phone = (document.getElementById('shr-otp-phone')?.value || '').trim();
    try {
      await window.CZFirebase.init();
      if (!window.CZFirebase.isConfigured()) {
        setShowroomLoginFeedback('Firebase Web SDK is not configured yet. Add Web App config in backend/firebase-web-config.json.');
        return;
      }
      const res = await window.CZFirebase.sendPhoneOtp(phone, 'showroom-recaptcha-container');
      shrOtpConf = res.confirmationResult;
      const wrap = document.getElementById('shr-otp-code-wrap');
      if (wrap) wrap.style.display = 'block';
      setShowroomLoginFeedback(`6-digit OTP sent to ${res.phoneNumber}.`, 'info');
    } catch (err) {
      setShowroomLoginFeedback(err?.message || 'Could not send OTP.');
    }
  });

  document.getElementById('showroom-fb-otp-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const code = (document.getElementById('shr-otp-code')?.value || '').trim();
    if (!shrOtpConf) {
      setShowroomLoginFeedback('Send an OTP first.');
      return;
    }
    try {
      const otpRes = await window.CZFirebase.verifyPhoneOtp(shrOtpConf, code);
      await loginShowroomWithFirebase(otpRes.idToken);
    } catch (err) {
      setShowroomLoginFeedback(err?.message || 'OTP verification failed.');
    }
  });

  // Open onboarding modal
  document.getElementById('btn-open-onboarding')?.addEventListener('click', () => {
    document.getElementById('onboarding-modal')?.classList.add('open');
  });
}

// -------------------------------------------------------------
// RENDER DASHBOARD
// -------------------------------------------------------------
function renderDashboard() {
  const root = document.getElementById('showroom-portal-root');
  if (!root || !showroomState.showroom) return;

  const s = showroomState.showroom;
  const availableCount = showroomState.inventory.filter((v) => v.status === 'Available').length;
  const soldCount = showroomState.inventory.filter((v) => v.status === 'Sold').length;
  const reservedCount = showroomState.inventory.filter((v) => v.status === 'Reserved').length;
  const newLeadsCount = showroomState.enquiries.filter((e) => e.status === 'New').length;

  const defaultLogo = 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=120&q=80';
  root.innerHTML = `
    <!-- Top Showroom Identity Bar -->
    <div class="portal-showroom-bar">
      <div class="portal-bar-left">
        <img class="portal-showroom-logo" src="${escHtml(safeUrl(s.logo || s.logo_url, defaultLogo))}" alt="${escHtml(s.name)}" />
        <div class="portal-bar-info">
          <div class="portal-bar-name-row">
            <h1 class="portal-bar-title">${escHtml(s.name)}</h1>
            <div class="portal-bar-badges">
              <span class="badge-pill badge-score">${(window.CZIcons ? CZIcons.star('cz-icon-gold cz-icon-fill cz-icon-sm') : '')} ${escHtml(s.rating || 4.8)}</span>
              <span class="badge-pill badge-dealer-verified" style="background: rgba(16, 185, 129, 0.12); border: 1px solid rgba(16, 185, 129, 0.3); color: #10b981; display: inline-flex; align-items: center; gap: 4px; font-size: 0.65rem; padding: 2px 8px; font-weight: 700; border-radius: 999px;">
                ${(window.CZIcons ? CZIcons.check('cz-icon-sm cz-icon-emerald') : '')} Verified
              </span>
            </div>
          </div>
          <div class="portal-bar-meta">
            <span class="portal-meta-item">${(window.CZIcons ? CZIcons.location('cz-icon-xs cz-icon-rose') : '')} ${escHtml(s.city)}</span>
            <span class="portal-meta-item">${(window.CZIcons ? CZIcons.phone('cz-icon-xs cz-icon-blue') : '')} ${escHtml(s.phone)}</span>
            <span class="portal-meta-item portal-meta-id"><strong>${escHtml(s.id)}</strong></span>
          </div>
        </div>
      </div>

      <div class="portal-bar-right">
        <button id="btn-edit-showroom-header" class="btn-action-pill btn-showroom-edit" title="Edit Showroom Details">
          ${(window.CZIcons ? CZIcons.edit('cz-icon-sm') : '')} <span>Edit Info</span>
        </button>
        <button id="btn-portal-logout" class="btn-action-pill btn-showroom-logout btn-logout-danger" title="Sign out of console">
          ${(window.CZIcons ? CZIcons.logout('cz-icon-sm cz-icon-rose') : '')} <span>Sign Out</span>
        </button>
      </div>
    </div>

    ${showroomState.isOffline ? `
      <!-- Server Offline Notice Banner -->
      <div style="background: #FEF3C7; border: 1px solid #F59E0B; border-radius: var(--radius-md); padding: 10px 14px; margin-bottom: 14px; display: flex; align-items: center; gap: 10px;">
        <span style="display: inline-flex; align-items: center; flex-shrink: 0;">${(window.CZIcons ? CZIcons.zap('cz-icon-gold') : '')}</span>
        <span style="font-size: 0.78rem; color: #92400E; line-height: 1.4;">
          <strong>Preview Demo Mode:</strong> Offline preview. Live server sync activates automatically when connected.
        </span>
      </div>
    ` : ''}

    <!-- Quick Stats Cards Row (Compact 4-Tile Strip with Distinct Colors) -->
    <div class="portal-stats-grid">
      <div class="portal-stat-card stat-card-total">
        <div class="stat-num">${showroomState.inventory.length}</div>
        <div class="stat-label">Total Stock</div>
      </div>
      <div class="portal-stat-card stat-card-available">
        <div class="stat-num">${availableCount}</div>
        <div class="stat-label">Available</div>
      </div>
      <div class="portal-stat-card stat-card-sold">
        <div class="stat-num">${soldCount}</div>
        <div class="stat-label">Sold</div>
      </div>
      <div class="portal-stat-card stat-card-leads">
        <div class="stat-num">${showroomState.enquiries.length}</div>
        <div class="stat-label">Leads</div>
      </div>
    </div>

    <!-- Navigation Tabs -->
    <div class="portal-tabs-nav">
      <button class="portal-tab-btn ${showroomState.activeTab === 'inventory' ? 'active' : ''}" data-tab="inventory">
        <span class="portal-tab-content">${(window.CZIcons ? CZIcons.car('cz-icon-sm') : '')} <span>Stock (${showroomState.inventory.length})</span></span>
      </button>
      <button class="portal-tab-btn ${showroomState.activeTab === 'add-car' ? 'active' : ''}" data-tab="add-car">
        <span class="portal-tab-content">${(window.CZIcons ? CZIcons.plus('cz-icon-sm') : '')} <span>Add Car</span></span>
      </button>
      <button class="portal-tab-btn ${showroomState.activeTab === 'enquiries' ? 'active' : ''}" data-tab="enquiries">
        <span class="portal-tab-content">${(window.CZIcons ? CZIcons.inbox('cz-icon-sm') : '')} <span>Leads (${showroomState.enquiries.length})</span></span>
      </button>
      <button class="portal-tab-btn ${showroomState.activeTab === 'subscription' ? 'active' : ''}" data-tab="subscription">
        <span class="portal-tab-content">${(window.CZIcons ? CZIcons.shieldCheck('cz-icon-sm') : '')} <span>Plan</span></span>
      </button>
      <button class="portal-tab-btn ${showroomState.activeTab === 'profile' ? 'active' : ''}" data-tab="profile">
        <span class="portal-tab-content">${(window.CZIcons ? CZIcons.transmission('cz-icon-sm') : '')} <span>Profile</span></span>
      </button>
    </div>

    <!-- Active Tab Content Container -->
    <div id="portal-tab-content" style="margin-top: 24px;"></div>
  `;

  // Update Showroom Mobile Bottom Dock
  const mobDock = document.getElementById('showroom-mobile-dock');
  if (mobDock) {
    mobDock.style.display = 'flex';
    document.body.classList.add('has-bottom-dock');
    mobDock.querySelectorAll('.showroom-mob-item').forEach((item) => {
      const tab = item.getAttribute('data-tab');
      item.classList.toggle('active', tab === showroomState.activeTab);
      item.onclick = () => {
        if (tab === 'add-car') showroomState.editingVehicleId = null;
        showroomState.activeTab = tab;
        renderDashboard();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      };
    });
  }

  // Wire Tab Buttons
  root.querySelectorAll('.portal-tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextTab = btn.getAttribute('data-tab');
      if (nextTab === 'add-car') showroomState.editingVehicleId = null;
      showroomState.activeTab = nextTab;
      renderDashboard();
    });
  });

  // Wire Edit Showroom Button in Header Bar
  document.getElementById('btn-edit-showroom-header')?.addEventListener('click', () => {
    showroomState.activeTab = 'profile';
    renderDashboard();
    window.scrollTo({ top: 220, behavior: 'smooth' });
  });

  // Wire Logout
  document.getElementById('btn-portal-logout')?.addEventListener('click', logoutShowroom);

  // Render Active Tab Sub-view
  const contentEl = document.getElementById('portal-tab-content');
  if (showroomState.activeTab === 'inventory') {
    renderTabInventory(contentEl);
  } else if (showroomState.activeTab === 'add-car') {
    renderTabAddCar(contentEl);
  } else if (showroomState.activeTab === 'enquiries') {
    renderTabEnquiries(contentEl);
  } else if (showroomState.activeTab === 'subscription') {
    renderTabSubscription(contentEl);
  } else if (showroomState.activeTab === 'profile') {
    renderTabProfile(contentEl);
  }
}

// -------------------------------------------------------------
// TAB: DEALER SUBSCRIPTION & PLAN DETAILS
// -------------------------------------------------------------
function ensureRazorpayCheckoutScript() {
  if (typeof window.Razorpay === 'function') {
    return Promise.resolve(true);
  }
  return new Promise((resolve, reject) => {
    const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(typeof window.Razorpay === 'function'), { once: true });
      existing.addEventListener('error', () => reject(new Error('Failed to load Razorpay Checkout SDK.')), { once: true });
      setTimeout(() => {
        if (typeof window.Razorpay === 'function') resolve(true);
        else reject(new Error('Razorpay Checkout SDK could not be loaded. Check your internet connection.'));
      }, 4500);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(typeof window.Razorpay === 'function');
    script.onerror = () => reject(new Error('Failed to load Razorpay Checkout SDK.'));
    document.head.appendChild(script);
  });
}

function setSubscriptionPaymentFeedback(message = '', type = 'error') {
  const el = document.getElementById('sub-payment-feedback');
  if (!el) return;
  if (!message) {
    el.style.display = 'none';
    el.textContent = '';
    return;
  }
  el.style.display = 'block';
  el.textContent = message;
  el.style.background = type === 'success' ? '#ECFDF5' : (type === 'info' ? '#EFF6FF' : '#FEF2F2');
  el.style.borderColor = type === 'success' ? '#A7F3D0' : (type === 'info' ? '#BFDBFE' : '#FECACA');
  el.style.color = type === 'success' ? '#065F46' : (type === 'info' ? '#1E40AF' : '#991B1B');
}

function renderTabSubscription(container) {
  const s = showroomState.showroom || {};
  const sub = showroomState.subscription || {
    plan_code: 'yearly',
    plan_name: 'Yearly Plan',
    billing_cycle: 'Yearly',
    price_inr: 1500,
    max_listings: 250,
    status: 'Active',
    started_at: '2026-01-01',
    renews_at: '2027-01-01'
  };
  const usedListings = showroomState.inventory.length;
  const maxListings = sub.max_listings || 250;
  const usagePct = Math.min(100, Math.round((usedListings / maxListings) * 100));

  const plans = (showroomState.plans && showroomState.plans.length) ? showroomState.plans : [
    { plan_code: 'monthly', plan_name: '1 Month Plan', billing_cycle: '1 Month', price_inr: 125, max_listings: 50 },
    { plan_code: 'yearly', plan_name: 'Yearly Plan', billing_cycle: 'Yearly', price_inr: 1500, max_listings: 250 }
  ];

  container.innerHTML = `
    <div class="add-car-card">
      <div class="subscription-hero-card">
        <div class="subscription-hero-top">
          <div>
            <span class="badge-pill badge-dealer-verified" style="background: rgba(16, 185, 129, 0.14); border: 1px solid rgba(16, 185, 129, 0.35); color: #047857; font-size: 0.72rem; font-weight: 800; padding: 3px 10px; border-radius: 999px;">
              ${escHtml(sub.status || 'Active')}
            </span>
            <h2 style="font-family: var(--font-display); font-size: 1.45rem; color: #163459; margin: 8px 0 4px;">${escHtml(sub.plan_name)}</h2>
            <p style="font-size: 0.84rem; color: #475569; margin: 0;">Dealership Partner Subscription • ${escHtml(s.name || '')} (${escHtml(s.id || '')})</p>
          </div>
          <div class="subscription-price-tag">
            <div style="font-size: 1.45rem; font-weight: 900; color: #E2253E;">₹${Number(sub.price_inr ?? 1500).toLocaleString('en-IN')}</div>
            <div style="font-size: 0.76rem; font-weight: 700; color: #64748B;">${escHtml(sub.billing_cycle || 'Yearly')}</div>
          </div>
        </div>

        <div class="subscription-meta-grid">
          <div class="sub-meta-box">
            <div class="sub-meta-label">Billing Cycle</div>
            <div class="sub-meta-value">${escHtml(sub.billing_cycle || 'Yearly')}</div>
          </div>
          <div class="sub-meta-box">
            <div class="sub-meta-label">Renewal Date</div>
            <div class="sub-meta-value">${escHtml(sub.renews_at || '2027-01-01')}</div>
          </div>
          <div class="sub-meta-box">
            <div class="sub-meta-label">Brokerage Fee</div>
            <div class="sub-meta-value">0% Zero Commission</div>
          </div>
        </div>

        <div class="subscription-usage-box">
          <div style="display: flex; justify-content: space-between; font-size: 0.82rem; font-weight: 700; color: #163459; margin-bottom: 6px;">
            <span>Listing Quota</span>
            <span>${usedListings} / ${maxListings}</span>
          </div>
          <div class="sub-usage-bar-track">
            <div class="sub-usage-bar-fill" style="width: ${usagePct}%;"></div>
          </div>
        </div>
      </div>

      <div class="form-section-title" style="margin-top: 24px;">Included Partner Benefits</div>
      <div class="sub-benefits-grid">
        <div class="sub-benefit-pill">${(window.CZIcons ? CZIcons.checkCircle('cz-icon-sm cz-icon-emerald') : '✓')} <span>Verified Showroom Badge</span></div>
        <div class="sub-benefit-pill">${(window.CZIcons ? CZIcons.checkCircle('cz-icon-sm cz-icon-emerald') : '✓')} <span>Direct Buyer Phone Leads</span></div>
        <div class="sub-benefit-pill">${(window.CZIcons ? CZIcons.checkCircle('cz-icon-sm cz-icon-emerald') : '✓')} <span>200+ Point Inspection Priority</span></div>
        <div class="sub-benefit-pill">${(window.CZIcons ? CZIcons.checkCircle('cz-icon-sm cz-icon-emerald') : '✓')} <span>Unlimited Buyer Enquiries</span></div>
      </div>

      <div class="form-section-title" style="margin-top: 26px;">Choose / Upgrade Plan</div>
      <div id="sub-payment-feedback" style="display: none; padding: 11px 14px; border-radius: 10px; border: 1px solid #FECACA; font-size: 0.84rem; font-weight: 600; margin-bottom: 14px;"></div>
      <div class="subscription-plans-grid">
        ${plans.map((p) => {
          const isCurrent = p.plan_code === sub.plan_code;
          const formattedPrice = Number(p.price_inr).toLocaleString('en-IN');
          return `
            <div class="sub-plan-card ${isCurrent ? 'is-current' : ''}">
              <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px;">
                <h3 style="font-size: 1.02rem; font-weight: 800; color: #163459; margin: 0;">${escHtml(p.plan_name)}</h3>
                ${isCurrent ? '<span class="sub-current-pill">Current Plan</span>' : ''}
              </div>
              <div style="margin: 10px 0 6px; font-size: 1.35rem; font-weight: 900; color: #E2253E;">₹${formattedPrice}</div>
              <div style="font-size: 0.78rem; color: #64748B; margin-bottom: 12px;">${escHtml(p.billing_cycle)} • Up to ${escHtml(p.max_listings)} Cars</div>
              <button type="button" class="btn-portal-primary btn-select-sub-plan" data-plan="${escHtml(p.plan_code)}" ${isCurrent ? 'disabled' : ''} style="width: 100%; padding: 9px 12px; font-size: 0.82rem; opacity: ${isCurrent ? '0.65' : '1'};">
                <span>${isCurrent ? 'Active Plan' : `Pay ₹${formattedPrice} & Activate`}</span>
              </button>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;

  const resetPlanButtons = () => {
    container.querySelectorAll('.btn-select-sub-plan').forEach((b) => {
      const code = b.getAttribute('data-plan');
      const isCur = code === sub.plan_code;
      const pickedPlan = plans.find((x) => x.plan_code === code);
      const priceLabel = pickedPlan ? Number(pickedPlan.price_inr).toLocaleString('en-IN') : '';
      b.disabled = isCur;
      const span = b.querySelector('span');
      if (span) span.textContent = isCur ? 'Active Plan' : `Pay ₹${priceLabel} & Activate`;
    });
  };

  container.querySelectorAll('.btn-select-sub-plan').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const planCode = btn.getAttribute('data-plan');
      const picked = plans.find((x) => x.plan_code === planCode);
      if (!picked) return;

      setSubscriptionPaymentFeedback('');
      btn.disabled = true;
      const labelSpan = btn.querySelector('span');
      if (labelSpan) labelSpan.textContent = 'Preparing Checkout...';

      try {
        const authHeaders = await getShowroomAuthHeaders({ 'Content-Type': 'application/json' });
        if (!authHeaders.Authorization) {
          setSubscriptionPaymentFeedback('Please log in to your Showroom Partner account before making a payment.', 'error');
          showToast('Authentication required.');
          resetPlanButtons();
          return;
        }

        const amountPaise = Math.round(Number(picked.price_inr) * 100);
        const orderRes = await fetch(`${API_BASE}/api/create-order`, {
          method: 'POST',
          headers: authHeaders,
          body: JSON.stringify({
            plan_code: picked.plan_code,
            amount: amountPaise,
            currency: 'INR',
            receipt: `sub_${s.id || 'dealer'}_${picked.plan_code}_${Date.now()}`.slice(0, 40)
          })
        });
        const orderData = await orderRes.json().catch(() => ({}));

        if (!orderRes.ok || !orderData.order_id || !orderData.key_id) {
          const msg = orderData.error || 'Unable to create Razorpay payment order. Please try again.';
          setSubscriptionPaymentFeedback(msg, 'error');
          showToast(msg);
          resetPlanButtons();
          return;
        }

        await ensureRazorpayCheckoutScript();
        if (typeof window.Razorpay !== 'function') {
          throw new Error('Razorpay Checkout SDK is unavailable.');
        }

        let paymentHandled = false;
        const rzp = new window.Razorpay({
          key: orderData.key_id,
          amount: orderData.amount,
          currency: orderData.currency || 'INR',
          name: 'CarZoo Partner',
          description: `${picked.plan_name} (${picked.billing_cycle})`,
          order_id: orderData.order_id,
          prefill: {
            name: s.owner_name || s.name || '',
            email: s.email || '',
            contact: s.phone || ''
          },
          notes: {
            showroom_id: s.id || '',
            plan_code: picked.plan_code
          },
          theme: {
            color: '#163459'
          },
          modal: {
            ondismiss: () => {
              if (!paymentHandled) {
                setSubscriptionPaymentFeedback('Payment cancelled. Your subscription plan was not changed.', 'info');
                showToast('Payment cancelled');
                resetPlanButtons();
              }
            }
          },
          handler: async (response) => {
            paymentHandled = true;
            if (labelSpan) labelSpan.textContent = 'Verifying Payment...';
            try {
              const verifyHeaders = await getShowroomAuthHeaders({ 'Content-Type': 'application/json' });
              const verifyRes = await fetch(`${API_BASE}/api/verify-payment`, {
                method: 'POST',
                headers: verifyHeaders,
                body: JSON.stringify({
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_signature: response.razorpay_signature,
                  plan_code: picked.plan_code
                })
              });
              const verifyData = await verifyRes.json().catch(() => ({}));
              if (verifyRes.ok && verifyData.verified) {
                if (verifyData.subscription) {
                  showroomState.subscription = verifyData.subscription;
                  localStorage.setItem(`carzoo_local_sub_${s.id}`, JSON.stringify(verifyData.subscription));
                }
                showToast(verifyData.message || `Subscribed to ${picked.plan_name}!`);
                renderDashboard();
                setSubscriptionPaymentFeedback(verifyData.message || `Payment verified! ${picked.plan_name} is now active.`, 'success');
              } else {
                const errMsg = verifyData.error || 'Payment signature verification failed.';
                setSubscriptionPaymentFeedback(errMsg, 'error');
                showToast(errMsg);
                resetPlanButtons();
              }
            } catch (verifyErr) {
              const errMsg = 'Could not verify payment with server. Please contact support with your Payment ID.';
              setSubscriptionPaymentFeedback(errMsg, 'error');
              showToast(errMsg);
              resetPlanButtons();
            }
          }
        });

        rzp.on('payment.failed', (failEvent) => {
          paymentHandled = true;
          const desc = (failEvent && failEvent.error && (failEvent.error.description || failEvent.error.reason)) || 'Payment failed.';
          const errMsg = `Payment failed: ${desc}`;
          setSubscriptionPaymentFeedback(errMsg, 'error');
          showToast(errMsg);
          resetPlanButtons();
        });

        rzp.open();
      } catch (err) {
        const msg = (err && err.message) ? err.message : 'Unable to start Razorpay Checkout.';
        setSubscriptionPaymentFeedback(msg, 'error');
        showToast(msg);
        resetPlanButtons();
      }
    });
  });
}

// -------------------------------------------------------------
// TAB 1: INVENTORY MANAGEMENT
// -------------------------------------------------------------
function renderTabInventory(container) {
  if (showroomState.inventory.length === 0) {
    container.innerHTML = `
      <div class="empty-state-box">
        <div style="margin-bottom: 14px;"><svg class="cz-icon cz-icon-xl" viewBox="0 0 24 24"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9L2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/></svg></div>
        <h3>No Vehicles in Showroom Stock</h3>
        <p>You haven't listed any pre-owned cars yet. Add vehicles with camera photos and publish directly to the live CarZoo marketplace.</p>
        <button class="btn-portal-primary" style="margin-top: 14px; padding: 10px 24px;" onclick="showroomState.activeTab='add-car'; renderDashboard();">
          <span style="display: inline-flex; align-items: center; gap: 6px;">${(window.CZIcons ? CZIcons.plus('cz-icon-sm') : '+')} Add Your First Vehicle</span>
        </button>
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <div class="portal-inventory-wrap">
      <div class="portal-inventory-head-strip">
        <div>
          <h2 class="portal-inventory-title">Showroom Stock (${showroomState.inventory.length})</h2>
          <p class="portal-inventory-sub">Manage availability status, pricing, and live marketplace visibility.</p>
        </div>
      </div>

      <div class="portal-cars-grid">
        ${showroomState.inventory.map((v) => {
          const defaultThumb = 'https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?auto=format&fit=crop&w=600&q=80';
          const thumb = safeUrl(v.images?.[0], defaultThumb);
          const isSold = v.status === 'Sold';
          const isReserved = v.status === 'Reserved';

          return `
            <div class="portal-car-item ${isSold ? 'car-sold-dim' : ''}">
              <div class="portal-car-thumb-wrap">
                <img src="${escHtml(thumb)}" alt="${escHtml(v.brand)} ${escHtml(v.model)}" loading="lazy" />
                <span class="badge-pill ${isSold ? 'badge-sold' : (isReserved ? 'badge-reserved' : 'badge-available')}">
                  ${escHtml(v.status)}
                </span>
                <span class="car-photo-count-badge">
                  ${(window.CZIcons ? CZIcons.camera('cz-icon-sm') : '')} ${escHtml(v.images?.length || 1)} Photos
                </span>
              </div>

              <div class="portal-car-info">
                <div class="portal-car-name">${escHtml(v.year)} ${escHtml(v.brand)} ${escHtml(v.model)}</div>
                <div class="portal-car-variant">${escHtml(v.variant || 'Standard')}</div>

                <div class="portal-specs-chips">
                  <span class="portal-spec-pill">${escHtml(Number(v.kmDriven).toLocaleString('en-IN'))} km</span>
                  <span class="portal-spec-pill">${escHtml(v.fuel)}</span>
                  <span class="portal-spec-pill">${escHtml(v.transmission)}</span>
                  <span class="portal-spec-pill">${escHtml(v.owners)} Owner</span>
                </div>

                <div class="portal-price-tag">${escHtml(formatPrice(v.price))}</div>

                <div class="portal-car-actions">
                  <button class="btn-portal-item-action btn-edit-car" data-car-id="${escHtml(v.id)}" title="Edit Car Details">
                    ${(window.CZIcons ? CZIcons.edit('cz-icon-sm') : '')} <span>Edit Details</span>
                  </button>
                  <button class="btn-portal-item-action btn-status-toggle ${isSold ? 'btn-status-available' : 'btn-status-sold'}" data-car-id="${escHtml(v.id)}" data-current="${escHtml(v.status)}" title="Change Status">
                    ${isSold ? (window.CZIcons ? CZIcons.checkCircle('cz-icon-sm cz-icon-emerald') + ' <span>Mark Available</span>' : '<span>Mark Available</span>') : (window.CZIcons ? CZIcons.soldDot('cz-icon-sm') + ' <span>Mark Sold</span>' : '<span>Mark Sold</span>')}
                  </button>
                  <button class="btn-portal-item-action btn-delete-car" data-car-id="${escHtml(v.id)}" title="Delete Vehicle">
                    ${(window.CZIcons ? CZIcons.trash('cz-icon-sm') : '')} <span>Delete</span>
                  </button>
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;

  // Edit vehicle details
  container.querySelectorAll('.btn-edit-car').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-car-id');
      showroomState.editingVehicleId = id;
      showroomState.activeTab = 'add-car';
      renderDashboard();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  // Status toggle
  container.querySelectorAll('.btn-status-toggle').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-car-id');
      const current = btn.getAttribute('data-current');
      const next = current === 'Sold' ? 'Available' : 'Sold';

      try {
        const authHeaders = await getShowroomAuthHeaders({ 'Content-Type': 'application/json' });
        const res = await fetch(`${API_BASE}/api/showroom/vehicles/${encodeURIComponent(id)}`, {
          method: 'PUT',
          headers: authHeaders,
          body: JSON.stringify({ status: next })
        });
        if (res.ok) {
          showToast(`Status updated to ${next}!`);
          loadDashboardData();
          return;
        }
      } catch (e) {
        // Offline update
        console.warn('API update failed, updating locally');
      }

      // Update in local state
      const target = showroomState.inventory.find(v => v.id === id);
      if (target) target.status = next;
      localStorage.setItem(`carzoo_local_inv_${showroomState.showroom.id}`, JSON.stringify(showroomState.inventory));
      showToast(`${(window.CZIcons ? CZIcons.checkCircle('cz-icon-sm cz-icon-emerald') : '')} Status updated to ${next}!`);
      renderDashboard();
    });
  });

  // Delete vehicle
  container.querySelectorAll('.btn-delete-car').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (confirm('Are you sure you want to remove this vehicle from your showroom listing?')) {
        const id = btn.getAttribute('data-car-id');
        try {
          const authHeaders = await getShowroomAuthHeaders();
          const res = await fetch(`${API_BASE}/api/showroom/vehicles/${encodeURIComponent(id)}`, { method: 'DELETE', headers: authHeaders });
          if (res.ok) {
            showToast('Vehicle deleted successfully.');
            loadDashboardData();
            return;
          }
        } catch (e) {
          // Offline delete
        }

        showroomState.inventory = showroomState.inventory.filter(v => v.id !== id);
        localStorage.setItem(`carzoo_local_inv_${showroomState.showroom.id}`, JSON.stringify(showroomState.inventory));
        showToast('Vehicle deleted successfully.');
        renderDashboard();
      }
    });
  });
}

// -------------------------------------------------------------
// TAB 2: ADD VEHICLE WITH CAMERA CAPTURE & AUTO-COMPRESSION (~0.5MB)
// -------------------------------------------------------------
function renderTabAddCar(container) {
  const editCar = showroomState.editingVehicleId
    ? showroomState.inventory.find((v) => v.id === showroomState.editingVehicleId)
    : null;
  const isEditing = !!editCar;

  showroomState.uploadedPhotos = (isEditing && Array.isArray(editCar.images))
    ? editCar.images.map((url) => ({ dataUrl: url, sizeKB: 0, originalKB: 0, savings: 0, isExisting: true }))
    : [];

  container.innerHTML = `
    <div class="add-car-card">
      <div style="display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-bottom: 24px;">
        <div>
          <span class="badge-pill badge-score">Vehicle Listing Form</span>
          <h2 style="font-family: var(--font-display); font-size: 1.5rem; color: #111827; margin-top: 6px;">${isEditing ? 'Edit Vehicle Details' : 'Add a Pre-Owned Vehicle to Showroom Stock'}</h2>
          <p style="font-size: 0.85rem; color: var(--text-muted);">
            ${isEditing ? 'Update vehicle details, pricing, photos, or specifications for your live listing.' : 'Fill in accurate vehicle details and capture or upload up to 5 clear car photos. Photos are automatically compressed to ~0.5 MB each to save database space while maintaining crystal clarity.'}
          </p>
        </div>
        ${isEditing ? `
          <button type="button" id="btn-cancel-edit-car" class="btn-action-pill btn-showroom-edit" style="flex: 0 0 auto; padding: 8px 14px;">
            <span>Cancel Edit</span>
          </button>
        ` : ''}
      </div>

      <form id="showroom-add-car-form">
        <!-- 1. Specifications -->
        <div class="form-section-title">1. Vehicle Identification & Pricing</div>
        <div class="form-grid-3">
          <div class="form-group">
            <label class="form-label">Car Brand *</label>
            <input type="text" id="add-brand" class="form-input" placeholder="e.g. BMW, Hyundai, Toyota" value="${isEditing ? escHtml(editCar.brand || '') : ''}" required />
          </div>

          <div class="form-group">
            <label class="form-label">Model Name *</label>
            <input type="text" id="add-model" class="form-input" placeholder="e.g. 3 Series, Creta, Fortuner" value="${isEditing ? escHtml(editCar.model || '') : ''}" required />
          </div>

          <div class="form-group">
            <label class="form-label">Variant / Trim *</label>
            <input type="text" id="add-variant" class="form-input" placeholder="e.g. 330i M Sport / SX (O)" value="${isEditing ? escHtml(editCar.variant || '') : ''}" required />
          </div>
        </div>

        <div class="form-grid-3">
          <div class="form-group">
            <label class="form-label">Manufacturing Year *</label>
            <input type="number" id="add-year" class="form-input" value="${isEditing ? Number(editCar.year || 2023) : 2023}" min="2010" max="2026" required />
          </div>

          <div class="form-group">
            <label class="form-label">Selling Price (₹ in Rupees) *</label>
            <input type="number" id="add-price" class="form-input" placeholder="e.g. 1540000" value="${isEditing && editCar.price != null ? Number(editCar.price) : ''}" required />
          </div>

          <div class="form-group">
            <label class="form-label">Odometer (KM Driven) *</label>
            <input type="number" id="add-km" class="form-input" placeholder="e.g. 18200" value="${isEditing && editCar.kmDriven != null ? Number(editCar.kmDriven) : ''}" required />
          </div>
        </div>

        <div class="form-grid-3">
          <div class="form-group">
            <label class="form-label">Fuel Type *</label>
            <select id="add-fuel" class="form-input">
              <option value="Petrol" ${isEditing && editCar.fuel === 'Petrol' ? 'selected' : ''}>Petrol</option>
              <option value="Diesel" ${isEditing && editCar.fuel === 'Diesel' ? 'selected' : ''}>Diesel</option>
              <option value="Electric" ${isEditing && editCar.fuel === 'Electric' ? 'selected' : ''}>Electric</option>
              <option value="Hybrid" ${isEditing && editCar.fuel === 'Hybrid' ? 'selected' : ''}>Hybrid</option>
              <option value="CNG" ${isEditing && editCar.fuel === 'CNG' ? 'selected' : ''}>CNG</option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Transmission *</label>
            <select id="add-trans" class="form-input">
              <option value="Automatic" ${isEditing && editCar.transmission === 'Automatic' ? 'selected' : ''}>Automatic</option>
              <option value="Manual" ${isEditing && editCar.transmission === 'Manual' ? 'selected' : ''}>Manual</option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Ownership Count *</label>
            <select id="add-owners" class="form-input">
              <option value="1" ${isEditing && Number(editCar.owners) === 1 ? 'selected' : ''}>1st Owner (Single Owner)</option>
              <option value="2" ${isEditing && Number(editCar.owners) === 2 ? 'selected' : ''}>2nd Owner</option>
              <option value="3" ${isEditing && Number(editCar.owners) >= 3 ? 'selected' : ''}>3rd Owner</option>
            </select>
          </div>
        </div>

        <div class="form-grid-3">
          <div class="form-group">
            <label class="form-label">Exterior Color</label>
            <input type="text" id="add-color" class="form-input" placeholder="e.g. Polar White, Napoli Black" value="${isEditing ? escHtml(editCar.color || '') : ''}" />
          </div>

          <div class="form-group">
            <label class="form-label">RTO Registration Number</label>
            <input type="text" id="add-reg" class="form-input" placeholder="e.g. MH 02 FR 7192" value="${isEditing ? escHtml(editCar.regNumber || '') : ''}" />
          </div>

          <div class="form-group">
            <label class="form-label">Engine & Displacement</label>
            <input type="text" id="add-engine" class="form-input" placeholder="e.g. 1497 cc Turbo (158 bhp)" value="${isEditing ? escHtml(editCar.engineCC || '') : ''}" />
          </div>
        </div>

        <!-- 2. Photo Upload & Auto Compression -->
        <div class="form-section-title" style="margin-top: 30px;">
          <span style="display: inline-flex; align-items: center; gap: 6px;">${(window.CZIcons ? CZIcons.camera('cz-icon-gold') : '')} 2. Vehicle Photography (Up to 5 Photos)</span>
          <span id="photo-space-counter" class="badge-pill badge-score" style="margin-left: 10px;">0 / 5 Photos • 0 KB</span>
        </div>

        <div class="photo-upload-zone">
          <div class="compression-banner">
            <span style="display: inline-flex; align-items: center;">${(window.CZIcons ? CZIcons.zap('cz-icon-gold') : '')}</span>
            <div>
              <strong>Smart Auto-Compression Active:</strong> Uploaded or captured camera photos (5–12 MB) are automatically compressed on-the-fly to ~0.5 MB (500 KB) each. 5 photos will consume at most ~2.5 MB total, saving database space while preserving vehicle clarity!
            </div>
          </div>

          <div class="photo-action-buttons">
            <!-- Native Camera Capture -->
            <label class="btn-camera-trigger" title="Launch Camera on Mobile or Laptop">
              <span style="display: inline-flex; align-items: center; gap: 6px;">${(window.CZIcons ? CZIcons.camera('cz-icon-sm') : '')} Take Photo</span>
              <input type="file" id="camera-input" accept="image/*" capture="environment" style="display: none;" />
            </label>

            <!-- Gallery/File Upload -->
            <label class="btn-upload-trigger" title="Select Photos from Files">
              <span style="display: inline-flex; align-items: center; gap: 6px;">${(window.CZIcons ? CZIcons.document('cz-icon-sm') : '')} Upload from Gallery</span>
              <input type="file" id="gallery-input" accept="image/*" multiple style="display: none;" />
            </label>
          </div>

          <!-- Preview Grid -->
          <div id="photos-preview-grid" class="photos-preview-grid"></div>
        </div>

        <!-- 3. Features & Overview -->
        <div class="form-section-title" style="margin-top: 30px;">3. Highlights & Certified Overview</div>
        <div class="form-group">
          <label class="form-label">Key Features (comma-separated)</label>
          <input type="text" id="add-features" class="form-input" placeholder="e.g. Panoramic Sunroof, Ventilated Seats, ADAS, 360 Camera, Bose Audio" value="${isEditing ? escHtml(Array.isArray(editCar.features) ? editCar.features.join(', ') : (editCar.features || '')) : ''}" />
        </div>

        <div class="form-group" style="margin-top: 14px;">
          <label class="form-label">Vehicle Description</label>
          <textarea id="add-desc" class="form-input" rows="4" placeholder="Detail the car condition, service history, tyre health, and warranty specifics...">${isEditing ? escHtml(editCar.description || '') : ''}</textarea>
        </div>

        <button type="submit" class="btn-portal-primary" id="btn-submit-car-listing" style="margin-top: 24px;">
          <span style="display: inline-flex; align-items: center; gap: 6px;">${(window.CZIcons ? CZIcons.car('cz-icon-sm') : '')} ${isEditing ? 'Save Vehicle Changes' : 'Publish Vehicle to Live Marketplace'}</span>
          <span>→</span>
        </button>
      </form>
    </div>
  `;

  if (showroomState.uploadedPhotos.length > 0) {
    updatePhotoGrid();
  }

  document.getElementById('btn-cancel-edit-car')?.addEventListener('click', () => {
    showroomState.editingVehicleId = null;
    showroomState.activeTab = 'inventory';
    renderDashboard();
  });

  // Attach Camera & File Listeners
  document.getElementById('camera-input')?.addEventListener('change', async (e) => {
    await processPhotos(Array.from(e.target.files));
    e.target.value = '';
  });

  document.getElementById('gallery-input')?.addEventListener('change', async (e) => {
    await processPhotos(Array.from(e.target.files));
    e.target.value = '';
  });

  // Attach Form Submit
  document.getElementById('showroom-add-car-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    await submitNewCar();
  });
}

async function processPhotos(files) {
  if (!files || files.length === 0) return;

  const remaining = 5 - showroomState.uploadedPhotos.length;
  if (remaining <= 0) {
    alert('Maximum 5 photos allowed per vehicle listing.');
    return;
  }

  for (const file of files.slice(0, remaining)) {
    try {
      showToast(`${(window.CZIcons ? CZIcons.zap('cz-icon-xs cz-icon-gold') : '')} Compressing photo automatically...`);
      const res = await window.carCompressor.compressImage(file);
      showroomState.uploadedPhotos.push({
        dataUrl: res.dataUrl,
        sizeKB: res.compressedSizeKB,
        originalKB: res.originalSizeKB,
        savings: res.savingsPercent
      });
    } catch (err) {
      console.warn('Compression error:', err);
    }
  }

  updatePhotoGrid();
}

function updatePhotoGrid() {
  const grid = document.getElementById('photos-preview-grid');
  const counter = document.getElementById('photo-space-counter');
  if (!grid) return;

  const totalKB = showroomState.uploadedPhotos.reduce((acc, p) => acc + p.sizeKB, 0);
  const totalMB = (totalKB / 1024).toFixed(2);

  if (counter) {
    counter.textContent = `${showroomState.uploadedPhotos.length} / 5 Photos • Total: ${totalMB} MB (~${Math.round(totalKB / (showroomState.uploadedPhotos.length || 1))} KB avg)`;
  }

  if (showroomState.uploadedPhotos.length === 0) {
    grid.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 24px; color: var(--text-muted); font-size: 0.85rem;">
        No photos captured yet. Click <strong>"Take Photo"</strong> or <strong>"Upload from Gallery"</strong>.
      </div>
    `;
    return;
  }

  grid.innerHTML = showroomState.uploadedPhotos.map((photo, idx) => `
    <div class="photo-thumb-card">
      <img src="${escHtml(safeUrl(photo.dataUrl, ''))}" alt="Photo ${idx + 1}" />
      <button type="button" class="btn-remove-photo" data-idx="${idx}" title="Remove photo">${(window.CZIcons ? CZIcons.close('cz-icon-xs') : '&times;')}</button>
      <div class="photo-size-badge">
        <span>${photo.sizeKB} KB</span>
        <span class="savings-tag">-${photo.savings}%</span>
      </div>
    </div>
  `).join('');

  grid.querySelectorAll('.btn-remove-photo').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.getAttribute('data-idx'));
      showroomState.uploadedPhotos.splice(idx, 1);
      updatePhotoGrid();
    });
  });
}

function uploadCompressedPhotoWithProgress(photoDataUrl, onProgress) {
  return new Promise(async (resolve, reject) => {
    try {
      const authHeaders = await getShowroomAuthHeaders({ 'Content-Type': 'application/json' });
      const presignRes = await fetch(`${API_BASE}/api/uploads/presign`, {
        method: 'POST',
        headers: authHeaders,
        body: '{}'
      });
      if (!presignRes.ok) {
        const fbRes = await fetch(`${API_BASE}/api/upload-photo`, {
          method: 'POST',
          headers: authHeaders,
          body: JSON.stringify({ base64: photoDataUrl })
        });
        const fbData = await fbRes.json().catch(() => ({}));
        if (fbRes.ok && fbData.url) return resolve(fbData);
        return reject(new Error(fbData.error || 'Upload failed'));
      }
      const presign = await presignRes.json();
      const byteString = atob(photoDataUrl.split(',')[1]);
      const mimeString = photoDataUrl.split(',')[0].split(':')[1].split(';')[0];
      const ab = new ArrayBuffer(byteString.length);
      const ia = new Uint8Array(ab);
      for (let i = 0; i < byteString.length; i++) ia[i] = byteString.charCodeAt(i);
      const blob = new Blob([ab], { type: mimeString });

      const xhr = new XMLHttpRequest();
      xhr.open(presign.method || 'PUT', `${API_BASE}${presign.upload_url}`, true);
      xhr.setRequestHeader('Content-Type', mimeString);
      xhr.upload.onprogress = (evt) => {
        if (evt.lengthComputable && typeof onProgress === 'function') {
          onProgress(Math.round((evt.loaded / evt.total) * 100));
        }
      };
      xhr.onload = () => {
        try {
          const parsed = JSON.parse(xhr.responseText || '{}');
          if (xhr.status >= 200 && xhr.status < 300 && parsed.url) {
            resolve(parsed);
          } else {
            reject(new Error(parsed.error || `Upload failed (${xhr.status})`));
          }
        } catch (err) {
          reject(new Error('Invalid upload server response'));
        }
      };
      xhr.onerror = () => reject(new Error('Network upload failure'));
      xhr.send(blob);
    } catch (err) {
      reject(err);
    }
  });
}

async function submitNewCar() {
  const editId = showroomState.editingVehicleId;
  const submitBtn = document.getElementById('btn-submit-car-listing');
  const counterEl = document.getElementById('photo-space-counter');
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.innerHTML = editId ? 'Saving Changes...' : 'Publishing to Database & Marketplace...';
  }

  try {
    const imageUrls = [];

    // Upload newly added compressed photos via presigned URL + progress tracking + retry
    for (let i = 0; i < showroomState.uploadedPhotos.length; i++) {
      const photo = showroomState.uploadedPhotos[i];
      if (photo.isExisting || (photo.dataUrl && !photo.dataUrl.startsWith('data:'))) {
        imageUrls.push(photo.dataUrl);
        continue;
      }
      if (photo.uploadedUrl) {
        imageUrls.push(photo.uploadedUrl);
        continue;
      }
      let uploaded = null;
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          uploaded = await uploadCompressedPhotoWithProgress(photo.dataUrl, (pct) => {
            if (counterEl) counterEl.textContent = `Uploading photo ${i + 1}/${showroomState.uploadedPhotos.length}: ${pct}%`;
          });
          photo.uploadedUrl = uploaded.url;
          photo.failed = false;
          break;
        } catch (upErr) {
          if (attempt === 2) {
            photo.failed = true;
          }
        }
      }
      if (uploaded && uploaded.url) imageUrls.push(uploaded.url);
      else imageUrls.push(photo.dataUrl);
    }

    if (imageUrls.length === 0) {
      imageUrls.push("https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?auto=format&fit=crop&w=1000&q=80");
    }

    const payload = {
      showroom_id: showroomState.showroom.id,
      brand: document.getElementById('add-brand').value.trim(),
      model: document.getElementById('add-model').value.trim(),
      variant: document.getElementById('add-variant').value.trim(),
      year: parseInt(document.getElementById('add-year').value),
      price: parseFloat(document.getElementById('add-price').value),
      km_driven: parseInt(document.getElementById('add-km').value),
      fuel: document.getElementById('add-fuel').value,
      transmission: document.getElementById('add-trans').value,
      owners: parseInt(document.getElementById('add-owners').value),
      color: document.getElementById('add-color').value.trim() || 'Metallic Finish',
      reg_number: document.getElementById('add-reg').value.trim() || 'Verified RTO',
      engine_cc: document.getElementById('add-engine').value.trim() || '1500 cc',
      features: document.getElementById('add-features').value.trim(),
      description: document.getElementById('add-desc').value.trim() || '100% inspected vehicle with verified service history.',
      images: imageUrls,
      inspection_score: 98
    };

    try {
      const url = editId ? `${API_BASE}/api/showroom/vehicles/${encodeURIComponent(editId)}` : `${API_BASE}/api/showroom/vehicles`;
      const method = editId ? 'PUT' : 'POST';
      const idemKey = !editId ? ((window.crypto && crypto.randomUUID) ? crypto.randomUUID() : `cz-${Date.now()}-${Math.random().toString(36).slice(2)}`) : '';
      const extraHdrs = { 'Content-Type': 'application/json' };
      if (idemKey) extraHdrs['Idempotency-Key'] = idemKey;
      const authHeaders = await getShowroomAuthHeaders(extraHdrs);
      const res = await fetch(url, {
        method,
        headers: authHeaders,
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save vehicle');
      showToast(`${(window.CZIcons ? CZIcons.checkCircle('cz-icon-xs cz-icon-emerald') : '')} ${payload.brand} ${payload.model} ${editId ? 'updated' : 'published on Marketplace'}!`);
      showroomState.editingVehicleId = null;
      await loadDashboardData();
    } catch (apiErr) {
      console.warn('API call failed, saving to local inventory:', apiErr);
      if (editId) {
        const idx = showroomState.inventory.findIndex((v) => v.id === editId);
        if (idx >= 0) {
          showroomState.inventory[idx] = {
            ...showroomState.inventory[idx],
            ...payload,
            kmDriven: payload.km_driven,
            regNumber: payload.reg_number,
            engineCC: payload.engine_cc,
            features: payload.features.split(',').map(f => f.trim()).filter(Boolean)
          };
        }
        localStorage.setItem(`carzoo_local_inv_${showroomState.showroom.id}`, JSON.stringify(showroomState.inventory));
        showroomState.editingVehicleId = null;
        showToast(`${(window.CZIcons ? CZIcons.checkCircle('cz-icon-xs cz-icon-emerald') : '')} ${payload.brand} ${payload.model} updated!`);
      } else {
        const newCar = {
          ...payload,
          id: `veh-local-${Date.now()}`,
          kmDriven: payload.km_driven,
          regNumber: payload.reg_number,
          engineCC: payload.engine_cc,
          features: payload.features.split(',').map(f => f.trim()).filter(Boolean),
          status: 'Available',
          createdAt: new Date().toISOString()
        };
        const existing = JSON.parse(localStorage.getItem(`carzoo_local_inv_${showroomState.showroom.id}`) || '[]');
        existing.unshift(newCar);
        localStorage.setItem(`carzoo_local_inv_${showroomState.showroom.id}`, JSON.stringify(existing));
        showroomState.inventory.unshift(newCar);
        showToast(`${(window.CZIcons ? CZIcons.checkCircle('cz-icon-xs cz-icon-emerald') : '')} ${payload.brand} ${payload.model} saved to inventory!`);
      }
    }

    showroomState.activeTab = 'inventory';
    renderDashboard();
  } catch (err) {
    console.error('Error submitting vehicle:', err);
    showToast(err.message || 'Could not process vehicle submission');
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = `<span style="display: inline-flex; align-items: center; gap: 6px;">${(window.CZIcons ? CZIcons.zap('cz-icon-sm cz-icon-gold') : '')} ${showroomState.editingVehicleId ? 'Save Vehicle Changes' : 'Publish Vehicle to Live Marketplace'}</span><span>→</span>`;
    }
  }
}

// -------------------------------------------------------------
// TAB 3: CUSTOMER ENQUIRIES (1-CLICK CALL)
// -------------------------------------------------------------
function renderTabEnquiries(container) {
  if (showroomState.enquiries.length === 0) {
    container.innerHTML = `
      <div class="empty-state-box">
        <div style="margin-bottom: 14px;">${(window.CZIcons ? CZIcons.inbox('cz-icon-xl cz-icon-blue') : '')}</div>
        <h3>No Customer Enquiries Yet</h3>
        <p>When buyers browse your cars on the CarZoo marketplace and request information, their leads will appear here in real-time.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <div class="enquiries-tab-wrap">
      <div style="margin-bottom: 18px;">
        <h2 style="font-family: var(--font-display); font-size: 1.4rem; color: #111827;">Buyer Enquiries (${showroomState.enquiries.length})</h2>
        <p style="font-size: 0.82rem; color: var(--text-muted);">Respond to interested buyers immediately via direct phone call.</p>
      </div>

      <div class="enquiries-list">
        ${showroomState.enquiries.map((enq) => {
          const telUrl = `tel:${safeTel(enq.buyerPhone)}`;
          const safeThumb = safeUrl(enq.carThumb, 'https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?auto=format&fit=crop&w=400&q=80');

          return `
            <div class="enquiry-card">
              <div class="enquiry-card-header">
                <div>
                  <div class="enquiry-buyer-name">${escHtml(enq.buyerName)}</div>
                  <div class="enquiry-meta-row">
                    <span style="display: inline-flex; align-items: center; gap: 4px;">${(window.CZIcons ? CZIcons.phone('cz-icon-xs cz-icon-blue') : '')} <strong>${escHtml(enq.buyerPhone)}</strong></span>
                    ${enq.buyerEmail ? `<span style="display: inline-flex; align-items: center; gap: 4px;">${(window.CZIcons ? CZIcons.inbox('cz-icon-xs') : '')} ${escHtml(enq.buyerEmail)}</span>` : ''}
                    <span style="display: inline-flex; align-items: center; gap: 4px;">${(window.CZIcons ? CZIcons.calendar('cz-icon-xs') : '')} ${escHtml(formatDate(enq.createdAt))}</span>
                  </div>
                </div>

                <div class="enquiry-status-selector">
                  <select class="form-input enquiry-status-dropdown" data-enq-id="${escHtml(enq.id)}">
                    <option value="New" ${enq.status === 'New' ? 'selected' : ''}>● New Lead</option>
                    <option value="Contacted" ${enq.status === 'Contacted' ? 'selected' : ''}>● Contacted</option>
                    <option value="Test Drive Scheduled" ${enq.status === 'Test Drive Scheduled' ? 'selected' : ''}>● Test Drive</option>
                    <option value="Sale Closed" ${enq.status === 'Sale Closed' ? 'selected' : ''}>● Sale Closed</option>
                  </select>
                </div>
              </div>

              <!-- Car Details Pill -->
              <div class="enquiry-car-pill">
                <img src="${escHtml(safeThumb)}" alt="" />
                <div>
                  <div style="font-weight: 800; color: #111827;">${escHtml(enq.carTitle)}</div>
                  <div style="font-size: 0.82rem; color: #EA580C; font-weight: 800;">${escHtml(formatPrice(enq.carPrice))}</div>
                </div>
              </div>

              <!-- Customer Message -->
              <div class="enquiry-message-box">
                "${escHtml(enq.message || 'Customer requested vehicle inspection report and callback.')}"
              </div>

              <!-- Direct Contact Button -->
              <div class="enquiry-actions">
                <a href="${escHtml(telUrl)}" class="btn-contact-action btn-call-buyer">
                  <span style="display: inline-flex; align-items: center; gap: 6px;">${(window.CZIcons ? CZIcons.phone('cz-icon-sm') : '')} Call Buyer Now</span>
                </a>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;

  // Status dropdown
  container.querySelectorAll('.enquiry-status-dropdown').forEach((sel) => {
    sel.addEventListener('change', async (e) => {
      const enqId = sel.getAttribute('data-enq-id');
      const newStatus = e.target.value;
      try {
        const authHeaders = await getShowroomAuthHeaders({ 'Content-Type': 'application/json' });
        await fetch(`${API_BASE}/api/showroom/enquiries`, {
          method: 'PUT',
          headers: authHeaders,
          body: JSON.stringify({ enquiry_id: enqId, status: newStatus })
        });
      } catch (err) {
        // Offline status update
      }
      showToast(`Enquiry marked as "${newStatus}"`);
    });
  });
}

// -------------------------------------------------------------
// TAB 4: SHOWROOM PROFILE & SELLER SETTINGS
// -------------------------------------------------------------
function renderTabProfile(container) {
  const s = showroomState.showroom;
  if (!s) return;

  const currentLogo = s.logo_url || s.logo || 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=120&q=80';
  const currentBanner = s.image_url || s.image || 'https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=800&q=80';

  container.innerHTML = `
    <div class="add-car-card">
      <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 24px; flex-wrap: wrap; gap: 14px; border-bottom: 1px solid var(--border-subtle); padding-bottom: 18px;">
        <div>
          <div style="display: flex; align-items: center; gap: 8px;">
            <span class="badge-pill badge-score" style="display: inline-flex; align-items: center; gap: 6px;">${(window.CZIcons ? CZIcons.building('cz-icon-xs cz-icon-gold') : '')} Dealership Control Deck</span>
            <span class="badge-pill" style="background: rgba(16, 185, 129, 0.15); border: 1px solid rgba(16, 185, 129, 0.35); color: #10b981; display: inline-flex; align-items: center; gap: 4px;">
              ${(window.CZIcons ? CZIcons.check('cz-icon-xs cz-icon-emerald') : '')} Pre-Audited Showroom
            </span>
          </div>
          <h2 style="font-family: var(--font-display); font-size: 1.6rem; color: #111827; margin-top: 8px;">
            Edit Showroom Profile & Contact Details
          </h2>
          <p style="font-size: 0.85rem; color: var(--text-muted); margin-top: 4px;">
            These details are published across the buyer marketplace and used for incoming direct phone calls and buyer inquiries.
          </p>
        </div>

        <div style="text-align: right; background: #F9FAFB; padding: 10px 16px; border-radius: var(--radius-md); border: 1px solid #E5E7EB;">
          <div style="font-size: 0.72rem; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.8px;">Verified Showroom ID</div>
          <div style="font-family: var(--font-display); font-size: 1.3rem; font-weight: 900; color: #EA580C;">${s.id}</div>
          <div style="font-size: 0.72rem; color: #16A34A; display: inline-flex; align-items: center; gap: 4px; justify-content: flex-end;">${(window.CZIcons ? CZIcons.shieldCheck('cz-icon-xs cz-icon-emerald') : '')} Verified Partner Network</div>
        </div>
      </div>

      <form id="edit-showroom-form" class="portal-form">
        <!-- Section 1: Business Details -->
        <div class="form-section-title">
          <span style="display: inline-flex; align-items: center; gap: 8px;">${(window.CZIcons ? CZIcons.badge('cz-icon-sm cz-icon-gold') : '')} Dealership Business Info</span>
        </div>

        <div class="form-grid-3">
          <div class="form-group">
            <label class="form-label">Showroom Business Name *</label>
            <input type="text" id="prof-name" class="form-input" value="${escHtml(s.name || '')}" placeholder="e.g. Royal Pre-Owned Cars" required />
          </div>

          <div class="form-group">
            <label class="form-label">City *</label>
            <input type="text" id="prof-city" class="form-input" value="${escHtml(s.city || '')}" placeholder="e.g. Bengaluru" required />
          </div>

          <div class="form-group">
            <label class="form-label">State *</label>
            <input type="text" id="prof-state" class="form-input" value="${escHtml(s.state || '')}" placeholder="e.g. Karnataka" required />
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Physical Dealership Address *</label>
          <input type="text" id="prof-address" class="form-input" value="${escHtml(s.address || '')}" placeholder="Full physical street address, plot/road, landmark" required />
        </div>

        <!-- Section 2: Contact & Lead Channels -->
        <div class="form-section-title" style="margin-top: 24px;">
          <span style="display: inline-flex; align-items: center; gap: 8px;">${(window.CZIcons ? CZIcons.phone('cz-icon-sm cz-icon-blue') : '')} Contact & Buyer Lead Channels</span>
        </div>

        <div class="form-grid-3">
          <div class="form-group">
            <label class="form-label">Primary Phone (For Direct Buyer Calls) *</label>
            <input type="tel" id="prof-phone" class="form-input" value="${escHtml(s.phone || '')}" placeholder="+91 98450 12345" required />
            <small style="color: var(--text-muted); font-size: 0.74rem;">Buyers click this number on vehicle cards to call your showroom directly.</small>
          </div>

          <div class="form-group">
            <label class="form-label">Official Support Email *</label>
            <input type="email" id="prof-email" class="form-input" value="${escHtml(s.email || '')}" placeholder="concierge@dealership.in" required />
          </div>
        </div>

        <!-- Section 3: Visual Branding -->
        <div class="form-section-title" style="margin-top: 24px;">
          <span style="display: inline-flex; align-items: center; gap: 8px;">${(window.CZIcons ? CZIcons.image('cz-icon-sm cz-icon-gold') : '')} Dealership Visual Branding</span>
        </div>

        <div class="form-grid-3">
          <div class="form-group">
            <label class="form-label">Showroom Logo Image URL</label>
            <input type="url" id="prof-logo" class="form-input" value="${escHtml(s.logo_url || s.logo || '')}" placeholder="https://.../logo.png" />
            <div style="margin-top: 10px; display: flex; align-items: center; gap: 12px;">
              <img id="logo-preview-img" src="${escHtml(safeUrl(currentLogo, ''))}" alt="Logo Preview" style="width: 52px; height: 52px; border-radius: var(--radius-md); object-fit: cover; border: 2px solid var(--gold-glow);" />
              <span style="font-size: 0.76rem; color: var(--text-muted);">Current Dealership Logo</span>
            </div>
          </div>

          <div class="form-group" style="grid-column: span 2;">
            <label class="form-label">Showroom Cover Banner URL</label>
            <input type="url" id="prof-image" class="form-input" value="${escHtml(s.image_url || s.image || '')}" placeholder="https://.../banner.jpg" />
            <div style="margin-top: 10px; display: flex; align-items: center; gap: 12px;">
              <img id="banner-preview-img" src="${escHtml(safeUrl(currentBanner, ''))}" alt="Banner Preview" style="height: 52px; width: 140px; border-radius: var(--radius-md); object-fit: cover; border: 1px solid var(--border-subtle);" />
              <span style="font-size: 0.76rem; color: var(--text-muted);">Marketplace Card Banner</span>
            </div>
          </div>
        </div>

        <!-- Section 4: Security (Optional) -->
        <div class="form-section-title" style="margin-top: 24px;">
          <span style="display: inline-flex; align-items: center; gap: 8px;">${(window.CZIcons ? CZIcons.lock('cz-icon-sm cz-icon-gold') : '')} Showroom Console Password (Optional)</span>
        </div>

        <div class="form-grid-3">
          <div class="form-group">
            <label class="form-label">New Password</label>
            <input type="password" id="prof-new-pass" class="form-input" placeholder="Leave blank to keep current" />
          </div>
          <div class="form-group">
            <label class="form-label">Confirm New Password</label>
            <input type="password" id="prof-confirm-pass" class="form-input" placeholder="Confirm new password" />
          </div>
          <div class="form-group" style="display: flex; flex-direction: column; justify-content: center;">
            <span style="font-size: 0.74rem; color: var(--text-muted); line-height: 1.4;">
              Change password only if you wish to update login credentials for Showroom ID <strong>${s.id}</strong>.
            </span>
          </div>
        </div>

        <!-- Form Actions -->
        <div style="display: flex; align-items: center; justify-content: flex-end; gap: 14px; margin-top: 28px; border-top: 1px solid var(--border-subtle); padding-top: 22px;">
          <button type="button" class="btn-action-pill" onclick="showroomState.activeTab='inventory'; renderDashboard();">
            Cancel
          </button>
          <button type="submit" id="btn-save-profile" class="btn-portal-primary" style="padding: 12px 30px;">
            <span style="display: inline-flex; align-items: center; gap: 8px;">${(window.CZIcons ? CZIcons.save('cz-icon-sm') : '')} Save Showroom Information</span>
          </button>
        </div>
      </form>
    </div>
  `;

  // Wire Live Logo & Banner Previews
  const logoInp = document.getElementById('prof-logo');
  const bannerInp = document.getElementById('prof-image');
  logoInp?.addEventListener('input', () => {
    const el = document.getElementById('logo-preview-img');
    if (el && logoInp.value.trim()) el.src = logoInp.value.trim();
  });
  bannerInp?.addEventListener('input', () => {
    const el = document.getElementById('banner-preview-img');
    if (el && bannerInp.value.trim()) el.src = bannerInp.value.trim();
  });

  // Wire Form Submit
  const form = document.getElementById('edit-showroom-form');
  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    await saveShowroomProfile();
  });
}

async function saveShowroomProfile() {
  const btn = document.getElementById('btn-save-profile');
  if (!showroomState.showroom) return;

  const s = showroomState.showroom;
  const name = document.getElementById('prof-name')?.value.trim();
  const city = document.getElementById('prof-city')?.value.trim();
  const state = document.getElementById('prof-state')?.value.trim();
  const address = document.getElementById('prof-address')?.value.trim();
  const phone = document.getElementById('prof-phone')?.value.trim();
  const whatsapp = s.whatsapp || phone;
  const email = document.getElementById('prof-email')?.value.trim();
  const logo = document.getElementById('prof-logo')?.value.trim() || s.logo || s.logo_url;
  const image = document.getElementById('prof-image')?.value.trim() || s.image || s.image_url;
  const newPass = document.getElementById('prof-new-pass')?.value.trim();
  const confirmPass = document.getElementById('prof-confirm-pass')?.value.trim();

  if (!name || !city || !address || !phone || !email) {
    alert('Please fill in all required fields (Name, City, Address, Phone, Email).');
    return;
  }

  if (newPass) {
    if (newPass.length < 8) {
      alert('New password must be at least 8 characters long.');
      return;
    }
    if (newPass !== confirmPass) {
      alert('New password and confirm password do not match.');
      return;
    }
  }

  if (btn) {
    btn.disabled = true;
    btn.innerHTML = `<span style="display: inline-flex; align-items: center; gap: 8px;">${(window.CZIcons ? CZIcons.spinner('cz-icon-sm cz-icon-spin') : '')} Saving Changes...</span>`;
  }

  const payload = {
    showroom_id: s.id,
    name,
    city,
    state,
    address,
    phone,
    whatsapp: whatsapp || phone,
    email,
    logo_url: logo,
    image_url: image
  };
  if (newPass) payload.new_password = newPass;

  try {
    const authHeaders = await getShowroomAuthHeaders({ 'Content-Type': 'application/json' });
    const res = await fetch(`${API_BASE}/api/showroom/profile`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify(payload)
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to update profile');

    const updated = {
      ...s,
      ...data.showroom,
      logo: data.showroom.logo_url || logo,
      image: data.showroom.image_url || image
    };
    showroomState.showroom = updated;
    localStorage.setItem('carzoo_showroom_data', JSON.stringify(updated));

    showToast(`${(window.CZIcons ? CZIcons.checkCircle('cz-icon-xs cz-icon-emerald') : '')} Showroom profile updated successfully!`);
    renderDashboard();
  } catch (err) {
    console.warn('Backend update failed or offline. Updating local preview state:', err);

    const updated = {
      ...s,
      name,
      city,
      state,
      address,
      phone,
      whatsapp: whatsapp || phone,
      email,
      logo,
      logo_url: logo,
      image,
      image_url: image
    };

    showroomState.showroom = updated;
    localStorage.setItem('carzoo_showroom_data', JSON.stringify(updated));

    if (window.CARZOO_MOCK_SHOWROOMS) {
      const idx = window.CARZOO_MOCK_SHOWROOMS.findIndex((item) => item.id === s.id);
      if (idx !== -1) {
        window.CARZOO_MOCK_SHOWROOMS[idx] = { ...window.CARZOO_MOCK_SHOWROOMS[idx], ...updated };
      }
    }

    showToast(`${(window.CZIcons ? CZIcons.checkCircle('cz-icon-xs cz-icon-emerald') : '')} Showroom information saved successfully!`);
    renderDashboard();
  }
}

// Expose needed globals for inline event handlers and router
window.showroomState = showroomState;
window.renderDashboard = renderDashboard;
window.renderShowroomApp = renderShowroomApp;
window.loadDashboardData = loadDashboardData;

function initShowroomApp() {
  renderShowroomApp();
  if (showroomState.showroom) {
    loadDashboardData();
  }
}
window.initShowroomApp = initShowroomApp;

// -------------------------------------------------------------
// APP INITIALIZATION
// -------------------------------------------------------------
window.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('showroom-portal-root')) {
    initShowroomApp();
  }

  // Close modal button
  document.querySelectorAll('.modal-close-btn, .modal-overlay').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      if (e.target === btn || btn.classList.contains('modal-close-btn')) {
        document.querySelectorAll('.modal-overlay').forEach((m) => m.classList.remove('open'));
      }
    });
  });

  // Wire Onboarding Form
  const form = document.getElementById('onboarding-form');
  if (form) {
    form.onsubmit = async (e) => {
      e.preventDefault();
      const pwd = (document.getElementById('req-password')?.value || '').trim();
      if (pwd.length < 8) {
        showToast('Password must be at least 8 characters long.');
        document.getElementById('req-password')?.focus();
        return;
      }
      try {
        const res = await fetch(`${API_BASE}/api/showroom/request-access`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: document.getElementById('req-name').value.trim(),
            city: document.getElementById('req-city').value.trim(),
            address: document.getElementById('req-address').value.trim(),
            owner: document.getElementById('req-owner').value.trim(),
            phone: document.getElementById('req-phone').value.trim(),
            email: document.getElementById('req-email').value.trim(),
            gst: document.getElementById('req-gst').value.trim(),
            password: pwd,
            website: (document.getElementById('req-hp')?.value || '').trim()
          })
        });
        const d = await res.json().catch(() => ({}));
        if (!res.ok) {
          showToast(d.error || 'Could not submit application.');
          return;
        }
        alert(d.message || 'Verification application submitted!');
        document.getElementById('onboarding-modal')?.classList.remove('open');
        form.reset();
      } catch (err) {
        showToast('Could not connect to server to submit onboarding application.');
      }
    };
  }
});
})();
