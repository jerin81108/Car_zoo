import {
  INITIAL_DEALERS,
  INITIAL_VEHICLES,
  INITIAL_ENQUIRIES,
  INITIAL_TEST_DRIVES,
  INITIAL_NOTIFICATIONS
} from './mockData.js';

const STORAGE_KEY = 'carzoo_v1_store';

class Store {
  constructor() {
    this.listeners = new Set();
    this.init();
  }

  init() {
    const saved = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('autohub_v1_store');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        this.state = {
          role: parsed.role || null, // 'dealer' | 'buyer' | null
          activeScreen: parsed.activeScreen || 'splash',
          screenParams: parsed.screenParams || {},
          history: parsed.history || [],
          currentDealer: parsed.currentDealer || INITIAL_DEALERS[0],
          currentBuyer: parsed.currentBuyer || {
            name: 'Karthik Rao',
            phone: '+91 98450 12345',
            email: 'karthik.rao@example.com',
            city: 'Bengaluru',
            avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80'
          },
          dealers: parsed.dealers?.length ? parsed.dealers : [...INITIAL_DEALERS],
          vehicles: parsed.vehicles?.length ? parsed.vehicles : [...INITIAL_VEHICLES],
          enquiries: parsed.enquiries?.length ? parsed.enquiries : [...INITIAL_ENQUIRIES],
          testDrives: parsed.testDrives?.length ? parsed.testDrives : [...INITIAL_TEST_DRIVES],
          wishlist: parsed.wishlist || ['veh-001', 'veh-007'],
          compareList: parsed.compareList || [],
          notifications: parsed.notifications?.length ? parsed.notifications : [...INITIAL_NOTIFICATIONS],
          dealerSubscription: parsed.dealerSubscription || {
            plan: '3-Month Free Trial',
            status: 'Active',
            trialStartDate: '2026-09-01',
            trialEndDate: '2026-12-01',
            daysRemaining: 59,
            monthlyFee: 100,
            nextBillingDate: '2026-12-01',
            isSubscribed: false,
            paymentHistory: []
          }
        };
        return;
      } catch (e) {
        console.error('Failed to parse stored state, resetting to defaults', e);
      }
    }

    this.state = {
      role: null,
      activeScreen: 'splash',
      screenParams: {},
      history: [],
      currentDealer: INITIAL_DEALERS[0],
      currentBuyer: {
        name: 'Karthik Rao',
        phone: '+91 98450 12345',
        email: 'karthik.rao@example.com',
        city: 'Bengaluru',
        avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80'
      },
      dealers: [...INITIAL_DEALERS],
      vehicles: [...INITIAL_VEHICLES],
      enquiries: [...INITIAL_ENQUIRIES],
      testDrives: [...INITIAL_TEST_DRIVES],
      wishlist: ['veh-001', 'veh-007'],
      compareList: [],
      notifications: [...INITIAL_NOTIFICATIONS],
      dealerSubscription: {
        plan: '3-Month Free Trial',
        status: 'Active',
        trialStartDate: '2026-09-01',
        trialEndDate: '2026-12-01',
        daysRemaining: 59,
        monthlyFee: 100,
        nextBillingDate: '2026-12-01',
        isSubscribed: false,
        paymentHistory: []
      }
    };
    this.save();
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch (e) {
      console.warn('LocalStorage save failed:', e);
    }
    this.notify();
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notify() {
    this.listeners.forEach((fn) => {
      try {
        fn(this.state);
      } catch (err) {
        console.error('Store listener error:', err);
      }
    });
  }

  getState() {
    return this.state;
  }

  // Navigation
  navigate(screen, params = {}) {
    if (this.state.activeScreen !== screen) {
      this.state.history.push({
        screen: this.state.activeScreen,
        params: this.state.screenParams
      });
      // Keep history bounded
      if (this.state.history.length > 20) {
        this.state.history.shift();
      }
    }
    this.state.activeScreen = screen;
    this.state.screenParams = params;
    this.save();
  }

  goBack(fallback = null) {
    if (this.state.history.length > 0) {
      const prev = this.state.history.pop();
      this.state.activeScreen = prev.screen;
      this.state.screenParams = prev.params || {};
    } else if (fallback) {
      this.state.activeScreen = fallback;
      this.state.screenParams = {};
    } else {
      // Default screen based on role
      if (this.state.role === 'dealer') {
        this.state.activeScreen = 'dealer_dashboard';
      } else if (this.state.role === 'buyer') {
        this.state.activeScreen = 'buyer_home';
      } else {
        this.state.activeScreen = 'role_select';
      }
    }
    this.save();
  }

  setRole(role) {
    this.state.role = role;
    if (role === 'dealer') {
      this.state.activeScreen = 'dealer_dashboard';
    } else if (role === 'buyer') {
      this.state.activeScreen = 'buyer_home';
    } else {
      this.state.activeScreen = 'role_select';
    }
    this.state.history = [];
    this.save();
  }

  logout() {
    this.state.role = null;
    this.state.activeScreen = 'role_select';
    this.state.history = [];
    this.save();
  }

  // Dealer Operations
  registerDealer(dealerData) {
    const randomNum = Math.floor(100000 + Math.random() * 900000);
    const dealerId = `DLR-${randomNum}`;
    const newDealer = {
      id: dealerId,
      showroomName: dealerData.showroomName || 'My Premium Showroom',
      ownerName: dealerData.ownerName || 'Showroom Owner',
      phone: dealerData.phone || '+91 98000 00000',
      email: dealerData.email || 'dealer@carzoo.in',
      address: dealerData.address || 'Auto Market, Sector 12',
      city: dealerData.city || 'Mumbai',
      state: dealerData.state || 'Maharashtra',
      pincode: dealerData.pincode || '400001',
      workingHours: '10:00 AM - 8:30 PM (All Days)',
      rating: 5.0,
      reviewsCount: 1,
      verified: true, // Simulation: verified
      image: dealerData.image || 'https://images.unsplash.com/photo-1562141961-b5d1855d7f1d?auto=format&fit=crop&w=800&q=80',
      logo: 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=400&q=80',
      description: dealerData.description || 'Verified multi-brand showroom offering certified pre-owned vehicles with hassle-free documentation.'
    };

    this.state.dealers.unshift(newDealer);
    this.state.currentDealer = newDealer;
    this.state.role = 'dealer';
    this.save();
    return newDealer;
  }

  loginDealer(dealerId, password) {
    // If dealer exists, log them in; otherwise match default or mock success
    const found = this.state.dealers.find((d) => d.id.toLowerCase() === dealerId.trim().toLowerCase());
    if (found) {
      this.state.currentDealer = found;
    } else {
      // Create fallback session with this ID
      this.state.currentDealer = {
        ...INITIAL_DEALERS[0],
        id: dealerId.trim().toUpperCase()
      };
    }
    this.state.role = 'dealer';
    this.state.activeScreen = 'dealer_dashboard';
    this.save();
    return true;
  }

  updateDealerProfile(updates) {
    if (!this.state.currentDealer) return;
    this.state.currentDealer = { ...this.state.currentDealer, ...updates };
    const idx = this.state.dealers.findIndex((d) => d.id === this.state.currentDealer.id);
    if (idx !== -1) {
      this.state.dealers[idx] = { ...this.state.dealers[idx], ...updates };
    }
    this.save();
  }

  subscribeDealer() {
    this.state.dealerSubscription = {
      ...this.state.dealerSubscription,
      status: 'Active (Paid Plan)',
      plan: 'CarZoo Pro ₹100/mo',
      isSubscribed: true,
      nextBillingDate: '2026-11-03',
      paymentHistory: [
        {
          id: `TXN-${Date.now().toString().slice(-6)}`,
          date: new Date().toISOString().split('T')[0],
          amount: 100,
          status: 'Successful',
          paymentMethod: 'UPI / NetBanking'
        },
        ...(this.state.dealerSubscription.paymentHistory || [])
      ]
    };
    this.addNotification({
      forRole: 'dealer',
      title: 'Subscription Activated! 🎉',
      message: '₹100 monthly subscription active. Thank you for choosing CarZoo Pro.',
      type: 'subscription'
    });
    this.save();
  }

  // Vehicle Operations
  addVehicle(vehicleData) {
    const newId = `veh-${Date.now().toString().slice(-4)}`;
    const dealer = this.state.currentDealer || INITIAL_DEALERS[0];

    const newVehicle = {
      id: newId,
      dealerId: dealer.id,
      dealerName: dealer.showroomName,
      dealerLocation: dealer.city,
      verifiedDealer: dealer.verified ?? true,
      type: vehicleData.type || 'Car',
      brand: vehicleData.brand,
      model: vehicleData.model,
      variant: vehicleData.variant || 'Standard',
      year: parseInt(vehicleData.year) || 2022,
      regYear: parseInt(vehicleData.regYear) || parseInt(vehicleData.year) || 2022,
      fuel: vehicleData.fuel || 'Petrol',
      transmission: vehicleData.transmission || 'Manual',
      kmDriven: parseInt(vehicleData.kmDriven) || 25000,
      owners: parseInt(vehicleData.owners) || 1,
      color: vehicleData.color || 'White',
      engineCC: vehicleData.engineCC || (vehicleData.type === 'Car' ? '1498 cc' : '350 cc'),
      regNumber: vehicleData.regNumber || 'DL 01 XX 0000',
      price: parseInt(vehicleData.price) || 500000,
      isNegotiable: !!vehicleData.isNegotiable,
      city: vehicleData.city || dealer.city,
      state: vehicleData.state || dealer.state,
      status: 'Available',
      featured: false,
      description: vehicleData.description || 'Excellent condition vehicle, complete service history available.',
      images: vehicleData.images?.length
        ? vehicleData.images
        : [
            vehicleData.type === 'Car'
              ? 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=800&q=80'
              : 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=800&q=80'
          ],
      documents: {
        rc: !!vehicleData.hasRC,
        insurance: vehicleData.insuranceDetails || 'Valid Insurance',
        puc: 'Valid PUC'
      },
      createdAt: new Date().toISOString().split('T')[0]
    };

    this.state.vehicles.unshift(newVehicle);
    this.addNotification({
      forRole: 'dealer',
      title: 'Vehicle Listed Successfully 🚗',
      message: `${newVehicle.brand} ${newVehicle.model} (${newVehicle.year}) has been listed for ₹${newVehicle.price.toLocaleString('en-IN')}.`,
      type: 'vehicle'
    });
    this.save();
    return newVehicle;
  }

  updateVehicle(vehicleId, updates) {
    const idx = this.state.vehicles.findIndex((v) => v.id === vehicleId);
    if (idx !== -1) {
      this.state.vehicles[idx] = { ...this.state.vehicles[idx], ...updates };
      this.save();
    }
  }

  markVehicleSold(vehicleId) {
    const v = this.state.vehicles.find((veh) => veh.id === vehicleId);
    if (v) {
      v.status = 'Sold';
      this.addNotification({
        forRole: 'dealer',
        title: 'Vehicle Marked as SOLD 🔴',
        message: `${v.brand} ${v.model} marked as SOLD. It has been removed from buyers' available search.`,
        type: 'vehicle'
      });
      this.save();
    }
  }

  deleteVehicle(vehicleId) {
    this.state.vehicles = this.state.vehicles.filter((v) => v.id !== vehicleId);
    this.state.wishlist = this.state.wishlist.filter((id) => id !== vehicleId);
    this.state.compareList = this.state.compareList.filter((id) => id !== vehicleId);
    this.save();
  }

  // Enquiry Operations (Bidirectional: Buyer sends -> Dealer receives)
  addEnquiry(data) {
    const newEnquiry = {
      id: `enq-${Date.now().toString().slice(-4)}`,
      vehicleId: data.vehicleId,
      vehicleTitle: data.vehicleTitle,
      dealerId: data.dealerId,
      buyerName: data.buyerName || this.state.currentBuyer?.name || 'Interested Buyer',
      buyerPhone: data.buyerPhone || this.state.currentBuyer?.phone || '+91 99999 88888',
      buyerEmail: data.buyerEmail || this.state.currentBuyer?.email || 'buyer@example.com',
      message: data.message || 'I am interested in this vehicle. Please contact me with more details.',
      date: new Date().toISOString().split('T')[0],
      status: 'New'
    };

    this.state.enquiries.unshift(newEnquiry);
    // Notification for dealer
    this.addNotification({
      forRole: 'dealer',
      dealerId: newEnquiry.dealerId,
      title: 'New Vehicle Enquiry',
      message: `${newEnquiry.buyerName} enquired about ${newEnquiry.vehicleTitle}.`,
      type: 'enquiry'
    });
    // Notification for buyer
    this.addNotification({
      forRole: 'buyer',
      title: 'Enquiry Sent to Dealer',
      message: `Your enquiry for ${newEnquiry.vehicleTitle} was delivered to the showroom.`,
      type: 'enquiry'
    });
    this.save();
    return newEnquiry;
  }

  updateEnquiryStatus(enquiryId, status) {
    const enq = this.state.enquiries.find((e) => e.id === enquiryId);
    if (enq) {
      enq.status = status;
      this.save();
    }
  }

  // Test Drive Operations (Bidirectional)
  addTestDrive(data) {
    const newTD = {
      id: `td-${Date.now().toString().slice(-4)}`,
      vehicleId: data.vehicleId,
      vehicleTitle: data.vehicleTitle,
      dealerId: data.dealerId,
      buyerName: data.buyerName || this.state.currentBuyer?.name || 'Customer',
      buyerPhone: data.buyerPhone || this.state.currentBuyer?.phone || '+91 98765 43210',
      requestedDate: data.requestedDate || new Date().toISOString().split('T')[0],
      requestedTime: data.requestedTime || '11:00 AM',
      note: data.note || '',
      status: 'Pending'
    };

    this.state.testDrives.unshift(newTD);
    this.addNotification({
      forRole: 'dealer',
      dealerId: newTD.dealerId,
      title: 'New Test Drive Request 📅',
      message: `${newTD.buyerName} requested a test drive for ${newTD.vehicleTitle} on ${newTD.requestedDate} at ${newTD.requestedTime}.`,
      type: 'test_drive'
    });
    this.addNotification({
      forRole: 'buyer',
      title: 'Test Drive Request Submitted 📅',
      message: `Your request for ${newTD.vehicleTitle} has been sent. The dealer will confirm soon.`,
      type: 'test_drive'
    });
    this.save();
    return newTD;
  }

  updateTestDriveStatus(testDriveId, status) {
    const td = this.state.testDrives.find((t) => t.id === testDriveId);
    if (td) {
      td.status = status;
      // Also notify buyer
      this.addNotification({
        forRole: 'buyer',
        title: `Test Drive ${status}!`,
        message: `Your test drive request for ${td.vehicleTitle} has been marked as ${status}.`,
        type: 'test_drive'
      });
      this.save();
    }
  }

  // Wishlist Operations
  toggleWishlist(vehicleId) {
    if (this.state.wishlist.includes(vehicleId)) {
      this.state.wishlist = this.state.wishlist.filter((id) => id !== vehicleId);
    } else {
      this.state.wishlist.push(vehicleId);
    }
    this.save();
  }

  isInWishlist(vehicleId) {
    return this.state.wishlist.includes(vehicleId);
  }

  // Comparison Operations (Max 3 vehicles)
  toggleCompare(vehicleId) {
    if (this.state.compareList.includes(vehicleId)) {
      this.state.compareList = this.state.compareList.filter((id) => id !== vehicleId);
    } else {
      if (this.state.compareList.length >= 3) {
        return { success: false, message: 'You can compare maximum 3 vehicles at a time.' };
      }
      this.state.compareList.push(vehicleId);
    }
    this.save();
    return { success: true };
  }

  isInCompare(vehicleId) {
    return this.state.compareList.includes(vehicleId);
  }

  removeFromCompare(vehicleId) {
    this.state.compareList = this.state.compareList.filter((id) => id !== vehicleId);
    this.save();
  }

  clearCompare() {
    this.state.compareList = [];
    this.save();
  }

  // Buyer Operations
  registerBuyer(buyerData) {
    this.state.currentBuyer = {
      name: buyerData.name || 'New Buyer',
      phone: buyerData.phone || '+91 98000 12345',
      email: buyerData.email || 'buyer@carzoo.in',
      city: buyerData.city || 'Mumbai',
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80'
    };
    this.state.role = 'buyer';
    this.state.activeScreen = 'buyer_home';
    this.save();
  }

  loginBuyer(identifier, password) {
    this.state.role = 'buyer';
    this.state.activeScreen = 'buyer_home';
    this.save();
  }

  // Notifications
  addNotification(notif) {
    this.state.notifications.unshift({
      id: `notif-${Date.now().toString().slice(-5)}`,
      time: 'Just now',
      unread: true,
      ...notif
    });
    if (this.state.notifications.length > 30) {
      this.state.notifications.pop();
    }
  }

  markAllNotificationsRead(forRole) {
    this.state.notifications.forEach((n) => {
      if (!forRole || n.forRole === forRole) {
        n.unread = false;
      }
    });
    this.save();
  }

  resetToDefaults() {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem('autohub_v1_store');
    this.init();
    this.notify();
  }
}

export const store = new Store();
