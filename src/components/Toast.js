import { Icons } from './icons.js';

let toastTimeout = null;

export function showToast(message, type = 'success', duration = 3000) {
  let container = document.getElementById('app-toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'app-toast-container';
    container.className = 'toast-container';
    const viewport = document.querySelector('.app-viewport') || document.body;
    viewport.appendChild(container);
  }

  container.innerHTML = '';

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  
  let iconHtml = Icons.checkCircle(18);
  if (type === 'error') iconHtml = Icons.x(18);
  if (type === 'info') iconHtml = Icons.bell(18);

  toast.innerHTML = `
    <span>${iconHtml}</span>
    <span style="flex: 1;">${message}</span>
  `;

  container.appendChild(toast);

  if (toastTimeout) clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toast.remove();
  }, duration);
}
