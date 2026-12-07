/**
 * CarZoo Bilingual Localization Engine (English <-> Tamil / தமிழ்)
 * Allows instant real-time switching between English and Tamil across all screens,
 * dynamic modals, filters, Buyer Login/Sign Up, Marketplace, and Showroom Console.
 */
(function () {
  const STORAGE_KEY = 'carzoo_lang';

  const EXACT_TA = {
    // Welcome / Role Selection
    'Certified Automotive Network': 'சான்றளிக்கப்பட்ட வாகன நெட்வொர்க்',
    'Select Your Experience': 'உங்கள் அனுபவத்தைத் தேர்ந்தெடுக்கவும்',
    'Choose your role to get started with verified pre-owned cars or showroom management.': 'சரிபார்க்கப்பட்ட பழைய கார்கள் அல்லது ஷோரூம் நிர்வாகத்தைத் தொடங்க உங்கள் பங்கைத் தேர்ந்தெடுக்கவும்.',
    'Browse & Buy': 'பார்வை & வாங்குதல்',
    'I am a Buyer': 'நான் ஒரு வாங்குபவர்',
    'Browse verified pre-owned vehicles from certified showrooms with direct showroom phone calls.': 'நேரடி ஷோரூம் அழைப்புகளுடன் சான்றளிக்கப்பட்ட பழைய கார்களைப் பார்வையிடுங்கள்.',
    '200+ Point Certified Mechanical Inspection': '200+ புள்ளி இயந்திர தரப் பரிசோதனை',
    'Direct Showroom Phone Calls — Zero Middlemen': 'நேரடி ஷோரூம் அழைப்புகள் — தரகர்கள் இல்லை',
    '1-Year Warranty & Clean RTO Ownership Transfer': '1-ஆண்டு வாரண்டி & சுத்தமான RTO உரிமை மாற்றம்',
    'Continue as Buyer': 'வாங்குபவராக தொடரவும்',
    'Showroom Console': 'ஷோரூம் கன்சோல்',
    'I am a Seller / Dealer': 'நான் ஒரு விற்பனையாளர் / டீலர்',
    'Showroom partner portal to manage inventory, publish pre-owned vehicles, and respond to buyer leads.': 'கார் இருப்பை நிர்வகிக்க, பழைய கார்களை வெளியிட மற்றும் வாங்குபவர் விசாரணைகளுக்கு பதிலளிக்க ஷோரூம் தளம்.',
    'Showroom Inventory Management & Listing': 'ஷோரூம் கார் இருப்பு & பட்டியல் நிர்வாகம்',
    'Real-time Buyer Enquiries & Lead Tracking': 'உடனடி வாங்குபவர் விசாரணைகள் & கண்காணிப்பு',
    'Verified Dealership Profile & Analytics': 'சரிபார்க்கப்பட்ட டீலர் சுயவிவரம் & பகுப்பாய்வு',
    'Login as Seller / Dealer': 'விற்பனையாளர் / டீலராக உள்நுழையவும்',
    'You can switch between Buyer and Seller anytime inside the app.': 'ஆப்பிற்குள் எப்போது வேண்டுமானாலும் வாங்குபவர் மற்றும் விற்பனையாளர் இடையே மாறலாம்.',
    '200+ Point Inspection': '200+ புள்ளி பரிசோதனை',
    'Verified Showrooms': 'சரிபார்க்கப்பட்ட ஷோரூம்கள்',
    'Zero Brokerage': 'தரகு கட்டணம் இல்லை',

    // Header / Auth
    'Logout': 'வெளியேறு',
    'Sign Out': 'வெளியேறு',
    'Edit Info': 'திருத்து',
    'BUYER ACCESS': 'வாங்குபவர் அணுகல்',
    'Buyer Login': 'வாங்குபவர் உள்நுழைவு',
    'Buyer Sign Up': 'வாங்குபவர் பதிவு',
    'Welcome back! Log in with your saved phone number or email to continue.': 'மீண்டும் வருக! தொடர உங்கள் பதிவு செய்த தொலைபேசி எண் அல்லது மின்னஞ்சலுடன் உள்நுழையவும்.',
    'Create your buyer account once — your details will be saved for faster logins.': 'உங்கள் கணக்கை ஒருமுறை உருவாக்கவும் — விரைவான உள்நுழைவுக்காக உங்கள் விவரங்கள் சேமிக்கப்படும்.',
    'Login': 'உள்நுழைவு',
    'Sign Up': 'பதிவு செய்க',
    'Phone Number or Email *': 'தொலைபேசி எண் அல்லது மின்னஞ்சல் *',
    'Password *': 'கடவுச்சொல் *',
    'Login to Marketplace': 'மார்க்கெட்டில் உள்நுழையவும்',
    'Logging in...': 'உள்நுழைகிறது...',
    'New to CarZoo?': 'CarZoo-வில் புதியவரா?',
    'Create an account': 'புதிய கணக்கை உருவாக்கவும்',
    'Full Name *': 'முழு பெயர் *',
    'Phone Number *': 'தொலைபேசி எண் *',
    'Email Address *': 'மின்னஞ்சல் முகவரி *',
    'Create Password *': 'கடவுச்சொல் உருவாக்கவும் *',
    'Create Account & Continue': 'கணக்கை உருவாக்கி தொடரவும்',
    'Creating account...': 'கணக்கு உருவாக்கப்படுகிறது...',
    'Forgot Password?': 'கடவுச்சொல் மறந்ததா?',
    'Reset Password': 'கடவுச்சொல்லை மாற்று',
    'Enter your registered phone number or email to set a new password.': 'புதிய கடவுச்சொல்லை அமைக்க உங்கள் பதிவு செய்த தொலைபேசி எண் அல்லது மின்னஞ்சலை உள்ளிடவும்.',
    'Registered Phone Number or Email *': 'பதிவு செய்த தொலைபேசி எண் அல்லது மின்னஞ்சல் *',
    'New Password *': 'புதிய கடவுச்சொல் *',
    'Reset Password & Login': 'கடவுச்சொல்லை மாற்றி உள்நுழையவும்',
    'Updating password...': 'புதுப்பிக்கப்படுகிறது...',
    'Remembered your password?': 'கடவுச்சொல் நினைவிருக்கிறதா?',
    'Back to Login': 'உள்நுழைவுக்குத் திரும்பு',
    'Please enter your registered 10-digit Phone Number or Email.': 'உங்கள் பதிவு செய்த 10 இலக்க தொலைபேசி எண் அல்லது மின்னஞ்சலை உள்ளிடவும்.',
    'New password must be at least 4 characters long.': 'புதிய கடவுச்சொல் குறைந்தது 4 எழுத்துகள் இருக்க வேண்டும்.',
    'No registered buyer account found for that phone number or email.': 'இந்த தொலைபேசி எண் அல்லது மின்னஞ்சலுக்கான வாங்குபவர் கணக்கு இல்லை.',
    'Account already exists! Please log in or tap Forgot Password.': 'கணக்கு ஏற்கனவே உள்ளது! உள்நுழையவும் அல்லது கடவுச்சொல் மறந்ததைத் தட்டவும்.',
    'Please enter your Showroom Partner ID and Password.': 'உங்கள் ஷோரூம் பார்ட்னர் ID மற்றும் கடவுச்சொல்லை உள்ளிடவும்.',
    'Already have an account?': 'ஏற்கனவே கணக்கு உள்ளதா?',
    'Login here': 'இங்கே உள்நுழையவும்',

    // Auth validation / feedback messages
    'Please enter your registered Phone Number or Email.': 'உங்கள் பதிவு செய்த தொலைபேசி எண் அல்லது மின்னஞ்சலை உள்ளிடவும்.',
    'Please enter a valid 10-digit Phone Number or Email address.': 'சரியான 10 இலக்க தொலைபேசி எண் அல்லது மின்னஞ்சலை உள்ளிடவும்.',
    'Please enter your password (at least 4 characters).': 'உங்கள் கடவுச்சொல்லை (குறைந்தது 4 எழுத்துகள்) உள்ளிடவும்.',
    'Please enter your Phone Number or Email and Password.': 'உங்கள் தொலைபேசி எண் அல்லது மின்னஞ்சல் மற்றும் கடவுச்சொல்லை உள்ளிடவும்.',
    'No buyer account found for those details. Please sign up once to save your info.': 'இந்த விவரங்களுக்கு கணக்கு இல்லை. உங்கள் விவரங்களை சேமிக்க ஒருமுறை பதிவு செய்யவும்.',
    'Invalid ID or password': 'தவறான ID அல்லது கடவுச்சொல்',
    "If this is valid, you'll receive an email": 'இது சரியானதாக இருந்தால், உங்களுக்கு மின்னஞ்சல் வரும்',
    'Incorrect phone/email or password. Please try again.': 'தவறான ID அல்லது கடவுச்சொல்',
    'Incorrect password for this account.': 'தவறான ID அல்லது கடவுச்சொல்',
    'Incorrect password. Please try again.': 'தவறான ID அல்லது கடவுச்சொல்',
    'No saved account found offline. Please sign up first.': 'சேமிக்கப்பட்ட கணக்கு இல்லை. முதலில் பதிவு செய்யவும்.',
    'Please enter your Full Name.': 'உங்கள் முழு பெயரை உள்ளிடவும்.',
    'Please enter a valid 10-digit Phone Number.': 'சரியான 10 இலக்க தொலைபேசி எண்ணை உள்ளிடவும்.',
    'Please enter a valid Email Address.': 'சரியான மின்னஞ்சல் முகவரியை உள்ளிடவும்.',
    'Please create a password with at least 4 characters.': 'குறைந்தது 4 எழுத்துகள் கொண்ட கடவுச்சொல்லை உருவாக்கவும்.',
    'Account already exists! Please log in with your password.': 'இது சரியானதாக இருந்தால், உங்களுக்கு மின்னஞ்சல் வரும்',
    'Account already exists locally! Please log in with your password.': 'இது சரியானதாக இருந்தால், உங்களுக்கு மின்னஞ்சல் வரும்',
    'Could not create account. Please check your details.': 'கணக்கை உருவாக்க முடியவில்லை. உங்கள் விவரங்களைச் சரிபார்க்கவும்.',

    // Buyer Tabs & Dock
    'Explore Cars': 'கார்களைப் பார்',
    'Search Cars': 'கார் தேடல்',
    'Inspection Team': 'ஆய்வுக் குழு',
    'Wishlist': 'விருப்பப்பட்டியல்',
    'Explore': 'முகப்பு',
    'Search': 'தேடு',
    'Inspection': 'ஆய்வு',

    // Quick Chips & Filters
    'All Cars': 'அனைத்து கார்கள்',
    'SUVs & 4x4': 'SUV & 4x4',
    'Luxury Sedans': 'லக்ஸரி செடான்',
    'Electric (EV)': 'மின்சாரம் (EV)',
    'Luxury (₹25L+)': 'லக்ஸரி (₹25L+)',
    'Under ₹10L': '₹10L-க்கு கீழ்',
    '₹10L – ₹25L': '₹10L – ₹25L',
    'Automatic': 'ஆட்டோமேட்டிக்',
    'Petrol': 'பெட்ரோல்',
    'Diesel': 'டீசல்',
    'Manual': 'மேனுவல்',
    'Hybrid': 'ஹைப்ரிட்',
    'CNG': 'CNG',
    'Electric': 'மின்சாரம்',
    'Filters': 'வடிகட்டிகள்',
    'Clear All': 'அனைத்தையும் அழி',
    'Apply Filters': 'வடிகட்டிகளைப் பயன்படுத்து',
    'Budget': 'பட்ஜெட்',
    'Minimum': 'குறைந்தபட்சம்',
    'Maximum': 'அதிகபட்சம்',
    'Under 10L': '10L-க்கு கீழ்',
    'All': 'அனைத்தும்',
    'Make & Model': 'நிறுவனம் & மாடல்',
    'Car Category': 'கார் வகை',
    'Model Year': 'தயாரிப்பு ஆண்டு',
    '2024 & Newer': '2024 & புதியது',
    '2020 & Older': '2020 & பழையது',
    'Return Assurance': 'திரும்பப் பெறும் உத்தரவாதம்',
    '7-Day Money Back Guarantee': '7-நாள் பணம் திரும்ப உத்தரவாதம்',
    '1-Year Pan-India Warranty': '1-ஆண்டு இந்தியா முழுவதும் வாரண்டி',
    '200-Pt Certified Quality': '200-புள்ளி சான்றளிக்கப்பட்ட தரம்',
    'Kms Driven': 'ஓடிய கி.மீ',
    'Under 10,000 km': '10,000 கி.மீ-க்கு கீழ்',
    '10,000 – 30,000 km': '10,000 – 30,000 கி.மீ',
    '30,000 – 60,000 km': '30,000 – 60,000 கி.மீ',
    '60,000+ km': '60,000+ கி.மீ',
    'Fuel': 'எரிபொருள்',
    'Body Type': 'உடல் வடிவம்',
    'Transmission': 'கியர் வகை',
    'Automatic (DCT / AT / CVT)': 'ஆட்டோமேட்டிக் (DCT / AT / CVT)',
    'Color': 'நிறம்',
    'White': 'வெள்ளை',
    'Black': 'கருப்பு',
    'Blue': 'நீலம்',
    'Grey / Silver': 'சாம்பல் / வெள்ளி',
    'Red': 'சிவப்பு',
    'Features': 'அம்சங்கள்',
    'Panoramic Sunroof': 'பனோரமிக் சன்ரூஃப்',
    'Ventilated Seats': 'காற்றோட்ட இருக்கைகள்',
    'Level-2 ADAS Tech': 'லெவல்-2 ADAS தொழில்நுட்பம்',
    '360-Degree Camera': '360-டிகிரி கேமரா',
    'Leather Upholstery': 'லெதர் இருக்கைகள்',
    'Cruise Control': 'குரூஸ் கண்ட்ரோல்',
    'Seats': 'இருக்கைகள்',
    '4 Seater': '4 இருக்கைகள்',
    '5 Seater': '5 இருக்கைகள்',
    '7 Seater': '7 இருக்கைகள்',
    '8 Seater': '8 இருக்கைகள்',
    'Owners': 'உரிமையாளர்கள்',
    '1st Owner': 'முதல் உரிமையாளர்',
    '2nd Owner': '2வது உரிமையாளர்',
    '3rd Owner or more': '3வது உரிமையாளர் அல்லது மேல்',
    'RTO': 'RTO',
    'Safety': 'பாதுகாப்பு',
    '5-Star Safety Rated': '5-ஸ்டார் பாதுகாப்பு தரம்',
    '6+ Airbags': '6+ ஏர்பேக்குகள்',
    'ADAS Advanced Safety': 'ADAS மேம்பட்ட பாதுகாப்பு',
    'Electronic Stability Program (ESP)': 'எலக்ட்ரானிக் ஸ்டெபிலிட்டி (ESP)',
    'Discount': 'தள்ளுபடி',
    'Great Value Verified': 'சிறந்த மதிப்பு சரிபார்க்கப்பட்டது',
    'Recently Price-Dropped': 'சமீபத்தில் விலை குறைக்கப்பட்டது',
    'Zero Downpayment Available': 'ஜீரோ டவுன்பேமெண்ட் வசதி',

    // Sort & Inventory Header
    'Certified Cars Available': 'சான்றளிக்கப்பட்ட கார்கள் உள்ளன',
    'Sort:': 'வரிசை:',
    'Featured First': 'முக்கியமானவை முதலில்',
    'Price: Low to High': 'விலை: குறைவிலிருந்து அதிகம்',
    'Price: High to Low': 'விலை: அதிகத்திலிருந்து குறைவு',
    'KM: Lowest First': 'கி.மீ: குறைந்தது முதலில்',
    'Model Year: Newest': 'ஆண்டு: புதியது முதலில்',

    // Car Card & Detail Modal
    'Call Showroom': 'ஷோரூமை அழைக்க',
    'View Full Details': 'முழு விவரம் பார்க்க',
    'Verified': 'சரிபார்க்கப்பட்டது',
    '1-Yr Warranty': '1-ஆண்டு வாரண்டி',
    'SOLD': 'விற்கப்பட்டது',
    'No Vehicles Found Matching Your Criteria': 'உங்கள் தேடலுக்கு ஏற்ப கார்கள் எதுவும் இல்லை',
    'Try adjusting your price range, clearing some filters, or selecting "All Cars".': 'விலை வரம்பை மாற்றவும் அல்லது வடிகட்டிகளை அழித்து மீண்டும் தேடவும்.',
    'Reset All Filters': 'அனைத்து வடிகட்டிகளையும் மீட்டமை',
    'Vehicle Specifications': 'வாகன விவரக்குறிப்புகள்',
    'KM Driven': 'ஓடிய கி.மீ',
    'Trans.': 'கியர்',
    'Owner': 'உரிமையாளர்',
    'Reg RTO': 'பதிவு RTO',
    'Engine': 'இன்ஜின்',
    'Location': 'இடம்',
    'Certified Showroom Partner': 'சான்றளிக்கப்பட்ட ஷோரூம் கூட்டாளர்',
    'Clean RC & Transfer': 'சுத்தமான RC & மாற்றம்',
    '1-Year Warranty': '1-ஆண்டு வாரண்டி',
    '7-Day Money Back': '7-நாள் பணம் திரும்ப',
    'Vehicle Overview': 'வாகன மேலோட்டம்',
    'Key Features': 'முக்கிய அம்சங்கள்',
    'Send Direct Showroom Enquiry': 'ஷோரூமுக்கு நேரடி விசாரணை அனுப்பவும்',
    'Enquire': 'விசாரணை செய்',
    'Write your enquiry message (optional)': 'உங்கள் விசாரணை செய்தியை உள்ளிடவும் (விருப்பம்)',
    'Send Enquiry to Dealer': 'டீலருக்கு விசாரணையை அனுப்பு',
    'Sending Enquiry...': 'விசாரணை அனுப்பப்படுகிறது...',
    'Enquiry sent directly to the showroom!': 'உங்கள் விசாரணை ஷோரூமுக்கு அனுப்பப்பட்டது!',
    'Please enter your valid Name and 10-digit Mobile Number.': 'சரியான பெயர் மற்றும் 10 இலக்க மொபைல் எண்ணை உள்ளிடவும்.',
    'Submit Enquiry': 'விசாரணையை அனுப்பு',

    // Search Tab
    'All Cars & Brands': 'அனைத்து கார்கள் & பிராண்டுகள்',
    'Fuel / City (All)': 'எரிபொருள் / நகரம் (அனைத்தும்)',
    'Fuel & Transmission': 'எரிபொருள் & கியர் வகை',
    'Showroom City': 'ஷோரூம் நகரம்',
    'Brands': 'பிராண்டுகள்',
    'Models': 'மாடல்கள்',
    'Search by car name or select a dropdown filter': 'கார் பெயரைத் தேடுங்கள் அல்லது கீழே உள்ள வடிகட்டியைத் தேர்ந்தெடுக்கவும்',
    'Type a car name or select a filter above': 'கார் பெயரைத் தட்டச்சு செய்யவும் அல்லது மேலே உள்ள வடிகட்டியைத் தேர்ந்தெடுக்கவும்',
    'Search Certified Cars': 'சான்றளிக்கப்பட்ட கார்களைத் தேடுங்கள்',
    'Start typing above or choose a Car Brand / Fuel / City from the dropdown filter.': 'மேலே தட்டச்சு செய்யத் தொடங்குங்கள் அல்லது கார் பிராண்ட் / எரிபொருள் / நகரத்தைத் தேர்ந்தெடுக்கவும்.',
    'No matching cars found': 'பொருந்தும் கார்கள் எதுவும் கிடைக்கவில்லை',
    'Try another keyword or reset the dropdown filters.': 'வேறு வார்த்தையை முயற்சிக்கவும் அல்லது வடிகட்டிகளை மீட்டமைக்கவும்.',
    'Clear Search': 'தேடலை அழி',

    // Showrooms & Why Us Sections
    'Certified Showroom Partners': 'சான்றளிக்கப்பட்ட ஷோரூம் கூட்டாளர்கள்',
    'Contact pre-audited dealerships directly across Bengaluru, Mumbai, Delhi NCR, Chennai & Hyderabad.': 'பெங்களூரு, மும்பை, டெல்லி NCR, சென்னை மற்றும் ஹைதராபாத் முழுவதும் சரிபார்க்கப்பட்ட ஷோரூம்களை நேரடியாகத் தொடர்பு கொள்ளுங்கள்.',
    'Why Choose CarZoo': 'ஏன் CarZoo-வைத் தேர்ந்தெடுக்க வேண்டும்',
    'The trustworthy mediator between verified showrooms and buyers.': 'சரிபார்க்கப்பட்ட ஷோரூம்கள் மற்றும் வாங்குபவர்களுக்கு இடையிலான நம்பகமான பாலம்.',
    '200-Point Inspection': '200-புள்ளி ஆய்வு',
    'Every vehicle undergoes rigorous mechanical, electrical, chassis, and electronic diagnostic testing.': 'ஒவ்வொரு வாகனமும் கடுமையான இயந்திர, மின்சார மற்றும் சேசிஸ் சோதனைகளுக்கு உட்படுத்தப்படுகிறது.',
    'Clean RC & Title': 'சுத்தமான RC & உரிமை',
    '100% verified ownership records, zero hypothecation complications, and guaranteed RTO transfer.': '100% சரிபார்க்கப்பட்ட உரிமைப் பதிவுகள் மற்றும் உத்தரவாதமான RTO மாற்றம்.',
    'Complimentary comprehensive engine and transmission warranty with pan-India roadside assistance.': 'நாடு முழுவதும் சாலையோர உதவியுடன் கூடிய இன்ஜின் மற்றும் கியர்பாக்ஸ் வாரண்டி.',
    '7-Day Return Policy': '7-நாள் திரும்பப் பெறும் கொள்கை',
    'Complete peace of mind. If any vehicle does not match the certified inspection report, get a full refund.': 'முழு மன அமைதி. ஆய்வு அறிக்கையுடன் வாகனம் பொருந்தவில்லை என்றால் முழுப் பணமும் திரும்பப் பெறப்படும்.',

    // Inspection Team Tab & District Location
    'Your District:': 'உங்கள் மாவட்டம்:',
    'Select Your District': 'மாவட்டத்தைத் தேர்ந்தெடுக்கவும்',
    'Nearby Inspection Team': 'உங்கள் பகுதிக்கு அருகிலுள்ள ஆய்வுக் குழு',
    'Nearby You': 'உங்கள் அருகில்',
    'Other Inspection Locations': 'மற்ற ஆய்வு மையங்கள்',
    'All Regions': 'அனைத்து பகுதிகள்',
    'Chennai': 'சென்னை',
    'Chengalpattu': 'செங்கல்பட்டு',
    'Kanchipuram': 'காஞ்சிபுரம்',
    'Tiruvallur': 'திருவள்ளூர்',
    'Vellore': 'வேலூர்',
    'Cuddalore': 'கடலூர்',
    'Coimbatore': 'கோயம்புத்தூர்',
    'Tiruppur': 'திருப்பூர்',
    'Erode': 'ஈரோடு',
    'Salem': 'சேலம்',
    'Hosur (Krishnagiri)': 'ஓசூர் (கிருஷ்ணகிரி)',
    'Madurai': 'மதுரை',
    'Tiruchirappalli': 'திருச்சிராப்பள்ளி',
    'Thanjavur': 'தஞ்சாவூர்',
    'Dindigul': 'திண்டுக்கல்',
    'Tirunelveli': 'திருநெல்வேலி',
    'Thoothukudi': 'தூத்துக்குடி',
    'Kanyakumari': 'கன்னியாகுமரி',
    'Bengaluru': 'பெங்களூரு',
    'Mumbai': 'மும்பை',
    'New Delhi': 'புது தில்லி',
    'Hyderabad': 'ஹைதராபாத்',
    'CarZoo Certified Quality Lab': 'CarZoo சான்றளிக்கப்பட்ட தர ஆய்வகம்',
    '200-Point Vehicle Inspection Team': '200-புள்ளி வாகன ஆய்வுக் குழு',
    'Every car listed on CarZoo undergoes a rigorous physical, mechanical, and legal audit conducted by SAE-certified automotive engineers before going live.': 'CarZoo-வில் பட்டியலிடப்படும் ஒவ்வொரு காரும் சான்றளிக்கப்பட்ட பொறியாளர்களால் முழுமையான ஆய்வு செய்யப்பட்ட பின்னரே வெளியிடப்படுகிறது.',
    'Audit Checkpoints': 'ஆய்வு புள்ளிகள்',
    'Odometer Verified': 'ஓடோமீட்டர் சரிபார்க்கப்பட்டது',
    'Backed Warranty': 'உத்தரவாத வாரண்டி',
    '6-Stage Engineering Inspection Protocol': '6-நிலை பொறியியல் ஆய்வு முறை',
    'Engine & Gearbox': 'இன்ஜின் & கியர்பாக்ஸ்',
    'Chassis & Flood Check': 'சேசிஸ் & வெள்ளப் பாதிப்பு சோதனை',
    'Paint Micrometer': 'பெயிண்ட் மைக்ரோமீட்டர் சோதனை',
    'Road Test & Brakes': 'சாலை சோதனை & பிரேக்குகள்',
    'ADAS & Electronics': 'ADAS & எலக்ட்ரானிக்ஸ்',
    'RC & Legal Audit': 'RC & சட்டப்பூர்வ ஆய்வு',
    'Meet Our Certified Regional Inspection Leads': 'எங்கள் சான்றளிக்கப்பட்ட பிராந்திய ஆய்வுத் தலைவர்கள்',
    'Browse All 200-Pt Inspected Cars': 'அனைத்து 200-புள்ளி சோதனை கார்களையும் பார்க்க',

    // Dealer / Showroom Console
    'VERIFIED SHOWROOM NETWORK': 'சரிபார்க்கப்பட்ட ஷோரூம் நெட்வொர்க்',
    'Showroom Partner Login': 'ஷோரூம் கூட்டாளர் உள்நுழைவு',
    'Authorized console for pre-vetted second-hand car showrooms. Upload vehicle inventory, manage prices, and respond directly to buyer phone calls and leads.': 'அங்கீகரிக்கப்பட்ட பழைய கார் ஷோரூம்களுக்கான தளம். கார்களைப் பதிவேற்ற, விலைகளை நிர்வகிக்க மற்றும் வாங்குபவர் விசாரணைகளுக்கு பதிலளிக்க உதவுகிறது.',
    'Click to autofill verified demo showroom login:': 'டெமோ ஷோரூம் உள்நுழைவை தானாக நிரப்ப கிளிக் செய்க:',
    'Showroom Partner ID': 'ஷோரூம் கூட்டாளர் ID',
    'Password': 'கடவுச்சொல்',
    'Authorize & Enter Console': 'அனுமதித்து உள்ளே செல்லவும்',
    'Want to register your second-hand showroom?': 'உங்கள் பழைய கார் ஷோரூமை பதிவு செய்ய வேண்டுமா?',
    '+ Apply for Showroom Vetting & Credentials': '+ ஷோரூம் சரிபார்ப்புக்கு விண்ணப்பிக்கவும்',
    'Total Stock': 'மொத்தம்',
    'Available': 'உள்ளன',
    'Sold': 'விற்றவை',
    'Leads': 'விசாரணை',
    'Add Car': 'கார் சேர்',
    'Plan': 'சந்தா',
    'Profile': 'சுயவிவரம்',
    '1 Month Plan': '1 மாதத் திட்டம்',
    'Yearly Plan': 'ஆண்டுத் திட்டம்',
    '1 Month': '1 மாதம்',
    'Yearly': 'ஆண்டுக்கு',
    'Starter Showroom': 'ஸ்டார்ட்டர் ஷோரூம்',
    'CarZoo Pro Partner': 'CarZoo ப்ரோ பார்ட்னர்',
    'Enterprise Multi-Hub': 'என்டர்பிரைஸ் மல்டி-ஹப்',
    'Active': 'செயலில் உள்ளது',
    'Annual': 'ஆண்டுத் திட்டம்',
    'Monthly': 'மாதாந்திரம்',
    'Billing Cycle': 'கட்டண சுழற்சி',
    'Renewal Date': 'புதுப்பித்தல் தேதி',
    'Brokerage Fee': 'தரகு கட்டணம்',
    '0% Zero Commission': '0% தரகு கட்டணம் இல்லை',
    'Listing Quota': 'பட்டியல் வரம்பு',
    'Included Partner Benefits': 'கூட்டாளர் சலுகைகள்',
    'Verified Showroom Badge': 'சரிபார்க்கப்பட்ட ஷோரூம் பேட்ஜ்',
    'Direct Buyer Phone Leads': 'நேரடி வாங்குபவர் அழைப்புகள்',
    '200+ Point Inspection Priority': '200+ புள்ளி ஆய்வு முன்னுரிமை',
    'Unlimited Buyer Enquiries': 'வரம்பற்ற வாங்குபவர் விசாரணைகள்',
    'Choose / Upgrade Plan': 'திட்டத்தைத் தேர்ந்தெடு / மேம்படுத்து',
    'Current Plan': 'தற்போதைய திட்டம்',
    'Active Plan': 'செயலில் உள்ள திட்டம்',
    'Activate Plan': 'திட்டத்தை இயக்கு',
    'Manage availability status, pricing, and live marketplace visibility.': 'கிடைக்கும் நிலை, விலை மற்றும் மார்க்கெட் பார்வையை நிர்வகிக்கவும்.',
    'Mark Sold': 'விற்றது',
    'Mark Available': 'உள்ளது',
    'Delete': 'நீக்கு',
    'Edit Details': 'திருத்து',
    'Edit Vehicle Details': 'வாகன விவரங்களைத் திருத்து',
    'Update vehicle details, pricing, photos, or specifications for your live listing.': 'உங்கள் பட்டியலில் உள்ள வாகன விவரங்கள், விலை, புகைப்படங்கள் அல்லது அம்சங்களைப் புதுப்பிக்கவும்.',
    'Cancel Edit': 'ரத்து செய்',
    'Save Vehicle Changes': 'மாற்றங்களைச் சேமி',
    'Saving Changes...': 'சேமிக்கப்படுகிறது...',
    'Publish Vehicle to Live Marketplace': 'மார்க்கெட்டில் காரை வெளியிடு',
    'No Vehicles in Showroom Stock': 'ஷோரூம் இருப்பில் கார்கள் இல்லை',
    'Add Your First Vehicle': 'உங்கள் முதல் காரைச் சேர்க்கவும்',
    'Vehicle Listing Form': 'வாகனப் பட்டியல் படிவம்',
    'Add a Pre-Owned Vehicle to Showroom Stock': 'ஷோரூம் இருப்பில் பழைய காரைச் சேர்க்கவும்',
    '1. Vehicle Identification & Pricing': '1. வாகன அடையாளம் & விலை',
    'Car Brand *': 'கார் பிராண்ட் *',
    'Model Name *': 'மாடல் பெயர் *',
    'Variant / Trim *': 'வேரியண்ட் / டிரிம் *',
    'Manufacturing Year *': 'தயாரிப்பு ஆண்டு *',
    'Selling Price (₹ in Rupees) *': 'விற்பனை விலை (₹ ரூபாயில்) *',
    'Odometer (KM Driven) *': 'ஓடிய தூரம் (கி.மீ) *',
    'Fuel Type *': 'எரிபொருள் வகை *',
    'Transmission *': 'கியர் வகை *',
    'Ownership Count *': 'உரிமையாளர் எண்ணிக்கை *',
    'Exterior Color': 'வெளிப்புற நிறம்',
    'RTO Registration Number': 'RTO பதிவு எண்',
    'Call Buyer Now': 'வாங்குபவரை அழைக்க',
    'Respond to interested buyers immediately via direct phone call.': 'ஆர்வமுள்ள வாங்குபவர்களுக்கு நேரடி தொலைபேசி அழைப்பு மூலம் உடனடியாக பதிலளிக்கவும்.',
    'Edit Showroom Profile & Contact Details': 'ஷோரூம் சுயவிவரம் & தொடர்பு விவரங்களைத் திருத்தவும்',
    'Showroom Business Name *': 'ஷோரூம் வணிகப் பெயர் *',
    'City *': 'நகரம் *',
    'State *': 'மாநிலம் *',
    'Physical Dealership Address *': 'ஷோரூம் முகவரி *',
    'Dealer Onboarding': 'டீலர் பதிவு',
    'Verified Buyer': 'சரிபார்க்கப்பட்ட வாங்குபவர்',
    'Edit Profile': 'சுயவிவரத்தைத் திருத்து',
    'Save Profile': 'சுயவிவரத்தைச் சேமி',
    'Saving...': 'சேமிக்கப்படுகிறது...',
    'Cancel': 'ரத்து செய்',
    'Account ID': 'கணக்கு ஐடி',
    'Registered Phone': 'பதிவு செய்த தொலைபேசி',
    'Preferred District': 'விருப்ப மாவட்டம்',
    'All Districts': 'அனைத்து மாவட்டங்களும்',
    'Member Since': 'இணைந்த தேதி',
    'Account Status': 'கணக்கு நிலை',
    'Active': 'செயலில் உள்ளது',
    'Recently joined': 'சமீபத்தில் இணைந்தார்',
    'Saved Cars': 'சேமித்த கார்கள்',
    'Compare List': 'ஒப்பீட்டுப் பட்டியல்',
    'My Enquiries': 'என் விசாரணைகள்',
    'Recent Enquiries': 'சமீபத்திய விசாரணைகள்',
    'View Saved Cars': 'சேமித்த கார்களைப் பார்',
    'No enquiries sent yet.': 'இதுவரை விசாரணைகள் அனுப்பப்படவில்லை.',
    'Browse Cars': 'கார்களைப் பார்',
    'Profile updated successfully.': 'சுயவிவரம் வெற்றிகரமாக புதுப்பிக்கப்பட்டது.',
    'Full Name *': 'முழு பெயர் *',
    'Registered Phone *': 'பதிவு செய்த தொலைபேசி *',
    'Apply for Showroom Verification': 'ஷோரூம் சரிபார்ப்புக்கு விண்ணப்பிக்கவும்',
    'Submit for Verification': 'சரிபார்ப்புக்கு சமர்ப்பிக்கவும்',
    'Swipe back again to exit CarZoo': 'வெளியேற மீண்டும் பின்னால் தள்ளவும்'
  };

  const REGEX_TA = [
    [/^(\d+)\s+Certified Cars? Available$/i, '$1 சான்றளிக்கப்பட்ட கார்கள் உள்ளன'],
    [/^Showing all (\d+) certified cars?$/i, 'அனைத்து $1 சான்றளிக்கப்பட்ட கார்கள்'],
    [/^(\d+)\s+cars? found$/i, '$1 கார்கள் கண்டறியப்பட்டன'],
    [/^(\d+)\s+car found$/i, '$1 கார் கண்டறியப்பட்டது'],
    [/^(\d+)\/100 Inspected$/i, '$1/100 பரிசோதிக்கப்பட்டது'],
    [/^(\d+)\s+Photos?$/i, '$1 புகைப்படங்கள்'],
    [/^(\d+)\s+Owner$/i, '$1 உரிமையாளர்'],
    [/^Showroom Stock \((\d+)\)$/i, 'ஷோரூம் இருப்பு ($1)'],
    [/^Stock \((\d+)\)$/i, 'இருப்பு ($1)'],
    [/^Leads \((\d+)\)$/i, 'விசாரணை ($1)'],
    [/^Buyer Enquiries \((\d+)\)$/i, 'வாங்குபவர் விசாரணைகள் ($1)'],
    [/^Call (.+?) Inspection Desk$/i, '$1 ஆய்வு மையத்தை அழைக்க'],
    [/^Call Showroom \((.+?)\)$/i, 'ஷோரூமை அழைக்க ($1)'],
    [/^(\d+) Cars Audited$/i, '$1 கார்கள் ஆய்வு'],
    [/^([\d,]+)\+ Cars Audited$/i, '$1+ கார்கள் ஆய்வு']
  ];

  const PLACEHOLDER_TA = {
    'e.g. 98450 12345 or rahul@example.com': 'எ.கா. 98450 12345 அல்லது rahul@example.com',
    'Enter your password': 'உங்கள் கடவுச்சொல்லை உள்ளிடவும்',
    'e.g. Rahul Sharma': 'எ.கா. ராகுல் சர்மா',
    'e.g. 98450 12345': 'எ.கா. 98450 12345',
    'e.g. rahul@example.com': 'எ.கா. rahul@example.com',
    'Minimum 4 characters': 'குறைந்தது 4 எழுத்துகள்',
    'Search Creta, Thar, BMW, Diesel…': 'Creta, Thar, BMW, டீசல் தேடுங்கள்…',
    'Search make or model...': 'பிராண்ட் அல்லது மாடல் தேடுங்கள்...'
  };

  const SCOPE_STORAGE_KEYS = {
    welcome: 'carzoo_lang_welcome',
    buyer: 'carzoo_lang_buyer',
    dealer: 'carzoo_lang_dealer'
  };

  function detectActiveScope() {
    if (document.body) {
      if (document.body.classList.contains('buyer-page')) return 'buyer';
      if (document.body.classList.contains('dealer-page')) return 'dealer';
    }
    const vBuyer = document.getElementById('view-buyer');
    if (vBuyer && vBuyer.style.display !== 'none') return 'buyer';
    const vDealer = document.getElementById('view-dealer');
    if (vDealer && vDealer.style.display !== 'none') return 'dealer';
    return 'welcome';
  }

  function detectScopeFromEl(el) {
    if (el && el.closest) {
      if (el.closest('#view-buyer')) return 'buyer';
      if (el.closest('#view-dealer')) return 'dealer';
      if (el.closest('#view-welcome')) return 'welcome';
    }
    return detectActiveScope();
  }

  function getScopeLang(scope) {
    const key = SCOPE_STORAGE_KEYS[scope] || SCOPE_STORAGE_KEYS.welcome;
    try {
      const saved = localStorage.getItem(key);
      if (saved === 'ta' || saved === 'en') return saved;
    } catch (e) {}
    return 'en';
  }

  function getScopeRoot(scope) {
    if (scope === 'buyer') return document.getElementById('view-buyer') || document.body;
    if (scope === 'dealer') return document.getElementById('view-dealer') || document.body;
    if (scope === 'welcome') return document.getElementById('view-welcome') || document.body;
    return document.body;
  }

  const origTextMap = new WeakMap();
  const lastTextMap = new WeakMap();
  const origAttrMap = new WeakMap();
  let observer = null;
  let rafScheduled = false;

  function translateStringToTa(enStr) {
    if (!enStr) return enStr;
    const trimmed = enStr.trim();
    if (!trimmed) return enStr;

    let translated = EXACT_TA[trimmed];
    if (!translated) {
      for (let i = 0; i < REGEX_TA.length; i++) {
        const [rx, rep] = REGEX_TA[i];
        if (rx.test(trimmed)) {
          translated = trimmed.replace(rx, rep);
          break;
        }
      }
    }
    if (!translated) return enStr;

    const lead = enStr.slice(0, enStr.indexOf(trimmed));
    const trail = enStr.slice(enStr.indexOf(trimmed) + trimmed.length);
    return lead + translated + trail;
  }

  function translatePlaceholderToTa(enStr) {
    if (!enStr) return enStr;
    return PLACEHOLDER_TA[enStr.trim()] || EXACT_TA[enStr.trim()] || enStr;
  }

  function shouldSkipElement(el) {
    if (!el) return true;
    if (el.closest && el.closest('[data-no-translate="true"]')) return true;
    const tag = el.tagName;
    return tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'SVG' || tag === 'PATH';
  }

  function processTextNode(node, targetLang) {
    const parent = node.parentElement;
    if (!parent || shouldSkipElement(parent)) return;

    const cur = node.nodeValue || '';
    if (!cur.trim()) return;

    const prevRendered = lastTextMap.get(node);
    if (cur !== prevRendered) {
      origTextMap.set(node, cur);
    }

    const enSource = origTextMap.get(node) || cur;
    const target = targetLang === 'ta' ? translateStringToTa(enSource) : enSource;

    if (cur !== target) {
      node.nodeValue = target;
    }
    lastTextMap.set(node, target);
  }

  function processElementAttrs(el, targetLang) {
    if (!el || shouldSkipElement(el)) return;
    let stored = origAttrMap.get(el);
    if (!stored) {
      stored = {};
      origAttrMap.set(el, stored);
    }
    ['placeholder', 'title', 'label'].forEach((attr) => {
      if (!el.hasAttribute(attr)) return;
      const curVal = el.getAttribute(attr) || '';
      const prevAttr = stored[`_last_${attr}`];
      if (curVal !== prevAttr) {
        stored[attr] = curVal;
      }
      const enVal = stored[attr] || curVal;
      const targetVal = targetLang === 'ta'
        ? (attr === 'placeholder' ? translatePlaceholderToTa(enVal) : translateStringToTa(enVal))
        : enVal;
      if (curVal !== targetVal) {
        el.setAttribute(attr, targetVal);
      }
      stored[`_last_${attr}`] = targetVal;
    });
  }

  function applyTranslations(root, scopeOverride) {
    const scope = scopeOverride || detectScopeFromEl(root);
    const targetLang = getScopeLang(scope);
    const targetRoot = root || getScopeRoot(scope);
    if (!targetRoot) return;

    const walker = document.createTreeWalker(targetRoot, NodeFilter.SHOW_TEXT, null);
    let node;
    while ((node = walker.nextNode())) {
      processTextNode(node, targetLang);
    }

    if (targetRoot.querySelectorAll) {
      targetRoot.querySelectorAll('[placeholder], [title], optgroup[label]').forEach((el) => {
        processElementAttrs(el, targetLang);
      });
    }
  }

  function syncScopeButtons(scope) {
    const lang = getScopeLang(scope);
    const root = getScopeRoot(scope);
    if (!root) return;
    root.querySelectorAll('.cz-lang-btn').forEach((btn) => {
      const btnLang = btn.getAttribute('data-lang');
      const isActive = btnLang === lang;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-pressed', String(isActive));
    });
  }

  function syncScope(scope) {
    const active = scope || detectActiveScope();
    const lang = getScopeLang(active);
    document.documentElement.lang = lang;
    syncScopeButtons(active);
    applyTranslations(getScopeRoot(active), active);
  }

  function setLanguage(lang, scopeOverride) {
    const next = lang === 'ta' ? 'ta' : 'en';
    const scope = scopeOverride || detectActiveScope();
    const key = SCOPE_STORAGE_KEYS[scope] || SCOPE_STORAGE_KEYS.welcome;
    try {
      localStorage.setItem(key, next);
    } catch (e) {}
    syncScopeButtons(scope);
    if (detectActiveScope() === scope) {
      document.documentElement.lang = next;
    }
    applyTranslations(getScopeRoot(scope), scope);
  }

  function startObserver() {
    if (observer || !document.body) return;
    observer = new MutationObserver(() => {
      const active = detectActiveScope();
      if (getScopeLang(active) !== 'ta') return;
      if (rafScheduled) return;
      rafScheduled = true;
      requestAnimationFrame(() => {
        rafScheduled = false;
        const curScope = detectActiveScope();
        if (getScopeLang(curScope) === 'ta') {
          applyTranslations(getScopeRoot(curScope), curScope);
        }
      });
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true
    });
  }

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.cz-lang-btn');
    if (!btn) return;
    e.preventDefault();
    const scope = detectScopeFromEl(btn);
    const curLang = getScopeLang(scope);
    const chosen = btn.getAttribute('data-lang') || (curLang === 'en' ? 'ta' : 'en');
    setLanguage(chosen, scope);
  });

  window.czGetLanguage = (scope) => getScopeLang(scope || detectActiveScope());
  window.czSetLanguage = setLanguage;
  window.czSyncScope = syncScope;
  window.czApplyTranslations = applyTranslations;
  window.czT = (enText, scope) => (getScopeLang(scope || detectActiveScope()) === 'ta' ? translateStringToTa(enText) : enText);

  window.addEventListener('DOMContentLoaded', () => {
    ['welcome', 'buyer', 'dealer'].forEach((sc) => {
      const root = getScopeRoot(sc);
      if (root && (sc === detectActiveScope() || root.id)) {
        syncScopeButtons(sc);
        if (getScopeLang(sc) === 'ta') {
          applyTranslations(root, sc);
        }
      }
    });
    document.documentElement.lang = getScopeLang(detectActiveScope());
    startObserver();
  });
})();
