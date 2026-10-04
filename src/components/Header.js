import { Icons } from './icons.js';
import { store } from '../state/store.js';

export function renderHeader({ title, subtitle, showBack = true, rightAction = null, fallbackBack = null }) {
  const state = store.getState();
  const unreadNotifs = state.notifications.filter((n) => (!state.role || n.forRole === state.role) && n.unread).length;

  return `
    <header class="app-header">
      <div class="header-left">
        ${
          showBack
            ? `<button class="icon-btn" id="header-back-btn" aria-label="Go Back">
                ${Icons.arrowLeft(20)}
              </button>`
            : `<div class="sim-brand-logo" style="width: 32px; height: 32px; border-radius: 8px;">
                ${state.role === 'dealer' ? Icons.building(18) : Icons.car(18)}
              </div>`
        }
        <div>
          <h1 class="header-title">${title}</h1>
          ${subtitle ? `<p class="header-subtitle">${subtitle}</p>` : ''}
        </div>
      </div>
      <div class="header-right">
        ${
          rightAction === 'notification'
            ? `<button class="icon-btn" id="header-notif-btn" aria-label="Notifications">
                ${Icons.bell(20)}
                ${unreadNotifs > 0 ? `<span class="badge-dot"></span>` : ''}
              </button>`
            : rightAction === 'filter'
            ? `<button class="icon-btn" id="header-filter-btn" aria-label="Filters">
                ${Icons.sliders(20)}
              </button>`
            : rightAction || ''
        }
      </div>
    </header>
  `;
}

export function attachHeaderEvents(container, fallbackBack = null) {
  const backBtn = container.querySelector('#header-back-btn');
  if (backBtn) {
    backBtn.addEventListener('click', () => {
      store.goBack(fallbackBack);
    });
  }

  const notifBtn = container.querySelector('#header-notif-btn');
  if (notifBtn) {
    notifBtn.addEventListener('click', () => {
      store.navigate('notifications');
    });
  }
}
