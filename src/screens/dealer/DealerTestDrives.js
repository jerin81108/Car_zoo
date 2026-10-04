import { Icons } from '../../components/icons.js';
import { renderHeader, attachHeaderEvents } from '../../components/Header.js';
import { renderBottomNav, attachBottomNavEvents } from '../../components/BottomNav.js';
import { store } from '../../state/store.js';
import { showToast } from '../../components/Toast.js';

export function renderDealerTestDrives() {
  const state = store.getState();
  const currentDealer = state.currentDealer || { id: 'DLR-000123' };
  const requests = state.testDrives.filter((td) => td.dealerId === currentDealer.id || !td.dealerId);

  return `
    <div class="screen-scroll-container">
      ${renderHeader({
        title: 'Test Drive Requests',
        subtitle: `${requests.length} Slot Bookings`,
        showBack: true,
        fallbackBack: 'dealer_dashboard'
      })}

      <div style="padding-top: 14px;">
        ${
          requests.length === 0
            ? `
              <div class="empty-state">
                <div class="empty-icon">${Icons.calendar(32)}</div>
                <h3 class="empty-title">No test drive requests</h3>
                <p class="empty-desc">Buyers can book test drives from vehicle details. You will manage appointment slots here.</p>
              </div>
            `
            : requests
                .map((td) => {
                  let badge = `<span class="badge badge-pending">🟡 Pending</span>`;
                  if (td.status === 'Approved') {
                    badge = `<span class="badge badge-approved">🟢 Approved</span>`;
                  } else if (td.status === 'Completed') {
                    badge = `<span class="badge badge-verified">✓ Completed</span>`;
                  } else if (td.status === 'Cancelled') {
                    badge = `<span class="badge badge-sold">🔴 Cancelled</span>`;
                  }

                  return `
                    <div class="td-card" data-td-id="${td.id}">
                      <div class="card-status-header">
                        <span style="font-size: 0.72rem; color: var(--text-muted); font-family: monospace;">Booking ID: #${td.id}</span>
                        ${badge}
                      </div>

                      <div style="margin-bottom: 10px;">
                        <div style="font-size: 1rem; font-weight: 700; color: var(--text-main); margin-bottom: 2px;">
                          ${td.vehicleTitle}
                        </div>
                        <div style="font-size: 0.8rem; color: var(--text-muted); display: flex; align-items: center; gap: 8px;">
                          <span>👤 Buyer: <strong>${td.buyerName}</strong></span>
                        </div>
                      </div>

                      <!-- Booking Time Box -->
                      <div style="background: var(--bg-subtle); padding: 10px 14px; border-radius: var(--radius-md); display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
                        <div>
                          <div style="font-size: 0.68rem; color: var(--text-muted);">REQUESTED DATE</div>
                          <div style="font-size: 0.85rem; font-weight: 700; color: var(--text-main);">${td.requestedDate}</div>
                        </div>
                        <div>
                          <div style="font-size: 0.68rem; color: var(--text-muted);">TIME SLOT</div>
                          <div style="font-size: 0.85rem; font-weight: 700; color: var(--primary);">${td.requestedTime}</div>
                        </div>
                        <a href="tel:${td.buyerPhone}" class="icon-btn" title="Call Buyer" style="color: var(--primary);">
                          ${Icons.phone(16)}
                        </a>
                      </div>

                      ${
                        td.note
                          ? `<p style="font-size: 0.76rem; color: var(--text-muted); margin-bottom: 12px; font-style: italic;">
                              Note: "${td.note}"
                            </p>`
                          : ''
                      }

                      <!-- Dealer Actions: Approve or Reject -->
                      <div style="display: flex; gap: 8px;">
                        ${
                          td.status === 'Pending'
                            ? `
                              <button class="btn btn-primary btn-sm btn-approve" data-id="${td.id}" style="flex: 1; background: #059669;">
                                ${Icons.checkCircle(14)} Approve Slot
                              </button>
                              <button class="btn btn-outline btn-sm btn-reject" data-id="${td.id}" style="flex: 1; color: #dc2626;">
                                ${Icons.x(14)} Reject
                              </button>
                            `
                            : td.status === 'Approved'
                            ? `
                              <button class="btn btn-primary btn-sm btn-complete" data-id="${td.id}" style="flex: 1;">
                                Mark Completed
                              </button>
                              <button class="btn btn-outline btn-sm btn-cancel-td" data-id="${td.id}" style="color: #dc2626;">
                                Cancel
                              </button>
                            `
                            : ''
                        }
                      </div>
                    </div>
                  `;
                })
                .join('')
        }
      </div>
    </div>

    ${renderBottomNav('dealer_test_drives')}
  `;
}

export function attachDealerTestDrivesEvents(container) {
  attachHeaderEvents(container, 'dealer_dashboard');
  attachBottomNavEvents(container);

  // Approve
  container.querySelectorAll('.btn-approve').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-id');
      store.updateTestDriveStatus(id, 'Approved');
      showToast('Test drive appointment approved! Buyer notified.', 'success');
      container.innerHTML = renderDealerTestDrives();
      attachDealerTestDrivesEvents(container);
    });
  });

  // Reject
  container.querySelectorAll('.btn-reject').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-id');
      store.updateTestDriveStatus(id, 'Cancelled');
      showToast('Test drive slot rejected.', 'info');
      container.innerHTML = renderDealerTestDrives();
      attachDealerTestDrivesEvents(container);
    });
  });

  // Complete
  container.querySelectorAll('.btn-complete').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-id');
      store.updateTestDriveStatus(id, 'Completed');
      showToast('Test drive marked as Completed.', 'success');
      container.innerHTML = renderDealerTestDrives();
      attachDealerTestDrivesEvents(container);
    });
  });

  // Cancel
  container.querySelectorAll('.btn-cancel-td').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-id');
      store.updateTestDriveStatus(id, 'Cancelled');
      showToast('Test drive cancelled.', 'info');
      container.innerHTML = renderDealerTestDrives();
      attachDealerTestDrivesEvents(container);
    });
  });
}
