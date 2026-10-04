import { Icons } from '../../components/icons.js';
import { renderHeader, attachHeaderEvents } from '../../components/Header.js';
import { renderBottomNav, attachBottomNavEvents } from '../../components/BottomNav.js';
import { store } from '../../state/store.js';
import { showToast } from '../../components/Toast.js';

export function renderDealerEnquiries() {
  const state = store.getState();
  const currentDealer = state.currentDealer || { id: 'DLR-000123' };
  const enquiries = state.enquiries.filter((e) => e.dealerId === currentDealer.id || !e.dealerId);

  return `
    <div class="screen-scroll-container">
      ${renderHeader({
        title: 'Customer Enquiries',
        subtitle: `${enquiries.length} Inquiries Received`,
        showBack: true,
        fallbackBack: 'dealer_dashboard'
      })}

      <div style="padding-top: 14px;">
        ${
          enquiries.length === 0
            ? `
              <div class="empty-state">
                <div class="empty-icon">${Icons.messageCircle(32)}</div>
                <h3 class="empty-title">No enquiries yet</h3>
                <p class="empty-desc">When buyers send questions on your vehicle listings, they will appear here.</p>
              </div>
            `
            : enquiries
                .map((enq) => {
                  let statusBadge = `<span class="badge" style="background: #fff7ed; color: #ea580c; border: 1px solid rgba(234, 88, 12, 0.2);">🟡 New</span>`;
                  if (enq.status === 'Contacted') {
                    statusBadge = `<span class="badge" style="background: #eff6ff; color: #2563eb; border: 1px solid rgba(37, 99, 235, 0.2);">📞 Contacted</span>`;
                  } else if (enq.status === 'Closed') {
                    statusBadge = `<span class="badge" style="background: #f1f5f9; color: #64748b; border: 1px solid #cbd5e1;">⚪ Closed</span>`;
                  }

                  return `
                    <div class="enquiry-card" data-enquiry-id="${enq.id}">
                      <div class="card-status-header">
                        <span style="font-size: 0.72rem; color: var(--text-muted); display: flex; align-items: center; gap: 4px;">
                          ${Icons.calendar(13)} ${enq.date}
                        </span>
                        ${statusBadge}
                      </div>

                      <div class="enquiry-user-row">
                        <div class="user-avatar-circle">
                          ${enq.buyerName.charAt(0)}
                        </div>
                        <div>
                          <div style="font-size: 0.95rem; font-weight: 700; color: var(--text-main);">${enq.buyerName}</div>
                          <div style="font-size: 0.76rem; color: var(--primary); font-weight: 600;">
                            ${enq.buyerPhone}
                          </div>
                        </div>
                      </div>

                      <div class="enquiry-vehicle-badge">
                        ${Icons.car(14)}
                        <span>${enq.vehicleTitle}</span>
                      </div>

                      <div class="enquiry-message-bubble">
                        "${enq.message}"
                      </div>

                      <!-- Action Buttons: View, Contact, Mark as Contacted, Close -->
                      <div class="enquiry-actions-row">
                        <a href="tel:${enq.buyerPhone}" class="btn btn-outline btn-sm btn-contact" style="flex: 1; text-decoration: none; display: flex; align-items: center; justify-content: center; gap: 4px;">
                          ${Icons.phone(14)} Contact
                        </a>

                        ${
                          enq.status !== 'Contacted' && enq.status !== 'Closed'
                            ? `
                              <button class="btn btn-primary btn-sm btn-mark-contacted" data-id="${enq.id}" style="flex: 1.3;">
                                Mark Contacted
                              </button>
                            `
                            : ''
                        }

                        ${
                          enq.status !== 'Closed'
                            ? `
                              <button class="btn btn-outline btn-sm btn-close-enq" data-id="${enq.id}" style="color: #64748b;">
                                Close
                              </button>
                            `
                            : `
                              <button class="btn btn-outline btn-sm btn-reopen" data-id="${enq.id}" style="color: var(--primary);">
                                Reopen
                              </button>
                            `
                        }
                      </div>
                    </div>
                  `;
                })
                .join('')
        }
      </div>
    </div>

    ${renderBottomNav('dealer_enquiries')}
  `;
}

export function attachDealerEnquiriesEvents(container) {
  attachHeaderEvents(container, 'dealer_dashboard');
  attachBottomNavEvents(container);

  // Mark Contacted
  container.querySelectorAll('.btn-mark-contacted').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-id');
      store.updateEnquiryStatus(id, 'Contacted');
      showToast('Enquiry marked as Contacted.', 'success');
      container.innerHTML = renderDealerEnquiries();
      attachDealerEnquiriesEvents(container);
    });
  });

  // Close Enquiry
  container.querySelectorAll('.btn-close-enq').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-id');
      store.updateEnquiryStatus(id, 'Closed');
      showToast('Enquiry closed.', 'info');
      container.innerHTML = renderDealerEnquiries();
      attachDealerEnquiriesEvents(container);
    });
  });

  // Reopen
  container.querySelectorAll('.btn-reopen').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-id');
      store.updateEnquiryStatus(id, 'New');
      showToast('Enquiry marked as New.', 'info');
      container.innerHTML = renderDealerEnquiries();
      attachDealerEnquiriesEvents(container);
    });
  });
}
