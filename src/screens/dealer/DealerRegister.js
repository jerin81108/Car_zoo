import { Icons } from '../../components/icons.js';
import { renderHeader, attachHeaderEvents } from '../../components/Header.js';
import { store } from '../../state/store.js';
import { showToast } from '../../components/Toast.js';

let regData = {
  step: 1,
  // Step 1
  ownerName: '',
  mobile: '',
  email: '',
  password: '',
  confirmPassword: '',
  // Step 2
  showroomName: '',
  showroomAddress: '',
  city: 'Mumbai',
  state: 'Maharashtra',
  pincode: '400050',
  contactNumber: '',
  // Step 3
  businessProofName: 'GST_Certificate_2026.pdf',
  idProofName: 'Owner_Aadhaar_PAN.pdf',
  showroomImage: 'https://images.unsplash.com/photo-1562141961-b5d1855d7f1d?auto=format&fit=crop&w=800&q=80',
  // Result
  generatedDealerId: '',
  isVerified: false
};

export function renderDealerRegister() {
  const { step } = regData;

  return `
    <div class="screen-scroll-container no-nav">
      ${renderHeader({
        title: 'Dealer Registration',
        subtitle: step <= 3 ? `Step ${step} of 3` : 'Verification Complete',
        showBack: true,
        fallbackBack: 'dealer_login'
      })}

      <div style="padding: 20px;">
        ${
          step <= 3
            ? `
              <!-- Stepper -->
              <div class="stepper">
                <div class="step-item ${step >= 1 ? 'active' : ''} ${step > 1 ? 'completed' : ''}">
                  <div class="step-circle">${step > 1 ? Icons.checkCircle(16) : '1'}</div>
                  <span class="step-label">Basic</span>
                </div>
                <div class="step-item ${step >= 2 ? 'active' : ''} ${step > 2 ? 'completed' : ''}">
                  <div class="step-circle">${step > 2 ? Icons.checkCircle(16) : '2'}</div>
                  <span class="step-label">Showroom</span>
                </div>
                <div class="step-item ${step === 3 ? 'active' : ''}">
                  <div class="step-circle">3</div>
                  <span class="step-label">Verify</span>
                </div>
              </div>
            `
            : ''
        }

        ${
          step === 1
            ? renderStep1()
            : step === 2
            ? renderStep2()
            : step === 3
            ? renderStep3()
            : renderStepSuccess()
        }
      </div>
    </div>
  `;
}

function renderStep1() {
  return `
    <div style="margin-bottom: 20px;">
      <h2 style="font-size: 1.15rem; font-weight: 700; color: var(--text-main);">Step 1 — Basic Information</h2>
      <p style="font-size: 0.8rem; color: var(--text-muted); margin-top: 3px;">Enter dealer owner contact and security credentials.</p>
    </div>

    <form id="dealer-reg-step1-form">
      <div class="form-group">
        <label class="form-label" for="owner-name">Owner Name</label>
        <input type="text" id="owner-name" class="form-input" placeholder="e.g. Ramesh Chandra" value="${regData.ownerName || 'Vikramaditya Rao'}" required />
      </div>

      <div class="form-group">
        <label class="form-label" for="owner-mobile">Mobile Number</label>
        <div class="input-addon-wrapper">
          <span class="input-prefix">+91</span>
          <input type="tel" id="owner-mobile" class="form-input" placeholder="98765 43210" value="${regData.mobile || '98200 45678'}" required />
        </div>
      </div>

      <div class="form-group">
        <label class="form-label" for="owner-email">Email Address</label>
        <input type="email" id="owner-email" class="form-input" placeholder="owner@showroom.com" value="${regData.email || 'vikram@eliteautos.in'}" required />
      </div>

      <div class="form-group">
        <label class="form-label" for="reg-password">Password</label>
        <input type="password" id="reg-password" class="form-input" placeholder="At least 6 characters" value="${regData.password || 'dealer123'}" required minlength="6" />
      </div>

      <div class="form-group">
        <label class="form-label" for="reg-confirm-password">Confirm Password</label>
        <input type="password" id="reg-confirm-password" class="form-input" placeholder="Re-enter password" value="${regData.confirmPassword || 'dealer123'}" required minlength="6" />
      </div>

      <button type="submit" class="btn btn-dealer btn-full" style="margin-top: 10px;">
        <span>Continue to Showroom Details</span>
        ${Icons.chevronRight(18)}
      </button>
    </form>
  `;
}

