import { Icons } from '../../components/icons.js';
import { renderHeader, attachHeaderEvents } from '../../components/Header.js';
import { renderBottomNav, attachBottomNavEvents } from '../../components/BottomNav.js';
import { store } from '../../state/store.js';
import { showToast } from '../../components/Toast.js';

let isMockPaymentModalOpen = false;

export function renderDealerSubscription() {
  const state = store.getState();
  const sub = state.dealerSubscription;

  return `
    <div class="screen-scroll-container">
      ${renderHeader({
        title: 'Dealer Subscription',
        subtitle: 'CarZoo Partner Membership',
        showBack: true,
        fallbackBack: 'dealer_dashboard'
      })}

      <div style="padding-top: 14px;">
        <!-- Subscription Plan Card -->
        <div class="sub-plan-card">
          <div style="display: flex; justify-content: space-between; align-items: flex-start;">
            <div class="sub-plan-badge">
              ${sub.isSubscribed ? 'PRO SUBSCRIBER' : '3-MONTH FREE TRIAL'}
            </div>
            <span class="badge" style="background: rgba(255,255,255,0.15); color: #fff;">
              ${sub.status}
            </span>
          </div>

          <div class="sub-price-row">
            <span class="sub-price">${sub.isSubscribed ? '₹100' : '₹0'}</span>
            <span class="sub-frequency">${sub.isSubscribed ? '/ month' : '(First 3 Months Free)'}</span>
          </div>

          <p style="font-size: 0.8rem; color: #cbd5e1; margin-bottom: 16px; line-height: 1.4;">
            ${
              sub.isSubscribed
                ? 'Your CarZoo Pro membership is active. Enjoy unlimited vehicle listings, priority buyer enquiries, and verified showroom badges.'
                : `Enjoy 90 days of full complimentary access. You have <strong>${sub.daysRemaining} days remaining</strong> on your free trial.`
            }
          </p>

          <!-- Plan Dates Metadata -->
          <div class="sub-meta-list">
            <div class="sub-meta-item">
              <span>Trial Start Date:</span>
              <strong>${sub.trialStartDate}</strong>
            </div>
            <div class="sub-meta-item">
              <span>Trial Expiry Date:</span>
              <strong>${sub.trialEndDate}</strong>
            </div>
            <div class="sub-meta-item">
              <span>Subscription Status:</span>
              <strong style="color: #10b981;">● ${sub.status}</strong>
            </div>
            <div class="sub-meta-item">
              <span>Next Payment Date:</span>
              <strong>${sub.nextBillingDate}</strong>
            </div>
            <div class="sub-meta-item">
              <span>Post-Trial Rate:</span>
              <strong>₹100 / month</strong>
            </div>
          </div>

          <!-- Subscribe Button -->
          <button id="dealer-subscribe-btn" class="btn btn-dealer btn-full" style="padding: 14px; font-size: 0.95rem; font-weight: 700;">
            ${Icons.creditCard(18)}
            <span>${sub.isSubscribed ? 'Extend Subscription for ₹100/month' : 'Subscribe for ₹100/month'}</span>
          </button>
        </div>

        <!-- Benefits Checklist -->
        <div style="padding: 0 16px 20px;">
          <h3 style="font-size: 0.92rem; font-weight: 700; color: var(--text-main); margin-bottom: 12px;">
            Included in Your ₹100 / Month Plan
          </h3>

          <div style="background: var(--bg-surface); border: 1px solid var(--border-light); border-radius: var(--radius-lg); padding: 14px; display: flex; flex-direction: column; gap: 12px; box-shadow: var(--shadow-card);">
            <div style="display: flex; align-items: center; gap: 10px; font-size: 0.82rem;">
              <span style="color: #059669;">${Icons.checkCircle(18)}</span>
              <span><strong>Unlimited vehicle listings</strong> (Cars & Bikes)</span>
            </div>
            <div style="display: flex; align-items: center; gap: 10px; font-size: 0.82rem;">
              <span style="color: #059669;">${Icons.checkCircle(18)}</span>
              <span><strong>Verified Dealer Badge</strong> on all listings</span>
            </div>
            <div style="display: flex; align-items: center; gap: 10px; font-size: 0.82rem;">
              <span style="color: #059669;">${Icons.checkCircle(18)}</span>
              <span><strong>Direct buyer enquiries & WhatsApp leads</strong></span>
            </div>
            <div style="display: flex; align-items: center; gap: 10px; font-size: 0.82rem;">
              <span style="color: #059669;">${Icons.checkCircle(18)}</span>
              <span><strong>Online Test Drive schedule management</strong></span>
            </div>
            <div style="display: flex; align-items: center; gap: 10px; font-size: 0.82rem;">
              <span style="color: #059669;">${Icons.checkCircle(18)}</span>
              <span><strong>Local search priority</strong> across your city</span>
            </div>
          </div>
        </div>

        <!-- Payment History (If any) -->
        ${
          sub.paymentHistory?.length
            ? `
              <div style="padding: 0 16px 24px;">
                <h3 style="font-size: 0.92rem; font-weight: 700; color: var(--text-main); margin-bottom: 10px;">
                  Billing History
                </h3>
                ${sub.paymentHistory
                  .map(
                    (p) => `
                  <div style="background: var(--bg-surface); border: 1px solid var(--border-light); border-radius: var(--radius-md); padding: 12px; display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                    <div>
                      <div style="font-size: 0.82rem; font-weight: 700; color: var(--text-main);">${p.id}</div>
                      <div style="font-size: 0.72rem; color: var(--text-muted);">${p.date} • ${p.paymentMethod}</div>
                    </div>
                    <div style="text-align: right;">
                      <div style="font-size: 0.9rem; font-weight: 800; color: var(--text-main);">₹${p.amount}</div>
                      <span class="badge badge-verified" style="font-size: 0.65rem;">✓ ${p.status}</span>
                    </div>
                  </div>
                `
                  )
                  .join('')}
              </div>
            `
            : ''
        }
      </div>

      <!-- Mock Payment Modal -->
      <div class="modal-backdrop ${isMockPaymentModalOpen ? 'open' : ''}" id="mock-payment-modal">
        <div class="bottom-sheet">
          <div class="sheet-handle"></div>
          
          <div class="sheet-header">
            <h3 class="sheet-title">CarZoo Secure Checkout</h3>
            <button class="icon-btn" id="close-payment-modal-btn">
              ${Icons.x(18)}
            </button>
          </div>

          <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 12px; padding: 14px; margin-bottom: 18px;">
            <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
              <span style="font-weight: 600; font-size: 0.9rem;">CarZoo Showroom Pro</span>
              <span style="font-weight: 800; font-size: 1rem; color: var(--primary);">₹100.00</span>
            </div>
            <div style="font-size: 0.72rem; color: var(--text-muted);">Billed monthly. Cancel anytime with no lock-in.</div>
          </div>

          <div style="margin-bottom: 18px;">
            <label class="form-label" style="margin-bottom: 8px;">Simulated Payment Method</label>
            <div style="display: flex; flex-direction: column; gap: 8px;">
              <label style="display: flex; align-items: center; gap: 10px; padding: 12px; border: 1.5px solid var(--primary); border-radius: 10px; background: #f8fafc; font-size: 0.85rem; font-weight: 600;">
                <input type="radio" name="mock-pay" checked style="accent-color: var(--primary);" />
                <span>UPI / Instant QR (Google Pay, PhonePe, Paytm)</span>
              </label>
              <label style="display: flex; align-items: center; gap: 10px; padding: 12px; border: 1px solid var(--border-light); border-radius: 10px; background: white; font-size: 0.85rem; color: var(--text-muted);">
                <input type="radio" name="mock-pay" style="accent-color: var(--primary);" />
                <span>Net Banking / Corporate Card</span>
              </label>
            </div>
          </div>

          <div style="background: #fefce8; border: 1px solid #fef08a; padding: 10px 12px; border-radius: 8px; font-size: 0.74rem; color: #854d0e; margin-bottom: 18px;">
            ℹ️ <strong>Mock Payment Demo:</strong> No actual money is debited. Clicking below simulates instant gateway approval.
          </div>

          <button id="confirm-mock-payment-btn" class="btn btn-dealer btn-full" style="padding: 14px; font-size: 0.98rem;">
            <span>Simulate Payment of ₹100</span>
            ${Icons.checkCircle(18)}
          </button>
        </div>
      </div>
    </div>

    ${renderBottomNav('dealer_subscription')}
  `;
}

