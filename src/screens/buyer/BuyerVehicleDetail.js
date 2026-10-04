import { Icons } from '../../components/icons.js';
import { formatPrice, formatKM } from '../../components/VehicleCard.js';
import { store } from '../../state/store.js';
import { showToast } from '../../components/Toast.js';

let activeImgIndex = 0;
let isEnquiryModalOpen = false;
let isTestDriveModalOpen = false;

export function renderBuyerVehicleDetail() {
  const state = store.getState();
  const vehicleId = state.screenParams?.vehicleId;
  const vehicle = state.vehicles.find((v) => v.id === vehicleId) || state.vehicles[0];

  if (!vehicle) {
    return `<div class="empty-state"><p>Vehicle not found.</p></div>`;
  }

  const isWishlisted = store.isInWishlist(vehicle.id);
  const isInCompare = store.isInCompare(vehicle.id);
  const isSold = vehicle.status === 'Sold';
  const images = vehicle.images?.length
    ? vehicle.images
    : ['https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=800&q=80'];

  // Current active image
  const currentImage = images[activeImgIndex] || images[0];

  // Dealer information
  const dealer = state.dealers.find((d) => d.id === vehicle.dealerId) || {
    showroomName: vehicle.dealerName || 'ABC Motors',
    ownerName: 'Rajesh Sharma',
    phone: '+91 98765 43210',
    city: vehicle.city || vehicle.dealerLocation || 'New Delhi',
    verified: vehicle.verifiedDealer ?? true,
    rating: 4.8,
    reviewsCount: 142
  };

  return `
    <div class="screen-scroll-container" style="padding-bottom: 84px;">
      <!-- Hero Image Gallery -->
      <div class="detail-hero-gallery">
        <img class="detail-main-img" id="detail-main-img" src="${currentImage}" alt="${vehicle.brand} ${vehicle.model}" />
        
        <!-- Floating Navigation -->
        <button class="detail-floating-back" id="detail-back-btn" title="Back">
          ${Icons.arrowLeft(20)}
        </button>

        <button class="detail-floating-wishlist ${isWishlisted ? 'active' : ''}" id="detail-wishlist-btn" title="Save to Wishlist" style="color: ${isWishlisted ? '#ef4444' : '#0f172a'};">
          ${Icons.heart(20, isWishlisted)}
        </button>

        <!-- Sold Badge Overlay if Sold -->
        ${
          isSold
            ? `<div style="position: absolute; top: 14px; left: 60px; background: #dc2626; color: white; padding: 4px 12px; border-radius: 99px; font-weight: 700; font-size: 0.76rem; z-index: 10;">
                🔴 SOLD OUT
              </div>`
            : ''
        }

        <!-- Thumbnails row -->
        ${
          images.length > 1
            ? `
              <div class="gallery-thumbs-row">
                ${images
                  .map(
                    (img, idx) => `
                  <img 
                    class="thumb-preview ${idx === activeImgIndex ? 'active' : ''}" 
                    src="${img}" 
                    alt="Thumbnail ${idx + 1}" 
                    data-img-idx="${idx}"
                  />
                `
                  )
                  .join('')}
              </div>
            `
            : ''
        }
      </div>

      <!-- Vehicle Content & Specs -->
      <div class="detail-content">
        <!-- Title & Category Badge -->
        <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 4px;">
          <div>
            <h1 style="font-size: 1.35rem; font-weight: 800; color: var(--text-main); margin-bottom: 2px;">
              ${vehicle.year} ${vehicle.brand} ${vehicle.model}
            </h1>
            <p style="font-size: 0.85rem; color: var(--text-muted); font-weight: 500;">
              ${vehicle.variant || ''}
            </p>
          </div>

          <span class="badge ${vehicle.type === 'Car' ? 'badge-car' : 'badge-bike'}" style="font-size: 0.76rem;">
            ${vehicle.type === 'Car' ? '🚗 Car' : '🏍️ Bike'}
          </span>
        </div>

        <!-- Price Row -->
        <div class="detail-price-box" style="margin-top: 10px;">
          <div>
            <div class="detail-price">${formatPrice(vehicle.price)}</div>
            ${
              vehicle.isNegotiable
                ? `<span style="font-size: 0.74rem; color: #059669; font-weight: 600;">✓ Price Negotiable with Showroom</span>`
                : `<span style="font-size: 0.74rem; color: var(--text-muted);">Fixed Price Listing</span>`
            }
          </div>

          <!-- Add to Compare Button -->
          <button id="detail-compare-toggle-btn" class="btn btn-outline btn-sm" style="${isInCompare ? 'background: #eff6ff; color: var(--primary); border-color: var(--primary);' : ''}">
            ${Icons.repeat(14)}
            <span>${isInCompare ? 'In Compare ✓' : '+ Compare'}</span>
          </button>
        </div>

        <!-- Key Specs 2-Column Grid -->
        <div class="detail-specs-grid">
          <div class="spec-cell">
            <span class="spec-cell-label">KM Driven</span>
            <span class="spec-cell-val">${formatKM(vehicle.kmDriven)}</span>
          </div>
          <div class="spec-cell">
            <span class="spec-cell-label">Fuel Type</span>
            <span class="spec-cell-val">${vehicle.fuel}</span>
          </div>
          <div class="spec-cell">
            <span class="spec-cell-label">Transmission</span>
            <span class="spec-cell-val">${vehicle.transmission}</span>
          </div>
          <div class="spec-cell">
            <span class="spec-cell-label">Ownership</span>
            <span class="spec-cell-val">${vehicle.owners} Owner(s)</span>
          </div>
          <div class="spec-cell">
            <span class="spec-cell-label">Color</span>
            <span class="spec-cell-val">${vehicle.color}</span>
          </div>
          <div class="spec-cell">
            <span class="spec-cell-label">Engine / CC</span>
            <span class="spec-cell-val">${vehicle.engineCC || '1498 cc'}</span>
          </div>
          <div class="spec-cell">
            <span class="spec-cell-label">Reg. Number</span>
            <span class="spec-cell-val" style="font-family: monospace;">${vehicle.regNumber || 'Verified RC'}</span>
          </div>
          <div class="spec-cell">
            <span class="spec-cell-label">Location</span>
            <span class="spec-cell-val">${vehicle.city}, ${vehicle.state || ''}</span>
          </div>
        </div>

        <!-- Description -->
        <div style="margin-bottom: 24px;">
          <h2 style="font-size: 0.95rem; font-weight: 700; color: var(--text-main); margin-bottom: 8px;">
            Vehicle Overview & Inspection
          </h2>
          <p style="font-size: 0.85rem; color: #475569; line-height: 1.5; background: var(--bg-surface); border: 1px solid var(--border-light); border-radius: var(--radius-md); padding: 14px;">
            ${vehicle.description || 'Verified clean vehicle with comprehensive mechanical inspection and non-accidental guarantee.'}
          </p>
        </div>

        <!-- Verified Documents Checklist -->
        <div style="margin-bottom: 24px;">
          <h2 style="font-size: 0.95rem; font-weight: 700; color: var(--text-main); margin-bottom: 8px;">
            Verified Documents
          </h2>
          <div style="display: flex; flex-direction: column; gap: 8px;">
            <div style="display: flex; align-items: center; justify-content: space-between; background: var(--bg-surface); border: 1px solid var(--border-light); padding: 10px 14px; border-radius: var(--radius-md); font-size: 0.82rem;">
              <span style="display: flex; align-items: center; gap: 8px;">
                ${Icons.fileText(16)} Original RC Book
              </span>
              <span style="color: #059669; font-weight: 700;">✓ Available</span>
            </div>
            <div style="display: flex; align-items: center; justify-content: space-between; background: var(--bg-surface); border: 1px solid var(--border-light); padding: 10px 14px; border-radius: var(--radius-md); font-size: 0.82rem;">
              <span style="display: flex; align-items: center; gap: 8px;">
                ${Icons.shieldCheck(16)} Insurance
              </span>
              <span style="color: #059669; font-weight: 700;">✓ ${vehicle.documents?.insurance || 'Valid'}</span>
            </div>
            <div style="display: flex; align-items: center; justify-content: space-between; background: var(--bg-surface); border: 1px solid var(--border-light); padding: 10px 14px; border-radius: var(--radius-md); font-size: 0.82rem;">
              <span style="display: flex; align-items: center; gap: 8px;">
                ${Icons.gauge(16)} PUC Certificate
              </span>
              <span style="color: #059669; font-weight: 700;">✓ ${vehicle.documents?.puc || 'Valid'}</span>
            </div>
          </div>
        </div>

        <!-- Showroom & Dealer Info Card -->
        <div style="background: var(--bg-surface); border: 1px solid var(--border-light); border-radius: var(--radius-lg); padding: 16px; margin-bottom: 24px; box-shadow: var(--shadow-card);">
          <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px;">
            <div style="display: flex; align-items: center; gap: 10px;">
              <div style="width: 44px; height: 44px; border-radius: 12px; background: #fff7ed; color: #ea580c; display: flex; align-items: center; justify-content: center; font-size: 1.3rem;">
                🏪
              </div>
              <div>
                <div style="font-size: 0.95rem; font-weight: 800; color: var(--text-main); display: flex; align-items: center; gap: 6px;">
                  <span>${dealer.showroomName}</span>
                </div>
                <div style="font-size: 0.74rem; color: var(--text-muted);">
                  Prop. ${dealer.ownerName || 'Verified Dealer'}
                </div>
              </div>
            </div>

            ${
              dealer.verified
                ? `
                  <span class="badge badge-verified" style="font-size: 0.65rem;">
                    ${Icons.shieldCheck(12)} Verified
                  </span>
                `
                : ''
            }
          </div>

          <div style="font-size: 0.78rem; color: var(--text-muted); margin-bottom: 12px; display: flex; align-items: center; gap: 6px;">
            ${Icons.mapPin(14)}
            <span>${dealer.address || dealer.city}</span>
          </div>

          <div style="display: flex; gap: 10px;">
            <a href="tel:${dealer.phone}" class="btn btn-outline btn-full btn-sm" style="text-decoration: none;">
              ${Icons.phone(14)} Call Showroom
            </a>
          </div>
        </div>
      </div>

      <!-- Floating Sticky Action Bar (Fixed at bottom of screen) -->
      <div class="detail-sticky-bar">
        <button id="open-test-drive-modal-btn" class="btn btn-outline" style="flex: 1; border-color: var(--primary); color: var(--primary); font-size: 0.88rem; padding: 12px 10px;">
          ${Icons.calendar(18)}
          <span>Request Test Drive</span>
        </button>

        <button id="open-enquiry-modal-btn" class="btn btn-primary" style="flex: 1; font-size: 0.88rem; padding: 12px 10px;">
          ${Icons.phone(18)}
          <span>Contact Dealer</span>
        </button>
      </div>

      <!-- 1. Contact Dealer Modal -->
      <div class="modal-backdrop ${isEnquiryModalOpen ? 'open' : ''}" id="enquiry-modal">
        <div class="bottom-sheet">
          <div class="sheet-handle"></div>

          <div class="sheet-header">
            <h3 class="sheet-title">Contact Showroom</h3>
            <button class="icon-btn" id="close-enquiry-modal-btn">${Icons.x(18)}</button>
          </div>

          <div style="background: var(--bg-subtle); padding: 12px; border-radius: var(--radius-md); margin-bottom: 16px;">
            <div style="font-size: 0.88rem; font-weight: 700; color: var(--text-main);">${vehicle.year} ${vehicle.brand} ${vehicle.model}</div>
            <div style="font-size: 0.74rem; color: var(--text-muted);">Listed by: ${dealer.showroomName} (${dealer.city})</div>
          </div>

          <form id="contact-dealer-form">
            <div class="form-group">
              <label class="form-label">Your Name</label>
              <input type="text" id="enq-buyer-name" class="form-input" value="${state.currentBuyer?.name || 'Karthik Rao'}" required />
            </div>

            <div class="form-group">
              <label class="form-label">Phone Number</label>
              <input type="tel" id="enq-buyer-phone" class="form-input" value="${state.currentBuyer?.phone || '+91 98450 12345'}" required />
            </div>

            <div class="form-group">
              <label class="form-label">Message / Enquiry Question</label>
              <textarea id="enq-message" class="form-textarea" rows="3" required>Hi, I am interested in this vehicle. Is it available for immediate inspection? Is the price negotiable?</textarea>
            </div>

            <button type="submit" class="btn btn-primary btn-full" style="padding: 14px; margin-top: 6px;">
              <span>Send Message to Dealer</span>
              ${Icons.chevronRight(18)}
            </button>
          </form>
        </div>
      </div>

      <!-- 2. Test Drive Request Modal -->
      <div class="modal-backdrop ${isTestDriveModalOpen ? 'open' : ''}" id="test-drive-modal">
        <div class="bottom-sheet">
          <div class="sheet-handle"></div>

          <div class="sheet-header">
            <h3 class="sheet-title">Book a Test Drive 📅</h3>
            <button class="icon-btn" id="close-test-drive-modal-btn">${Icons.x(18)}</button>
          </div>

          <div style="background: #eff6ff; border: 1px solid #bfdbfe; padding: 12px; border-radius: var(--radius-md); margin-bottom: 16px;">
            <div style="font-size: 0.88rem; font-weight: 700; color: var(--primary);">${vehicle.year} ${vehicle.brand} ${vehicle.model}</div>
            <div style="font-size: 0.74rem; color: var(--text-muted);">Location: ${dealer.showroomName}, ${dealer.city}</div>
          </div>

          <form id="request-test-drive-form">
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Preferred Date</label>
                <input type="date" id="td-date" class="form-input" value="2026-10-06" required />
              </div>
              <div class="form-group">
                <label class="form-label">Preferred Time Slot</label>
                <select id="td-time" class="form-select">
                  <option value="10:30 AM" selected>10:30 AM</option>
                  <option value="02:00 PM">02:00 PM</option>
                  <option value="04:30 PM">04:30 PM</option>
                  <option value="06:00 PM">06:00 PM</option>
                </select>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">Buyer Mobile Number</label>
              <input type="tel" id="td-phone" class="form-input" value="${state.currentBuyer?.phone || '+91 98450 12345'}" required />
            </div>

            <div class="form-group">
              <label class="form-label">
                <span>Optional Message</span>
                <span class="optional">(Optional)</span>
              </label>
              <input type="text" id="td-notes" class="form-input" placeholder="e.g. Please arrange highway drive test" />
            </div>

            <button type="submit" class="btn btn-primary btn-full" style="padding: 14px; margin-top: 6px;">
              <span>Confirm Test Drive Request</span>
              ${Icons.calendar(18)}
            </button>
          </form>
        </div>
      </div>
    </div>
  `;
}