function renderStep2() {
  return `
    <div style="margin-bottom: 20px;">
      <h2 style="font-size: 1.15rem; font-weight: 700; color: var(--text-main);">Step 2 — Showroom Information</h2>
      <p style="font-size: 0.8rem; color: var(--text-muted); margin-top: 3px;">Showroom location will be displayed to buyers in nearby searches.</p>
    </div>

    <form id="dealer-reg-step2-form">
      <div class="form-group">
        <label class="form-label" for="showroom-name">Showroom Name</label>
        <input type="text" id="showroom-name" class="form-input" placeholder="e.g. Elite Auto Hub" value="${regData.showroomName || 'Apex Motorcraft'}" required />
      </div>

      <div class="form-group">
        <label class="form-label" for="showroom-address">Showroom Address</label>
        <input type="text" id="showroom-address" class="form-input" placeholder="Plot 10, Auto Zone, Western Express" value="${regData.showroomAddress || 'Plot 45, Prime Auto Plaza, Bandra West'}" required />
      </div>

      <div class="form-row">
        <div class="form-group">
          <label class="form-label" for="showroom-city">City</label>
          <input type="text" id="showroom-city" class="form-input" value="${regData.city || 'Mumbai'}" required />
        </div>
        <div class="form-group">
          <label class="form-label" for="showroom-state">State</label>
          <input type="text" id="showroom-state" class="form-input" value="${regData.state || 'Maharashtra'}" required />
        </div>
      </div>

      <div class="form-row">
        <div class="form-group">
          <label class="form-label" for="showroom-pincode">Pincode</label>
          <input type="text" id="showroom-pincode" class="form-input" value="${regData.pincode || '400050'}" required />
        </div>
        <div class="form-group">
          <label class="form-label" for="showroom-contact">Contact Number</label>
          <input type="tel" id="showroom-contact" class="form-input" placeholder="Showroom desk" value="${regData.contactNumber || '+91 22 2640 9999'}" required />
        </div>
      </div>

      <div style="display: flex; gap: 10px; margin-top: 14px;">
        <button type="button" id="reg-step2-back" class="btn btn-outline" style="flex: 1;">
          ${Icons.arrowLeft(18)} Back
        </button>
        <button type="submit" class="btn btn-dealer" style="flex: 2;">
          <span>Next: Verification</span>
          ${Icons.chevronRight(18)}
        </button>
      </div>
    </form>
  `;
}

function renderStep3() {
  return `
    <div style="margin-bottom: 20px;">
      <h2 style="font-size: 1.15rem; font-weight: 700; color: var(--text-main);">Step 3 — Business Verification</h2>
      <p style="font-size: 0.8rem; color: var(--text-muted); margin-top: 3px;">Upload credentials for the <strong>Verified Dealer</strong> badge.</p>
    </div>

    <form id="dealer-reg-step3-form">
      <!-- Upload 1: Business / Ownership Proof -->
      <div class="form-group">
        <label class="form-label">Business / Ownership Proof</label>
        <div style="border: 2px dashed var(--border-light); border-radius: var(--radius-md); padding: 16px; text-align: center; background: var(--bg-surface);">
          <div style="color: var(--primary); margin-bottom: 6px;">${Icons.fileText(24)}</div>
          <p style="font-size: 0.82rem; font-weight: 600; color: var(--text-main);">${regData.businessProofName}</p>
          <p style="font-size: 0.7rem; color: var(--accent-verified); font-weight: 600; margin-top: 2px;">✓ Attached (GSTIN / Trade License)</p>
        </div>
      </div>

      <!-- Upload 2: Identity Proof -->
      <div class="form-group">
        <label class="form-label">Identity Proof (Aadhaar / PAN)</label>
        <div style="border: 2px dashed var(--border-light); border-radius: var(--radius-md); padding: 16px; text-align: center; background: var(--bg-surface);">
          <div style="color: var(--accent-bike); margin-bottom: 6px;">${Icons.shieldCheck(24)}</div>
          <p style="font-size: 0.82rem; font-weight: 600; color: var(--text-main);">${regData.idProofName}</p>
          <p style="font-size: 0.7rem; color: var(--accent-verified); font-weight: 600; margin-top: 2px;">✓ Attached (Govt ID Verified)</p>
        </div>
      </div>

      <!-- Upload 3: Showroom Image -->
      <div class="form-group">
        <label class="form-label">Showroom Image</label>
        <div style="position: relative; border-radius: var(--radius-md); overflow: hidden; height: 110px; background: #e2e8f0;">
          <img src="${regData.showroomImage}" alt="Showroom" style="width: 100%; height: 100%; object-fit: cover;" />
          <div style="position: absolute; bottom: 8px; right: 8px; background: rgba(0,0,0,0.6); color: white; padding: 4px 8px; border-radius: 6px; font-size: 0.7rem;">
            ✓ Uploaded
          </div>
        </div>
      </div>

      <div style="display: flex; gap: 10px; margin-top: 20px;">
        <button type="button" id="reg-step3-back" class="btn btn-outline" style="flex: 1;">
          ${Icons.arrowLeft(18)} Back
        </button>
        <button type="submit" id="submit-verification-btn" class="btn btn-dealer" style="flex: 2;">
          <span>Submit for Verification</span>
          ${Icons.shieldCheck(18)}
        </button>
      </div>
    </form>
  `;
}

