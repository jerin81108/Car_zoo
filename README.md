# AutoHub — Used Car & Bike Marketplace (Android App)

**AutoHub** is a native-ready **Android mobile application** built for connecting second-hand car and bike showrooms with buyers on a unified platform.

---

## 🤖 Android Features & Native Integration

### 1. Native Android Project Structure
- Built with **Capacitor 6+** and **Android Studio Native Gradle structure** (`android/`).
- Package ID: `com.autohub.marketplace`
- Android Manifest: [AndroidManifest.xml](file:///e:/Spical_Cars/android/app/src/main/AndroidManifest.xml)
- Native Activity: [MainActivity.java](file:///e:/Spical_Cars/android/app/src/main/java/com/autohub/marketplace/MainActivity.java)
- Android Web App Manifest: [manifest.json](file:///e:/Spical_Cars/public/manifest.json)
- Android Launcher Icon: [icon.svg](file:///e:/Spical_Cars/public/icon.svg)

### 2. Android System Experience & Navigation
- **Android 14/15 Status Bar**:
  - Left-aligned Android digital clock
  - Center punch-hole camera lens (modern Google Pixel / Galaxy S24 style)
  - 5G cellular network indicator, Wi-Fi icon, and battery percentage (`96%`).
- **Android 3-Button System Navigation Bar (Bottom of Device)**:
  - ◀ **Back Button**: Connected to history router (`store.goBack()`), behaves exactly like the native Android back button.
  - ● **Home Button**: Returns to the active role's home view.
  - ■ **Recents / Overview Button**: Launches the Android multi-tasking task overview switcher.

---

## 🌟 Marketplace Functional Modules

### Dealer Flow
- **Dealer Authentication & Demo Autofill**: Sign in with Dealer ID (e.g. `DLR-000123`).
- **3-Step Showroom Registration & Verification**:
  - Step 1: Owner Name, Mobile, Email, Password
  - Step 2: Showroom Name, Address, City, State, Pincode
  - Step 3: Upload GST/Trade license, Identity proof, Showroom photos
  - Simulated verification & generation of unique Dealer ID (`DLR-XXXXXX`).
- **Dealer Dashboard**: 4 Stat Cards, 8 Showroom Tools, Bottom Navigation.
- **Add Vehicle (Car & Bike)**: Technical specs, price & negotiable toggle, multi-image uploader with photo presets, and document verification (RC, Insurance, PUC).
- **Inventory Management**: All / Available / Sold tabs with **🔴 Mark as Sold** action that immediately removes the vehicle from buyers' active search results.
- **Enquiries & Test Drives**: Lead management with customer contact workflow, appointment approvals, and status tracking.
- **Showroom Profile**: Verified badge, contact info, working hours, and description.
- **Dealer Subscription**: 3-Month Free Trial, ₹100/month post-trial, and mock payment gateway simulation.

### Buyer Flow
- **Marketplace Home**: Cars & Bikes category quick filters, featured vehicle carousel, popular brand chips, and nearby showroom cards.
- **Vehicle Search & Filter Drawer**: Search by brand, model, variant, city. Real-time filters for Price, Mfg Year, Fuel, Transmission, KM Driven, and City.
- **Vehicle Details Page**: High-resolution image gallery, specs table, verified documents, verified showroom card with call CTA, **❤️ Wishlist**, **📞 Contact Dealer modal**, and **📅 Book Test Drive modal**.
- **My Wishlist & Vehicle Comparison**: Compare up to 3 vehicles side-by-side with clear specifications matrix.
- **Buyer Profile**: User bio, My Wishlist, My Test Drives, My Enquiries, and logout.
- **Notifications**: Role-based alert center with unread badges.

---

## 🚀 Running the App

### Option A: Web / Android Simulator View (Fastest)
1. Run the dev server:
   ```bash
   npm run dev
   ```
2. Open **`http://localhost:5173/`** in your browser to view the interactive Android phone shell with functional Android navigation and simulator controls.

### Option B: Open in Android Studio & Run on Phone / Emulator
1. Build and sync assets:
   ```bash
   npm run android:sync
   ```
2. Open the project in Android Studio:
   ```bash
   npm run android:open
   ```
3. Connect an Android phone via USB (or start an Android Virtual Device / Emulator) and click **Run 'app'** in Android Studio to build and install the APK!
