import { Icons } from '../components/icons.js';
import { renderHeader, attachHeaderEvents } from '../components/Header.js';
import { store } from '../state/store.js';
import { showToast } from '../components/Toast.js';

export function renderNotifications() {
  const state = store.getState();
  const currentRole = state.role;
  const notifs = state.notifications.filter((n) => {
    if (currentRole && n.forRole !== currentRole) return false;
    if (currentRole === 'dealer' && n.dealerId && state.currentDealer?.id) {
      return n.dealerId === state.currentDealer.id;
    }
    if (currentRole === 'buyer' && n.buyerPhone && state.currentBuyer?.phone) {
      return n.buyerPhone === state.currentBuyer.phone;
    }
    return true;
  });
  const unreadCount = notifs.filter((n) => n.unread).length;

  return `
    <div class="screen-scroll-container no-nav">
      ${renderHeader({
        title: 'Notifications',
        subtitle: `${unreadCount} New Alerts`,
        showBack: true,
        fallbackBack: currentRole === 'dealer' ? 'dealer_dashboard' : 'buyer_home',
        rightAction: unreadCount > 0 ? `
          <button class="btn btn-outline btn-sm" id="btn-mark-all-read" style="font-size: 0.72rem; padding: 4px 8px;">
            Mark All Read
          </button>
        ` : ''
      })}

      <div style="padding-top: 10px;">
        ${
          notifs.length === 0
            ? `
              <div class="empty-state">
                <div class="empty-icon">${Icons.bell(32)}</div>
                <h3 class="empty-title">All caught up!</h3>
                <p class="empty-desc">No new notifications for your account right now.</p>
              </div>
            `
            : `
              <div class="notif-list">
                ${notifs
                  .map((n) => {
                    let icon = Icons.bell(18);
                    if (n.type === 'enquiry') icon = Icons.messageCircle(18);
                    if (n.type === 'test_drive') icon = Icons.calendar(18);
                    if (n.type === 'subscription') icon = Icons.creditCard(18);
                    if (n.type === 'vehicle') icon = Icons.car(18);

                    return `
                      <div class="notif-item ${n.unread ? 'unread' : ''}">
                        <div class="notif-icon-box">
                          ${icon}
                        </div>
                        <div class="notif-content">
                          <div class="notif-title">${n.title}</div>
                          <div class="notif-text">${n.message}</div>
                          <div class="notif-time">${n.time}</div>
                        </div>
                      </div>
                    `;
                  })
                  .join('')}
              </div>
            `
        }
      </div>
    </div>
  `;
}

export function attachNotificationsEvents(container) {
  attachHeaderEvents(container);

  container.querySelector('#btn-mark-all-read')?.addEventListener('click', () => {
    store.markAllNotificationsRead(store.getState().role);
    showToast('All notifications marked as read.', 'success');
    container.innerHTML = renderNotifications();
    attachNotificationsEvents(container);
  });
}
