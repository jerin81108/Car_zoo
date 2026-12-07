/**
 * CarZoo — Shared Sanitization & Firebase Authentication / Verification Helper
 * Supports Email/Password + Email Verification Link, Password Reset Email, and Phone OTP.
 */
(function () {
  function escapeHtml(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeUrl(url, fallback = '') {
    const raw = String(url == null ? '' : url).trim();
    if (!raw) return fallback;
    if (raw.startsWith('/static/') && !raw.includes('..')) return raw;
    if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(raw)) return raw;
    try {
      const parsed = new URL(raw, window.location.origin);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return raw;
      }
    } catch (e) {}
    return fallback;
  }

  function safeTel(phone) {
    return String(phone == null ? '' : phone).replace(/[^\d+]/g, '');
  }

  window.CZSanitize = {
    escapeHtml,
    safeUrl,
    safeTel
  };

  // -------------------------------------------------------------
  // FIREBASE CLIENT SDK WRAPPER
  // -------------------------------------------------------------
  const FIREBASE_SDK_BASE = 'https://www.gstatic.com/firebasejs/10.14.1';
  let initPromise = null;
  let cachedStatus = { configured: false, sdk_ready: false, config: null };
  const recaptchaInstances = new Map();

  function getApiBase() {
    return window.API_BASE || '';
  }

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      if (document.querySelector(`script[src="${src}"]`)) {
        resolve();
        return;
      }
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = resolve;
      s.onerror = () => reject(new Error(`Failed to load ${src}`));
      document.head.appendChild(s);
    });
  }

  async function init() {
    if (initPromise) return initPromise;
    initPromise = (async () => {
      try {
        const res = await fetch(`${getApiBase()}/api/firebase-config`, { cache: 'no-store' });
        if (!res.ok) return cachedStatus;
        const data = await res.json();
        cachedStatus = data || { configured: false };
        if (!cachedStatus.configured || !cachedStatus.config) {
          return cachedStatus;
        }
        if (!window.firebase) {
          await loadScript(`${FIREBASE_SDK_BASE}/firebase-app-compat.js`);
          await loadScript(`${FIREBASE_SDK_BASE}/firebase-auth-compat.js`);
        }
        if (window.firebase && (!window.firebase.apps || window.firebase.apps.length === 0)) {
          window.firebase.initializeApp(cachedStatus.config);
        }
        return cachedStatus;
      } catch (err) {
        return cachedStatus;
      }
    })();
    return initPromise;
  }

  function getAuth() {
    if (!window.firebase || !window.firebase.auth || !window.firebase.apps?.length) {
      throw new Error('Firebase Web SDK is not configured yet. Add your Firebase Web App config in backend/firebase-web-config.json.');
    }
    return window.firebase.auth();
  }

  function normalizeE164Phone(rawPhone) {
    const trimmed = String(rawPhone || '').trim();
    if (trimmed.startsWith('+')) {
      const cleaned = '+' + trimmed.slice(1).replace(/\D/g, '');
      if (cleaned.length >= 11) return cleaned;
    }
    const digits = trimmed.replace(/\D/g, '');
    if (digits.length === 10) return `+91${digits}`;
    if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`;
    if (digits.length >= 10) return `+${digits}`;
    return '';
  }

  async function signUpWithEmail(email, password, displayName) {
    await init();
    const auth = getAuth();
    const cred = await auth.createUserWithEmailAndPassword(email, password);
    if (displayName && cred.user) {
      await cred.user.updateProfile({ displayName }).catch(() => {});
    }
    if (cred.user) {
      await cred.user.sendEmailVerification();
    }
    const idToken = cred.user ? await cred.user.getIdToken(true) : '';
    return {
      user: cred.user,
      idToken,
      emailVerified: Boolean(cred.user && cred.user.emailVerified)
    };
  }

  async function signInWithEmail(email, password) {
    await init();
    const auth = getAuth();
    const cred = await auth.signInWithEmailAndPassword(email, password);
    if (cred.user) {
      await cred.user.reload();
    }
    const idToken = cred.user ? await cred.user.getIdToken(true) : '';
    return {
      user: cred.user,
      idToken,
      emailVerified: Boolean(cred.user && cred.user.emailVerified)
    };
  }

  async function resendVerificationEmail() {
    await init();
    const auth = getAuth();
    const user = auth.currentUser;
    if (!user) throw new Error('No active user session. Please log in first.');
    await user.sendEmailVerification();
    return true;
  }

  async function checkEmailVerified() {
    await init();
    const auth = getAuth();
    const user = auth.currentUser;
    if (!user) throw new Error('No active session. Please log in again.');
    await user.reload();
    const idToken = await user.getIdToken(true);
    return {
      user,
      idToken,
      emailVerified: Boolean(user.emailVerified),
      email: user.email || ''
    };
  }

  async function sendPasswordReset(email) {
    await init();
    const auth = getAuth();
    await auth.sendPasswordResetEmail(email);
    return true;
  }

  function clearRecaptcha(containerId) {
    const existing = recaptchaInstances.get(containerId);
    if (existing) {
      try { existing.clear(); } catch (e) {}
      recaptchaInstances.delete(containerId);
    }
    const el = document.getElementById(containerId);
    if (el) el.innerHTML = '';
  }

  async function sendPhoneOtp(rawPhone, containerId) {
    await init();
    const auth = getAuth();
    const e164 = normalizeE164Phone(rawPhone);
    if (!e164) {
      throw new Error('Please enter a valid 10-digit mobile number (e.g. 98450 12345 or +919845012345).');
    }
    clearRecaptcha(containerId);
    const verifier = new window.firebase.auth.RecaptchaVerifier(containerId, {
      size: 'invisible'
    });
    recaptchaInstances.set(containerId, verifier);
    try {
      const confirmationResult = await auth.signInWithPhoneNumber(e164, verifier);
      return { confirmationResult, phoneNumber: e164 };
    } catch (err) {
      clearRecaptcha(containerId);
      throw err;
    }
  }

  async function verifyPhoneOtp(confirmationResult, otpCode) {
    if (!confirmationResult) throw new Error('Please request an OTP first.');
    const code = String(otpCode || '').trim();
    if (!/^\d{6}$/.test(code)) {
      throw new Error('Please enter the 6-digit OTP code sent to your phone.');
    }
    const cred = await confirmationResult.confirm(code);
    const idToken = cred.user ? await cred.user.getIdToken(true) : '';
    return {
      user: cred.user,
      idToken,
      phoneNumber: (cred.user && cred.user.phoneNumber) || ''
    };
  }

  async function getFreshIdToken() {
    await init();
    if (!window.firebase || !window.firebase.auth || !window.firebase.apps?.length) return '';
    const user = window.firebase.auth().currentUser;
    if (!user) return '';
    return user.getIdToken(false);
  }

  async function signOut() {
    try {
      if (window.firebase && window.firebase.auth && window.firebase.apps?.length) {
        await window.firebase.auth().signOut();
      }
    } catch (e) {}
  }

  window.CZFirebase = {
    init,
    isConfigured: () => Boolean(cachedStatus && cachedStatus.configured),
    getStatus: () => cachedStatus,
    normalizeE164Phone,
    signUpWithEmail,
    signInWithEmail,
    resendVerificationEmail,
    checkEmailVerified,
    sendPasswordReset,
    sendPhoneOtp,
    verifyPhoneOtp,
    clearRecaptcha,
    getFreshIdToken,
    signOut
  };

  window.CZAuthBridge = {
    async promptAndVerifyMfa(mfaToken) {
      const code = window.prompt('Enter 6-digit authenticator verification code:');
      if (!code) return false;
      const apiBase = getApiBase();
      const res = await fetch(`${apiBase}/api/_ctrl/mfa`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mfa_token: mfaToken, code: String(code).trim() })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.bundle_url) {
        throw new Error('Invalid ID or password');
      }
      window.__CZ_CTRL_CSRF = data.csrf_token || '';
      await loadScript(`${apiBase}${data.bundle_url}`);
      if (typeof window.__CZ_OPEN_CTRL_CONSOLE === 'function') {
        await window.__CZ_OPEN_CTRL_CONSOLE(data.csrf_token || '');
      }
      return true;
    },
    promptChallenge(promptText) {
      return window.prompt(promptText || 'Solve verification challenge:');
    }
  };
})();