function renderStepSuccess() {
  return `
    <div style="text-align: center; padding: 24px 10px;">
      <div style="width: 72px; height: 72px; border-radius: 50%; background: #ecfdf5; color: #059669; display: inline-flex; align-items: center; justify-content: center; font-size: 2rem; margin-bottom: 16px; box-shadow: 0 4px 12px rgba(5, 150, 105, 0.2);">
        ${Icons.checkCircle(38)}
      </div>

      <h2 style="font-size: 1.3rem; font-weight: 800; color: var(--text-main); margin-bottom: 8px;">
        Registration Verified!
      </h2>
      <p style="font-size: 0.85rem; color: var(--text-muted); line-height: 1.4; margin-bottom: 20px;">
        "Your dealer registration has been submitted for verification."
      </p>

      <!-- Simulated Instant Verification & Generated Dealer ID -->
      <div style="background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%); color: white; border-radius: 16px; padding: 20px; margin-bottom: 24px; box-shadow: var(--shadow-md);">
        <p style="font-size: 0.76rem; color: #94a3b8; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 6px;">Your Dealer ID has been generated</p>
        <div style="font-size: 1.8rem; font-weight: 800; font-family: monospace; color: #fb923c; letter-spacing: 2px;">
          ${regData.generatedDealerId}
        </div>
        <p style="font-size: 0.74rem; color: #10b981; margin-top: 8px; font-weight: 600;">
          ✓ Status: CarZoo Verified Dealer
        </p>
      </div>

      <!-- Password confirm or reset -->
      <div style="background: var(--bg-surface); border: 1px solid var(--border-light); border-radius: 14px; padding: 16px; text-align: left; margin-bottom: 24px;">
        <label class="form-label" style="margin-bottom: 8px;">Your Registered Password</label>
        <div style="display: flex; align-items: center; justify-content: space-between; font-size: 0.9rem; color: var(--text-main);">
          <span>•••••••• (${regData.password || 'dealer123'})</span>
          <span style="font-size: 0.76rem; color: #059669; font-weight: 600;">Secured</span>
        </div>
      </div>

      <button id="dealer-go-dashboard-btn" class="btn btn-dealer btn-full" style="padding: 14px; font-size: 0.98rem;">
        <span>Enter Dealer Dashboard</span>
        ${Icons.chevronRight(18)}
      </button>
    </div>
  `;
}

export function attachDealerRegisterEvents(container) {
  attachHeaderEvents(container, 'dealer_login');

  // Step 1 Submission
  const form1 = container.querySelector('#dealer-reg-step1-form');
  if (form1) {
    form1.addEventListener('submit', (e) => {
      e.preventDefault();
      regData.ownerName = container.querySelector('#owner-name').value.trim();
      regData.mobile = container.querySelector('#owner-mobile').value.trim();
      regData.email = container.querySelector('#owner-email').value.trim();
      regData.password = container.querySelector('#reg-password').value;
      regData.confirmPassword = container.querySelector('#reg-confirm-password').value;

      if (regData.password !== regData.confirmPassword) {
        showToast('Passwords do not match. Please verify.', 'error');
        return;
      }

      regData.step = 2;
      container.innerHTML = renderDealerRegister();
      attachDealerRegisterEvents(container);
    });
  }

  // Step 2 Submission
  const form2 = container.querySelector('#dealer-reg-step2-form');
  const back2 = container.querySelector('#reg-step2-back');

  if (back2) {
    back2.addEventListener('click', () => {
      regData.step = 1;
      container.innerHTML = renderDealerRegister();
      attachDealerRegisterEvents(container);
    });
  }

  if (form2) {
    form2.addEventListener('submit', (e) => {
      e.preventDefault();
      regData.showroomName = container.querySelector('#showroom-name').value.trim();
      regData.showroomAddress = container.querySelector('#showroom-address').value.trim();
      regData.city = container.querySelector('#showroom-city').value.trim();
      regData.state = container.querySelector('#showroom-state').value.trim();
      regData.pincode = container.querySelector('#showroom-pincode').value.trim();
      regData.contactNumber = container.querySelector('#showroom-contact').value.trim();

      regData.step = 3;
      container.innerHTML = renderDealerRegister();
      attachDealerRegisterEvents(container);
    });
  }

  // Step 3 Submission
  const form3 = container.querySelector('#dealer-reg-step3-form');
  const back3 = container.querySelector('#reg-step3-back');

  if (back3) {
    back3.addEventListener('click', () => {
      regData.step = 2;
      container.innerHTML = renderDealerRegister();
      attachDealerRegisterEvents(container);
    });
  }

  if (form3) {
    form3.addEventListener('submit', (e) => {
      e.preventDefault();
      // Simulate verification & generate unique Dealer ID
      const newDealer = store.registerDealer({
        showroomName: regData.showroomName,
        ownerName: regData.ownerName,
        phone: regData.mobile,
        email: regData.email,
        address: regData.showroomAddress,
        city: regData.city,
        state: regData.state,
        pincode: regData.pincode,
        image: regData.showroomImage
      });

      regData.generatedDealerId = newDealer.id;
      regData.isVerified = true;
      regData.step = 4; // Success view

      showToast('Registration submitted & verified successfully!', 'success');
      container.innerHTML = renderDealerRegister();
      attachDealerRegisterEvents(container);
    });
  }

  // Success: Go to Dashboard
  const goDashBtn = container.querySelector('#dealer-go-dashboard-btn');
  if (goDashBtn) {
    goDashBtn.addEventListener('click', () => {
      store.navigate('dealer_dashboard');
    });
  }
}