export function attachBuyerVehicleDetailEvents(container) {
  const state = store.getState();
  const vehicleId = state.screenParams?.vehicleId;
  const vehicle = state.vehicles.find((v) => v.id === vehicleId) || state.vehicles[0];

  // Back button
  container.querySelector('#detail-back-btn')?.addEventListener('click', () => {
    store.goBack('buyer_home');
  });

  // Wishlist toggle
  container.querySelector('#detail-wishlist-btn')?.addEventListener('click', () => {
    if (vehicle) {
      store.toggleWishlist(vehicle.id);
      const isNow = store.isInWishlist(vehicle.id);
      showToast(isNow ? 'Added to your Wishlist ❤️' : 'Removed from Wishlist', 'info');
      container.innerHTML = renderBuyerVehicleDetail();
      attachBuyerVehicleDetailEvents(container);
    }
  });

  // Compare toggle
  container.querySelector('#detail-compare-toggle-btn')?.addEventListener('click', () => {
    if (vehicle) {
      const res = store.toggleCompare(vehicle.id);
      if (!res.success) {
        showToast(res.message, 'error');
      } else {
        const inC = store.isInCompare(vehicle.id);
        showToast(inC ? 'Added to Vehicle Comparison table' : 'Removed from Comparison', 'info');
        container.innerHTML = renderBuyerVehicleDetail();
        attachBuyerVehicleDetailEvents(container);
      }
    }
  });

  // Thumbnail click
  container.querySelectorAll('.thumb-preview').forEach((thumb) => {
    thumb.addEventListener('click', () => {
      activeImgIndex = parseInt(thumb.getAttribute('data-img-idx') || '0');
      container.innerHTML = renderBuyerVehicleDetail();
      attachBuyerVehicleDetailEvents(container);
    });
  });

  // Contact Modal
  container.querySelector('#open-enquiry-modal-btn')?.addEventListener('click', () => {
    isEnquiryModalOpen = true;
    container.innerHTML = renderBuyerVehicleDetail();
    attachBuyerVehicleDetailEvents(container);
  });

  container.querySelector('#close-enquiry-modal-btn')?.addEventListener('click', () => {
    isEnquiryModalOpen = false;
    container.innerHTML = renderBuyerVehicleDetail();
    attachBuyerVehicleDetailEvents(container);
  });

  const enquiryForm = container.querySelector('#contact-dealer-form');
  if (enquiryForm) {
    enquiryForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const bName = container.querySelector('#enq-buyer-name').value.trim();
      const bPhone = container.querySelector('#enq-buyer-phone').value.trim();
      const bMsg = container.querySelector('#enq-message').value.trim();

      store.addEnquiry({
        vehicleId: vehicle.id,
        vehicleTitle: `${vehicle.year} ${vehicle.brand} ${vehicle.model}`,
        dealerId: vehicle.dealerId,
        buyerName: bName,
        buyerPhone: bPhone,
        message: bMsg
      });

      isEnquiryModalOpen = false;
      showToast('Enquiry sent successfully to dealer!', 'success');
      container.innerHTML = renderBuyerVehicleDetail();
      attachBuyerVehicleDetailEvents(container);
    });
  }

  // Test Drive Modal
  container.querySelector('#open-test-drive-modal-btn')?.addEventListener('click', () => {
    isTestDriveModalOpen = true;
    container.innerHTML = renderBuyerVehicleDetail();
    attachBuyerVehicleDetailEvents(container);
  });

  container.querySelector('#close-test-drive-modal-btn')?.addEventListener('click', () => {
    isTestDriveModalOpen = false;
    container.innerHTML = renderBuyerVehicleDetail();
    attachBuyerVehicleDetailEvents(container);
  });

  const tdForm = container.querySelector('#request-test-drive-form');
  if (tdForm) {
    tdForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const rDate = container.querySelector('#td-date').value;
      const rTime = container.querySelector('#td-time').value;
      const rPhone = container.querySelector('#td-phone').value.trim();
      const rNote = container.querySelector('#td-notes').value.trim();

      store.addTestDrive({
        vehicleId: vehicle.id,
        vehicleTitle: `${vehicle.year} ${vehicle.brand} ${vehicle.model}`,
        dealerId: vehicle.dealerId,
        buyerPhone: rPhone,
        requestedDate: rDate,
        requestedTime: rTime,
        note: rNote
      });

      isTestDriveModalOpen = false;
      showToast('Test drive request sent successfully.', 'success');
      container.innerHTML = renderBuyerVehicleDetail();
      attachBuyerVehicleDetailEvents(container);
    });
  }
}
