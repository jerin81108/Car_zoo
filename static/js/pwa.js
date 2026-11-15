/**
 * CarZoo — Mobile App & Progressive Web App (PWA) Engine
 * Manages service worker lifecycle, native home screen installation,
 * and mobile Wi-Fi QR code connection modals for both Buyer and Seller apps.
 */

(function () {
  let deferredInstallPrompt = null;
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || window.innerWidth <= 768;

  // 1. Register Service Worker
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js')
        .then((reg) => {
          console.log('[CarZoo PWA] Service Worker registered with scope:', reg.scope);
        })
        .catch((err) => {
          console.warn('[CarZoo PWA] Service Worker registration skipped:', err);
        });
    });
  }

  // 2. Capture Android / Chrome PWA Install Prompt
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    console.log('[CarZoo PWA] Native install prompt captured');
    if (!isStandalone && isMobile) {
      showMobileInstallPill();
    }
  });

  window.addEventListener('appinstalled', () => {
    console.log('[CarZoo PWA] App successfully installed!');
    deferredInstallPrompt = null;
    document.getElementById('pwa-install-pill')?.remove();
  });

  // 3. Floating Mobile Install Pill for phone screens
  function showMobileInstallPill() {
    if (document.getElementById('pwa-install-pill')) return;
    if (sessionStorage.getItem('cz_pwa_pill_dismissed')) return;

    const isShowroom = window.location.pathname.includes('showroom');
    const appName = isShowroom ? 'Showroom Console' : 'CarZoo Buyer App';
    const accentColor = isShowroom ? 'var(--blue-light)' : 'var(--gold-glow)';

    const pill = document.createElement('div');
    pill.id = 'pwa-install-pill';
    pill.className = 'pwa-install-pill';
    pill.innerHTML = `
      <div class="pwa-pill-inner">
        <img src="/static/img/carzoo_logo.png" alt="CarZoo" class="pwa-pill-logo" />
        <div class="pwa-pill-text">
          <div class="pwa-pill-title">Install ${appName}</div>
          <div class="pwa-pill-sub">Tap to add as a fullscreen app on your phone</div>
        </div>
        <div class="pwa-pill-actions">
          <button id="btn-trigger-pwa-install" class="pwa-pill-btn">Install</button>
          <button id="btn-dismiss-pwa-pill" class="pwa-pill-close" aria-label="Dismiss">&times;</button>
        </div>
      </div>
    `;

    document.body.appendChild(pill);

    document.getElementById('btn-trigger-pwa-install')?.addEventListener('click', async () => {
      if (deferredInstallPrompt) {
        deferredInstallPrompt.prompt();
        const { outcome } = await deferredInstallPrompt.userChoice;
        console.log('[CarZoo PWA] Install outcome:', outcome);
        deferredInstallPrompt = null;
        pill.remove();
      } else {
        openMobileConnectModal();
      }
    });

    document.getElementById('btn-dismiss-pwa-pill')?.addEventListener('click', () => {
      pill.remove();
      sessionStorage.setItem('cz_pwa_pill_dismissed', '1');
    });
  }

  // 4. Global Mobile App & QR Code Connect Modal
  window.openMobileConnectModal = function () {
    document.getElementById('cz-mobile-connect-modal')?.remove();

    // Determine current host and network URLs
    const host = window.location.hostname;
    const port = window.location.port || '5000';
    const isLocalhost = host === 'localhost' || host === '127.0.0.1';
    
    // Default server Wi-Fi IP fallback if opened via localhost
    const wifiIp = window.CARZOO_SERVER_IP || '10.50.15.135';
    const targetHost = isLocalhost ? wifiIp : host;
    
    const buyerUrl = `${window.location.protocol}//${targetHost}:${port}/`;
    const showroomUrl = `${window.location.protocol}//${targetHost}:${port}/showroom`;

    const modal = document.createElement('div');
    modal.id = 'cz-mobile-connect-modal';
    modal.className = 'modal-overlay open';
    modal.innerHTML = `
      <div class="modal-dialog mobile-connect-dialog">
        <button class="modal-close-btn" onclick="document.getElementById('cz-mobile-connect-modal')?.remove()"><svg class="cz-icon cz-icon-sm" viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>

        <div style="text-align: center; margin-bottom: 20px;">
          <div style="display: inline-flex; align-items: center; gap: 8px; background: rgba(245, 158, 11, 0.12); border: 1px solid var(--border-accent); padding: 5px 14px; border-radius: var(--radius-full); margin-bottom: 10px;">
            <svg class="cz-icon cz-icon-sm cz-icon-gold" viewBox="0 0 24 24"><rect width="14" height="20" x="5" y="2" rx="2" ry="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>
            <span style="font-size: 0.76rem; font-weight: 800; color: var(--gold-glow); text-transform: uppercase; letter-spacing: 0.5px;">Mobile Phone Apps (PWA)</span>
          </div>
          <h2 style="font-family: var(--font-display); font-size: 1.55rem; color: #fff; margin-bottom: 6px;">Use CarZoo on Your Phone</h2>
          <p style="font-size: 0.84rem; color: var(--text-light); max-width: 480px; margin: 0 auto; line-height: 1.5;">
            Scan either QR code with your mobile camera or open the Wi-Fi link. Tap <strong>"Add to Home Screen"</strong> in your phone browser to install both as fullscreen mobile apps!
          </p>
        </div>

        <!-- 2 App Cards Grid -->
        <div class="mobile-apps-grid">
          <!-- App 1: Buyer Marketplace -->
          <div class="mobile-app-card">
            <div class="mobile-app-card-badge" style="background: rgba(245, 158, 11, 0.15); border: 1px solid rgba(245, 158, 11, 0.35); color: var(--gold-glow);">
              App 1 • Buyers
            </div>
            <h3 style="font-family: var(--font-display); font-size: 1.15rem; color: #fff; margin: 8px 0 4px;">CarZoo Buyer App</h3>
            <p style="font-size: 0.78rem; color: var(--text-muted); margin-bottom: 14px;">Browse inspected cars, wishlist, compare specs, & call verified dealers.</p>
            
            <div id="qr-buyer-container" class="qr-canvas-wrap"></div>
            
            <div class="mobile-app-link-box">
              <span class="mobile-app-url">${buyerUrl}</span>
              <button class="btn-copy-url" data-url="${buyerUrl}">Copy</button>
            </div>

            <a href="${buyerUrl}" target="_blank" class="btn-open-direct" style="margin-top: 10px;">
              <span>Open Buyer App</span>
              <span>↗</span>
            </a>
          </div>

          <!-- App 2: Showroom Partner Console -->
          <div class="mobile-app-card">
            <div class="mobile-app-card-badge" style="background: rgba(37, 99, 235, 0.15); border: 1px solid rgba(37, 99, 235, 0.35); color: var(--blue-light);">
              App 2 • Showroom Owners
            </div>
            <h3 style="font-family: var(--font-display); font-size: 1.15rem; color: #fff; margin: 8px 0 4px;">CarZoo Partner Console</h3>
            <p style="font-size: 0.78rem; color: var(--text-muted); margin-bottom: 14px;">Upload stock via phone camera, auto-compress photos, manage leads.</p>
            
            <div id="qr-showroom-container" class="qr-canvas-wrap"></div>
            
            <div class="mobile-app-link-box">
              <span class="mobile-app-url">${showroomUrl}</span>
              <button class="btn-copy-url" data-url="${showroomUrl}">Copy</button>
            </div>

            <a href="${showroomUrl}" target="_blank" class="btn-open-direct" style="margin-top: 10px;">
              <span>Open Showroom App</span>
              <span>↗</span>
            </a>
          </div>
        </div>

        <!-- How to Install on Mobile Steps Banner -->
        <div class="pwa-install-steps">
          <strong style="color: #fff; display: flex; align-items: center; gap: 6px; margin-bottom: 8px;">
            <svg class="cz-icon cz-icon-sm cz-icon-gold" viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>
            How to use as a Fullscreen App on your phone:
          </strong>
          <div class="steps-columns">
            <div class="step-col">
              <span class="step-os">Android (Chrome / Edge / Samsung)</span>
              <p>1. Open link on phone browser<br/>2. Tap top-right <strong>⋮ (Menu)</strong><br/>3. Tap <strong>"Install app"</strong> or <strong>"Add to Home Screen"</strong></p>
            </div>
            <div class="step-col">
              <span class="step-os">Apple iPhone (Safari)</span>
              <p>1. Open link in Safari<br/>2. Tap bottom <strong>Share</strong> icon<br/>3. Scroll down & tap <strong>"Add to Home Screen"</strong></p>
            </div>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    // Generate QR codes using offline QRCode renderer
    if (window.QRCode) {
      new window.QRCode('qr-buyer-container', {
        text: buyerUrl,
        width: 150,
        height: 150,
        colorDark: '#ffffff',
        colorLight: '#0e1526'
      });
      new window.QRCode('qr-showroom-container', {
        text: showroomUrl,
        width: 150,
        height: 150,
        colorDark: '#ffffff',
        colorLight: '#0e1526'
      });
    }

    // Copy URL event listeners
    modal.querySelectorAll('.btn-copy-url').forEach((btn) => {
      btn.addEventListener('click', () => {
        const u = btn.getAttribute('data-url');
        if (navigator.clipboard) {
          navigator.clipboard.writeText(u);
          btn.textContent = 'Copied!';
          setTimeout(() => btn.textContent = 'Copy', 2000);
        }
      });
    });
  };
})();