export function attachDealerSubscriptionEvents(container) {
  attachHeaderEvents(container, 'dealer_dashboard');
  attachBottomNavEvents(container);

  const subscribeBtn = container.querySelector('#dealer-subscribe-btn');
  const modal = container.querySelector('#mock-payment-modal');
  const closeBtn = container.querySelector('#close-payment-modal-btn');
  const confirmBtn = container.querySelector('#confirm-mock-payment-btn');

  if (subscribeBtn) {
    subscribeBtn.addEventListener('click', () => {
      isMockPaymentModalOpen = true;
      container.innerHTML = renderDealerSubscription();
      attachDealerSubscriptionEvents(container);
    });
  }

  if (closeBtn) {
    closeBtn.addEventListener('click', () => {
      isMockPaymentModalOpen = false;
      container.innerHTML = renderDealerSubscription();
      attachDealerSubscriptionEvents(container);
    });
  }

  if (confirmBtn) {
    confirmBtn.addEventListener('click', () => {
      isMockPaymentModalOpen = false;
      store.subscribeDealer();

      // Show Fake Successful Payment Confirmation
      showToast('🎉 Fake Successful Payment! CarZoo Pro Subscription activated for ₹100/mo.', 'success', 4500);
      container.innerHTML = renderDealerSubscription();
      attachDealerSubscriptionEvents(container);
    });
  }
}
