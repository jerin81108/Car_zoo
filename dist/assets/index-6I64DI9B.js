(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))n(e);new MutationObserver(e=>{for(let t of e)if(t.type===`childList`)for(let e of t.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&n(e)}).observe(document,{childList:!0,subtree:!0});function t(e){let t={};return e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t}function n(e){if(e.ep)return;e.ep=!0;let n=t(e);fetch(e.href,n)}})();var e=[{id:`DLR-000123`,showroomName:`ABC Motors`,ownerName:`Rajesh Sharma`,phone:`+91 98765 43210`,email:`rajesh@abcmotors.in`,address:`Plot 42, Ring Road Auto Market, Mayapuri`,city:`New Delhi`,state:`Delhi`,pincode:`110064`,workingHours:`10:00 AM - 8:30 PM (All 7 Days)`,rating:4.8,reviewsCount:142,verified:!0,logo:`https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=400&q=80`,image:`https://images.unsplash.com/photo-1562141961-b5d1855d7f1d?auto=format&fit=crop&w=800&q=80`,description:`Premier certified pre-owned showroom in Delhi NCR. 200+ point inspection on all vehicles, 1-year complimentary warranty and guaranteed RC transfer within 30 days.`},{id:`DLR-000456`,showroomName:`Sri Cars`,ownerName:`K. Srinivasan`,phone:`+91 98401 23456`,email:`contact@sricars.com`,address:`15 Anna Salai, Guindy Industrial Estate`,city:`Chennai`,state:`Tamil Nadu`,pincode:`600032`,workingHours:`9:30 AM - 8:00 PM (Mon-Sat)`,rating:4.9,reviewsCount:98,verified:!0,logo:`https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=400&q=80`,image:`https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=800&q=80`,description:`South India's most trusted destination for non-accidental, verified used cars & performance superbikes. 100% money back guarantee on engine integrity.`},{id:`DLR-000789`,showroomName:`City Auto Hub`,ownerName:`Amit Patel`,phone:`+91 99203 88765`,email:`info@cityautohub.in`,address:`Link Road, Opp. Inorbit Mall, Malad West`,city:`Mumbai`,state:`Maharashtra`,pincode:`400064`,workingHours:`10:00 AM - 9:00 PM (All 7 Days)`,rating:4.7,reviewsCount:210,verified:!0,logo:`https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=400&q=80`,image:`https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=800&q=80`,description:`Mumbai’s largest pre-owned showroom network. Transparent pricing, complete service history documentation, and instant spot loans available.`},{id:`DLR-000321`,showroomName:`Royal Motors`,ownerName:`Vikram Rathore`,phone:`+91 98860 11223`,email:`sales@royalmotors.co`,address:`100 Feet Road, HAL 2nd Stage, Indiranagar`,city:`Bengaluru`,state:`Karnataka`,pincode:`560038`,workingHours:`10:00 AM - 8:30 PM (All 7 Days)`,rating:4.8,reviewsCount:164,verified:!0,logo:`https://images.unsplash.com/photo-1502877338535-766e1452684a?auto=format&fit=crop&w=400&q=80`,image:`https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?auto=format&fit=crop&w=800&q=80`,description:`Specialists in luxury sedans, rugged 4x4 off-roaders and iconic cruiser bikes. VIP doorstep test drives available across Bengaluru.`}],t=[{id:`veh-001`,dealerId:`DLR-000123`,dealerName:`ABC Motors`,dealerLocation:`New Delhi`,verifiedDealer:!0,type:`Car`,brand:`Hyundai`,model:`Creta`,variant:`SX (O) 1.5 Turbo Petrol DCT`,year:2022,regYear:2022,fuel:`Petrol`,transmission:`Automatic`,kmDriven:24500,owners:1,color:`Polar White`,engineCC:`1497 cc`,regNumber:`DL 08 CA 4821`,price:145e4,isNegotiable:!0,city:`New Delhi`,state:`Delhi`,status:`Available`,featured:!0,description:`Single-owner Hyundai Creta in immaculate showroom condition. Panoramic sunroof, ventilated seats, Bose 8-speaker audio, ADAS level 2 suite, full Hyundai authorized service history. Zero insurance claims, brand new tyres.`,images:[`https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=800&q=80`,`https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=800&q=80`,`https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=800&q=80`],documents:{rc:!0,insurance:`Comprehensive Valid till Dec 2026`,puc:`Valid till Sep 2026`},createdAt:`2026-09-15`},{id:`veh-002`,dealerId:`DLR-000789`,dealerName:`City Auto Hub`,dealerLocation:`Mumbai`,verifiedDealer:!0,type:`Car`,brand:`Maruti Suzuki`,model:`Swift`,variant:`ZXI+ Dual Tone`,year:2021,regYear:2021,fuel:`Petrol`,transmission:`Manual`,kmDriven:32e3,owners:1,color:`Solid Fire Red`,engineCC:`1197 cc`,regNumber:`MH 02 FJ 9102`,price:68e4,isNegotiable:!1,city:`Mumbai`,state:`Maharashtra`,status:`Available`,featured:!0,description:`Peppy and fuel-efficient Maruti Swift ZXI+ top model. Cruise control, Apple CarPlay/Android Auto, projector LED headlights, push button start. Excellent city commuter with average 21 km/l mileage.`,images:[`https://images.unsplash.com/photo-1541899481282-d53bffe3c35d?auto=format&fit=crop&w=800&q=80`,`https://images.unsplash.com/photo-1494976388531-d1058494cdd8?auto=format&fit=crop&w=800&q=80`],documents:{rc:!0,insurance:`Zero Dep till Aug 2026`,puc:`Valid till Oct 2026`},createdAt:`2026-09-18`},{id:`veh-003`,dealerId:`DLR-000321`,dealerName:`Royal Motors`,dealerLocation:`Bengaluru`,verifiedDealer:!0,type:`Car`,brand:`Mahindra`,model:`Thar`,variant:`LX 4-Str Hard Top Diesel 4WD`,year:2022,regYear:2022,fuel:`Diesel`,transmission:`Manual`,kmDriven:26e3,owners:1,color:`Mystic Copper`,engineCC:`2184 cc`,regNumber:`KA 03 MN 1999`,price:138e4,isNegotiable:!0,city:`Bengaluru`,state:`Karnataka`,status:`Available`,featured:!0,description:`Authentic 4x4 Mahindra Thar with high and low range transfer case. Off-road bumper, BF Goodrich all-terrain tyres, customized leatherette upholstery, roll cage safety and rugged water-resistant cabin.`,images:[`https://images.unsplash.com/photo-1533106497176-45ae19e68ba2?auto=format&fit=crop&w=800&q=80`,`https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=800&q=80`],documents:{rc:!0,insurance:`Comprehensive Valid till Nov 2026`,puc:`Valid till Nov 2026`},createdAt:`2026-09-20`},{id:`veh-004`,dealerId:`DLR-000456`,dealerName:`Sri Cars`,dealerLocation:`Chennai`,verifiedDealer:!0,type:`Car`,brand:`Honda`,model:`City`,variant:`ZX CVT Sunroof`,year:2020,regYear:2020,fuel:`Petrol`,transmission:`Automatic`,kmDriven:41200,owners:1,color:`Lunar Silver Metallic`,engineCC:`1498 cc`,regNumber:`TN 09 BK 7721`,price:99e4,isNegotiable:!0,city:`Chennai`,state:`Tamil Nadu`,status:`Available`,featured:!1,description:`Iconic 5th Gen Honda City ZX top model. Butter-smooth i-VTEC petrol engine with 7-speed paddle shift CVT, electric sunroof, LaneWatch blindspot camera, plush leather seats and spacious legroom.`,images:[`https://images.unsplash.com/photo-1590362891991-f776e747a588?auto=format&fit=crop&w=800&q=80`,`https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=800&q=80`],documents:{rc:!0,insurance:`Valid till Jan 2027`,puc:`Valid till Dec 2026`},createdAt:`2026-09-22`},{id:`veh-005`,dealerId:`DLR-000123`,dealerName:`ABC Motors`,dealerLocation:`New Delhi`,verifiedDealer:!0,type:`Car`,brand:`Tata`,model:`Nexon EV`,variant:`Max Empowered Plus (40.5 kWh)`,year:2023,regYear:2023,fuel:`Electric`,transmission:`Automatic`,kmDriven:18400,owners:1,color:`Intensi-Teal`,engineCC:`Electric (141 bhp)`,regNumber:`DL 10 EV 3302`,price:152e4,isNegotiable:!1,city:`New Delhi`,state:`Delhi`,status:`Available`,featured:!0,description:`Eco-friendly electric compact SUV with 453 km ARAI range per charge. Wireless charger, ventilated front seats, air purifier, 3.3kW home charger included, 8-year battery warranty intact from Tata.`,images:[`https://images.unsplash.com/photo-1563720223185-11003d516935?auto=format&fit=crop&w=800&q=80`,`https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?auto=format&fit=crop&w=800&q=80`],documents:{rc:!0,insurance:`Valid till Mar 2027`,puc:`Exempt (Electric)`},createdAt:`2026-09-25`},{id:`veh-006`,dealerId:`DLR-000321`,dealerName:`Royal Motors`,dealerLocation:`Bengaluru`,verifiedDealer:!0,type:`Car`,brand:`BMW`,model:`3 Series`,variant:`330i M Sport`,year:2021,regYear:2021,fuel:`Petrol`,transmission:`Automatic`,kmDriven:29e3,owners:1,color:`Portimao Blue Metallic`,engineCC:`1998 cc TwinPower Turbo`,regNumber:`KA 01 MW 0007`,price:425e4,isNegotiable:!0,city:`Bengaluru`,state:`Karnataka`,status:`Available`,featured:!0,description:`Ultimate driving machine in M Sport trim with aerodynamic package, 18-inch M alloy wheels, Harman Kardon surround sound, wireless Apple CarPlay, live cockpit professional with navigation.`,images:[`https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=800&q=80`,`https://images.unsplash.com/photo-1502877338535-766e1452684a?auto=format&fit=crop&w=800&q=80`],documents:{rc:!0,insurance:`Zero Dep till Jul 2027`,puc:`Valid till Dec 2026`},createdAt:`2026-09-28`},{id:`veh-007`,dealerId:`DLR-000456`,dealerName:`Sri Cars`,dealerLocation:`Chennai`,verifiedDealer:!0,type:`Bike`,brand:`Royal Enfield`,model:`Classic 350`,variant:`Dual Channel ABS Signals Edition`,year:2022,regYear:2022,fuel:`Petrol`,transmission:`Manual`,kmDriven:12400,owners:1,color:`Desert Sand Storm`,engineCC:`349 cc J-Series`,regNumber:`TN 02 AB 4589`,price:175e3,isNegotiable:!0,city:`Chennai`,state:`Tamil Nadu`,status:`Available`,featured:!0,description:`Legendary Royal Enfield Classic with new J-series refined counterbalanced engine. Tripper navigation pod installed, touring seat, crash guards and leg guards. Regularly serviced at authorized RE workshop.`,images:[`https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=800&q=80`,`https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?auto=format&fit=crop&w=800&q=80`],documents:{rc:!0,insurance:`Valid till Oct 2027`,puc:`Valid till Nov 2026`},createdAt:`2026-09-24`},{id:`veh-008`,dealerId:`DLR-000123`,dealerName:`ABC Motors`,dealerLocation:`New Delhi`,verifiedDealer:!0,type:`Bike`,brand:`Yamaha`,model:`MT-15`,variant:`Version 2.0 Deluxe`,year:2023,regYear:2023,fuel:`Petrol`,transmission:`Manual`,kmDriven:8500,owners:1,color:`Cyan Storm`,engineCC:`155 cc VVA Liquid-Cooled`,regNumber:`DL 05 SP 7200`,price:145e3,isNegotiable:!1,city:`New Delhi`,state:`Delhi`,status:`Available`,featured:!0,description:`Aggressive streetfighter with upside-down (USD) gold front forks, Bluetooth Y-Connect cluster, dual channel ABS, Assist & Slipper clutch. Scratchless tank, showroom condition.`,images:[`https://images.unsplash.com/photo-1609630875171-b1321377ee65?auto=format&fit=crop&w=800&q=80`,`https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=800&q=80`],documents:{rc:!0,insurance:`Valid till May 2028`,puc:`Valid till Feb 2027`},createdAt:`2026-09-27`},{id:`veh-009`,dealerId:`DLR-000789`,dealerName:`City Auto Hub`,dealerLocation:`Mumbai`,verifiedDealer:!0,type:`Bike`,brand:`KTM`,model:`Duke 390`,variant:`Gen 2 Quickshifter+`,year:2021,regYear:2021,fuel:`Petrol`,transmission:`Manual`,kmDriven:14200,owners:1,color:`Electronic Orange`,engineCC:`373.2 cc Single Cylinder (43.5 PS)`,regNumber:`MH 04 ER 8831`,price:23e4,isNegotiable:!0,city:`Mumbai`,state:`Maharashtra`,status:`Available`,featured:!1,description:`Raw performance machine with bi-directional quickshifter, TFT color display, ride-by-wire throttle, cornering ABS and Supermoto mode. Metzelers tyres with 70% tread left.`,images:[`https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?auto=format&fit=crop&w=800&q=80`,`https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=800&q=80`],documents:{rc:!0,insurance:`Valid till Sep 2026`,puc:`Valid till Aug 2026`},createdAt:`2026-09-29`},{id:`veh-010`,dealerId:`DLR-000456`,dealerName:`Sri Cars`,dealerLocation:`Chennai`,verifiedDealer:!0,type:`Bike`,brand:`Honda`,model:`Activa 6G`,variant:`Deluxe Smart Key Edition`,year:2023,regYear:2023,fuel:`Petrol`,transmission:`Automatic`,kmDriven:6200,owners:1,color:`Decent Blue Metallic`,engineCC:`109.51 cc eSP`,regNumber:`TN 07 CT 6654`,price:72e3,isNegotiable:!1,city:`Chennai`,state:`Tamil Nadu`,status:`Available`,featured:!1,description:`India's highest selling family scooter in keyless Smart Key avatar. Silent start ACG, telescopic front suspension, external fuel lid and 55 km/l real-world mileage.`,images:[`https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=800&q=80`],documents:{rc:!0,insurance:`Valid till Nov 2027`,puc:`Valid till Dec 2026`},createdAt:`2026-09-30`},{id:`veh-011`,dealerId:`DLR-000123`,dealerName:`ABC Motors`,dealerLocation:`New Delhi`,verifiedDealer:!0,type:`Car`,brand:`Toyota`,model:`Innova Crysta`,variant:`2.4 ZX 7-Seater`,year:2019,regYear:2019,fuel:`Diesel`,transmission:`Manual`,kmDriven:68e3,owners:1,color:`Garnet Red`,engineCC:`2393 cc D-4D`,regNumber:`DL 01 AA 2100`,price:185e4,isNegotiable:!0,city:`New Delhi`,state:`Delhi`,status:`Sold`,featured:!1,description:`Legendary bulletproof reliability. Captain chairs in 2nd row, automatic climate control, cruise control, leather upholstery. 100% Toyota company maintained.`,images:[`https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=800&q=80`],documents:{rc:!0,insurance:`Valid till Dec 2026`,puc:`Valid till Dec 2026`},createdAt:`2026-08-10`}],n=[{id:`enq-001`,vehicleId:`veh-001`,vehicleTitle:`Hyundai Creta SX (O) 2022`,dealerId:`DLR-000123`,buyerName:`Rohan Verma`,buyerPhone:`+91 98112 34567`,buyerEmail:`rohan.verma@example.com`,message:`Is the price negotiable? Can I inspect the car tomorrow afternoon?`,date:`2026-10-02`,status:`New`},{id:`enq-002`,vehicleId:`veh-005`,vehicleTitle:`Tata Nexon EV Max 2023`,dealerId:`DLR-000123`,buyerName:`Priya Mehra`,buyerPhone:`+91 99580 98765`,buyerEmail:`priya.m@example.com`,message:`What is the current battery health percentage? Is the 7.2kW fast charger included?`,date:`2026-10-01`,status:`Contacted`},{id:`enq-003`,vehicleId:`veh-008`,vehicleTitle:`Yamaha MT-15 V2 2023`,dealerId:`DLR-000123`,buyerName:`Aditya Singh`,buyerPhone:`+91 97170 54321`,buyerEmail:`aditya.singh@example.com`,message:`Can I exchange my old Pulsar 150 for this bike?`,date:`2026-09-29`,status:`Closed`}],r=[{id:`td-001`,vehicleId:`veh-001`,vehicleTitle:`Hyundai Creta SX (O) 2022`,dealerId:`DLR-000123`,buyerName:`Sameer Gupta`,buyerPhone:`+91 98101 44556`,requestedDate:`2026-10-05`,requestedTime:`11:30 AM`,note:`Please keep the car ready for highway drive evaluation.`,status:`Pending`},{id:`td-002`,vehicleId:`veh-005`,vehicleTitle:`Tata Nexon EV Max 2023`,dealerId:`DLR-000123`,buyerName:`Sneha Roy`,buyerPhone:`+91 98711 22334`,requestedDate:`2026-10-04`,requestedTime:`04:00 PM`,note:`Interested in evaluating regenerative braking and ride comfort.`,status:`Approved`}],i=[{id:`notif-001`,forRole:`dealer`,title:`New Customer Enquiry`,message:`Rohan Verma enquired about Hyundai Creta SX (O) 2022.`,time:`2 hours ago`,unread:!0,type:`enquiry`},{id:`notif-002`,forRole:`dealer`,title:`Test Drive Request`,message:`Sameer Gupta requested a test drive for Hyundai Creta on Oct 5.`,time:`5 hours ago`,unread:!0,type:`test_drive`},{id:`notif-003`,forRole:`dealer`,title:`Free Trial Active`,message:`You have 78 days left on your 3-Month Free Trial. Enjoy unlimited vehicle listings!`,time:`1 day ago`,unread:!1,type:`subscription`},{id:`notif-004`,forRole:`buyer`,title:`Test Drive Confirmed! 🚗`,message:`ABC Motors has approved your test drive for Tata Nexon EV Max for Oct 4 at 04:00 PM.`,time:`3 hours ago`,unread:!0,type:`test_drive`},{id:`notif-005`,forRole:`buyer`,title:`Price Drop Alert`,message:`Royal Motors updated the price of Mahindra Thar 4x4. Tap to check out.`,time:`1 day ago`,unread:!1,type:`price_drop`}],a=`carzoo_v1_store`,o=new class{constructor(){this.listeners=new Set,this.init()}init(){let o=localStorage.getItem(a)||localStorage.getItem(`autohub_v1_store`);if(o)try{let a=JSON.parse(o);this.state={role:a.role||null,activeScreen:a.activeScreen||`splash`,screenParams:a.screenParams||{},history:a.history||[],currentDealer:a.currentDealer||e[0],currentBuyer:a.currentBuyer||{name:`Karthik Rao`,phone:`+91 98450 12345`,email:`karthik.rao@example.com`,city:`Bengaluru`,avatar:`https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80`},dealers:a.dealers?.length?a.dealers:[...e],vehicles:a.vehicles?.length?a.vehicles:[...t],enquiries:a.enquiries?.length?a.enquiries:[...n],testDrives:a.testDrives?.length?a.testDrives:[...r],wishlist:a.wishlist||[`veh-001`,`veh-007`],compareList:a.compareList||[],notifications:a.notifications?.length?a.notifications:[...i],dealerSubscription:a.dealerSubscription||{plan:`3-Month Free Trial`,status:`Active`,trialStartDate:`2026-09-01`,trialEndDate:`2026-12-01`,daysRemaining:59,monthlyFee:100,nextBillingDate:`2026-12-01`,isSubscribed:!1,paymentHistory:[]}};return}catch(e){console.error(`Failed to parse stored state, resetting to defaults`,e)}this.state={role:null,activeScreen:`splash`,screenParams:{},history:[],currentDealer:e[0],currentBuyer:{name:`Karthik Rao`,phone:`+91 98450 12345`,email:`karthik.rao@example.com`,city:`Bengaluru`,avatar:`https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80`},dealers:[...e],vehicles:[...t],enquiries:[...n],testDrives:[...r],wishlist:[`veh-001`,`veh-007`],compareList:[],notifications:[...i],dealerSubscription:{plan:`3-Month Free Trial`,status:`Active`,trialStartDate:`2026-09-01`,trialEndDate:`2026-12-01`,daysRemaining:59,monthlyFee:100,nextBillingDate:`2026-12-01`,isSubscribed:!1,paymentHistory:[]}},this.save()}save(){try{localStorage.setItem(a,JSON.stringify(this.state))}catch(e){console.warn(`LocalStorage save failed:`,e)}this.notify()}subscribe(e){return this.listeners.add(e),()=>this.listeners.delete(e)}notify(){this.listeners.forEach(e=>{try{e(this.state)}catch(e){console.error(`Store listener error:`,e)}})}getState(){return this.state}navigate(e,t={}){this.state.activeScreen!==e&&(this.state.history.push({screen:this.state.activeScreen,params:this.state.screenParams}),this.state.history.length>20&&this.state.history.shift()),this.state.activeScreen=e,this.state.screenParams=t,this.save()}goBack(e=null){if(this.state.history.length>0){let e=this.state.history.pop();this.state.activeScreen=e.screen,this.state.screenParams=e.params||{}}else e?(this.state.activeScreen=e,this.state.screenParams={}):this.state.role===`dealer`?this.state.activeScreen=`dealer_dashboard`:this.state.role===`buyer`?this.state.activeScreen=`buyer_home`:this.state.activeScreen=`role_select`;this.save()}setRole(e){this.state.role=e,e===`dealer`?this.state.activeScreen=`dealer_dashboard`:e===`buyer`?this.state.activeScreen=`buyer_home`:this.state.activeScreen=`role_select`,this.state.history=[],this.save()}logout(){this.state.role=null,this.state.activeScreen=`role_select`,this.state.history=[],this.save()}registerDealer(e){let t={id:`DLR-${Math.floor(1e5+Math.random()*9e5)}`,showroomName:e.showroomName||`My Premium Showroom`,ownerName:e.ownerName||`Showroom Owner`,phone:e.phone||`+91 98000 00000`,email:e.email||`dealer@carzoo.in`,address:e.address||`Auto Market, Sector 12`,city:e.city||`Mumbai`,state:e.state||`Maharashtra`,pincode:e.pincode||`400001`,workingHours:`10:00 AM - 8:30 PM (All Days)`,rating:5,reviewsCount:1,verified:!0,image:e.image||`https://images.unsplash.com/photo-1562141961-b5d1855d7f1d?auto=format&fit=crop&w=800&q=80`,logo:`https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=400&q=80`,description:e.description||`Verified multi-brand showroom offering certified pre-owned vehicles with hassle-free documentation.`};return this.state.dealers.unshift(t),this.state.currentDealer=t,this.state.role=`dealer`,this.save(),t}loginDealer(t,n){let r=this.state.dealers.find(e=>e.id.toLowerCase()===t.trim().toLowerCase());return r?this.state.currentDealer=r:this.state.currentDealer={...e[0],id:t.trim().toUpperCase()},this.state.role=`dealer`,this.state.activeScreen=`dealer_dashboard`,this.save(),!0}updateDealerProfile(e){if(!this.state.currentDealer)return;this.state.currentDealer={...this.state.currentDealer,...e};let t=this.state.dealers.findIndex(e=>e.id===this.state.currentDealer.id);t!==-1&&(this.state.dealers[t]={...this.state.dealers[t],...e}),this.save()}subscribeDealer(){this.state.dealerSubscription={...this.state.dealerSubscription,status:`Active (Paid Plan)`,plan:`CarZoo Pro ₹100/mo`,isSubscribed:!0,nextBillingDate:`2026-11-03`,paymentHistory:[{id:`TXN-${Date.now().toString().slice(-6)}`,date:new Date().toISOString().split(`T`)[0],amount:100,status:`Successful`,paymentMethod:`UPI / NetBanking`},...this.state.dealerSubscription.paymentHistory||[]]},this.addNotification({forRole:`dealer`,title:`Subscription Activated! 🎉`,message:`₹100 monthly subscription active. Thank you for choosing CarZoo Pro.`,type:`subscription`}),this.save()}addVehicle(t){let n=`veh-${Date.now().toString().slice(-4)}`,r=this.state.currentDealer||e[0],i={id:n,dealerId:r.id,dealerName:r.showroomName,dealerLocation:r.city,verifiedDealer:r.verified??!0,type:t.type||`Car`,brand:t.brand,model:t.model,variant:t.variant||`Standard`,year:parseInt(t.year)||2022,regYear:parseInt(t.regYear)||parseInt(t.year)||2022,fuel:t.fuel||`Petrol`,transmission:t.transmission||`Manual`,kmDriven:parseInt(t.kmDriven)||25e3,owners:parseInt(t.owners)||1,color:t.color||`White`,engineCC:t.engineCC||(t.type===`Car`?`1498 cc`:`350 cc`),regNumber:t.regNumber||`DL 01 XX 0000`,price:parseInt(t.price)||5e5,isNegotiable:!!t.isNegotiable,city:t.city||r.city,state:t.state||r.state,status:`Available`,featured:!1,description:t.description||`Excellent condition vehicle, complete service history available.`,images:t.images?.length?t.images:[t.type===`Car`?`https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=800&q=80`:`https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=800&q=80`],documents:{rc:!!t.hasRC,insurance:t.insuranceDetails||`Valid Insurance`,puc:`Valid PUC`},createdAt:new Date().toISOString().split(`T`)[0]};return this.state.vehicles.unshift(i),this.addNotification({forRole:`dealer`,title:`Vehicle Listed Successfully 🚗`,message:`${i.brand} ${i.model} (${i.year}) has been listed for ₹${i.price.toLocaleString(`en-IN`)}.`,type:`vehicle`}),this.save(),i}updateVehicle(e,t){let n=this.state.vehicles.findIndex(t=>t.id===e);n!==-1&&(this.state.vehicles[n]={...this.state.vehicles[n],...t},this.save())}markVehicleSold(e){let t=this.state.vehicles.find(t=>t.id===e);t&&(t.status=`Sold`,this.addNotification({forRole:`dealer`,title:`Vehicle Marked as SOLD 🔴`,message:`${t.brand} ${t.model} marked as SOLD. It has been removed from buyers' available search.`,type:`vehicle`}),this.save())}deleteVehicle(e){this.state.vehicles=this.state.vehicles.filter(t=>t.id!==e),this.state.wishlist=this.state.wishlist.filter(t=>t!==e),this.state.compareList=this.state.compareList.filter(t=>t!==e),this.save()}addEnquiry(e){let t={id:`enq-${Date.now().toString().slice(-4)}`,vehicleId:e.vehicleId,vehicleTitle:e.vehicleTitle,dealerId:e.dealerId,buyerName:e.buyerName||this.state.currentBuyer?.name||`Interested Buyer`,buyerPhone:e.buyerPhone||this.state.currentBuyer?.phone||`+91 99999 88888`,buyerEmail:e.buyerEmail||this.state.currentBuyer?.email||`buyer@example.com`,message:e.message||`I am interested in this vehicle. Please contact me with more details.`,date:new Date().toISOString().split(`T`)[0],status:`New`};return this.state.enquiries.unshift(t),this.addNotification({forRole:`dealer`,title:`New Vehicle Enquiry`,message:`${t.buyerName} enquired about ${t.vehicleTitle}.`,type:`enquiry`}),this.addNotification({forRole:`buyer`,title:`Enquiry Sent to Dealer`,message:`Your enquiry for ${t.vehicleTitle} was delivered to the showroom.`,type:`enquiry`}),this.save(),t}updateEnquiryStatus(e,t){let n=this.state.enquiries.find(t=>t.id===e);n&&(n.status=t,this.save())}addTestDrive(e){let t={id:`td-${Date.now().toString().slice(-4)}`,vehicleId:e.vehicleId,vehicleTitle:e.vehicleTitle,dealerId:e.dealerId,buyerName:e.buyerName||this.state.currentBuyer?.name||`Customer`,buyerPhone:e.buyerPhone||this.state.currentBuyer?.phone||`+91 98765 43210`,requestedDate:e.requestedDate||new Date().toISOString().split(`T`)[0],requestedTime:e.requestedTime||`11:00 AM`,note:e.note||``,status:`Pending`};return this.state.testDrives.unshift(t),this.addNotification({forRole:`dealer`,title:`New Test Drive Request 📅`,message:`${t.buyerName} requested a test drive for ${t.vehicleTitle} on ${t.requestedDate} at ${t.requestedTime}.`,type:`test_drive`}),this.addNotification({forRole:`buyer`,title:`Test Drive Request Submitted 📅`,message:`Your request for ${t.vehicleTitle} has been sent. The dealer will confirm soon.`,type:`test_drive`}),this.save(),t}updateTestDriveStatus(e,t){let n=this.state.testDrives.find(t=>t.id===e);n&&(n.status=t,this.addNotification({forRole:`buyer`,title:`Test Drive ${t}!`,message:`Your test drive request for ${n.vehicleTitle} has been marked as ${t}.`,type:`test_drive`}),this.save())}toggleWishlist(e){this.state.wishlist.includes(e)?this.state.wishlist=this.state.wishlist.filter(t=>t!==e):this.state.wishlist.push(e),this.save()}isInWishlist(e){return this.state.wishlist.includes(e)}toggleCompare(e){if(this.state.compareList.includes(e))this.state.compareList=this.state.compareList.filter(t=>t!==e);else{if(this.state.compareList.length>=3)return{success:!1,message:`You can compare maximum 3 vehicles at a time.`};this.state.compareList.push(e)}return this.save(),{success:!0}}isInCompare(e){return this.state.compareList.includes(e)}removeFromCompare(e){this.state.compareList=this.state.compareList.filter(t=>t!==e),this.save()}clearCompare(){this.state.compareList=[],this.save()}registerBuyer(e){this.state.currentBuyer={name:e.name||`New Buyer`,phone:e.phone||`+91 98000 12345`,email:e.email||`buyer@carzoo.in`,city:e.city||`Mumbai`,avatar:`https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80`},this.state.role=`buyer`,this.state.activeScreen=`buyer_home`,this.save()}loginBuyer(e,t){this.state.role=`buyer`,this.state.activeScreen=`buyer_home`,this.save()}addNotification(e){this.state.notifications.unshift({id:`notif-${Date.now().toString().slice(-5)}`,time:`Just now`,unread:!0,...e}),this.state.notifications.length>30&&this.state.notifications.pop()}markAllNotificationsRead(e){this.state.notifications.forEach(t=>{(!e||t.forRole===e)&&(t.unread=!1)}),this.save()}resetToDefaults(){localStorage.removeItem(a),localStorage.removeItem(`autohub_v1_store`),this.init(),this.notify()}},s={car:(e=20,t=``)=>`
    <svg class="${t}" width="${e}" height="${e}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/>
      <circle cx="7" cy="17" r="2"/>
      <path d="M9 17h6"/>
      <circle cx="17" cy="17" r="2"/>
    </svg>`,bike:(e=20,t=``)=>`
    <svg class="${t}" width="${e}" height="${e}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="18.5" cy="17.5" r="3.5"/>
      <circle cx="5.5" cy="17.5" r="3.5"/>
      <circle cx="15" cy="5" r="1"/>
      <path d="M12 17.5V14l-3-3 4-3 2 3h2"/>
    </svg>`,search:(e=20,t=``)=>`
    <svg class="${t}" width="${e}" height="${e}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="11" cy="11" r="8"/>
      <path d="m21 21-4.3-4.3"/>
    </svg>`,filter:(e=20,t=``)=>`
    <svg class="${t}" width="${e}" height="${e}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/>
    </svg>`,heart:(e=20,t=!1,n=``)=>`
    <svg class="${n}" width="${e}" height="${e}" viewBox="0 0 24 24" fill="${t?`#ef4444`:`none`}" stroke="${t?`#ef4444`:`currentColor`}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>
    </svg>`,calendar:(e=20,t=``)=>`
    <svg class="${t}" width="${e}" height="${e}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <rect width="18" height="18" x="3" y="4" rx="2" ry="2"/>
      <line x1="16" x2="16" y1="2" y2="6"/>
      <line x1="8" x2="8" y1="2" y2="6"/>
      <line x1="3" x2="21" y1="10" y2="10"/>
    </svg>`,phone:(e=20,t=``)=>`
    <svg class="${t}" width="${e}" height="${e}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
    </svg>`,mapPin:(e=20,t=``)=>`
    <svg class="${t}" width="${e}" height="${e}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/>
      <circle cx="12" cy="10" r="3"/>
    </svg>`,checkCircle:(e=20,t=``)=>`
    <svg class="${t}" width="${e}" height="${e}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
      <polyline points="22 4 12 14.01 9 11.01"/>
    </svg>`,shieldCheck:(e=20,t=``)=>`
    <svg class="${t}" width="${e}" height="${e}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>
      <path d="m9 12 2 2 4-4"/>
    </svg>`,star:(e=20,t=``)=>`
    <svg class="${t}" width="${e}" height="${e}" viewBox="0 0 24 24" fill="#f59e0b" stroke="#f59e0b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
    </svg>`,arrowLeft:(e=20,t=``)=>`
    <svg class="${t}" width="${e}" height="${e}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="m12 19-7-7 7-7"/>
      <path d="M19 12H5"/>
    </svg>`,chevronRight:(e=20,t=``)=>`
    <svg class="${t}" width="${e}" height="${e}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="m9 18 6-6-6-6"/>
    </svg>`,plus:(e=20,t=``)=>`
    <svg class="${t}" width="${e}" height="${e}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <line x1="12" x2="12" y1="5" y2="19"/>
      <line x1="5" x2="19" y1="12" y2="12"/>
    </svg>`,x:(e=20,t=``)=>`
    <svg class="${t}" width="${e}" height="${e}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <line x1="18" x2="6" y1="6" y2="18"/>
      <line x1="6" x2="18" y1="6" y2="18"/>
    </svg>`,bell:(e=20,t=``)=>`
    <svg class="${t}" width="${e}" height="${e}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/>
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>
    </svg>`,user:(e=20,t=``)=>`
    <svg class="${t}" width="${e}" height="${e}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/>
      <circle cx="12" cy="7" r="4"/>
    </svg>`,home:(e=20,t=``)=>`
    <svg class="${t}" width="${e}" height="${e}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
      <polyline points="9 22 9 12 15 12 15 22"/>
    </svg>`,messageCircle:(e=20,t=``)=>`
    <svg class="${t}" width="${e}" height="${e}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>
    </svg>`,creditCard:(e=20,t=``)=>`
    <svg class="${t}" width="${e}" height="${e}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <rect width="20" height="14" x="2" y="5" rx="2"/>
      <line x1="2" x2="22" y1="10" y2="10"/>
    </svg>`,clock:(e=20,t=``)=>`
    <svg class="${t}" width="${e}" height="${e}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="12" cy="12" r="10"/>
      <polyline points="12 6 12 12 16 14"/>
    </svg>`,gauge:(e=20,t=``)=>`
    <svg class="${t}" width="${e}" height="${e}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="m12 14 4-4"/>
      <path d="M3.34 19a10 10 0 1 1 17.32 0"/>
    </svg>`,fuel:(e=20,t=``)=>`
    <svg class="${t}" width="${e}" height="${e}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <line x1="3" x2="15" y1="22" y2="22"/>
      <line x1="4" x2="14" y1="9" y2="9"/>
      <path d="M14 22V4a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v18"/>
      <path d="M14 13h2a2 2 0 0 1 2 2v2a2 2 0 0 0 2 2a2 2 0 0 0 2-2V9.83a2 2 0 0 0-.59-1.42L18 5"/>
    </svg>`,repeat:(e=20,t=``)=>`
    <svg class="${t}" width="${e}" height="${e}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="m17 2 4 4-4 4"/>
      <path d="M3 11v-1a4 4 0 0 1 4-4h14"/>
      <path d="m7 22-4-4 4-4"/>
      <path d="M21 13v1a4 4 0 0 1-4 4H3"/>
    </svg>`,logOut:(e=20,t=``)=>`
    <svg class="${t}" width="${e}" height="${e}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
      <polyline points="16 17 21 12 16 7"/>
      <line x1="21" x2="9" y1="12" y2="12"/>
    </svg>`,tag:(e=20,t=``)=>`
    <svg class="${t}" width="${e}" height="${e}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M12 2H2v10l9.29 9.29c.94.94 2.48.94 3.42 0l6.58-6.58c.94-.94.94-2.48 0-3.42L12 2Z"/>
      <path d="M7 7h.01"/>
    </svg>`,fileText:(e=20,t=``)=>`
    <svg class="${t}" width="${e}" height="${e}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/>
      <path d="M14 2v4a2 2 0 0 0 2 2h4"/>
      <path d="M10 9H8"/>
      <path d="M16 13H8"/>
      <path d="M16 17H8"/>
    </svg>`,upload:(e=20,t=``)=>`
    <svg class="${t}" width="${e}" height="${e}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
      <polyline points="17 8 12 3 7 8"/>
      <line x1="12" x2="12" y1="3" y2="15"/>
    </svg>`,building:(e=20,t=``)=>`
    <svg class="${t}" width="${e}" height="${e}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <rect width="16" height="20" x="4" y="2" rx="2" ry="2"/>
      <path d="M9 22v-4h6v4"/>
      <path d="M8 6h.01"/>
      <path d="M16 6h.01"/>
      <path d="M8 10h.01"/>
      <path d="M16 10h.01"/>
      <path d="M8 14h.01"/>
      <path d="M16 14h.01"/>
    </svg>`,sliders:(e=20,t=``)=>`
    <svg class="${t}" width="${e}" height="${e}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <line x1="4" x2="4" y1="21" y2="14"/>
      <line x1="4" x2="4" y1="10" y2="3"/>
      <line x1="12" x2="12" y1="21" y2="12"/>
      <line x1="12" x2="12" y1="8" y2="3"/>
      <line x1="20" x2="20" y1="21" y2="16"/>
      <line x1="20" x2="20" y1="12" y2="3"/>
      <line x1="1" x2="7" y1="14" y2="14"/>
      <line x1="9" x2="15" y1="8" y2="8"/>
      <line x1="17" x2="23" y1="16" y2="16"/>
    </svg>`,trash:(e=20,t=``)=>`
    <svg class="${t}" width="${e}" height="${e}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M3 6h18"/>
      <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/>
      <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
    </svg>`,edit:(e=20,t=``)=>`
    <svg class="${t}" width="${e}" height="${e}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>
      <path d="m15 5 4 4"/>
    </svg>`},c=null;function l(e,t=`success`,n=3e3){let r=document.getElementById(`app-toast-container`);r||(r=document.createElement(`div`),r.id=`app-toast-container`,r.className=`toast-container`,(document.querySelector(`.app-viewport`)||document.body).appendChild(r)),r.innerHTML=``;let i=document.createElement(`div`);i.className=`toast ${t}`;let a=s.checkCircle(18);t===`error`&&(a=s.x(18)),t===`info`&&(a=s.bell(18)),i.innerHTML=`
    <span>${a}</span>
    <span style="flex: 1;">${e}</span>
  `,r.appendChild(i),c&&clearTimeout(c),c=setTimeout(()=>{i.remove()},n)}function u(){return`
    <div class="splash-container">
      <div class="splash-glow-sphere"></div>

      <div class="splash-brand-block">
        <div class="splash-logo-card">
          <img src="/carzoo-logo.png" alt="CarZoo" class="splash-brand-img" />
        </div>
        <p class="splash-tagline" style="margin-top: 14px;">Find Your Next Ride</p>
        <div class="splash-features-pill">
          ${s.shieldCheck(14)}
          <span>Certified Showrooms • Quality Inspected</span>
        </div>
      </div>

      <div class="splash-footer">
        <button class="btn btn-primary btn-full" id="splash-get-started-btn" style="font-size: 1rem; padding: 15px; border-radius: 99px;">
          <span>Get Started</span>
          ${s.chevronRight(18)}
        </button>
        <span style="font-size: 0.72rem; color: #64748b;">India's Trusted Second-Hand Car & Bike Platform</span>
      </div>
    </div>
  `}function d(e){let t=e.querySelector(`#splash-get-started-btn`);t&&t.addEventListener(`click`,()=>{o.navigate(`role_select`)})}function ee(){return`
    <div class="role-select-screen">
      <div>
        <div style="display: flex; justify-content: center; margin-bottom: 20px; margin-top: 10px;">
          <img src="/carzoo-logo-transparent.png" alt="CarZoo" style="height: 48px; width: auto; object-fit: contain;" />
        </div>

        <div class="role-header-area">
          <h1 class="role-header-title">How do you want to continue?</h1>
          <p class="role-header-sub">Choose your account type to proceed</p>
        </div>

        <div class="role-cards-container">
          <!-- Dealer Card -->
          <div class="role-card-item dealer" id="role-dealer-card" role="button" tabindex="0">
            <div class="role-card-icon-wrap">
              🏪
            </div>
            <div class="role-card-details">
              <div class="role-card-name">
                <span>Dealer</span>
                <span class="badge" style="background: #fff7ed; color: #ea580c; font-size: 0.65rem;">Showrooms</span>
              </div>
              <p class="role-card-subtext">Manage vehicle inventory, leads, test drive requests, and sales pipeline.</p>
            </div>
            <div class="role-card-arrow">
              ${s.chevronRight(22)}
            </div>
          </div>

          <!-- Buyer Card -->
          <div class="role-card-item buyer" id="role-buyer-card" role="button" tabindex="0">
            <div class="role-card-icon-wrap">
              👤
            </div>
            <div class="role-card-details">
              <div class="role-card-name">
                <span>Buyer</span>
                <span class="badge" style="background: #eff6ff; color: #2563eb; font-size: 0.65rem;">Customer</span>
              </div>
              <p class="role-card-subtext">Explore certified used cars & bikes, compare specs, and book test drives.</p>
            </div>
            <div class="role-card-arrow">
              ${s.chevronRight(22)}
            </div>
          </div>
        </div>
      </div>

      <div style="text-align: center; padding: 12px 0;">
        <p style="font-size: 0.74rem; color: var(--text-muted); display: flex; align-items: center; justify-content: center; gap: 6px;">
          ${s.shieldCheck(14)}
          <span>100% Verified Second-Hand Marketplace</span>
        </p>
      </div>
    </div>
  `}function te(e){let t=e.querySelector(`#role-dealer-card`);t&&t.addEventListener(`click`,()=>{o.navigate(`dealer_login`)});let n=e.querySelector(`#role-buyer-card`);n&&n.addEventListener(`click`,()=>{o.navigate(`buyer_login`)})}function f({title:e,subtitle:t,showBack:n=!0,rightAction:r=null,fallbackBack:i=null}){let a=o.getState(),c=a.notifications.filter(e=>(!a.role||e.forRole===a.role)&&e.unread).length;return`
    <header class="app-header">
      <div class="header-left">
        ${n?`<button class="icon-btn" id="header-back-btn" aria-label="Go Back">
                ${s.arrowLeft(20)}
              </button>`:`<div class="sim-brand-logo" style="width: 32px; height: 32px; border-radius: 8px;">
                ${a.role===`dealer`?s.building(18):s.car(18)}
              </div>`}
        <div>
          <h1 class="header-title">${e}</h1>
          ${t?`<p class="header-subtitle">${t}</p>`:``}
        </div>
      </div>
      <div class="header-right">
        ${r===`notification`?`<button class="icon-btn" id="header-notif-btn" aria-label="Notifications">
                ${s.bell(20)}
                ${c>0?`<span class="badge-dot"></span>`:``}
              </button>`:r===`filter`?`<button class="icon-btn" id="header-filter-btn" aria-label="Filters">
                ${s.sliders(20)}
              </button>`:r||``}
      </div>
    </header>
  `}function p(e,t=null){let n=e.querySelector(`#header-back-btn`);n&&n.addEventListener(`click`,()=>{o.goBack(t)});let r=e.querySelector(`#header-notif-btn`);r&&r.addEventListener(`click`,()=>{o.navigate(`notifications`)})}function ne(){return`
    <div class="screen-scroll-container no-nav">
      ${f({title:`Dealer Login`,subtitle:`CarZoo Partner Portal`,showBack:!0,fallbackBack:`role_select`})}

      <div style="padding: 24px 20px;">
        <div style="text-align: center; margin-bottom: 24px;">
          <div style="width: 56px; height: 56px; border-radius: 16px; background: #fff7ed; color: #ea580c; display: inline-flex; align-items: center; justify-content: center; font-size: 1.6rem; margin-bottom: 12px; box-shadow: var(--shadow-sm);">
            🏪
          </div>
          <h2 style="font-size: 1.3rem; font-weight: 800; color: var(--text-main);">Welcome, Dealer Partner</h2>
          <p style="font-size: 0.82rem; color: var(--text-muted); margin-top: 4px;">Sign in with your verified Dealer ID to access showroom dashboard.</p>
        </div>

        <form id="dealer-login-form">
          <div class="form-group">
            <label class="form-label" for="dealer-id-input">Dealer ID</label>
            <div class="input-addon-wrapper">
              <input 
                type="text" 
                id="dealer-id-input" 
                class="form-input" 
                placeholder="e.g. DLR-000123" 
                value="DLR-000123" 
                required 
                style="text-transform: uppercase; font-family: monospace; font-weight: 600;"
              />
            </div>
          </div>

          <div class="form-group">
            <div class="form-label">
              <span>Password</span>
              <a href="#" id="dealer-forgot-pwd" style="font-size: 0.76rem; color: var(--primary); text-decoration: none; font-weight: 600;">Forgot Password?</a>
            </div>
            <input 
              type="password" 
              id="dealer-password-input" 
              class="form-input" 
              placeholder="Enter your password" 
              value="demo123" 
              required 
            />
          </div>

          <button type="submit" class="btn btn-dealer btn-full" style="margin-top: 10px; padding: 14px;">
            <span>Login to Dashboard</span>
            ${s.chevronRight(18)}
          </button>

          <!-- Quick Demo Fill -->
          <div style="margin-top: 14px; text-align: center;">
            <button type="button" id="dealer-demo-btn" class="btn btn-outline btn-full btn-sm" style="font-size: 0.78rem;">
              ⚡ Quick Fill Demo (ABC Motors - DLR-000123)
            </button>
          </div>
        </form>

        <div style="margin-top: 32px; text-align: center; border-top: 1px solid var(--border-light); padding-top: 20px;">
          <p style="font-size: 0.84rem; color: var(--text-muted); margin-bottom: 12px;">New to CarZoo Marketplace?</p>
          <button id="dealer-to-register-btn" class="btn btn-outline btn-full" style="color: #ea580c; border-color: #ea580c;">
            <span>New Dealer? Register Showroom</span>
          </button>
        </div>
      </div>
    </div>
  `}function re(e){p(e,`role_select`);let t=e.querySelector(`#dealer-login-form`),n=e.querySelector(`#dealer-id-input`),r=e.querySelector(`#dealer-password-input`),i=e.querySelector(`#dealer-demo-btn`),a=e.querySelector(`#dealer-forgot-pwd`),s=e.querySelector(`#dealer-to-register-btn`);i&&i.addEventListener(`click`,()=>{n.value=`DLR-000123`,r.value=`demo123`,l(`Demo Dealer credentials filled!`,`info`)}),a&&a.addEventListener(`click`,e=>{e.preventDefault(),l(`Password reset link sent to registered owner email & mobile OTP.`,`info`)}),s&&s.addEventListener(`click`,()=>{o.navigate(`dealer_register`)}),t&&t.addEventListener(`submit`,e=>{e.preventDefault();let t=n.value.trim(),i=r.value;if(!t){l(`Please enter your Dealer ID`,`error`);return}o.loginDealer(t,i),l(`Welcome back to ${o.getState().currentDealer?.showroomName||`Dealer Dashboard`}!`,`success`)})}var m={step:1,ownerName:``,mobile:``,email:``,password:``,confirmPassword:``,showroomName:``,showroomAddress:``,city:`Mumbai`,state:`Maharashtra`,pincode:`400050`,contactNumber:``,businessProofName:`GST_Certificate_2026.pdf`,idProofName:`Owner_Aadhaar_PAN.pdf`,showroomImage:`https://images.unsplash.com/photo-1562141961-b5d1855d7f1d?auto=format&fit=crop&w=800&q=80`,generatedDealerId:``,isVerified:!1};function h(){let{step:e}=m;return`
    <div class="screen-scroll-container no-nav">
      ${f({title:`Dealer Registration`,subtitle:e<=3?`Step ${e} of 3`:`Verification Complete`,showBack:!0,fallbackBack:`dealer_login`})}

      <div style="padding: 20px;">
        ${e<=3?`
              <!-- Stepper -->
              <div class="stepper">
                <div class="step-item ${e>=1?`active`:``} ${e>1?`completed`:``}">
                  <div class="step-circle">${e>1?s.checkCircle(16):`1`}</div>
                  <span class="step-label">Basic</span>
                </div>
                <div class="step-item ${e>=2?`active`:``} ${e>2?`completed`:``}">
                  <div class="step-circle">${e>2?s.checkCircle(16):`2`}</div>
                  <span class="step-label">Showroom</span>
                </div>
                <div class="step-item ${e===3?`active`:``}">
                  <div class="step-circle">3</div>
                  <span class="step-label">Verify</span>
                </div>
              </div>
            `:``}

        ${e===1?ie():e===2?ae():e===3?oe():se()}
      </div>
    </div>
  `}function ie(){return`
    <div style="margin-bottom: 20px;">
      <h2 style="font-size: 1.15rem; font-weight: 700; color: var(--text-main);">Step 1 — Basic Information</h2>
      <p style="font-size: 0.8rem; color: var(--text-muted); margin-top: 3px;">Enter dealer owner contact and security credentials.</p>
    </div>

    <form id="dealer-reg-step1-form">
      <div class="form-group">
        <label class="form-label" for="owner-name">Owner Name</label>
        <input type="text" id="owner-name" class="form-input" placeholder="e.g. Ramesh Chandra" value="${m.ownerName||`Vikramaditya Rao`}" required />
      </div>

      <div class="form-group">
        <label class="form-label" for="owner-mobile">Mobile Number</label>
        <div class="input-addon-wrapper">
          <span class="input-prefix">+91</span>
          <input type="tel" id="owner-mobile" class="form-input" placeholder="98765 43210" value="${m.mobile||`98200 45678`}" required />
        </div>
      </div>

      <div class="form-group">
        <label class="form-label" for="owner-email">Email Address</label>
        <input type="email" id="owner-email" class="form-input" placeholder="owner@showroom.com" value="${m.email||`vikram@eliteautos.in`}" required />
      </div>

      <div class="form-group">
        <label class="form-label" for="reg-password">Password</label>
        <input type="password" id="reg-password" class="form-input" placeholder="At least 6 characters" value="${m.password||`dealer123`}" required minlength="6" />
      </div>

      <div class="form-group">
        <label class="form-label" for="reg-confirm-password">Confirm Password</label>
        <input type="password" id="reg-confirm-password" class="form-input" placeholder="Re-enter password" value="${m.confirmPassword||`dealer123`}" required minlength="6" />
      </div>

      <button type="submit" class="btn btn-dealer btn-full" style="margin-top: 10px;">
        <span>Continue to Showroom Details</span>
        ${s.chevronRight(18)}
      </button>
    </form>
  `}function ae(){return`
    <div style="margin-bottom: 20px;">
      <h2 style="font-size: 1.15rem; font-weight: 700; color: var(--text-main);">Step 2 — Showroom Information</h2>
      <p style="font-size: 0.8rem; color: var(--text-muted); margin-top: 3px;">Showroom location will be displayed to buyers in nearby searches.</p>
    </div>

    <form id="dealer-reg-step2-form">
      <div class="form-group">
        <label class="form-label" for="showroom-name">Showroom Name</label>
        <input type="text" id="showroom-name" class="form-input" placeholder="e.g. Elite Auto Hub" value="${m.showroomName||`Apex Motorcraft`}" required />
      </div>

      <div class="form-group">
        <label class="form-label" for="showroom-address">Showroom Address</label>
        <input type="text" id="showroom-address" class="form-input" placeholder="Plot 10, Auto Zone, Western Express" value="${m.showroomAddress||`Plot 45, Prime Auto Plaza, Bandra West`}" required />
      </div>

      <div class="form-row">
        <div class="form-group">
          <label class="form-label" for="showroom-city">City</label>
          <input type="text" id="showroom-city" class="form-input" value="${m.city||`Mumbai`}" required />
        </div>
        <div class="form-group">
          <label class="form-label" for="showroom-state">State</label>
          <input type="text" id="showroom-state" class="form-input" value="${m.state||`Maharashtra`}" required />
        </div>
      </div>

      <div class="form-row">
        <div class="form-group">
          <label class="form-label" for="showroom-pincode">Pincode</label>
          <input type="text" id="showroom-pincode" class="form-input" value="${m.pincode||`400050`}" required />
        </div>
        <div class="form-group">
          <label class="form-label" for="showroom-contact">Contact Number</label>
          <input type="tel" id="showroom-contact" class="form-input" placeholder="Showroom desk" value="${m.contactNumber||`+91 22 2640 9999`}" required />
        </div>
      </div>

      <div style="display: flex; gap: 10px; margin-top: 14px;">
        <button type="button" id="reg-step2-back" class="btn btn-outline" style="flex: 1;">
          ${s.arrowLeft(18)} Back
        </button>
        <button type="submit" class="btn btn-dealer" style="flex: 2;">
          <span>Next: Verification</span>
          ${s.chevronRight(18)}
        </button>
      </div>
    </form>
  `}function oe(){return`
    <div style="margin-bottom: 20px;">
      <h2 style="font-size: 1.15rem; font-weight: 700; color: var(--text-main);">Step 3 — Business Verification</h2>
      <p style="font-size: 0.8rem; color: var(--text-muted); margin-top: 3px;">Upload credentials for the <strong>Verified Dealer</strong> badge.</p>
    </div>

    <form id="dealer-reg-step3-form">
      <!-- Upload 1: Business / Ownership Proof -->
      <div class="form-group">
        <label class="form-label">Business / Ownership Proof</label>
        <div style="border: 2px dashed var(--border-light); border-radius: var(--radius-md); padding: 16px; text-align: center; background: var(--bg-surface);">
          <div style="color: var(--primary); margin-bottom: 6px;">${s.fileText(24)}</div>
          <p style="font-size: 0.82rem; font-weight: 600; color: var(--text-main);">${m.businessProofName}</p>
          <p style="font-size: 0.7rem; color: var(--accent-verified); font-weight: 600; margin-top: 2px;">✓ Attached (GSTIN / Trade License)</p>
        </div>
      </div>

      <!-- Upload 2: Identity Proof -->
      <div class="form-group">
        <label class="form-label">Identity Proof (Aadhaar / PAN)</label>
        <div style="border: 2px dashed var(--border-light); border-radius: var(--radius-md); padding: 16px; text-align: center; background: var(--bg-surface);">
          <div style="color: var(--accent-bike); margin-bottom: 6px;">${s.shieldCheck(24)}</div>
          <p style="font-size: 0.82rem; font-weight: 600; color: var(--text-main);">${m.idProofName}</p>
          <p style="font-size: 0.7rem; color: var(--accent-verified); font-weight: 600; margin-top: 2px;">✓ Attached (Govt ID Verified)</p>
        </div>
      </div>

      <!-- Upload 3: Showroom Image -->
      <div class="form-group">
        <label class="form-label">Showroom Image</label>
        <div style="position: relative; border-radius: var(--radius-md); overflow: hidden; height: 110px; background: #e2e8f0;">
          <img src="${m.showroomImage}" alt="Showroom" style="width: 100%; height: 100%; object-fit: cover;" />
          <div style="position: absolute; bottom: 8px; right: 8px; background: rgba(0,0,0,0.6); color: white; padding: 4px 8px; border-radius: 6px; font-size: 0.7rem;">
            ✓ Uploaded
          </div>
        </div>
      </div>

      <div style="display: flex; gap: 10px; margin-top: 20px;">
        <button type="button" id="reg-step3-back" class="btn btn-outline" style="flex: 1;">
          ${s.arrowLeft(18)} Back
        </button>
        <button type="submit" id="submit-verification-btn" class="btn btn-dealer" style="flex: 2;">
          <span>Submit for Verification</span>
          ${s.shieldCheck(18)}
        </button>
      </div>
    </form>
  `}function se(){return`
    <div style="text-align: center; padding: 24px 10px;">
      <div style="width: 72px; height: 72px; border-radius: 50%; background: #ecfdf5; color: #059669; display: inline-flex; align-items: center; justify-content: center; font-size: 2rem; margin-bottom: 16px; box-shadow: 0 4px 12px rgba(5, 150, 105, 0.2);">
        ${s.checkCircle(38)}
      </div>

      <h2 style="font-size: 1.3rem; font-weight: 800; color: var(--text-main); margin-bottom: 8px;">
        Registration Verified!
      </h2>
      <p style="font-size: 0.85rem; color: var(--text-muted); line-height: 1.4; margin-bottom: 20px;">
        "Your dealer registration has been submitted for verification."
      </p>

      <!-- Simulated Instant Verification & Generated Dealer ID -->
      <div style="background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%); color: white; border-radius: 16px; padding: 20px; margin-bottom: 24px; box-shadow: var(--shadow-md);">
        <p style="font-size: 0.76rem; color: #94a3b8; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 6px;">Your Dealer ID has been generated</p>
        <div style="font-size: 1.8rem; font-weight: 800; font-family: monospace; color: #fb923c; letter-spacing: 2px;">
          ${m.generatedDealerId}
        </div>
        <p style="font-size: 0.74rem; color: #10b981; margin-top: 8px; font-weight: 600;">
          ✓ Status: CarZoo Verified Dealer
        </p>
      </div>

      <!-- Password confirm or reset -->
      <div style="background: var(--bg-surface); border: 1px solid var(--border-light); border-radius: 14px; padding: 16px; text-align: left; margin-bottom: 24px;">
        <label class="form-label" style="margin-bottom: 8px;">Your Registered Password</label>
        <div style="display: flex; align-items: center; justify-content: space-between; font-size: 0.9rem; color: var(--text-main);">
          <span>•••••••• (${m.password||`dealer123`})</span>
          <span style="font-size: 0.76rem; color: #059669; font-weight: 600;">Secured</span>
        </div>
      </div>

      <button id="dealer-go-dashboard-btn" class="btn btn-dealer btn-full" style="padding: 14px; font-size: 0.98rem;">
        <span>Enter Dealer Dashboard</span>
        ${s.chevronRight(18)}
      </button>
    </div>
  `}function g(e){p(e,`dealer_login`);let t=e.querySelector(`#dealer-reg-step1-form`);t&&t.addEventListener(`submit`,t=>{if(t.preventDefault(),m.ownerName=e.querySelector(`#owner-name`).value.trim(),m.mobile=e.querySelector(`#owner-mobile`).value.trim(),m.email=e.querySelector(`#owner-email`).value.trim(),m.password=e.querySelector(`#reg-password`).value,m.confirmPassword=e.querySelector(`#reg-confirm-password`).value,m.password!==m.confirmPassword){l(`Passwords do not match. Please verify.`,`error`);return}m.step=2,e.innerHTML=h(),g(e)});let n=e.querySelector(`#dealer-reg-step2-form`),r=e.querySelector(`#reg-step2-back`);r&&r.addEventListener(`click`,()=>{m.step=1,e.innerHTML=h(),g(e)}),n&&n.addEventListener(`submit`,t=>{t.preventDefault(),m.showroomName=e.querySelector(`#showroom-name`).value.trim(),m.showroomAddress=e.querySelector(`#showroom-address`).value.trim(),m.city=e.querySelector(`#showroom-city`).value.trim(),m.state=e.querySelector(`#showroom-state`).value.trim(),m.pincode=e.querySelector(`#showroom-pincode`).value.trim(),m.contactNumber=e.querySelector(`#showroom-contact`).value.trim(),m.step=3,e.innerHTML=h(),g(e)});let i=e.querySelector(`#dealer-reg-step3-form`),a=e.querySelector(`#reg-step3-back`);a&&a.addEventListener(`click`,()=>{m.step=2,e.innerHTML=h(),g(e)}),i&&i.addEventListener(`submit`,t=>{t.preventDefault(),m.generatedDealerId=o.registerDealer({showroomName:m.showroomName,ownerName:m.ownerName,phone:m.mobile,email:m.email,address:m.showroomAddress,city:m.city,state:m.state,pincode:m.pincode,image:m.showroomImage}).id,m.isVerified=!0,m.step=4,l(`Registration submitted & verified successfully!`,`success`),e.innerHTML=h(),g(e)});let s=e.querySelector(`#dealer-go-dashboard-btn`);s&&s.addEventListener(`click`,()=>{o.navigate(`dealer_dashboard`)})}function _(e){let t=o.getState(),n=t.role;if(!n||t.activeScreen===`splash`||t.activeScreen===`role_select`||t.activeScreen.includes(`auth`)||t.activeScreen.includes(`reg`))return``;if(n===`dealer`){let n=t.enquiries.filter(e=>e.status===`New`).length;return`
      <nav class="bottom-nav">
        <button class="nav-item ${e===`dealer_dashboard`?`active`:``}" data-screen="dealer_dashboard">
          <div class="nav-icon-wrapper">${s.home(20)}</div>
          <span>Home</span>
        </button>
        <button class="nav-item ${e===`dealer_vehicles`?`active`:``}" data-screen="dealer_vehicles">
          <div class="nav-icon-wrapper">${s.car(20)}</div>
          <span>Vehicles</span>
        </button>
        <button class="nav-item ${e===`dealer_enquiries`?`active`:``}" data-screen="dealer_enquiries">
          <div class="nav-icon-wrapper">
            ${s.messageCircle(20)}
            ${n>0?`<span class="nav-badge">${n}</span>`:``}
          </div>
          <span>Enquiries</span>
        </button>
        <button class="nav-item ${e===`dealer_subscription`?`active`:``}" data-screen="dealer_subscription">
          <div class="nav-icon-wrapper">${s.creditCard(20)}</div>
          <span>Plan</span>
        </button>
        <button class="nav-item ${e===`dealer_profile`?`active`:``}" data-screen="dealer_profile">
          <div class="nav-icon-wrapper">${s.building(20)}</div>
          <span>Profile</span>
        </button>
      </nav>
    `}if(n===`buyer`){let n=t.wishlist.length,r=t.compareList.length;return`
      <nav class="bottom-nav">
        <button class="nav-item ${e===`buyer_home`?`active`:``}" data-screen="buyer_home">
          <div class="nav-icon-wrapper">${s.home(20)}</div>
          <span>Home</span>
        </button>
        <button class="nav-item ${e===`buyer_search`?`active`:``}" data-screen="buyer_search">
          <div class="nav-icon-wrapper">${s.search(20)}</div>
          <span>Search</span>
        </button>
        <button class="nav-item ${e===`buyer_wishlist`?`active`:``}" data-screen="buyer_wishlist">
          <div class="nav-icon-wrapper">
            ${s.heart(20)}
            ${n>0?`<span class="nav-badge">${n}</span>`:``}
          </div>
          <span>Wishlist</span>
        </button>
        <button class="nav-item ${e===`buyer_compare`?`active`:``}" data-screen="buyer_compare">
          <div class="nav-icon-wrapper">
            ${s.repeat(20)}
            ${r>0?`<span class="nav-badge">${r}</span>`:``}
          </div>
          <span>Compare</span>
        </button>
        <button class="nav-item ${e===`buyer_profile`?`active`:``}" data-screen="buyer_profile">
          <div class="nav-icon-wrapper">${s.user(20)}</div>
          <span>Profile</span>
        </button>
      </nav>
    `}return``}function v(e){e.querySelectorAll(`.bottom-nav .nav-item`).forEach(e=>{e.addEventListener(`click`,()=>{let t=e.getAttribute(`data-screen`);t&&o.navigate(t)})})}function ce(){let e=o.getState(),t=e.currentDealer||{id:`DLR-000123`,showroomName:`ABC Motors`,city:`New Delhi`},n=e.vehicles.filter(e=>e.dealerId===t.id||!e.dealerId),r=n.length,i=n.filter(e=>e.status===`Available`).length,a=n.filter(e=>e.status===`Sold`).length,c=e.enquiries.filter(e=>e.dealerId===t.id||!e.dealerId),l=c.length,u=c.filter(e=>e.status===`New`).length,d=e.testDrives.filter(e=>e.dealerId===t.id||!e.dealerId).filter(e=>e.status===`Pending`).length,ee=e.notifications.filter(e=>e.forRole===`dealer`&&e.unread).length;return`
    <div class="screen-scroll-container">
      <!-- Dealer Hero Banner -->
      <div class="dealer-hero">
        <div class="dealer-hero-top">
          <div class="dealer-header-badge">
            ${s.building(14)}
            <span>Showroom Partner</span>
          </div>

          <div style="display: flex; gap: 8px;">
            <button class="icon-btn" id="dealer-notif-btn" style="background: rgba(255,255,255,0.12); border-color: rgba(255,255,255,0.2); color: white;" aria-label="Notifications">
              ${s.bell(18)}
              ${ee>0?`<span class="badge-dot"></span>`:``}
            </button>
            <button class="icon-btn" id="dealer-logout-btn" style="background: rgba(255,255,255,0.12); border-color: rgba(255,255,255,0.2); color: #fca5a5;" title="Switch Role / Logout">
              ${s.logOut(18)}
            </button>
          </div>
        </div>

        <div class="dealer-showroom-name">
          <span>Welcome, ${t.showroomName}</span>
          ${t.verified?`<span title="Verified Dealer" style="color: #10b981;">${s.shieldCheck(20)}</span>`:``}
        </div>

        <div style="display: flex; align-items: center; justify-content: space-between; margin-top: 8px;">
          <span class="dealer-id-tag">ID: ${t.id}</span>
          <span style="font-size: 0.74rem; color: #94a3b8; display: flex; align-items: center; gap: 4px;">
            ${s.mapPin(12)} ${t.city}
          </span>
        </div>
      </div>

      <!-- 4 Summary Stat Cards -->
      <div class="dealer-stats-grid">
        <div class="stat-card" id="card-total-vehicles">
          <div class="stat-icon total">${s.car(20)}</div>
          <div class="stat-val">${r}</div>
          <div class="stat-lbl">Total Vehicles</div>
        </div>

        <div class="stat-card" id="card-avail-vehicles">
          <div class="stat-icon available">${s.checkCircle(20)}</div>
          <div class="stat-val">${i}</div>
          <div class="stat-lbl">Available Vehicles</div>
        </div>

        <div class="stat-card" id="card-sold-vehicles">
          <div class="stat-icon sold">${s.tag(20)}</div>
          <div class="stat-val">${a}</div>
          <div class="stat-lbl">Sold Vehicles</div>
        </div>

        <div class="stat-card" id="card-enquiries">
          <div class="stat-icon enquiries">${s.messageCircle(20)}</div>
          <div class="stat-val">${l}</div>
          <div class="stat-lbl">
            Enquiries
            ${u>0?`<span style="color: #ea580c; font-weight: 700;"> (${u} New)</span>`:``}
          </div>
        </div>
      </div>

      <!-- Main Actions Grid -->
      <div class="section-title-row">
        <h2 class="section-title">Showroom Management</h2>
        <span style="font-size: 0.72rem; color: var(--text-muted); font-weight: 600;">8 Tools</span>
      </div>

      <div class="action-menu-grid">
        <!-- 1. Add Vehicle -->
        <div class="action-card" id="action-add-vehicle" role="button">
          <div class="action-card-icon" style="background: #fff7ed; color: #ea580c;">
            ${s.plus(22)}
          </div>
          <div>
            <div class="action-card-title">Add Vehicle</div>
            <div class="action-card-desc">List Car or Bike</div>
          </div>
        </div>

        <!-- 2. My Vehicles -->
        <div class="action-card" id="action-my-vehicles" role="button">
          <div class="action-card-icon" style="background: #eff6ff; color: #2563eb;">
            ${s.car(22)}
          </div>
          <div>
            <div class="action-card-title">My Vehicles</div>
            <div class="action-card-desc">${i} Active</div>
          </div>
        </div>

        <!-- 3. Sold Vehicles -->
        <div class="action-card" id="action-sold-vehicles" role="button">
          <div class="action-card-icon" style="background: #fef2f2; color: #dc2626;">
            ${s.tag(22)}
          </div>
          <div>
            <div class="action-card-title">Sold Vehicles</div>
            <div class="action-card-desc">${a} Completed</div>
          </div>
        </div>

        <!-- 4. Customer Enquiries -->
        <div class="action-card" id="action-enquiries" role="button">
          <div class="action-card-icon" style="background: #fdf2f8; color: #db2777;">
            ${s.messageCircle(22)}
          </div>
          <div>
            <div class="action-card-title">Customer Enquiries</div>
            <div class="action-card-desc">${u} Unattended</div>
          </div>
        </div>

        <!-- 5. Test Drive Requests -->
        <div class="action-card" id="action-test-drives" role="button">
          <div class="action-card-icon" style="background: #f0fdf4; color: #16a34a;">
            ${s.calendar(22)}
          </div>
          <div>
            <div class="action-card-title">Test Drive Requests</div>
            <div class="action-card-desc">${d} Pending</div>
          </div>
        </div>

        <!-- 6. Showroom Profile -->
        <div class="action-card" id="action-profile" role="button">
          <div class="action-card-icon" style="background: #f5f3ff; color: #7c3aed;">
            ${s.building(22)}
          </div>
          <div>
            <div class="action-card-title">Showroom Profile</div>
            <div class="action-card-desc">Working Hours & Info</div>
          </div>
        </div>

        <!-- 7. Subscription -->
        <div class="action-card" id="action-subscription" role="button">
          <div class="action-card-icon" style="background: #ecfdf5; color: #059669;">
            ${s.creditCard(22)}
          </div>
          <div>
            <div class="action-card-title">Subscription</div>
            <div class="action-card-desc">${e.dealerSubscription.status}</div>
          </div>
        </div>

        <!-- 8. Settings -->
        <div class="action-card" id="action-settings" role="button">
          <div class="action-card-icon" style="background: #f1f5f9; color: #475569;">
            ${s.sliders(22)}
          </div>
          <div>
            <div class="action-card-title">Settings</div>
            <div class="action-card-desc">Notifications & Sync</div>
          </div>
        </div>
      </div>

      <!-- Quick Add Banner -->
      <div style="margin: 0 16px 20px; background: linear-gradient(135deg, #f97316 0%, #ea580c 100%); border-radius: 16px; padding: 18px; color: white; display: flex; align-items: center; justify-content: space-between; box-shadow: 0 4px 14px rgba(249, 115, 22, 0.3);">
        <div>
          <h3 style="font-size: 1rem; font-weight: 800; margin-bottom: 2px;">Have a new vehicle in stock?</h3>
          <p style="font-size: 0.74rem; opacity: 0.9;">Reach 10,000+ local buyers in minutes</p>
        </div>
        <button id="quick-add-vehicle-btn" class="btn" style="background: white; color: #ea580c; padding: 8px 16px; font-size: 0.8rem; border-radius: 99px;">
          + Add Now
        </button>
      </div>
    </div>

    ${_(`dealer_dashboard`)}
  `}function le(e){v(e);let t=e.querySelector(`#dealer-notif-btn`);t&&t.addEventListener(`click`,()=>o.navigate(`notifications`));let n=e.querySelector(`#dealer-logout-btn`);n&&n.addEventListener(`click`,()=>o.logout()),e.querySelector(`#card-total-vehicles`)?.addEventListener(`click`,()=>o.navigate(`dealer_vehicles`,{tab:`all`})),e.querySelector(`#card-avail-vehicles`)?.addEventListener(`click`,()=>o.navigate(`dealer_vehicles`,{tab:`available`})),e.querySelector(`#card-sold-vehicles`)?.addEventListener(`click`,()=>o.navigate(`dealer_vehicles`,{tab:`sold`})),e.querySelector(`#card-enquiries`)?.addEventListener(`click`,()=>o.navigate(`dealer_enquiries`)),e.querySelector(`#action-add-vehicle`)?.addEventListener(`click`,()=>o.navigate(`dealer_add_vehicle`)),e.querySelector(`#quick-add-vehicle-btn`)?.addEventListener(`click`,()=>o.navigate(`dealer_add_vehicle`)),e.querySelector(`#action-my-vehicles`)?.addEventListener(`click`,()=>o.navigate(`dealer_vehicles`,{tab:`available`})),e.querySelector(`#action-sold-vehicles`)?.addEventListener(`click`,()=>o.navigate(`dealer_vehicles`,{tab:`sold`})),e.querySelector(`#action-enquiries`)?.addEventListener(`click`,()=>o.navigate(`dealer_enquiries`)),e.querySelector(`#action-test-drives`)?.addEventListener(`click`,()=>o.navigate(`dealer_test_drives`)),e.querySelector(`#action-profile`)?.addEventListener(`click`,()=>o.navigate(`dealer_profile`)),e.querySelector(`#action-subscription`)?.addEventListener(`click`,()=>o.navigate(`dealer_subscription`)),e.querySelector(`#action-settings`)?.addEventListener(`click`,()=>o.navigate(`dealer_profile`))}var y=`Car`,b=[`https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=800&q=80`,`https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=800&q=80`];function x(){let e=new Date().getFullYear();return`
    <div class="screen-scroll-container no-nav">
      ${f({title:`Add New Vehicle`,subtitle:`List on CarZoo Marketplace`,showBack:!0,fallbackBack:`dealer_dashboard`})}

      <div style="padding: 20px;">
        <!-- Vehicle Type Switcher -->
        <div style="margin-bottom: 20px;">
          <label class="form-label" style="margin-bottom: 8px;">Vehicle Category</label>
          <div class="tab-pills" id="veh-type-pills">
            <button type="button" class="tab-pill ${y===`Car`?`active`:``}" data-type="Car">
              🚗 Car Listing
            </button>
            <button type="button" class="tab-pill ${y===`Bike`?`active`:``}" data-type="Bike">
              🏍️ Bike Listing
            </button>
          </div>
        </div>

        <form id="add-vehicle-form">
          <!-- 1. BASIC DETAILS -->
          <div style="margin-bottom: 24px; border-bottom: 1px solid var(--border-light); padding-bottom: 16px;">
            <h2 style="font-size: 0.95rem; font-weight: 700; color: var(--primary); margin-bottom: 12px; display: flex; align-items: center; gap: 6px;">
              ${s.fileText(16)} Basic Details
            </h2>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="v-brand">Brand</label>
                <input type="text" id="v-brand" class="form-input" placeholder="${y===`Car`?`e.g. Hyundai`:`e.g. Royal Enfield`}" value="${y===`Car`?`Hyundai`:`Royal Enfield`}" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="v-model">Model</label>
                <input type="text" id="v-model" class="form-input" placeholder="${y===`Car`?`e.g. Verna`:`e.g. Hunter 350`}" value="${y===`Car`?`Verna`:`Hunter 350`}" required />
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="v-variant">Variant</label>
              <input type="text" id="v-variant" class="form-input" placeholder="e.g. SX (O) Turbo DCT" value="${y===`Car`?`SX (O) 1.5 Turbo DCT`:`Metro Dapper White`}" required />
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="v-mfg-year">Manufacturing Year</label>
                <input type="number" id="v-mfg-year" class="form-input" min="2005" max="${e}" value="2023" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="v-reg-year">Registration Year</label>
                <input type="number" id="v-reg-year" class="form-input" min="2005" max="${e}" value="2023" required />
              </div>
            </div>
          </div>

          <!-- 2. VEHICLE DETAILS -->
          <div style="margin-bottom: 24px; border-bottom: 1px solid var(--border-light); padding-bottom: 16px;">
            <h2 style="font-size: 0.95rem; font-weight: 700; color: var(--primary); margin-bottom: 12px; display: flex; align-items: center; gap: 6px;">
              ${s.gauge(16)} Vehicle Technical Specs
            </h2>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="v-fuel">Fuel Type</label>
                <select id="v-fuel" class="form-select">
                  <option value="Petrol" selected>Petrol</option>
                  <option value="Diesel">Diesel</option>
                  <option value="CNG">CNG</option>
                  <option value="Electric">Electric</option>
                  <option value="Hybrid">Hybrid</option>
                </select>
              </div>

              <div class="form-group">
                <label class="form-label" for="v-transmission">Transmission</label>
                <select id="v-transmission" class="form-select">
                  <option value="Automatic" selected>Automatic</option>
                  <option value="Manual">Manual</option>
                </select>
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="v-km">KM Driven</label>
                <input type="number" id="v-km" class="form-input" placeholder="e.g. 18500" value="18500" required />
              </div>

              <div class="form-group">
                <label class="form-label" for="v-owners">No. of Owners</label>
                <select id="v-owners" class="form-select">
                  <option value="1" selected>1st Owner</option>
                  <option value="2">2nd Owner</option>
                  <option value="3">3rd Owner</option>
                  <option value="4">4+ Owners</option>
                </select>
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="v-color">Color</label>
                <input type="text" id="v-color" class="form-input" placeholder="e.g. Starry Black" value="Abyss Black" required />
              </div>

              <div class="form-group">
                <label class="form-label" for="v-engine">Engine / CC</label>
                <input type="text" id="v-engine" class="form-input" placeholder="e.g. 1498 cc" value="${y===`Car`?`1482 cc Turbo`:`349 cc J-Series`}" required />
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="v-reg-number">Registration Number</label>
              <input type="text" id="v-reg-number" class="form-input" placeholder="e.g. MH 02 AB 1234" value="MH 02 ER 5566" style="text-transform: uppercase;" required />
            </div>
          </div>

          <!-- 3. PRICING & LOCATION -->
          <div style="margin-bottom: 24px; border-bottom: 1px solid var(--border-light); padding-bottom: 16px;">
            <h2 style="font-size: 0.95rem; font-weight: 700; color: var(--primary); margin-bottom: 12px; display: flex; align-items: center; gap: 6px;">
              ${s.tag(16)} Pricing & Showroom Location
            </h2>

            <div class="form-group">
              <label class="form-label" for="v-price">Selling Price (₹)</label>
              <div class="input-addon-wrapper">
                <span class="input-prefix">₹</span>
                <input type="number" id="v-price" class="form-input" placeholder="1250000" value="${y===`Car`?`1350000`:`165000`}" required />
              </div>
            </div>

            <div class="form-group" style="flex-direction: row; align-items: center; justify-content: space-between; background: var(--bg-surface); padding: 12px; border-radius: var(--radius-md); border: 1px solid var(--border-light);">
              <div>
                <div style="font-size: 0.88rem; font-weight: 600; color: var(--text-main);">Price Negotiable?</div>
                <div style="font-size: 0.72rem; color: var(--text-muted);">Displays "Negotiable" badge to attract buyers</div>
              </div>
              <input type="checkbox" id="v-negotiable" checked style="width: 20px; height: 20px; accent-color: var(--primary);" />
            </div>

            <div class="form-row" style="margin-top: 14px;">
              <div class="form-group">
                <label class="form-label" for="v-city">City</label>
                <input type="text" id="v-city" class="form-input" value="${o.getState().currentDealer?.city||`Mumbai`}" required />
              </div>

              <div class="form-group">
                <label class="form-label" for="v-state">State</label>
                <input type="text" id="v-state" class="form-input" value="${o.getState().currentDealer?.state||`Maharashtra`}" required />
              </div>
            </div>
          </div>

          <!-- 4. DESCRIPTION -->
          <div class="form-group" style="margin-bottom: 24px;">
            <label class="form-label" for="v-desc">Description</label>
            <textarea id="v-desc" class="form-textarea" placeholder="Highlight vehicle condition, service history, extra accessories, warranty details..." rows="3">Mint condition single owner vehicle with zero accidental record. Complete authorized dealer service records available. Valid bumper to bumper insurance.</textarea>
          </div>

          <!-- 5. IMAGES & VIDEO UPLOAD -->
          <div style="margin-bottom: 24px; border-bottom: 1px solid var(--border-light); padding-bottom: 16px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
              <label class="form-label" style="margin-bottom: 0;">Vehicle Images & Media</label>
              <button type="button" id="v-preset-images-btn" style="background: none; border: none; font-size: 0.76rem; color: var(--primary); font-weight: 600; cursor: pointer;">
                + Add Preset Photos
              </button>
            </div>

            <div style="display: flex; gap: 10px; overflow-x: auto; padding-bottom: 8px;" id="images-preview-row">
              ${b.map((e,t)=>`
                <div style="position: relative; width: 90px; height: 70px; border-radius: 8px; overflow: hidden; flex-shrink: 0; border: 1px solid var(--border-light);">
                  <img src="${e}" alt="Vehicle" style="width: 100%; height: 100%; object-fit: cover;" />
                  <span style="position: absolute; bottom: 2px; left: 4px; font-size: 0.62rem; color: white; background: rgba(0,0,0,0.6); padding: 1px 4px; border-radius: 3px;">#${t+1}</span>
                </div>
              `).join(``)}
              <div id="trigger-add-photo" style="width: 90px; height: 70px; border: 2px dashed var(--border-light); border-radius: 8px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; color: var(--primary); cursor: pointer; flex-shrink: 0; background: var(--bg-surface);">
                ${s.plus(20)}
                <span style="font-size: 0.68rem; font-weight: 600;">Add Photos</span>
              </div>
            </div>

            <!-- Optional Video Upload UI -->
            <div style="margin-top: 12px; padding: 10px 14px; background: var(--bg-subtle); border-radius: var(--radius-md); display: flex; align-items: center; justify-content: space-between;">
              <div style="display: flex; align-items: center; gap: 8px;">
                <span style="color: #64748b;">📹</span>
                <div>
                  <div style="font-size: 0.78rem; font-weight: 600;">Walkaround Video (Optional)</div>
                  <div style="font-size: 0.68rem; color: var(--text-muted);">Increase buyer trust by 40%</div>
                </div>
              </div>
              <button type="button" class="btn btn-outline btn-sm" id="btn-upload-video" style="padding: 4px 10px; font-size: 0.72rem;">Upload</button>
            </div>
          </div>

          <!-- 6. DOCUMENTS CHECKLIST -->
          <div style="margin-bottom: 24px;">
            <label class="form-label" style="margin-bottom: 8px;">Vehicle Documents</label>
            <div style="display: flex; flex-direction: column; gap: 8px;">
              <label style="display: flex; align-items: center; gap: 10px; font-size: 0.82rem; background: var(--bg-surface); padding: 10px 12px; border-radius: var(--radius-md); border: 1px solid var(--border-light);">
                <input type="checkbox" id="doc-rc" checked style="accent-color: var(--primary); width: 16px; height: 16px;" />
                <span>Original Registration Certificate (RC) available</span>
              </label>

              <label style="display: flex; align-items: center; gap: 10px; font-size: 0.82rem; background: var(--bg-surface); padding: 10px 12px; border-radius: var(--radius-md); border: 1px solid var(--border-light);">
                <input type="checkbox" id="doc-insurance" checked style="accent-color: var(--primary); width: 16px; height: 16px;" />
                <span>Valid Comprehensive Insurance copy</span>
              </label>

              <label style="display: flex; align-items: center; gap: 10px; font-size: 0.82rem; background: var(--bg-surface); padding: 10px 12px; border-radius: var(--radius-md); border: 1px solid var(--border-light);">
                <input type="checkbox" id="doc-puc" checked style="accent-color: var(--primary); width: 16px; height: 16px;" />
                <span>Pollution Under Control (PUC) Certificate</span>
              </label>
            </div>
          </div>

          <!-- Submission Button -->
          <button type="submit" class="btn btn-dealer btn-full" style="padding: 15px; font-size: 1rem; margin-bottom: 20px;">
            <span>Publish Vehicle Listing</span>
            ${s.checkCircle(20)}
          </button>
        </form>
      </div>
    </div>
  `}function S(e){p(e,`dealer_dashboard`),e.querySelectorAll(`#veh-type-pills .tab-pill`).forEach(t=>{t.addEventListener(`click`,()=>{y=t.getAttribute(`data-type`),b=y===`Bike`?[`https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=800&q=80`,`https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?auto=format&fit=crop&w=800&q=80`]:[`https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=800&q=80`,`https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=800&q=80`],e.innerHTML=x(),S(e)})}),e.querySelector(`#trigger-add-photo`)?.addEventListener(`click`,()=>{l(`Photo added from camera roll`,`success`)}),e.querySelector(`#v-preset-images-btn`)?.addEventListener(`click`,()=>{b.push(`https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=800&q=80`),l(`Interior & engine photos added`,`info`),e.innerHTML=x(),S(e)}),e.querySelector(`#btn-upload-video`)?.addEventListener(`click`,()=>{l(`Walkaround 4K video attached successfully`,`success`)});let t=e.querySelector(`#add-vehicle-form`);t&&t.addEventListener(`submit`,t=>{t.preventDefault(),o.addVehicle({type:y,brand:e.querySelector(`#v-brand`).value.trim(),model:e.querySelector(`#v-model`).value.trim(),variant:e.querySelector(`#v-variant`).value.trim(),year:e.querySelector(`#v-mfg-year`).value,regYear:e.querySelector(`#v-reg-year`).value,fuel:e.querySelector(`#v-fuel`).value,transmission:e.querySelector(`#v-transmission`).value,kmDriven:e.querySelector(`#v-km`).value,owners:e.querySelector(`#v-owners`).value,color:e.querySelector(`#v-color`).value.trim(),engineCC:e.querySelector(`#v-engine`).value.trim(),regNumber:e.querySelector(`#v-reg-number`).value.trim(),price:e.querySelector(`#v-price`).value,isNegotiable:e.querySelector(`#v-negotiable`).checked,city:e.querySelector(`#v-city`).value.trim(),state:e.querySelector(`#v-state`).value.trim(),description:e.querySelector(`#v-desc`).value.trim(),hasRC:e.querySelector(`#doc-rc`).checked,insuranceDetails:`Comprehensive Valid`,images:b}),l(`Vehicle listed successfully.`,`success`),o.navigate(`dealer_vehicles`,{tab:`available`})})}function C(e){return e>=1e7?`₹${(e/1e7).toFixed(2)} Cr`:e>=1e5?`₹${(e/1e5).toFixed(2)} Lakh`:`₹${e.toLocaleString(`en-IN`)}`}function w(e){return`${e.toLocaleString(`en-IN`)} km`}function T(e,{showWishlist:t=!0,compact:n=!1}={}){let r=o.isInWishlist(e.id),i=e.status===`Sold`,a=e.images?.[0]||`https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=600&q=80`;return`
    <div class="vehicle-card" data-vehicle-id="${e.id}">
      <div class="card-img-wrap">
        <img class="card-img" src="${a}" alt="${e.brand} ${e.model}" loading="lazy" />
        
        <div class="card-floating-badge">
          ${i?`<span class="badge badge-sold">🔴 SOLD</span>`:e.type===`Car`?`<span class="badge badge-car">🚗 Car</span>`:`<span class="badge badge-bike">🏍️ Bike</span>`}
        </div>

        ${t&&!i?`<button class="card-wishlist-btn ${r?`active`:``}" data-wishlist-id="${e.id}" title="Wishlist">
                ${s.heart(18,r)}
              </button>`:``}
      </div>

      <div class="vehicle-card-body">
        <div class="vehicle-card-title">${e.year} ${e.brand} ${e.model}</div>
        <div class="vehicle-card-variant">${e.variant||``}</div>

        <div class="vehicle-spec-pills">
          <span class="spec-pill">${s.gauge(13)} ${w(e.kmDriven)}</span>
          <span class="spec-pill">${s.fuel(13)} ${e.fuel}</span>
          <span class="spec-pill">${e.transmission}</span>
        </div>

        <div class="card-footer-row">
          <div>
            <div class="vehicle-card-price">${C(e.price)}</div>
            ${e.isNegotiable?`<span style="font-size: 0.68rem; color: #059669; font-weight: 600;">Negotiable</span>`:``}
          </div>
          <div class="dealer-tag-small">
            ${s.mapPin(12)}
            <span>${e.city||e.dealerLocation}</span>
            ${e.verifiedDealer?`<span title="Verified Dealer" style="color: #059669;">${s.shieldCheck(14)}</span>`:``}
          </div>
        </div>
      </div>
    </div>
  `}function ue(e){e.querySelectorAll(`.vehicle-card`).forEach(e=>{e.addEventListener(`click`,t=>{if(t.target.closest(`.card-wishlist-btn`))return;let n=e.getAttribute(`data-vehicle-id`);n&&o.navigate(`buyer_vehicle_detail`,{vehicleId:n})})}),e.querySelectorAll(`.card-wishlist-btn`).forEach(e=>{e.addEventListener(`click`,t=>{t.stopPropagation();let n=e.getAttribute(`data-wishlist-id`);n&&o.toggleWishlist(n)})})}function E(){let e=o.getState(),t=e.currentDealer||{id:`DLR-000123`},n=e.screenParams?.tab||`all`,r=e.vehicles.filter(e=>e.dealerId===t.id||!e.dealerId),i=r;n===`available`?i=r.filter(e=>e.status===`Available`):n===`sold`&&(i=r.filter(e=>e.status===`Sold`));let a=r.length,c=r.filter(e=>e.status===`Available`).length,l=r.filter(e=>e.status===`Sold`).length;return`
    <div class="screen-scroll-container">
      ${f({title:`Inventory & Listings`,subtitle:`${a} Total Vehicles`,showBack:!0,fallbackBack:`dealer_dashboard`,rightAction:`
          <button class="icon-btn" id="dealer-add-veh-header-btn" title="Add Vehicle">
            ${s.plus(20)}
          </button>
        `})}

      <!-- Filter Tabs -->
      <div style="padding: 12px 16px 0;">
        <div class="tab-pills" id="dealer-veh-tabs">
          <button class="tab-pill ${n===`all`?`active`:``}" data-tab="all">
            All (${a})
          </button>
          <button class="tab-pill ${n===`available`?`active`:``}" data-tab="available">
            Available (${c})
          </button>
          <button class="tab-pill ${n===`sold`?`active`:``}" data-tab="sold">
            Sold (${l})
          </button>
        </div>
      </div>

      <!-- Vehicle Cards List -->
      <div style="padding-top: 6px;">
        ${i.length===0?`
              <div class="empty-state">
                <div class="empty-icon">${s.car(32)}</div>
                <h3 class="empty-title">No ${n} vehicles found</h3>
                <p class="empty-desc">You do not have any vehicles in this tab yet.</p>
                <button class="btn btn-dealer btn-sm" id="empty-add-veh-btn">
                  + Add First Vehicle
                </button>
              </div>
            `:i.map(e=>{let t=e.status===`Sold`,n=e.images?.[0]||`https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=600&q=80`;return`
                    <div class="dealer-vehicle-card" data-vehicle-id="${e.id}">
                      <div class="dealer-vehicle-top">
                        <img class="dealer-vehicle-thumb" src="${n}" alt="${e.brand}" />
                        
                        <div class="dealer-vehicle-info">
                          <div style="display: flex; justify-content: space-between; align-items: flex-start;">
                            <div class="dealer-vehicle-title">${e.year} ${e.brand} ${e.model}</div>
                            ${t?`<span class="badge badge-sold">🔴 SOLD</span>`:`<span class="badge badge-available">🟢 Available</span>`}
                          </div>

                          <div class="dealer-vehicle-meta">
                            <span>${w(e.kmDriven)}</span>
                            <span>•</span>
                            <span>${e.fuel}</span>
                            <span>•</span>
                            <span>${e.transmission}</span>
                          </div>

                          <div style="display: flex; align-items: baseline; justify-content: space-between;">
                            <span class="dealer-vehicle-price">${C(e.price)}</span>
                            <span style="font-size: 0.68rem; color: var(--text-muted); font-family: monospace;">
                              ${e.regNumber||``}
                            </span>
                          </div>
                        </div>
                      </div>

                      <!-- Action Buttons -->
                      <div class="dealer-vehicle-actions">
                        <button class="dealer-action-btn btn-view" data-id="${e.id}">
                          ${s.fileText(14)} View
                        </button>
                        <button class="dealer-action-btn btn-edit" data-id="${e.id}">
                          ${s.edit(14)} Edit
                        </button>
                        ${t?`
                              <button class="dealer-action-btn btn-reactivate" data-id="${e.id}" style="color: #059669;">
                                🟢 Relist
                              </button>
                            `:`
                              <button class="dealer-action-btn sold-btn btn-mark-sold" data-id="${e.id}">
                                🔴 Mark as Sold
                              </button>
                            `}
                        <button class="dealer-action-btn btn-delete" data-id="${e.id}" style="color: #64748b;">
                          ${s.trash(14)}
                        </button>
                      </div>
                    </div>
                  `}).join(``)}
      </div>
    </div>

    ${_(`dealer_vehicles`)}
  `}function D(e){p(e,`dealer_dashboard`),v(e),e.querySelector(`#dealer-add-veh-header-btn`)?.addEventListener(`click`,()=>{o.navigate(`dealer_add_vehicle`)}),e.querySelector(`#empty-add-veh-btn`)?.addEventListener(`click`,()=>{o.navigate(`dealer_add_vehicle`)}),e.querySelectorAll(`#dealer-veh-tabs .tab-pill`).forEach(e=>{e.addEventListener(`click`,()=>{let t=e.getAttribute(`data-tab`);o.navigate(`dealer_vehicles`,{tab:t})})}),e.querySelectorAll(`.btn-view`).forEach(e=>{e.addEventListener(`click`,t=>{t.stopPropagation();let n=e.getAttribute(`data-id`);o.navigate(`buyer_vehicle_detail`,{vehicleId:n})})}),e.querySelectorAll(`.btn-edit`).forEach(e=>{e.addEventListener(`click`,t=>{t.stopPropagation();let n=e.getAttribute(`data-id`),r=o.getState().vehicles.find(e=>e.id===n);l(`Editing ${r?.brand} ${r?.model} specifications`,`info`)})}),e.querySelectorAll(`.btn-mark-sold`).forEach(t=>{t.addEventListener(`click`,n=>{n.stopPropagation();let r=t.getAttribute(`data-id`);o.markVehicleSold(r),l(`Status changed to 🔴 SOLD & removed from buyer listings.`,`success`),e.innerHTML=E(),D(e)})}),e.querySelectorAll(`.btn-reactivate`).forEach(t=>{t.addEventListener(`click`,n=>{n.stopPropagation();let r=t.getAttribute(`data-id`);o.updateVehicle(r,{status:`Available`}),l(`Vehicle re-listed as Available for buyers!`,`success`),e.innerHTML=E(),D(e)})}),e.querySelectorAll(`.btn-delete`).forEach(t=>{t.addEventListener(`click`,n=>{n.stopPropagation();let r=t.getAttribute(`data-id`);confirm(`Are you sure you want to deactivate and remove this listing?`)&&(o.deleteVehicle(r),l(`Vehicle deleted successfully.`,`info`),e.innerHTML=E(),D(e))})})}function O(){let e=o.getState(),t=e.currentDealer||{id:`DLR-000123`},n=e.enquiries.filter(e=>e.dealerId===t.id||!e.dealerId);return`
    <div class="screen-scroll-container">
      ${f({title:`Customer Enquiries`,subtitle:`${n.length} Inquiries Received`,showBack:!0,fallbackBack:`dealer_dashboard`})}

      <div style="padding-top: 14px;">
        ${n.length===0?`
              <div class="empty-state">
                <div class="empty-icon">${s.messageCircle(32)}</div>
                <h3 class="empty-title">No enquiries yet</h3>
                <p class="empty-desc">When buyers send questions on your vehicle listings, they will appear here.</p>
              </div>
            `:n.map(e=>{let t=`<span class="badge" style="background: #fff7ed; color: #ea580c; border: 1px solid rgba(234, 88, 12, 0.2);">🟡 New</span>`;return e.status===`Contacted`?t=`<span class="badge" style="background: #eff6ff; color: #2563eb; border: 1px solid rgba(37, 99, 235, 0.2);">📞 Contacted</span>`:e.status===`Closed`&&(t=`<span class="badge" style="background: #f1f5f9; color: #64748b; border: 1px solid #cbd5e1;">⚪ Closed</span>`),`
                    <div class="enquiry-card" data-enquiry-id="${e.id}">
                      <div class="card-status-header">
                        <span style="font-size: 0.72rem; color: var(--text-muted); display: flex; align-items: center; gap: 4px;">
                          ${s.calendar(13)} ${e.date}
                        </span>
                        ${t}
                      </div>

                      <div class="enquiry-user-row">
                        <div class="user-avatar-circle">
                          ${e.buyerName.charAt(0)}
                        </div>
                        <div>
                          <div style="font-size: 0.95rem; font-weight: 700; color: var(--text-main);">${e.buyerName}</div>
                          <div style="font-size: 0.76rem; color: var(--primary); font-weight: 600;">
                            ${e.buyerPhone}
                          </div>
                        </div>
                      </div>

                      <div class="enquiry-vehicle-badge">
                        ${s.car(14)}
                        <span>${e.vehicleTitle}</span>
                      </div>

                      <div class="enquiry-message-bubble">
                        "${e.message}"
                      </div>

                      <!-- Action Buttons: View, Contact, Mark as Contacted, Close -->
                      <div class="enquiry-actions-row">
                        <a href="tel:${e.buyerPhone}" class="btn btn-outline btn-sm btn-contact" style="flex: 1; text-decoration: none; display: flex; align-items: center; justify-content: center; gap: 4px;">
                          ${s.phone(14)} Contact
                        </a>

                        ${e.status!==`Contacted`&&e.status!==`Closed`?`
                              <button class="btn btn-primary btn-sm btn-mark-contacted" data-id="${e.id}" style="flex: 1.3;">
                                Mark Contacted
                              </button>
                            `:``}

                        ${e.status===`Closed`?`
                              <button class="btn btn-outline btn-sm btn-reopen" data-id="${e.id}" style="color: var(--primary);">
                                Reopen
                              </button>
                            `:`
                              <button class="btn btn-outline btn-sm btn-close-enq" data-id="${e.id}" style="color: #64748b;">
                                Close
                              </button>
                            `}
                      </div>
                    </div>
                  `}).join(``)}
      </div>
    </div>

    ${_(`dealer_enquiries`)}
  `}function k(e){p(e,`dealer_dashboard`),v(e),e.querySelectorAll(`.btn-mark-contacted`).forEach(t=>{t.addEventListener(`click`,()=>{let n=t.getAttribute(`data-id`);o.updateEnquiryStatus(n,`Contacted`),l(`Enquiry marked as Contacted.`,`success`),e.innerHTML=O(),k(e)})}),e.querySelectorAll(`.btn-close-enq`).forEach(t=>{t.addEventListener(`click`,()=>{let n=t.getAttribute(`data-id`);o.updateEnquiryStatus(n,`Closed`),l(`Enquiry closed.`,`info`),e.innerHTML=O(),k(e)})}),e.querySelectorAll(`.btn-reopen`).forEach(t=>{t.addEventListener(`click`,()=>{let n=t.getAttribute(`data-id`);o.updateEnquiryStatus(n,`New`),l(`Enquiry marked as New.`,`info`),e.innerHTML=O(),k(e)})})}function A(){let e=o.getState(),t=e.currentDealer||{id:`DLR-000123`},n=e.testDrives.filter(e=>e.dealerId===t.id||!e.dealerId);return`
    <div class="screen-scroll-container">
      ${f({title:`Test Drive Requests`,subtitle:`${n.length} Slot Bookings`,showBack:!0,fallbackBack:`dealer_dashboard`})}

      <div style="padding-top: 14px;">
        ${n.length===0?`
              <div class="empty-state">
                <div class="empty-icon">${s.calendar(32)}</div>
                <h3 class="empty-title">No test drive requests</h3>
                <p class="empty-desc">Buyers can book test drives from vehicle details. You will manage appointment slots here.</p>
              </div>
            `:n.map(e=>{let t=`<span class="badge badge-pending">🟡 Pending</span>`;return e.status===`Approved`?t=`<span class="badge badge-approved">🟢 Approved</span>`:e.status===`Completed`?t=`<span class="badge badge-verified">✓ Completed</span>`:e.status===`Cancelled`&&(t=`<span class="badge badge-sold">🔴 Cancelled</span>`),`
                    <div class="td-card" data-td-id="${e.id}">
                      <div class="card-status-header">
                        <span style="font-size: 0.72rem; color: var(--text-muted); font-family: monospace;">Booking ID: #${e.id}</span>
                        ${t}
                      </div>

                      <div style="margin-bottom: 10px;">
                        <div style="font-size: 1rem; font-weight: 700; color: var(--text-main); margin-bottom: 2px;">
                          ${e.vehicleTitle}
                        </div>
                        <div style="font-size: 0.8rem; color: var(--text-muted); display: flex; align-items: center; gap: 8px;">
                          <span>👤 Buyer: <strong>${e.buyerName}</strong></span>
                        </div>
                      </div>

                      <!-- Booking Time Box -->
                      <div style="background: var(--bg-subtle); padding: 10px 14px; border-radius: var(--radius-md); display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
                        <div>
                          <div style="font-size: 0.68rem; color: var(--text-muted);">REQUESTED DATE</div>
                          <div style="font-size: 0.85rem; font-weight: 700; color: var(--text-main);">${e.requestedDate}</div>
                        </div>
                        <div>
                          <div style="font-size: 0.68rem; color: var(--text-muted);">TIME SLOT</div>
                          <div style="font-size: 0.85rem; font-weight: 700; color: var(--primary);">${e.requestedTime}</div>
                        </div>
                        <a href="tel:${e.buyerPhone}" class="icon-btn" title="Call Buyer" style="color: var(--primary);">
                          ${s.phone(16)}
                        </a>
                      </div>

                      ${e.note?`<p style="font-size: 0.76rem; color: var(--text-muted); margin-bottom: 12px; font-style: italic;">
                              Note: "${e.note}"
                            </p>`:``}

                      <!-- Dealer Actions: Approve or Reject -->
                      <div style="display: flex; gap: 8px;">
                        ${e.status===`Pending`?`
                              <button class="btn btn-primary btn-sm btn-approve" data-id="${e.id}" style="flex: 1; background: #059669;">
                                ${s.checkCircle(14)} Approve Slot
                              </button>
                              <button class="btn btn-outline btn-sm btn-reject" data-id="${e.id}" style="flex: 1; color: #dc2626;">
                                ${s.x(14)} Reject
                              </button>
                            `:e.status===`Approved`?`
                              <button class="btn btn-primary btn-sm btn-complete" data-id="${e.id}" style="flex: 1;">
                                Mark Completed
                              </button>
                              <button class="btn btn-outline btn-sm btn-cancel-td" data-id="${e.id}" style="color: #dc2626;">
                                Cancel
                              </button>
                            `:``}
                      </div>
                    </div>
                  `}).join(``)}
      </div>
    </div>

    ${_(`dealer_test_drives`)}
  `}function j(e){p(e,`dealer_dashboard`),v(e),e.querySelectorAll(`.btn-approve`).forEach(t=>{t.addEventListener(`click`,()=>{let n=t.getAttribute(`data-id`);o.updateTestDriveStatus(n,`Approved`),l(`Test drive appointment approved! Buyer notified.`,`success`),e.innerHTML=A(),j(e)})}),e.querySelectorAll(`.btn-reject`).forEach(t=>{t.addEventListener(`click`,()=>{let n=t.getAttribute(`data-id`);o.updateTestDriveStatus(n,`Cancelled`),l(`Test drive slot rejected.`,`info`),e.innerHTML=A(),j(e)})}),e.querySelectorAll(`.btn-complete`).forEach(t=>{t.addEventListener(`click`,()=>{let n=t.getAttribute(`data-id`);o.updateTestDriveStatus(n,`Completed`),l(`Test drive marked as Completed.`,`success`),e.innerHTML=A(),j(e)})}),e.querySelectorAll(`.btn-cancel-td`).forEach(t=>{t.addEventListener(`click`,()=>{let n=t.getAttribute(`data-id`);o.updateTestDriveStatus(n,`Cancelled`),l(`Test drive cancelled.`,`info`),e.innerHTML=A(),j(e)})})}function de(){let e=o.getState().currentDealer||{id:`DLR-000123`,showroomName:`ABC Motors`,ownerName:`Rajesh Sharma`,phone:`+91 98765 43210`,email:`rajesh@abcmotors.in`,address:`Plot 42, Ring Road Auto Market, Mayapuri`,city:`New Delhi`,state:`Delhi`,workingHours:`10:00 AM - 8:30 PM (All 7 Days)`,verified:!0,description:`Premier certified pre-owned showroom in Delhi NCR. 200+ point inspection on all vehicles, 1-year complimentary warranty.`,image:`https://images.unsplash.com/photo-1562141961-b5d1855d7f1d?auto=format&fit=crop&w=800&q=80`};return`
    <div class="screen-scroll-container">
      ${f({title:`Showroom Profile`,subtitle:`ID: ${e.id}`,showBack:!0,fallbackBack:`dealer_dashboard`})}

      <div style="padding: 16px 20px;">
        <!-- Showroom Cover Card -->
        <div style="position: relative; height: 160px; border-radius: var(--radius-lg); overflow: hidden; margin-bottom: 20px; box-shadow: var(--shadow-md);">
          <img src="${e.image||`https://images.unsplash.com/photo-1562141961-b5d1855d7f1d?auto=format&fit=crop&w=800&q=80`}" alt="Showroom" style="width: 100%; height: 100%; object-fit: cover;" />
          <div style="position: absolute; inset: 0; background: linear-gradient(180deg, rgba(0,0,0,0.1) 0%, rgba(0,0,0,0.85) 100%);"></div>
          
          <div style="position: absolute; bottom: 14px; left: 16px; right: 16px; display: flex; align-items: flex-end; justify-content: space-between;">
            <div>
              <div style="display: flex; align-items: center; gap: 8px;">
                <h2 style="font-size: 1.15rem; font-weight: 800; color: white;">${e.showroomName}</h2>
              </div>
              <p style="font-size: 0.74rem; color: #cbd5e1; margin-top: 2px;">${e.city}, ${e.state||``}</p>
            </div>

            ${e.verified?`
                  <span class="badge badge-verified" style="background: white; color: #059669; font-weight: 700;">
                    ${s.shieldCheck(14)} Verified Dealer
                  </span>
                `:``}
          </div>
        </div>

        <!-- Edit Profile Form -->
        <form id="dealer-profile-form">
          <div class="form-group">
            <label class="form-label" for="prof-showroom-name">Showroom Name</label>
            <input type="text" id="prof-showroom-name" class="form-input" value="${e.showroomName}" required />
          </div>

          <div class="form-group">
            <label class="form-label" for="prof-owner-name">Owner / Proprietor Name</label>
            <input type="text" id="prof-owner-name" class="form-input" value="${e.ownerName||``}" required />
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="prof-phone">Phone / WhatsApp</label>
              <input type="tel" id="prof-phone" class="form-input" value="${e.phone}" required />
            </div>

            <div class="form-group">
              <label class="form-label" for="prof-city">City</label>
              <input type="text" id="prof-city" class="form-input" value="${e.city}" required />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="prof-email">Email Address</label>
            <input type="email" id="prof-email" class="form-input" value="${e.email||``}" required />
          </div>

          <div class="form-group">
            <label class="form-label" for="prof-address">Showroom Full Address</label>
            <input type="text" id="prof-address" class="form-input" value="${e.address||``}" required />
          </div>

          <div class="form-group">
            <label class="form-label" for="prof-hours">Working Hours</label>
            <input type="text" id="prof-hours" class="form-input" value="${e.workingHours||`10:00 AM - 8:30 PM (All 7 Days)`}" required />
          </div>

          <div class="form-group">
            <label class="form-label" for="prof-desc">Showroom Description</label>
            <textarea id="prof-desc" class="form-textarea" rows="3">${e.description||``}</textarea>
          </div>

          <button type="submit" class="btn btn-dealer btn-full" style="padding: 14px; margin-top: 10px;">
            <span>Save Profile Updates</span>
            ${s.checkCircle(18)}
          </button>
        </form>

        <!-- Role Switching / Demo Reset -->
        <div style="margin-top: 24px; padding-top: 20px; border-top: 1px solid var(--border-light); display: flex; flex-direction: column; gap: 10px;">
          <button id="dealer-switch-buyer-btn" class="btn btn-outline btn-full" style="font-size: 0.84rem;">
            Switch to Buyer Marketplace View
          </button>
          <button id="dealer-full-logout-btn" class="btn btn-outline btn-full" style="color: #dc2626; border-color: rgba(220, 38, 38, 0.3); font-size: 0.84rem;">
            ${s.logOut(16)} Sign Out of Showroom
          </button>
        </div>
      </div>
    </div>

    ${_(`dealer_profile`)}
  `}function fe(e){p(e,`dealer_dashboard`),v(e);let t=e.querySelector(`#dealer-profile-form`);t&&t.addEventListener(`submit`,t=>{t.preventDefault(),o.updateDealerProfile({showroomName:e.querySelector(`#prof-showroom-name`).value.trim(),ownerName:e.querySelector(`#prof-owner-name`).value.trim(),phone:e.querySelector(`#prof-phone`).value.trim(),email:e.querySelector(`#prof-email`).value.trim(),address:e.querySelector(`#prof-address`).value.trim(),city:e.querySelector(`#prof-city`).value.trim(),workingHours:e.querySelector(`#prof-hours`).value.trim(),description:e.querySelector(`#prof-desc`).value.trim()}),l(`Showroom profile updated successfully!`,`success`)}),e.querySelector(`#dealer-switch-buyer-btn`)?.addEventListener(`click`,()=>{o.setRole(`buyer`),l(`Switched to Buyer view!`,`info`)}),e.querySelector(`#dealer-full-logout-btn`)?.addEventListener(`click`,()=>{o.logout(),l(`Signed out of dealer portal.`,`info`)})}var M=!1;function N(){let e=o.getState().dealerSubscription;return`
    <div class="screen-scroll-container">
      ${f({title:`Dealer Subscription`,subtitle:`CarZoo Partner Membership`,showBack:!0,fallbackBack:`dealer_dashboard`})}

      <div style="padding-top: 14px;">
        <!-- Subscription Plan Card -->
        <div class="sub-plan-card">
          <div style="display: flex; justify-content: space-between; align-items: flex-start;">
            <div class="sub-plan-badge">
              ${e.isSubscribed?`PRO SUBSCRIBER`:`3-MONTH FREE TRIAL`}
            </div>
            <span class="badge" style="background: rgba(255,255,255,0.15); color: #fff;">
              ${e.status}
            </span>
          </div>

          <div class="sub-price-row">
            <span class="sub-price">${e.isSubscribed?`₹100`:`₹0`}</span>
            <span class="sub-frequency">${e.isSubscribed?`/ month`:`(First 3 Months Free)`}</span>
          </div>

          <p style="font-size: 0.8rem; color: #cbd5e1; margin-bottom: 16px; line-height: 1.4;">
            ${e.isSubscribed?`Your CarZoo Pro membership is active. Enjoy unlimited vehicle listings, priority buyer enquiries, and verified showroom badges.`:`Enjoy 90 days of full complimentary access. You have <strong>${e.daysRemaining} days remaining</strong> on your free trial.`}
          </p>

          <!-- Plan Dates Metadata -->
          <div class="sub-meta-list">
            <div class="sub-meta-item">
              <span>Trial Start Date:</span>
              <strong>${e.trialStartDate}</strong>
            </div>
            <div class="sub-meta-item">
              <span>Trial Expiry Date:</span>
              <strong>${e.trialEndDate}</strong>
            </div>
            <div class="sub-meta-item">
              <span>Subscription Status:</span>
              <strong style="color: #10b981;">● ${e.status}</strong>
            </div>
            <div class="sub-meta-item">
              <span>Next Payment Date:</span>
              <strong>${e.nextBillingDate}</strong>
            </div>
            <div class="sub-meta-item">
              <span>Post-Trial Rate:</span>
              <strong>₹100 / month</strong>
            </div>
          </div>

          <!-- Subscribe Button -->
          <button id="dealer-subscribe-btn" class="btn btn-dealer btn-full" style="padding: 14px; font-size: 0.95rem; font-weight: 700;">
            ${s.creditCard(18)}
            <span>${e.isSubscribed?`Extend Subscription for ₹100/month`:`Subscribe for ₹100/month`}</span>
          </button>
        </div>

        <!-- Benefits Checklist -->
        <div style="padding: 0 16px 20px;">
          <h3 style="font-size: 0.92rem; font-weight: 700; color: var(--text-main); margin-bottom: 12px;">
            Included in Your ₹100 / Month Plan
          </h3>

          <div style="background: var(--bg-surface); border: 1px solid var(--border-light); border-radius: var(--radius-lg); padding: 14px; display: flex; flex-direction: column; gap: 12px; box-shadow: var(--shadow-card);">
            <div style="display: flex; align-items: center; gap: 10px; font-size: 0.82rem;">
              <span style="color: #059669;">${s.checkCircle(18)}</span>
              <span><strong>Unlimited vehicle listings</strong> (Cars & Bikes)</span>
            </div>
            <div style="display: flex; align-items: center; gap: 10px; font-size: 0.82rem;">
              <span style="color: #059669;">${s.checkCircle(18)}</span>
              <span><strong>Verified Dealer Badge</strong> on all listings</span>
            </div>
            <div style="display: flex; align-items: center; gap: 10px; font-size: 0.82rem;">
              <span style="color: #059669;">${s.checkCircle(18)}</span>
              <span><strong>Direct buyer enquiries & WhatsApp leads</strong></span>
            </div>
            <div style="display: flex; align-items: center; gap: 10px; font-size: 0.82rem;">
              <span style="color: #059669;">${s.checkCircle(18)}</span>
              <span><strong>Online Test Drive schedule management</strong></span>
            </div>
            <div style="display: flex; align-items: center; gap: 10px; font-size: 0.82rem;">
              <span style="color: #059669;">${s.checkCircle(18)}</span>
              <span><strong>Local search priority</strong> across your city</span>
            </div>
          </div>
        </div>

        <!-- Payment History (If any) -->
        ${e.paymentHistory?.length?`
              <div style="padding: 0 16px 24px;">
                <h3 style="font-size: 0.92rem; font-weight: 700; color: var(--text-main); margin-bottom: 10px;">
                  Billing History
                </h3>
                ${e.paymentHistory.map(e=>`
                  <div style="background: var(--bg-surface); border: 1px solid var(--border-light); border-radius: var(--radius-md); padding: 12px; display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                    <div>
                      <div style="font-size: 0.82rem; font-weight: 700; color: var(--text-main);">${e.id}</div>
                      <div style="font-size: 0.72rem; color: var(--text-muted);">${e.date} • ${e.paymentMethod}</div>
                    </div>
                    <div style="text-align: right;">
                      <div style="font-size: 0.9rem; font-weight: 800; color: var(--text-main);">₹${e.amount}</div>
                      <span class="badge badge-verified" style="font-size: 0.65rem;">✓ ${e.status}</span>
                    </div>
                  </div>
                `).join(``)}
              </div>
            `:``}
      </div>

      <!-- Mock Payment Modal -->
      <div class="modal-backdrop ${M?`open`:``}" id="mock-payment-modal">
        <div class="bottom-sheet">
          <div class="sheet-handle"></div>
          
          <div class="sheet-header">
            <h3 class="sheet-title">CarZoo Secure Checkout</h3>
            <button class="icon-btn" id="close-payment-modal-btn">
              ${s.x(18)}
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
            ${s.checkCircle(18)}
          </button>
        </div>
      </div>
    </div>

    ${_(`dealer_subscription`)}
  `}function P(e){p(e,`dealer_dashboard`),v(e);let t=e.querySelector(`#dealer-subscribe-btn`);e.querySelector(`#mock-payment-modal`);let n=e.querySelector(`#close-payment-modal-btn`),r=e.querySelector(`#confirm-mock-payment-btn`);t&&t.addEventListener(`click`,()=>{M=!0,e.innerHTML=N(),P(e)}),n&&n.addEventListener(`click`,()=>{M=!1,e.innerHTML=N(),P(e)}),r&&r.addEventListener(`click`,()=>{M=!1,o.subscribeDealer(),l(`🎉 Fake Successful Payment! CarZoo Pro Subscription activated for ₹100/mo.`,`success`,4500),e.innerHTML=N(),P(e)})}function pe(){return`
    <div class="screen-scroll-container no-nav">
      ${f({title:`Buyer Login`,subtitle:`CarZoo Marketplace`,showBack:!0,fallbackBack:`role_select`})}

      <div style="padding: 24px 20px;">
        <div style="text-align: center; margin-bottom: 24px;">
          <div style="width: 56px; height: 56px; border-radius: 16px; background: #eff6ff; color: #2563eb; display: inline-flex; align-items: center; justify-content: center; font-size: 1.6rem; margin-bottom: 12px; box-shadow: var(--shadow-sm);">
            👤
          </div>
          <h2 style="font-size: 1.3rem; font-weight: 800; color: var(--text-main);">Welcome Back, Buyer</h2>
          <p style="font-size: 0.82rem; color: var(--text-muted); margin-top: 4px;">Sign in to save wishlist, book test drives, and contact verified dealers.</p>
        </div>

        <form id="buyer-login-form">
          <div class="form-group">
            <label class="form-label" for="buyer-id-input">Mobile Number / Email</label>
            <input 
              type="text" 
              id="buyer-id-input" 
              class="form-input" 
              placeholder="e.g. 9845012345 or buyer@email.com" 
              value="98450 12345" 
              required 
            />
          </div>

          <div class="form-group">
            <div class="form-label">
              <span>Password</span>
              <a href="#" id="buyer-forgot-pwd" style="font-size: 0.76rem; color: var(--primary); text-decoration: none; font-weight: 600;">Forgot Password?</a>
            </div>
            <input 
              type="password" 
              id="buyer-password-input" 
              class="form-input" 
              placeholder="Enter your password" 
              value="buyer123" 
              required 
            />
          </div>

          <button type="submit" class="btn btn-primary btn-full" style="margin-top: 10px; padding: 14px;">
            <span>Login to CarZoo</span>
            ${s.chevronRight(18)}
          </button>

          <!-- Quick Demo Fill -->
          <div style="margin-top: 14px; text-align: center;">
            <button type="button" id="buyer-demo-btn" class="btn btn-outline btn-full btn-sm" style="font-size: 0.78rem;">
              ⚡ Quick Fill Demo (Karthik Rao)
            </button>
          </div>
        </form>

        <div style="margin-top: 32px; text-align: center; border-top: 1px solid var(--border-light); padding-top: 20px;">
          <p style="font-size: 0.84rem; color: var(--text-muted); margin-bottom: 12px;">Don't have an account yet?</p>
          <button id="buyer-to-register-btn" class="btn btn-outline btn-full" style="color: var(--primary); border-color: var(--primary);">
            <span>New Buyer? Create Account</span>
          </button>
        </div>
      </div>
    </div>
  `}function me(e){p(e,`role_select`);let t=e.querySelector(`#buyer-login-form`),n=e.querySelector(`#buyer-id-input`),r=e.querySelector(`#buyer-password-input`),i=e.querySelector(`#buyer-demo-btn`),a=e.querySelector(`#buyer-forgot-pwd`),s=e.querySelector(`#buyer-to-register-btn`);i&&i.addEventListener(`click`,()=>{n.value=`98450 12345`,r.value=`buyer123`,l(`Demo Buyer credentials filled!`,`info`)}),a&&a.addEventListener(`click`,e=>{e.preventDefault(),l(`Password recovery OTP sent to registered phone number.`,`info`)}),s&&s.addEventListener(`click`,()=>{o.navigate(`buyer_register`)}),t&&t.addEventListener(`submit`,e=>{e.preventDefault();let t=n.value.trim(),i=r.value;o.loginBuyer(t,i),l(`Welcome to CarZoo Marketplace!`,`success`)})}function he(){return`
    <div class="screen-scroll-container no-nav">
      ${f({title:`Create Buyer Account`,subtitle:`Join CarZoo Marketplace`,showBack:!0,fallbackBack:`buyer_login`})}

      <div style="padding: 24px 20px;">
        <div style="margin-bottom: 22px;">
          <h2 style="font-size: 1.25rem; font-weight: 800; color: var(--text-main);">Find Your Dream Ride 🚗🏍️</h2>
          <p style="font-size: 0.82rem; color: var(--text-muted); margin-top: 4px;">Sign up in 30 seconds to connect directly with verified showrooms.</p>
        </div>

        <form id="buyer-register-form">
          <div class="form-group">
            <label class="form-label" for="buyer-fullname">Full Name</label>
            <input type="text" id="buyer-fullname" class="form-input" placeholder="e.g. Karthik Rao" value="Karthik Rao" required />
          </div>

          <div class="form-group">
            <label class="form-label" for="buyer-reg-mobile">Mobile Number</label>
            <div class="input-addon-wrapper">
              <span class="input-prefix">+91</span>
              <input type="tel" id="buyer-reg-mobile" class="form-input" placeholder="98450 12345" value="98450 12345" required />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="buyer-reg-email">Email Address</label>
            <input type="email" id="buyer-reg-email" class="form-input" placeholder="karthik.rao@example.com" value="karthik.rao@example.com" required />
          </div>

          <div class="form-group">
            <label class="form-label" for="buyer-reg-pwd">Password</label>
            <input type="password" id="buyer-reg-pwd" class="form-input" placeholder="At least 6 characters" value="buyer123" required minlength="6" />
          </div>

          <div class="form-group">
            <label class="form-label" for="buyer-reg-confirm-pwd">Confirm Password</label>
            <input type="password" id="buyer-reg-confirm-pwd" class="form-input" placeholder="Re-enter password" value="buyer123" required minlength="6" />
          </div>

          <button type="submit" class="btn btn-primary btn-full" style="padding: 14px; margin-top: 12px;">
            <span>Create Account & Start Exploring</span>
            ${s.chevronRight(18)}
          </button>
        </form>

        <div style="margin-top: 24px; text-align: center;">
          <p style="font-size: 0.82rem; color: var(--text-muted);">
            Already have an account? 
            <a href="#" id="buyer-go-login" style="color: var(--primary); font-weight: 700; text-decoration: none;">Login</a>
          </p>
        </div>
      </div>
    </div>
  `}function ge(e){p(e,`buyer_login`);let t=e.querySelector(`#buyer-register-form`),n=e.querySelector(`#buyer-go-login`);n&&n.addEventListener(`click`,e=>{e.preventDefault(),o.navigate(`buyer_login`)}),t&&t.addEventListener(`submit`,t=>{t.preventDefault();let n=e.querySelector(`#buyer-fullname`).value.trim(),r=e.querySelector(`#buyer-reg-mobile`).value.trim(),i=e.querySelector(`#buyer-reg-email`).value.trim();if(e.querySelector(`#buyer-reg-pwd`).value!==e.querySelector(`#buyer-reg-confirm-pwd`).value){l(`Passwords do not match. Please verify.`,`error`);return}o.registerBuyer({name:n,phone:r,email:i}),l(`Welcome, ${n}! Your buyer profile is ready.`,`success`)})}function _e(){let e=o.getState(),t=e.notifications.filter(e=>e.forRole===`buyer`&&e.unread).length,n=e.vehicles.filter(e=>e.status===`Available`),r=n.filter(e=>e.type===`Car`).length,i=n.filter(e=>e.type===`Bike`).length,a=n.filter(e=>e.featured).slice(0,5),c=n.slice(0,6);return`
    <div class="screen-scroll-container">
      <!-- Buyer Top Bar -->
      <div style="background: var(--bg-surface); padding: 16px 16px 8px; border-bottom: 1px solid var(--border-light); position: sticky; top: 0; z-index: 40;">
        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px;">
          <div style="display: flex; align-items: center; gap: 10px;">
            <img src="/carzoo-logo-transparent.png" alt="CarZoo" style="height: 38px; width: auto; object-fit: contain;" />
            <div>
              <div style="font-size: 0.68rem; color: var(--text-muted); font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;">Marketplace</div>
              <h1 style="font-size: 1.15rem; font-weight: 800; color: var(--text-main); margin: 0; line-height: 1.1;">Find your next ride</h1>
            </div>
          </div>
          
          <div style="display: flex; align-items: center; gap: 8px;">
            <button class="icon-btn" id="buyer-home-notif-btn" aria-label="Notifications">
              ${s.bell(18)}
              ${t>0?`<span class="badge-dot"></span>`:``}
            </button>
            <button class="icon-btn" id="buyer-switch-role-btn" title="Switch to Dealer Portal" style="color: #ea580c;">
              🏪
            </button>
          </div>
        </div>

        <!-- Interactive Search Bar -->
        <div class="buyer-search-bar" id="buyer-home-search-bar" role="button" tabindex="0">
          <span style="color: var(--text-muted);">${s.search(18)}</span>
          <input type="text" placeholder="Search cars or bikes (e.g. Creta, Classic 350)" readonly />
          <button class="filter-btn-trigger" id="home-filter-btn" title="Open Filters">
            ${s.sliders(16)}
          </button>
        </div>
      </div>

      <!-- Vehicle Category Cards (Cars / Bikes) -->
      <div style="padding-top: 14px;">
        <div class="category-row">
          <div class="category-card" id="cat-cars-btn" role="button">
            <div class="category-icon-box" style="background: #fff7ed; color: #ea580c;">
              🚗
            </div>
            <div>
              <div class="category-label">Cars</div>
              <div class="category-count">${r} Available</div>
            </div>
          </div>

          <div class="category-card" id="cat-bikes-btn" role="button">
            <div class="category-icon-box" style="background: #f5f3ff; color: #7c3aed;">
              🏍️
            </div>
            <div>
              <div class="category-label">Bikes</div>
              <div class="category-count">${i} Available</div>
            </div>
          </div>
        </div>
      </div>

      <!-- Featured Vehicles (Horizontal Carousel) -->
      <div style="margin-bottom: 24px;">
        <div class="section-title-row">
          <h2 class="section-title">Featured Vehicles</h2>
          <a href="#" id="see-all-featured" style="font-size: 0.78rem; color: var(--primary); font-weight: 700; text-decoration: none;">View All</a>
        </div>

        <div class="horizontal-scroll-list">
          ${a.map(e=>{let t=o.isInWishlist(e.id),n=e.images?.[0]||`https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=600&q=80`;return`
                <div class="featured-card" data-vehicle-id="${e.id}">
                  <div class="featured-img-box">
                    <img class="featured-img" src="${n}" alt="${e.brand} ${e.model}" loading="lazy" />
                    <span class="badge ${e.type===`Car`?`badge-car`:`badge-bike`}" style="position: absolute; top: 8px; left: 8px;">
                      ${e.type===`Car`?`🚗 Car`:`🏍️ Bike`}
                    </span>
                    <button class="card-wishlist-btn ${t?`active`:``}" data-wishlist-id="${e.id}" style="width: 30px; height: 30px;">
                      ${s.heart(14,t)}
                    </button>
                  </div>
                  
                  <div class="featured-content">
                    <div style="font-size: 0.9rem; font-weight: 700; color: var(--text-main); margin-bottom: 2px;">
                      ${e.year} ${e.brand} ${e.model}
                    </div>
                    <div style="font-size: 0.72rem; color: var(--text-muted); margin-bottom: 8px;">
                      ${w(e.kmDriven)} • ${e.fuel} • ${e.city}
                    </div>
                    <div style="display: flex; align-items: baseline; justify-content: space-between;">
                      <span style="font-size: 1.05rem; font-weight: 800; color: var(--primary);">${C(e.price)}</span>
                      <span class="badge badge-verified" style="font-size: 0.65rem;">
                        ${s.shieldCheck(12)} Verified
                      </span>
                    </div>
                  </div>
                </div>
              `}).join(``)}
        </div>
      </div>

      <!-- Popular Brands -->
      <div style="margin-bottom: 24px;">
        <div class="section-title-row">
          <h2 class="section-title">Popular Brands</h2>
        </div>
        <div class="brand-chips-row">
          ${[{name:`Hyundai`,type:`Car`,icon:`🚗`},{name:`Maruti Suzuki`,type:`Car`,icon:`🚗`},{name:`Royal Enfield`,type:`Bike`,icon:`🏍️`},{name:`Tata`,type:`Car`,icon:`🚗`},{name:`Yamaha`,type:`Bike`,icon:`🏍️`},{name:`Mahindra`,type:`Car`,icon:`🚗`},{name:`BMW`,type:`Car`,icon:`🚗`},{name:`KTM`,type:`Bike`,icon:`🏍️`}].map(e=>`
            <button class="brand-chip" data-brand="${e.name}">
              ${e.icon} ${e.name}
            </button>
          `).join(``)}
        </div>
      </div>

      <!-- Nearby Showrooms -->
      <div style="margin-bottom: 24px;">
        <div class="section-title-row">
          <h2 class="section-title">Nearby Verified Showrooms</h2>
          <span style="font-size: 0.74rem; color: var(--text-muted);">${e.dealers.length} Showrooms</span>
        </div>

        <div class="horizontal-scroll-list">
          ${e.dealers.map(t=>{let n=e.vehicles.filter(e=>e.dealerId===t.id&&e.status===`Available`);return`
                <div class="showroom-mini-card" data-dealer-id="${t.id}">
                  <img class="showroom-thumb" src="${t.image||`https://images.unsplash.com/photo-1562141961-b5d1855d7f1d?auto=format&fit=crop&w=400&q=80`}" alt="${t.showroomName}" />
                  <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 4px;">
                    <div style="font-size: 0.88rem; font-weight: 700; color: var(--text-main);">${t.showroomName}</div>
                    <span class="badge badge-verified" style="font-size: 0.62rem;">${s.shieldCheck(12)}</span>
                  </div>
                  <div style="font-size: 0.72rem; color: var(--text-muted); margin-bottom: 6px;">
                    ${s.mapPin(12)} ${t.city}
                  </div>
                  <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid var(--border-light); padding-top: 6px; font-size: 0.72rem;">
                    <span style="color: #f59e0b; font-weight: 700; display: flex; align-items: center; gap: 3px;">
                      ★ ${t.rating} (${t.reviewsCount||50}+)
                    </span>
                    <span style="color: var(--primary); font-weight: 600;">
                      ${n.length} Vehicles
                    </span>
                  </div>
                </div>
              `}).join(``)}
        </div>
      </div>

      <!-- Latest Vehicles Listings -->
      <div style="margin-bottom: 20px;">
        <div class="section-title-row">
          <h2 class="section-title">Latest Vehicles</h2>
          <span style="font-size: 0.74rem; color: var(--text-muted);">${n.length} Total</span>
        </div>

        <div class="marketplace-grid">
          ${c.map(e=>T(e)).join(``)}
        </div>
      </div>
    </div>

    ${_(`buyer_home`)}
  `}function ve(e){v(e),ue(e);let t=e.querySelector(`#buyer-home-search-bar`);t&&t.addEventListener(`click`,()=>{o.navigate(`buyer_search`)});let n=e.querySelector(`#home-filter-btn`);n&&n.addEventListener(`click`,e=>{e.stopPropagation(),o.navigate(`buyer_search`,{openFilters:!0})}),e.querySelector(`#buyer-home-notif-btn`)?.addEventListener(`click`,()=>{o.navigate(`notifications`)}),e.querySelector(`#buyer-switch-role-btn`)?.addEventListener(`click`,()=>{o.setRole(`dealer`)}),e.querySelector(`#cat-cars-btn`)?.addEventListener(`click`,()=>{o.navigate(`buyer_search`,{type:`Car`})}),e.querySelector(`#cat-bikes-btn`)?.addEventListener(`click`,()=>{o.navigate(`buyer_search`,{type:`Bike`})}),e.querySelector(`#see-all-featured`)?.addEventListener(`click`,e=>{e.preventDefault(),o.navigate(`buyer_search`)}),e.querySelectorAll(`.brand-chip`).forEach(e=>{e.addEventListener(`click`,()=>{let t=e.getAttribute(`data-brand`);o.navigate(`buyer_search`,{brand:t})})}),e.querySelectorAll(`.featured-card`).forEach(t=>{t.addEventListener(`click`,n=>{if(n.target.closest(`.card-wishlist-btn`)){let n=t.getAttribute(`data-vehicle-id`);o.toggleWishlist(n),e.innerHTML=_e(),ve(e);return}let r=t.getAttribute(`data-vehicle-id`);o.navigate(`buyer_vehicle_detail`,{vehicleId:r})})}),e.querySelectorAll(`.showroom-mini-card`).forEach(e=>{e.addEventListener(`click`,()=>{let t=e.getAttribute(`data-dealer-id`);o.navigate(`buyer_search`,{dealerId:t})})})}var F={query:``,type:`All`,brand:`All`,minPrice:0,maxPrice:5e6,minYear:2018,maxYear:2026,fuel:`All`,transmission:`All`,kmFilter:`All`,city:`All`},I=!1;function L(){let e=o.getState(),t=e.screenParams||{};t.type&&F.type===`All`&&(F.type=t.type),t.brand&&F.brand===`All`&&(F.brand=t.brand),t.openFilters&&=(I=!0,!1);let n=e.vehicles.filter(e=>e.status===`Available`).filter(e=>{if(F.query){let t=F.query.toLowerCase();if(!(e.brand.toLowerCase().includes(t)||e.model.toLowerCase().includes(t)||e.variant&&e.variant.toLowerCase().includes(t)||e.city&&e.city.toLowerCase().includes(t)||e.dealerLocation&&e.dealerLocation.toLowerCase().includes(t)))return!1}return!(F.type!==`All`&&e.type!==F.type||F.brand!==`All`&&e.brand.toLowerCase()!==F.brand.toLowerCase()||e.price<F.minPrice||e.price>F.maxPrice||e.year<F.minYear||e.year>F.maxYear||F.fuel!==`All`&&e.fuel!==F.fuel||F.transmission!==`All`&&e.transmission!==F.transmission||F.kmFilter!==`All`&&e.kmDriven>parseInt(F.kmFilter)||F.city!==`All`&&!e.city?.toLowerCase().includes(F.city.toLowerCase())&&!e.dealerLocation?.toLowerCase().includes(F.city.toLowerCase()))}),r=[`Maruti Suzuki`,`Hyundai`,`Tata`,`Honda`,`Toyota`,`Mahindra`,`BMW`,`Mercedes-Benz`,`Royal Enfield`,`Yamaha`,`KTM`],i=F.type!==`All`||F.brand!==`All`||F.fuel!==`All`||F.transmission!==`All`||F.kmFilter!==`All`||F.city!==`All`||F.minPrice>0||F.maxPrice<5e6;return`
    <div class="screen-scroll-container">
      <!-- Search Header -->
      <div style="background: var(--bg-surface); padding: 12px 16px 8px; border-bottom: 1px solid var(--border-light); position: sticky; top: 0; z-index: 40;">
        <div style="display: flex; align-items: center; gap: 10px;">
          <button class="icon-btn" id="search-back-btn" title="Back">
            ${s.arrowLeft(20)}
          </button>
          
          <div class="buyer-search-bar" style="margin: 0; flex: 1;">
            <span style="color: var(--text-muted);">${s.search(18)}</span>
            <input 
              type="text" 
              id="search-input-field" 
              placeholder="Search by brand, model, city..." 
              value="${F.query}"
              autofocus 
            />
            ${F.query?`<button id="clear-search-query-btn" style="background:none; border:none; color: var(--text-muted); cursor:pointer;">${s.x(16)}</button>`:``}
          </div>

          <button class="icon-btn ${i?`has-active`:``}" id="open-filter-drawer-btn" title="Filter Vehicles" style="${i?`border-color: var(--primary); color: var(--primary); background: #eff6ff;`:``}">
            ${s.sliders(18)}
          </button>
        </div>

        <!-- Quick Category Switch Chips -->
        <div style="display: flex; gap: 8px; padding-top: 10px; overflow-x: auto;">
          <button class="brand-chip ${F.type===`All`?`active`:``}" data-quick-type="All">All Rides</button>
          <button class="brand-chip ${F.type===`Car`?`active`:``}" data-quick-type="Car">🚗 Cars</button>
          <button class="brand-chip ${F.type===`Bike`?`active`:``}" data-quick-type="Bike">🏍️ Bikes</button>
          ${i?`<button class="brand-chip" id="quick-reset-filters" style="background: #fef2f2; color: #dc2626; border-color: #fecaca;">✕ Reset</button>`:``}
        </div>
      </div>

      <!-- Results Count & Active Tags -->
      <div style="padding: 12px 16px 4px; display: flex; justify-content: space-between; align-items: center;">
        <span style="font-size: 0.8rem; font-weight: 700; color: var(--text-main);">
          ${n.length} Vehicles Found
        </span>
        <button id="filter-btn-subtext" style="background: none; border: none; font-size: 0.76rem; color: var(--primary); font-weight: 600; cursor: pointer; display: flex; align-items: center; gap: 4px;">
          ${s.sliders(14)} Filter Options
        </button>
      </div>

      <!-- Vehicle Cards Grid -->
      <div class="marketplace-grid" style="padding-top: 8px;">
        ${n.length===0?`
              <div class="empty-state">
                <div class="empty-icon">${s.search(32)}</div>
                <h3 class="empty-title">No vehicles match filters</h3>
                <p class="empty-desc">Try clearing some filter criteria or searching for different models.</p>
                <button class="btn btn-primary btn-sm" id="empty-reset-filters-btn">
                  Reset All Filters
                </button>
              </div>
            `:n.map(e=>T(e)).join(``)}
      </div>

      <!-- Full Filter Bottom Sheet / Modal -->
      <div class="modal-backdrop ${I?`open`:``}" id="filter-modal">
        <div class="bottom-sheet" style="max-height: 88vh;">
          <div class="sheet-handle"></div>

          <div class="sheet-header">
            <h3 class="sheet-title">Filter Vehicles</h3>
            <button class="icon-btn" id="close-filters-btn">
              ${s.x(18)}
            </button>
          </div>

          <!-- 1. Vehicle Type -->
          <div class="form-group">
            <label class="form-label">Vehicle Type</label>
            <div class="tab-pills">
              <button type="button" class="tab-pill ${F.type===`All`?`active`:``}" data-filter-type="All">All</button>
              <button type="button" class="tab-pill ${F.type===`Car`?`active`:``}" data-filter-type="Car">🚗 Car</button>
              <button type="button" class="tab-pill ${F.type===`Bike`?`active`:``}" data-filter-type="Bike">🏍️ Bike</button>
            </div>
          </div>

          <!-- 2. Brand -->
          <div class="form-group">
            <label class="form-label">Brand</label>
            <select id="filter-brand-select" class="form-select">
              <option value="All" ${F.brand===`All`?`selected`:``}>All Brands</option>
              ${r.map(e=>`
                <option value="${e}" ${F.brand===e?`selected`:``}>${e}</option>
              `).join(``)}
            </select>
          </div>

          <!-- 3. Price Range -->
          <div class="form-group">
            <div class="form-label">
              <span>Price Range</span>
              <span id="price-range-label" style="color: var(--primary); font-weight: 700;">
                Up to ₹${(F.maxPrice/1e5).toFixed(1)} Lakh
              </span>
            </div>
            <input 
              type="range" 
              id="filter-max-price-range" 
              min="50000" 
              max="5000000" 
              step="50000" 
              value="${F.maxPrice}" 
              style="width: 100%; accent-color: var(--primary);" 
            />
            <div style="display: flex; justify-content: space-between; font-size: 0.7rem; color: var(--text-muted); margin-top: 4px;">
              <span>₹50K</span>
              <span>₹25 Lakh</span>
              <span>₹50 Lakh</span>
            </div>
          </div>

          <!-- 4. Manufacturing Year -->
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Min Year</label>
              <select id="filter-min-year-select" class="form-select">
                <option value="2015" ${F.minYear===2015?`selected`:``}>2015</option>
                <option value="2018" ${F.minYear===2018?`selected`:``}>2018</option>
                <option value="2020" ${F.minYear===2020?`selected`:``}>2020</option>
                <option value="2022" ${F.minYear===2022?`selected`:``}>2022</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Max Year</label>
              <select id="filter-max-year-select" class="form-select">
                <option value="2026" selected>2026</option>
              </select>
            </div>
          </div>

          <!-- 5. Fuel Type -->
          <div class="form-group">
            <label class="form-label">Fuel Type</label>
            <select id="filter-fuel-select" class="form-select">
              <option value="All" ${F.fuel===`All`?`selected`:``}>All Fuel Types</option>
              <option value="Petrol" ${F.fuel===`Petrol`?`selected`:``}>Petrol</option>
              <option value="Diesel" ${F.fuel===`Diesel`?`selected`:``}>Diesel</option>
              <option value="CNG" ${F.fuel===`CNG`?`selected`:``}>CNG</option>
              <option value="Electric" ${F.fuel===`Electric`?`selected`:``}>Electric</option>
              <option value="Hybrid" ${F.fuel===`Hybrid`?`selected`:``}>Hybrid</option>
            </select>
          </div>

          <!-- 6. Transmission -->
          <div class="form-group">
            <label class="form-label">Transmission</label>
            <div class="tab-pills">
              <button type="button" class="tab-pill ${F.transmission===`All`?`active`:``}" data-filter-trans="All">All</button>
              <button type="button" class="tab-pill ${F.transmission===`Manual`?`active`:``}" data-filter-trans="Manual">Manual</button>
              <button type="button" class="tab-pill ${F.transmission===`Automatic`?`active`:``}" data-filter-trans="Automatic">Automatic</button>
            </div>
          </div>

          <!-- 7. KM Driven -->
          <div class="form-group">
            <label class="form-label">KM Driven</label>
            <select id="filter-km-select" class="form-select">
              <option value="All" ${F.kmFilter===`All`?`selected`:``}>Any KM</option>
              <option value="20000" ${F.kmFilter===`20000`?`selected`:``}>Under 20,000 km</option>
              <option value="50000" ${F.kmFilter===`50000`?`selected`:``}>Under 50,000 km</option>
              <option value="100000" ${F.kmFilter===`100000`?`selected`:``}>Under 1,00,000 km</option>
            </select>
          </div>

          <!-- 8. Location / City -->
          <div class="form-group">
            <label class="form-label">Showroom Location</label>
            <select id="filter-city-select" class="form-select">
              <option value="All" ${F.city===`All`?`selected`:``}>All Locations</option>
              <option value="New Delhi" ${F.city===`New Delhi`?`selected`:``}>New Delhi</option>
              <option value="Mumbai" ${F.city===`Mumbai`?`selected`:``}>Mumbai</option>
              <option value="Bengaluru" ${F.city===`Bengaluru`?`selected`:``}>Bengaluru</option>
              <option value="Chennai" ${F.city===`Chennai`?`selected`:``}>Chennai</option>
            </select>
          </div>

          <!-- Buttons: Apply Filters & Reset -->
          <div style="display: flex; gap: 12px; margin-top: 20px;">
            <button type="button" id="reset-filters-btn" class="btn btn-outline" style="flex: 1;">
              Reset
            </button>
            <button type="button" id="apply-filters-btn" class="btn btn-primary" style="flex: 2;">
              Apply Filters
            </button>
          </div>
        </div>
      </div>
    </div>

    ${_(`buyer_search`)}
  `}function R(e){v(e),ue(e),e.querySelector(`#search-back-btn`)?.addEventListener(`click`,()=>{o.goBack(`buyer_home`)});let t=e.querySelector(`#search-input-field`);t&&t.addEventListener(`input`,t=>{F.query=t.target.value,e.innerHTML=L(),R(e);let n=e.querySelector(`#search-input-field`);n&&(n.focus(),n.setSelectionRange(n.value.length,n.value.length))}),e.querySelector(`#clear-search-query-btn`)?.addEventListener(`click`,()=>{F.query=``,e.innerHTML=L(),R(e)}),e.querySelectorAll(`[data-quick-type]`).forEach(t=>{t.addEventListener(`click`,()=>{F.type=t.getAttribute(`data-quick-type`),e.innerHTML=L(),R(e)})}),e.querySelector(`#quick-reset-filters`)?.addEventListener(`click`,()=>{B(),e.innerHTML=L(),R(e)}),e.querySelector(`#empty-reset-filters-btn`)?.addEventListener(`click`,()=>{B(),e.innerHTML=L(),R(e)});let n=e.querySelector(`#open-filter-drawer-btn`),r=e.querySelector(`#filter-btn-subtext`),i=e.querySelector(`#close-filters-btn`);n&&n.addEventListener(`click`,()=>z(!0,e)),r&&r.addEventListener(`click`,()=>z(!0,e)),i&&i.addEventListener(`click`,()=>z(!1,e));let a=e.querySelector(`#filter-max-price-range`),s=e.querySelector(`#price-range-label`);a&&s&&a.addEventListener(`input`,e=>{s.textContent=`Up to ₹${(e.target.value/1e5).toFixed(1)} Lakh`}),e.querySelectorAll(`[data-filter-type]`).forEach(t=>{t.addEventListener(`click`,()=>{e.querySelectorAll(`[data-filter-type]`).forEach(e=>e.classList.remove(`active`)),t.classList.add(`active`)})}),e.querySelectorAll(`[data-filter-trans]`).forEach(t=>{t.addEventListener(`click`,()=>{e.querySelectorAll(`[data-filter-trans]`).forEach(e=>e.classList.remove(`active`)),t.classList.add(`active`)})}),e.querySelector(`#reset-filters-btn`)?.addEventListener(`click`,()=>{B(),z(!1,e)}),e.querySelector(`#apply-filters-btn`)?.addEventListener(`click`,()=>{let t=e.querySelector(`[data-filter-type].active`);t&&(F.type=t.getAttribute(`data-filter-type`));let n=e.querySelector(`#filter-brand-select`);n&&(F.brand=n.value);let r=e.querySelector(`#filter-max-price-range`);r&&(F.maxPrice=parseInt(r.value));let i=e.querySelector(`#filter-min-year-select`);i&&(F.minYear=parseInt(i.value));let a=e.querySelector(`#filter-fuel-select`);a&&(F.fuel=a.value);let o=e.querySelector(`[data-filter-trans].active`);o&&(F.transmission=o.getAttribute(`data-filter-trans`));let s=e.querySelector(`#filter-km-select`);s&&(F.kmFilter=s.value);let c=e.querySelector(`#filter-city-select`);c&&(F.city=c.value),z(!1,e)})}function z(e,t){I=e,t.innerHTML=L(),R(t)}function B(){F={query:``,type:`All`,brand:`All`,minPrice:0,maxPrice:5e6,minYear:2018,maxYear:2026,fuel:`All`,transmission:`All`,kmFilter:`All`,city:`All`}}var V=0,H=!1,U=!1;function W(){let e=o.getState(),t=e.screenParams?.vehicleId,n=e.vehicles.find(e=>e.id===t)||e.vehicles[0];if(!n)return`<div class="empty-state"><p>Vehicle not found.</p></div>`;let r=o.isInWishlist(n.id),i=o.isInCompare(n.id),a=n.status===`Sold`,c=n.images?.length?n.images:[`https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=800&q=80`],l=c[V]||c[0],u=e.dealers.find(e=>e.id===n.dealerId)||{showroomName:n.dealerName||`ABC Motors`,ownerName:`Rajesh Sharma`,phone:`+91 98765 43210`,city:n.city||n.dealerLocation||`New Delhi`,verified:n.verifiedDealer??!0,rating:4.8,reviewsCount:142};return`
    <div class="screen-scroll-container" style="padding-bottom: 84px;">
      <!-- Hero Image Gallery -->
      <div class="detail-hero-gallery">
        <img class="detail-main-img" id="detail-main-img" src="${l}" alt="${n.brand} ${n.model}" />
        
        <!-- Floating Navigation -->
        <button class="detail-floating-back" id="detail-back-btn" title="Back">
          ${s.arrowLeft(20)}
        </button>

        <button class="detail-floating-wishlist ${r?`active`:``}" id="detail-wishlist-btn" title="Save to Wishlist" style="color: ${r?`#ef4444`:`#0f172a`};">
          ${s.heart(20,r)}
        </button>

        <!-- Sold Badge Overlay if Sold -->
        ${a?`<div style="position: absolute; top: 14px; left: 60px; background: #dc2626; color: white; padding: 4px 12px; border-radius: 99px; font-weight: 700; font-size: 0.76rem; z-index: 10;">
                🔴 SOLD OUT
              </div>`:``}

        <!-- Thumbnails row -->
        ${c.length>1?`
              <div class="gallery-thumbs-row">
                ${c.map((e,t)=>`
                  <img 
                    class="thumb-preview ${t===V?`active`:``}" 
                    src="${e}" 
                    alt="Thumbnail ${t+1}" 
                    data-img-idx="${t}"
                  />
                `).join(``)}
              </div>
            `:``}
      </div>

      <!-- Vehicle Content & Specs -->
      <div class="detail-content">
        <!-- Title & Category Badge -->
        <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 4px;">
          <div>
            <h1 style="font-size: 1.35rem; font-weight: 800; color: var(--text-main); margin-bottom: 2px;">
              ${n.year} ${n.brand} ${n.model}
            </h1>
            <p style="font-size: 0.85rem; color: var(--text-muted); font-weight: 500;">
              ${n.variant||``}
            </p>
          </div>

          <span class="badge ${n.type===`Car`?`badge-car`:`badge-bike`}" style="font-size: 0.76rem;">
            ${n.type===`Car`?`🚗 Car`:`🏍️ Bike`}
          </span>
        </div>

        <!-- Price Row -->
        <div class="detail-price-box" style="margin-top: 10px;">
          <div>
            <div class="detail-price">${C(n.price)}</div>
            ${n.isNegotiable?`<span style="font-size: 0.74rem; color: #059669; font-weight: 600;">✓ Price Negotiable with Showroom</span>`:`<span style="font-size: 0.74rem; color: var(--text-muted);">Fixed Price Listing</span>`}
          </div>

          <!-- Add to Compare Button -->
          <button id="detail-compare-toggle-btn" class="btn btn-outline btn-sm" style="${i?`background: #eff6ff; color: var(--primary); border-color: var(--primary);`:``}">
            ${s.repeat(14)}
            <span>${i?`In Compare ✓`:`+ Compare`}</span>
          </button>
        </div>

        <!-- Key Specs 2-Column Grid -->
        <div class="detail-specs-grid">
          <div class="spec-cell">
            <span class="spec-cell-label">KM Driven</span>
            <span class="spec-cell-val">${w(n.kmDriven)}</span>
          </div>
          <div class="spec-cell">
            <span class="spec-cell-label">Fuel Type</span>
            <span class="spec-cell-val">${n.fuel}</span>
          </div>
          <div class="spec-cell">
            <span class="spec-cell-label">Transmission</span>
            <span class="spec-cell-val">${n.transmission}</span>
          </div>
          <div class="spec-cell">
            <span class="spec-cell-label">Ownership</span>
            <span class="spec-cell-val">${n.owners} Owner(s)</span>
          </div>
          <div class="spec-cell">
            <span class="spec-cell-label">Color</span>
            <span class="spec-cell-val">${n.color}</span>
          </div>
          <div class="spec-cell">
            <span class="spec-cell-label">Engine / CC</span>
            <span class="spec-cell-val">${n.engineCC||`1498 cc`}</span>
          </div>
          <div class="spec-cell">
            <span class="spec-cell-label">Reg. Number</span>
            <span class="spec-cell-val" style="font-family: monospace;">${n.regNumber||`Verified RC`}</span>
          </div>
          <div class="spec-cell">
            <span class="spec-cell-label">Location</span>
            <span class="spec-cell-val">${n.city}, ${n.state||``}</span>
          </div>
        </div>

        <!-- Description -->
        <div style="margin-bottom: 24px;">
          <h2 style="font-size: 0.95rem; font-weight: 700; color: var(--text-main); margin-bottom: 8px;">
            Vehicle Overview & Inspection
          </h2>
          <p style="font-size: 0.85rem; color: #475569; line-height: 1.5; background: var(--bg-surface); border: 1px solid var(--border-light); border-radius: var(--radius-md); padding: 14px;">
            ${n.description||`Verified clean vehicle with comprehensive mechanical inspection and non-accidental guarantee.`}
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
                ${s.fileText(16)} Original RC Book
              </span>
              <span style="color: #059669; font-weight: 700;">✓ Available</span>
            </div>
            <div style="display: flex; align-items: center; justify-content: space-between; background: var(--bg-surface); border: 1px solid var(--border-light); padding: 10px 14px; border-radius: var(--radius-md); font-size: 0.82rem;">
              <span style="display: flex; align-items: center; gap: 8px;">
                ${s.shieldCheck(16)} Insurance
              </span>
              <span style="color: #059669; font-weight: 700;">✓ ${n.documents?.insurance||`Valid`}</span>
            </div>
            <div style="display: flex; align-items: center; justify-content: space-between; background: var(--bg-surface); border: 1px solid var(--border-light); padding: 10px 14px; border-radius: var(--radius-md); font-size: 0.82rem;">
              <span style="display: flex; align-items: center; gap: 8px;">
                ${s.gauge(16)} PUC Certificate
              </span>
              <span style="color: #059669; font-weight: 700;">✓ ${n.documents?.puc||`Valid`}</span>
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
                  <span>${u.showroomName}</span>
                </div>
                <div style="font-size: 0.74rem; color: var(--text-muted);">
                  Prop. ${u.ownerName||`Verified Dealer`}
                </div>
              </div>
            </div>

            ${u.verified?`
                  <span class="badge badge-verified" style="font-size: 0.65rem;">
                    ${s.shieldCheck(12)} Verified
                  </span>
                `:``}
          </div>

          <div style="font-size: 0.78rem; color: var(--text-muted); margin-bottom: 12px; display: flex; align-items: center; gap: 6px;">
            ${s.mapPin(14)}
            <span>${u.address||u.city}</span>
          </div>

          <div style="display: flex; gap: 10px;">
            <a href="tel:${u.phone}" class="btn btn-outline btn-full btn-sm" style="text-decoration: none;">
              ${s.phone(14)} Call Showroom
            </a>
          </div>
        </div>
      </div>

      <!-- Floating Sticky Action Bar (Fixed at bottom of screen) -->
      <div class="detail-sticky-bar">
        <button id="open-test-drive-modal-btn" class="btn btn-outline" style="flex: 1; border-color: var(--primary); color: var(--primary); font-size: 0.88rem; padding: 12px 10px;">
          ${s.calendar(18)}
          <span>Request Test Drive</span>
        </button>

        <button id="open-enquiry-modal-btn" class="btn btn-primary" style="flex: 1; font-size: 0.88rem; padding: 12px 10px;">
          ${s.phone(18)}
          <span>Contact Dealer</span>
        </button>
      </div>

      <!-- 1. Contact Dealer Modal -->
      <div class="modal-backdrop ${H?`open`:``}" id="enquiry-modal">
        <div class="bottom-sheet">
          <div class="sheet-handle"></div>

          <div class="sheet-header">
            <h3 class="sheet-title">Contact Showroom</h3>
            <button class="icon-btn" id="close-enquiry-modal-btn">${s.x(18)}</button>
          </div>

          <div style="background: var(--bg-subtle); padding: 12px; border-radius: var(--radius-md); margin-bottom: 16px;">
            <div style="font-size: 0.88rem; font-weight: 700; color: var(--text-main);">${n.year} ${n.brand} ${n.model}</div>
            <div style="font-size: 0.74rem; color: var(--text-muted);">Listed by: ${u.showroomName} (${u.city})</div>
          </div>

          <form id="contact-dealer-form">
            <div class="form-group">
              <label class="form-label">Your Name</label>
              <input type="text" id="enq-buyer-name" class="form-input" value="${e.currentBuyer?.name||`Karthik Rao`}" required />
            </div>

            <div class="form-group">
              <label class="form-label">Phone Number</label>
              <input type="tel" id="enq-buyer-phone" class="form-input" value="${e.currentBuyer?.phone||`+91 98450 12345`}" required />
            </div>

            <div class="form-group">
              <label class="form-label">Message / Enquiry Question</label>
              <textarea id="enq-message" class="form-textarea" rows="3" required>Hi, I am interested in this vehicle. Is it available for immediate inspection? Is the price negotiable?</textarea>
            </div>

            <button type="submit" class="btn btn-primary btn-full" style="padding: 14px; margin-top: 6px;">
              <span>Send Message to Dealer</span>
              ${s.chevronRight(18)}
            </button>
          </form>
        </div>
      </div>

      <!-- 2. Test Drive Request Modal -->
      <div class="modal-backdrop ${U?`open`:``}" id="test-drive-modal">
        <div class="bottom-sheet">
          <div class="sheet-handle"></div>

          <div class="sheet-header">
            <h3 class="sheet-title">Book a Test Drive 📅</h3>
            <button class="icon-btn" id="close-test-drive-modal-btn">${s.x(18)}</button>
          </div>

          <div style="background: #eff6ff; border: 1px solid #bfdbfe; padding: 12px; border-radius: var(--radius-md); margin-bottom: 16px;">
            <div style="font-size: 0.88rem; font-weight: 700; color: var(--primary);">${n.year} ${n.brand} ${n.model}</div>
            <div style="font-size: 0.74rem; color: var(--text-muted);">Location: ${u.showroomName}, ${u.city}</div>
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
              <input type="tel" id="td-phone" class="form-input" value="${e.currentBuyer?.phone||`+91 98450 12345`}" required />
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
              ${s.calendar(18)}
            </button>
          </form>
        </div>
      </div>
    </div>
  `}function G(e){let t=o.getState(),n=t.screenParams?.vehicleId,r=t.vehicles.find(e=>e.id===n)||t.vehicles[0];e.querySelector(`#detail-back-btn`)?.addEventListener(`click`,()=>{o.goBack(`buyer_home`)}),e.querySelector(`#detail-wishlist-btn`)?.addEventListener(`click`,()=>{r&&(o.toggleWishlist(r.id),l(o.isInWishlist(r.id)?`Added to your Wishlist ❤️`:`Removed from Wishlist`,`info`),e.innerHTML=W(),G(e))}),e.querySelector(`#detail-compare-toggle-btn`)?.addEventListener(`click`,()=>{if(r){let t=o.toggleCompare(r.id);t.success?(l(o.isInCompare(r.id)?`Added to Vehicle Comparison table`:`Removed from Comparison`,`info`),e.innerHTML=W(),G(e)):l(t.message,`error`)}}),e.querySelectorAll(`.thumb-preview`).forEach(t=>{t.addEventListener(`click`,()=>{V=parseInt(t.getAttribute(`data-img-idx`)||`0`),e.innerHTML=W(),G(e)})}),e.querySelector(`#open-enquiry-modal-btn`)?.addEventListener(`click`,()=>{H=!0,e.innerHTML=W(),G(e)}),e.querySelector(`#close-enquiry-modal-btn`)?.addEventListener(`click`,()=>{H=!1,e.innerHTML=W(),G(e)});let i=e.querySelector(`#contact-dealer-form`);i&&i.addEventListener(`submit`,t=>{t.preventDefault();let n=e.querySelector(`#enq-buyer-name`).value.trim(),i=e.querySelector(`#enq-buyer-phone`).value.trim(),a=e.querySelector(`#enq-message`).value.trim();o.addEnquiry({vehicleId:r.id,vehicleTitle:`${r.year} ${r.brand} ${r.model}`,dealerId:r.dealerId,buyerName:n,buyerPhone:i,message:a}),H=!1,l(`Enquiry sent successfully to dealer!`,`success`),e.innerHTML=W(),G(e)}),e.querySelector(`#open-test-drive-modal-btn`)?.addEventListener(`click`,()=>{U=!0,e.innerHTML=W(),G(e)}),e.querySelector(`#close-test-drive-modal-btn`)?.addEventListener(`click`,()=>{U=!1,e.innerHTML=W(),G(e)});let a=e.querySelector(`#request-test-drive-form`);a&&a.addEventListener(`submit`,t=>{t.preventDefault();let n=e.querySelector(`#td-date`).value,i=e.querySelector(`#td-time`).value,a=e.querySelector(`#td-phone`).value.trim(),s=e.querySelector(`#td-notes`).value.trim();o.addTestDrive({vehicleId:r.id,vehicleTitle:`${r.year} ${r.brand} ${r.model}`,dealerId:r.dealerId,buyerPhone:a,requestedDate:n,requestedTime:i,note:s}),U=!1,l(`Test drive request sent successfully.`,`success`),e.innerHTML=W(),G(e)})}function K(){let e=o.getState(),t=e.wishlist,n=e.vehicles.filter(e=>t.includes(e.id));return`
    <div class="screen-scroll-container">
      ${f({title:`My Wishlist`,subtitle:`${n.length} Saved Vehicles`,showBack:!0,fallbackBack:`buyer_home`,rightAction:n.length>1?`
          <button class="icon-btn" id="wishlist-compare-all-btn" title="Compare All">
            ${s.repeat(18)}
          </button>
        `:``})}

      <div style="padding-top: 14px;">
        ${n.length===0?`
              <div class="empty-state">
                <div class="empty-icon" style="color: #ef4444;">${s.heart(32)}</div>
                <h3 class="empty-title">Your wishlist is empty</h3>
                <p class="empty-desc">Explore cars and bikes in the marketplace and tap the heart icon to save them here.</p>
                <button class="btn btn-primary btn-sm" id="empty-explore-btn">
                  Explore Marketplace
                </button>
              </div>
            `:`
              <!-- Compare Banner if 2 or more items -->
              ${n.length>=2?`
                    <div style="margin: 0 16px 14px; background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 12px; padding: 12px; display: flex; align-items: center; justify-content: space-between;">
                      <div style="font-size: 0.8rem; color: var(--primary); font-weight: 600;">
                        💡 You have ${n.length} saved vehicles. Compare them side-by-side!
                      </div>
                      <button id="compare-saved-vehicles-btn" class="btn btn-primary btn-sm" style="font-size: 0.74rem; padding: 6px 12px;">
                        ${s.repeat(14)} Compare
                      </button>
                    </div>
                  `:``}

              <div style="display: flex; flex-direction: column; gap: 12px; padding: 0 16px 20px;">
                ${n.map(e=>{let t=e.images?.[0]||`https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=600&q=80`,n=o.isInCompare(e.id);return`
                      <div class="dealer-vehicle-card" style="margin: 0;" data-wishlist-card="${e.id}">
                        <div class="dealer-vehicle-top">
                          <img class="dealer-vehicle-thumb" src="${t}" alt="${e.brand} ${e.model}" />
                          
                          <div class="dealer-vehicle-info">
                            <div class="dealer-vehicle-title">${e.year} ${e.brand} ${e.model}</div>
                            
                            <div class="dealer-vehicle-meta">
                              <span>${e.dealerName}</span>
                              <span>•</span>
                              <span>${e.city}</span>
                            </div>

                            <div style="display: flex; align-items: baseline; justify-content: space-between;">
                              <span class="dealer-vehicle-price">${C(e.price)}</span>
                              <span class="badge ${e.type===`Car`?`badge-car`:`badge-bike`}" style="font-size: 0.65rem;">
                                ${e.type}
                              </span>
                            </div>
                          </div>
                        </div>

                        <!-- Actions: View Details, Compare, Remove -->
                        <div class="dealer-vehicle-actions">
                          <button class="dealer-action-btn btn-wishlist-view" data-id="${e.id}">
                            ${s.fileText(14)} View Details
                          </button>
                          
                          <button class="dealer-action-btn btn-wishlist-compare" data-id="${e.id}" style="${n?`color: var(--primary); font-weight: 700;`:``}">
                            ${s.repeat(14)} ${n?`In Compare`:`Compare`}
                          </button>

                          <button class="dealer-action-btn btn-wishlist-remove" data-id="${e.id}" style="color: #ef4444;">
                            ${s.trash(14)} Remove
                          </button>
                        </div>
                      </div>
                    `}).join(``)}
              </div>
            `}
      </div>
    </div>

    ${_(`buyer_wishlist`)}
  `}function q(e){p(e,`buyer_home`),v(e),e.querySelector(`#empty-explore-btn`)?.addEventListener(`click`,()=>{o.navigate(`buyer_search`)});let t=e.querySelector(`#compare-saved-vehicles-btn`),n=e.querySelector(`#wishlist-compare-all-btn`),r=()=>{o.getState().wishlist.slice(0,3).forEach(e=>o.toggleCompare(e)),o.navigate(`buyer_compare`)};t&&t.addEventListener(`click`,r),n&&n.addEventListener(`click`,r),e.querySelectorAll(`.btn-wishlist-view`).forEach(e=>{e.addEventListener(`click`,()=>{let t=e.getAttribute(`data-id`);o.navigate(`buyer_vehicle_detail`,{vehicleId:t})})}),e.querySelectorAll(`.btn-wishlist-compare`).forEach(t=>{t.addEventListener(`click`,()=>{let n=t.getAttribute(`data-id`),r=o.toggleCompare(n);r.success?(l(o.isInCompare(n)?`Added to Comparison table`:`Removed from Comparison`,`info`),e.innerHTML=K(),q(e)):l(r.message,`error`)})}),e.querySelectorAll(`.btn-wishlist-remove`).forEach(t=>{t.addEventListener(`click`,()=>{let n=t.getAttribute(`data-id`);o.toggleWishlist(n),l(`Removed from Wishlist`,`info`),e.innerHTML=K(),q(e)})})}function J(){let e=o.getState(),t=e.compareList;if(t.length===0){let n=e.vehicles.filter(e=>e.status===`Available`);n.length>=2&&(t=[n[0].id,n[1].id],e.compareList=[...t])}let n=t.map(t=>e.vehicles.find(e=>e.id===t)).filter(Boolean),r=e.vehicles.filter(e=>e.status===`Available`&&!t.includes(e.id));return`
    <div class="screen-scroll-container">
      ${f({title:`Compare Vehicles`,subtitle:`Comparing ${n.length} of 3 Models`,showBack:!0,fallbackBack:`buyer_home`,rightAction:n.length>0?`
          <button class="icon-btn" id="clear-compare-btn" title="Clear Comparison" style="color: #dc2626;">
            ${s.trash(18)}
          </button>
        `:``})}

      <div style="padding: 14px 16px 24px;">
        ${n.length===0?`
              <div class="empty-state">
                <div class="empty-icon">${s.repeat(32)}</div>
                <h3 class="empty-title">Select up to 3 vehicles to compare</h3>
                <p class="empty-desc">Compare engine specs, transmission, price and ownership side-by-side.</p>
                <button class="btn btn-primary btn-sm" id="empty-add-compare-btn">
                  Browse Vehicles to Compare
                </button>
              </div>
            `:`
              <!-- Quick Add Slot if less than 3 -->
              ${n.length<3&&r.length>0?`
                    <div style="margin-bottom: 16px; background: var(--bg-surface); border: 1px dashed var(--border-light); border-radius: var(--radius-lg); padding: 12px; display: flex; align-items: center; justify-content: space-between;">
                      <div style="font-size: 0.78rem; color: var(--text-muted);">
                        ➕ Add another vehicle (Slot ${n.length+1} of 3)
                      </div>
                      <select id="quick-add-compare-select" class="form-select" style="width: auto; padding: 6px 10px; font-size: 0.74rem;">
                        <option value="">+ Select Vehicle</option>
                        ${r.map(e=>`<option value="${e.id}">${e.year} ${e.brand} ${e.model} (${C(e.price)})</option>`).join(``)}
                      </select>
                    </div>
                  `:``}

              <!-- Visual Comparison Grid Table -->
              <div style="background: var(--bg-surface); border: 1px solid var(--border-light); border-radius: var(--radius-lg); overflow: hidden; box-shadow: var(--shadow-card);">
                <!-- Top Row: Images & Headers -->
                <div style="display: grid; grid-template-columns: 100px repeat(${n.length}, 1fr); border-bottom: 1.5px solid var(--border-light); background: #f8fafc;">
                  <div style="padding: 10px; font-size: 0.74rem; font-weight: 700; color: var(--text-muted); display: flex; align-items: center;">
                    Vehicle
                  </div>
                  ${n.map(e=>`
                    <div style="padding: 10px; text-align: center; border-left: 1px solid var(--border-light); position: relative;">
                      <button class="btn-remove-from-compare" data-id="${e.id}" title="Remove" style="position: absolute; top: 6px; right: 6px; background: rgba(0,0,0,0.5); color: white; border: none; border-radius: 50%; width: 20px; height: 20px; display: flex; align-items: center; justify-content: center; cursor: pointer;">
                        ${s.x(12)}
                      </button>
                      <img src="${e.images?.[0]||``}" alt="${e.model}" style="width: 100%; height: 60px; object-fit: cover; border-radius: 6px; margin-bottom: 6px;" />
                      <div style="font-size: 0.8rem; font-weight: 800; color: var(--text-main); line-height: 1.2;">
                        ${e.brand} ${e.model}
                      </div>
                      <div style="font-size: 0.68rem; color: var(--text-muted);">${e.year}</div>
                    </div>
                  `).join(``)}
                </div>

                <!-- Spec Rows -->
                ${Y(`Selling Price`,n,e=>`<span style="font-weight: 800; color: var(--primary); font-size: 0.85rem;">${C(e.price)}</span>`)}
                ${Y(`Brand`,n,e=>e.brand)}
                ${Y(`Model`,n,e=>e.model)}
                ${Y(`Mfg. Year`,n,e=>e.year)}
                ${Y(`KM Driven`,n,e=>w(e.kmDriven))}
                ${Y(`Fuel`,n,e=>e.fuel)}
                ${Y(`Transmission`,n,e=>e.transmission)}
                ${Y(`Owners`,n,e=>`${e.owners} Owner`)}
                ${Y(`Engine / CC`,n,e=>e.engineCC||`-`)}
                ${Y(`Location`,n,e=>e.city||e.dealerLocation)}
                ${Y(`Showroom`,n,e=>`<span style="font-size: 0.72rem; color: #059669; font-weight: 600;">${e.dealerName||`Verified`}</span>`)}
                
                <!-- Bottom CTA row -->
                <div style="display: grid; grid-template-columns: 100px repeat(${n.length}, 1fr); padding: 10px; background: #f8fafc; border-top: 1px solid var(--border-light);">
                  <div style="font-size: 0.74rem; font-weight: 700; color: var(--text-muted); display: flex; align-items: center;">
                    Action
                  </div>
                  ${n.map(e=>`
                    <div style="padding: 4px; text-align: center; border-left: 1px solid var(--border-light);">
                      <button class="btn btn-primary btn-sm btn-compare-view" data-id="${e.id}" style="width: 100%; font-size: 0.7rem; padding: 6px 4px;">
                        View Details
                      </button>
                    </div>
                  `).join(``)}
                </div>
              </div>
            `}
      </div>
    </div>

    ${_(`buyer_compare`)}
  `}function Y(e,t,n){return`
    <div style="display: grid; grid-template-columns: 100px repeat(${t.length}, 1fr); border-bottom: 1px solid var(--border-light);">
      <div style="padding: 10px 8px; font-size: 0.72rem; font-weight: 700; color: var(--text-muted); background: #fcfdfe; display: flex; align-items: center;">
        ${e}
      </div>
      ${t.map(e=>`
        <div style="padding: 10px 8px; font-size: 0.76rem; text-align: center; border-left: 1px solid var(--border-light); display: flex; align-items: center; justify-content: center;">
          ${n(e)}
        </div>
      `).join(``)}
    </div>
  `}function X(e){p(e,`buyer_home`),v(e),e.querySelector(`#empty-add-compare-btn`)?.addEventListener(`click`,()=>{o.navigate(`buyer_search`)}),e.querySelector(`#clear-compare-btn`)?.addEventListener(`click`,()=>{o.clearCompare(),l(`Comparison cleared.`,`info`),e.innerHTML=J(),X(e)}),e.querySelectorAll(`.btn-remove-from-compare`).forEach(t=>{t.addEventListener(`click`,()=>{let n=t.getAttribute(`data-id`);o.removeFromCompare(n),e.innerHTML=J(),X(e)})});let t=e.querySelector(`#quick-add-compare-select`);t&&t.addEventListener(`change`,()=>{let n=t.value;n&&(o.toggleCompare(n),e.innerHTML=J(),X(e))}),e.querySelectorAll(`.btn-compare-view`).forEach(e=>{e.addEventListener(`click`,()=>{let t=e.getAttribute(`data-id`);o.navigate(`buyer_vehicle_detail`,{vehicleId:t})})})}var Z=`menu`;function Q(){let e=o.getState(),t=e.currentBuyer||{name:`Karthik Rao`,phone:`+91 98450 12345`,email:`karthik.rao@example.com`,city:`Bengaluru`,avatar:`https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80`},n=e.wishlist.length,r=e.testDrives.filter(e=>e.buyerPhone===t.phone||!0),i=e.enquiries.filter(e=>e.buyerPhone===t.phone||!0);return`
    <div class="screen-scroll-container">
      ${f({title:`Buyer Profile`,subtitle:`CarZoo Member`,showBack:!0,fallbackBack:`buyer_home`})}

      <div style="padding: 18px 16px;">
        <!-- User Avatar & Bio Card -->
        <div style="background: var(--bg-surface); border: 1px solid var(--border-light); border-radius: var(--radius-lg); padding: 18px; display: flex; align-items: center; gap: 16px; margin-bottom: 20px; box-shadow: var(--shadow-card);">
          <img 
            src="${t.avatar}" 
            alt="${t.name}" 
            style="width: 60px; height: 60px; border-radius: 50%; object-fit: cover; border: 2px solid var(--primary);" 
          />
          <div style="flex: 1;">
            <div style="font-size: 1.15rem; font-weight: 800; color: var(--text-main); margin-bottom: 2px;">
              ${t.name}
            </div>
            <div style="font-size: 0.78rem; color: var(--text-muted); margin-bottom: 2px;">
              ${t.phone}
            </div>
            <div style="font-size: 0.74rem; color: var(--text-muted);">
              ${t.email}
            </div>
          </div>
        </div>

        ${Z===`test_drives`?be(r):Z===`enquiries`?xe(i):ye(n,r.length,i.length)}
      </div>
    </div>

    ${_(`buyer_profile`)}
  `}function ye(e,t,n){return`
    <!-- Menu Links -->
    <div style="background: var(--bg-surface); border: 1px solid var(--border-light); border-radius: var(--radius-lg); overflow: hidden; margin-bottom: 24px; box-shadow: var(--shadow-card);">
      <!-- 1. My Wishlist -->
      <div class="profile-menu-row" id="menu-wishlist" role="button" style="display: flex; align-items: center; justify-content: space-between; padding: 16px; border-bottom: 1px solid var(--border-light); cursor: pointer;">
        <div style="display: flex; align-items: center; gap: 12px;">
          <span style="color: #ef4444;">${s.heart(20)}</span>
          <span style="font-size: 0.9rem; font-weight: 600; color: var(--text-main);">My Wishlist</span>
        </div>
        <div style="display: flex; align-items: center; gap: 6px;">
          <span class="badge" style="background: #eff6ff; color: var(--primary); font-size: 0.7rem;">${e} Saved</span>
          ${s.chevronRight(18)}
        </div>
      </div>

      <!-- 2. My Test Drives -->
      <div class="profile-menu-row" id="menu-test-drives" role="button" style="display: flex; align-items: center; justify-content: space-between; padding: 16px; border-bottom: 1px solid var(--border-light); cursor: pointer;">
        <div style="display: flex; align-items: center; gap: 12px;">
          <span style="color: #10b981;">${s.calendar(20)}</span>
          <span style="font-size: 0.9rem; font-weight: 600; color: var(--text-main);">My Test Drives</span>
        </div>
        <div style="display: flex; align-items: center; gap: 6px;">
          <span class="badge" style="background: #f0fdf4; color: #16a34a; font-size: 0.7rem;">${t} Booked</span>
          ${s.chevronRight(18)}
        </div>
      </div>

      <!-- 3. My Enquiries -->
      <div class="profile-menu-row" id="menu-enquiries" role="button" style="display: flex; align-items: center; justify-content: space-between; padding: 16px; border-bottom: 1px solid var(--border-light); cursor: pointer;">
        <div style="display: flex; align-items: center; gap: 12px;">
          <span style="color: #ea580c;">${s.messageCircle(20)}</span>
          <span style="font-size: 0.9rem; font-weight: 600; color: var(--text-main);">My Enquiries</span>
        </div>
        <div style="display: flex; align-items: center; gap: 6px;">
          <span class="badge" style="background: #fff7ed; color: #ea580c; font-size: 0.7rem;">${n} Sent</span>
          ${s.chevronRight(18)}
        </div>
      </div>

      <!-- 4. Recently Viewed -->
      <div class="profile-menu-row" id="menu-recent" role="button" style="display: flex; align-items: center; justify-content: space-between; padding: 16px; border-bottom: 1px solid var(--border-light); cursor: pointer;">
        <div style="display: flex; align-items: center; gap: 12px;">
          <span style="color: #6366f1;">${s.clock(20)}</span>
          <span style="font-size: 0.9rem; font-weight: 600; color: var(--text-main);">Recently Viewed</span>
        </div>
        <div style="display: flex; align-items: center; gap: 6px;">
          ${s.chevronRight(18)}
        </div>
      </div>

      <!-- 5. Settings -->
      <div class="profile-menu-row" id="menu-settings" role="button" style="display: flex; align-items: center; justify-content: space-between; padding: 16px; cursor: pointer;">
        <div style="display: flex; align-items: center; gap: 12px;">
          <span style="color: #64748b;">${s.sliders(20)}</span>
          <span style="font-size: 0.9rem; font-weight: 600; color: var(--text-main);">Settings & Security</span>
        </div>
        <div style="display: flex; align-items: center; gap: 6px;">
          ${s.chevronRight(18)}
        </div>
      </div>
    </div>

    <!-- Quick Role Switcher Banner -->
    <div style="margin-bottom: 16px; background: linear-gradient(135deg, #fff7ed 0%, #ffedd5 100%); border: 1px solid #fed7aa; border-radius: 14px; padding: 14px; display: flex; align-items: center; justify-content: space-between;">
      <div>
        <div style="font-size: 0.88rem; font-weight: 800; color: #c2410c;">Are you a Showroom Dealer?</div>
        <div style="font-size: 0.72rem; color: #9a3412;">Manage inventory, leads & test drives</div>
      </div>
      <button id="profile-switch-dealer-btn" class="btn btn-dealer btn-sm" style="font-size: 0.75rem;">
        Dealer Portal
      </button>
    </div>

    <!-- Logout Button -->
    <button id="buyer-logout-btn" class="btn btn-outline btn-full" style="color: #dc2626; border-color: rgba(220,38,38,0.25);">
      ${s.logOut(16)}
      <span>Log Out</span>
    </button>
  `}function be(e){return`
    <div>
      <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px;">
        <button id="sub-back-to-menu" class="btn btn-outline btn-sm">
          ${s.arrowLeft(14)} Back to Profile
        </button>
        <span style="font-size: 0.85rem; font-weight: 700;">My Test Drives</span>
      </div>

      <div style="display: flex; flex-direction: column; gap: 12px;">
        ${e.map(e=>`
          <div class="td-card" style="margin: 0;">
            <div class="card-status-header">
              <span style="font-size: 0.72rem; color: var(--text-muted);">${e.requestedDate} • ${e.requestedTime}</span>
              <span class="badge ${e.status===`Approved`?`badge-approved`:e.status===`Completed`?`badge-verified`:`badge-pending`}">
                ${e.status}
              </span>
            </div>
            <div style="font-size: 0.95rem; font-weight: 700; color: var(--text-main); margin-bottom: 4px;">
              ${e.vehicleTitle}
            </div>
            <div style="font-size: 0.74rem; color: var(--text-muted);">
              Showroom will call your mobile: <strong>${e.buyerPhone}</strong>
            </div>
          </div>
        `).join(``)}
      </div>
    </div>
  `}function xe(e){return`
    <div>
      <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px;">
        <button id="sub-back-to-menu" class="btn btn-outline btn-sm">
          ${s.arrowLeft(14)} Back to Profile
        </button>
        <span style="font-size: 0.85rem; font-weight: 700;">My Enquiries</span>
      </div>

      <div style="display: flex; flex-direction: column; gap: 12px;">
        ${e.map(e=>`
          <div class="enquiry-card" style="margin: 0;">
            <div class="card-status-header">
              <span style="font-size: 0.72rem; color: var(--text-muted);">${e.date}</span>
              <span class="badge badge-available">${e.status}</span>
            </div>
            <div style="font-size: 0.95rem; font-weight: 700; color: var(--text-main); margin-bottom: 4px;">
              ${e.vehicleTitle}
            </div>
            <div class="enquiry-message-bubble">
              "${e.message}"
            </div>
          </div>
        `).join(``)}
      </div>
    </div>
  `}function $(e){p(e,`buyer_home`),v(e),e.querySelector(`#sub-back-to-menu`)?.addEventListener(`click`,()=>{Z=`menu`,e.innerHTML=Q(),$(e)}),e.querySelector(`#menu-wishlist`)?.addEventListener(`click`,()=>{o.navigate(`buyer_wishlist`)}),e.querySelector(`#menu-test-drives`)?.addEventListener(`click`,()=>{Z=`test_drives`,e.innerHTML=Q(),$(e)}),e.querySelector(`#menu-enquiries`)?.addEventListener(`click`,()=>{Z=`enquiries`,e.innerHTML=Q(),$(e)}),e.querySelector(`#menu-recent`)?.addEventListener(`click`,()=>{o.navigate(`buyer_search`)}),e.querySelector(`#menu-settings`)?.addEventListener(`click`,()=>{l(`Profile settings are synchronized.`,`info`)}),e.querySelector(`#profile-switch-dealer-btn`)?.addEventListener(`click`,()=>{o.setRole(`dealer`)}),e.querySelector(`#buyer-logout-btn`)?.addEventListener(`click`,()=>{o.logout(),l(`Logged out of buyer account.`,`info`)})}function Se(){let e=o.getState(),t=e.role,n=e.notifications.filter(e=>!t||e.forRole===t),r=n.filter(e=>e.unread).length;return`
    <div class="screen-scroll-container no-nav">
      ${f({title:`Notifications`,subtitle:`${r} New Alerts`,showBack:!0,fallbackBack:t===`dealer`?`dealer_dashboard`:`buyer_home`,rightAction:r>0?`
          <button class="btn btn-outline btn-sm" id="btn-mark-all-read" style="font-size: 0.72rem; padding: 4px 8px;">
            Mark All Read
          </button>
        `:``})}

      <div style="padding-top: 10px;">
        ${n.length===0?`
              <div class="empty-state">
                <div class="empty-icon">${s.bell(32)}</div>
                <h3 class="empty-title">All caught up!</h3>
                <p class="empty-desc">No new notifications for your account right now.</p>
              </div>
            `:`
              <div class="notif-list">
                ${n.map(e=>{let t=s.bell(18);return e.type===`enquiry`&&(t=s.messageCircle(18)),e.type===`test_drive`&&(t=s.calendar(18)),e.type===`subscription`&&(t=s.creditCard(18)),e.type===`vehicle`&&(t=s.car(18)),`
                      <div class="notif-item ${e.unread?`unread`:``}">
                        <div class="notif-icon-box">
                          ${t}
                        </div>
                        <div class="notif-content">
                          <div class="notif-title">${e.title}</div>
                          <div class="notif-text">${e.message}</div>
                          <div class="notif-time">${e.time}</div>
                        </div>
                      </div>
                    `}).join(``)}
              </div>
            `}
      </div>
    </div>
  `}function Ce(e){p(e),e.querySelector(`#btn-mark-all-read`)?.addEventListener(`click`,()=>{o.markAllNotificationsRead(o.getState().role),l(`All notifications marked as read.`,`success`),e.innerHTML=Se(),Ce(e)})}function we(e,t){let n=o.getState();if(!e||t===`splash`||t===`role_select`)return`
      <header class="desktop-header">
        <div class="desktop-nav-container">
          <div class="desktop-brand" id="desktop-brand-logo" role="button" tabindex="0" title="CarZoo Home">
            <img src="/carzoo-logo-transparent.png" class="desktop-brand-img" alt="CarZoo" />
            <span class="desktop-brand-tag">Marketplace</span>
          </div>
          <div class="desktop-header-right">
            <button class="btn btn-outline btn-sm" id="desktop-reset-btn" title="Reset sample test data">
              ↺ Reset Data
            </button>
          </div>
        </div>
      </header>
    `;let r=n.notifications.filter(t=>t.forRole===e&&t.unread).length,i=``;if(e===`buyer`){let e=n.wishlist?.length||0,r=n.compareList?.length||0;i=`
      <nav class="desktop-nav-pillbar" aria-label="Buyer Navigation">
        <button class="desktop-nav-link ${t===`buyer_home`?`active`:``}" data-screen="buyer_home">
          ${s.home(16)}
          <span>Home</span>
        </button>
        <button class="desktop-nav-link ${t===`buyer_search`?`active`:``}" data-screen="buyer_search">
          ${s.search(16)}
          <span>Browse</span>
        </button>
        <button class="desktop-nav-link ${t===`buyer_wishlist`?`active`:``}" data-screen="buyer_wishlist">
          ${s.heart(16)}
          <span>Wishlist</span>
          ${e>0?`<span class="desktop-nav-badge">${e}</span>`:``}
        </button>
        <button class="desktop-nav-link ${t===`buyer_compare`?`active`:``}" data-screen="buyer_compare">
          ${s.repeat(16)}
          <span>Compare</span>
          ${r>0?`<span class="desktop-nav-badge">${r}</span>`:``}
        </button>
        <button class="desktop-nav-link ${t===`buyer_profile`?`active`:``}" data-screen="buyer_profile">
          ${s.user(16)}
          <span>Profile</span>
        </button>
      </nav>
    `}else if(e===`dealer`){let e=n.enquiries?.filter(e=>e.status===`New`).length||0;i=`
      <div class="desktop-nav-center-group">
        <nav class="desktop-nav-pillbar" aria-label="Dealer Navigation">
          <button class="desktop-nav-link ${t===`dealer_dashboard`?`active`:``}" data-screen="dealer_dashboard">
            ${s.home(16)}
            <span>Dashboard</span>
          </button>
          <button class="desktop-nav-link ${t===`dealer_vehicles`?`active`:``}" data-screen="dealer_vehicles">
            ${s.car(16)}
            <span>Inventory</span>
          </button>
          <button class="desktop-nav-link ${t===`dealer_enquiries`?`active`:``}" data-screen="dealer_enquiries">
            ${s.messageCircle(16)}
            <span>Enquiries</span>
            ${e>0?`<span class="desktop-nav-badge">${e}</span>`:``}
          </button>
          <button class="desktop-nav-link ${t===`dealer_test_drives`?`active`:``}" data-screen="dealer_test_drives">
            ${s.calendar(16)}
            <span>Test Drives</span>
          </button>
          <button class="desktop-nav-link ${t===`dealer_subscription`?`active`:``}" data-screen="dealer_subscription">
            ${s.creditCard(16)}
            <span>Plans</span>
          </button>
          <button class="desktop-nav-link ${t===`dealer_profile`?`active`:``}" data-screen="dealer_profile">
            ${s.building(16)}
            <span>Showroom</span>
          </button>
        </nav>

        <button class="desktop-nav-add-btn ${t===`dealer_add_vehicle`?`active`:``}" data-screen="dealer_add_vehicle" title="Add New Car or Bike">
          ${s.plus(16)}
          <span>Add Vehicle</span>
        </button>
      </div>
    `}return`
    <header class="desktop-header">
      <div class="desktop-nav-container">
        <div class="desktop-brand" id="desktop-brand-logo" role="button" tabindex="0" title="CarZoo Home">
          <img src="/carzoo-logo-transparent.png" class="desktop-brand-img" alt="CarZoo" />
          <span class="desktop-brand-tag ${e}">
            ${e===`dealer`?`Dealer Portal`:`Marketplace`}
          </span>
        </div>

        ${i}

        <div class="desktop-header-right">
          <button class="desktop-switch-btn ${e===`dealer`?`to-buyer`:`to-dealer`}" id="desktop-role-switch-btn">
            ${e===`dealer`?`👤 Switch to Buyer`:`🏪 Switch to Dealer`}
          </button>
          <button class="icon-btn" id="desktop-notif-btn" aria-label="Notifications" title="Notifications">
            ${s.bell(18)}
            ${r>0?`<span class="badge-dot"></span>`:``}
          </button>
          <button class="icon-btn" id="desktop-reset-btn" title="Reset sample test data">
            ↺
          </button>
        </div>
      </div>
    </header>
  `}function Te(){let e=o.getState(),t=document.getElementById(`app`);if(!t)return;let n=e.role,r=e.activeScreen||`splash`,i=``;switch(r){case`splash`:i=u();break;case`role_select`:i=ee();break;case`dealer_login`:i=ne();break;case`dealer_register`:i=h();break;case`dealer_dashboard`:i=ce();break;case`dealer_add_vehicle`:i=x();break;case`dealer_vehicles`:i=E();break;case`dealer_enquiries`:i=O();break;case`dealer_test_drives`:i=A();break;case`dealer_profile`:i=de();break;case`dealer_subscription`:i=N();break;case`buyer_login`:i=pe();break;case`buyer_register`:i=he();break;case`buyer_home`:i=_e();break;case`buyer_search`:i=L();break;case`buyer_vehicle_detail`:i=W();break;case`buyer_wishlist`:i=K();break;case`buyer_compare`:i=J();break;case`buyer_profile`:i=Q();break;case`notifications`:i=Se();break;default:i=u()}t.innerHTML=`
    <div class="autohub-root">
      ${we(n,r)}
      <main class="app-viewport" id="app-viewport">
        ${i}
      </main>
    </div>
  `;let a=document.getElementById(`app-viewport`);if(a)switch(r){case`splash`:d(a);break;case`role_select`:te(a);break;case`dealer_login`:re(a);break;case`dealer_register`:g(a);break;case`dealer_dashboard`:le(a);break;case`dealer_add_vehicle`:S(a);break;case`dealer_vehicles`:D(a);break;case`dealer_enquiries`:k(a);break;case`dealer_test_drives`:j(a);break;case`dealer_profile`:fe(a);break;case`dealer_subscription`:P(a);break;case`buyer_login`:me(a);break;case`buyer_register`:ge(a);break;case`buyer_home`:ve(a);break;case`buyer_search`:R(a);break;case`buyer_vehicle_detail`:G(a);break;case`buyer_wishlist`:q(a);break;case`buyer_compare`:X(a);break;case`buyer_profile`:$(a);break;case`notifications`:Ce(a)}Ee()}function Ee(){document.getElementById(`desktop-brand-logo`)?.addEventListener(`click`,()=>{let e=o.getState().role;e===`dealer`?o.navigate(`dealer_dashboard`):e===`buyer`?o.navigate(`buyer_home`):o.navigate(`role_select`)}),document.querySelectorAll(`.desktop-nav-link, .desktop-nav-add-btn`).forEach(e=>{e.addEventListener(`click`,()=>{let t=e.getAttribute(`data-screen`);t&&o.navigate(t)})}),document.getElementById(`desktop-role-switch-btn`)?.addEventListener(`click`,()=>{o.getState().role===`dealer`?(o.setRole(`buyer`),o.navigate(`buyer_home`),l(`Switched to Buyer Marketplace`,`info`)):(o.setRole(`dealer`),o.navigate(`dealer_dashboard`),l(`Switched to Dealer Portal`,`info`))}),document.getElementById(`desktop-notif-btn`)?.addEventListener(`click`,()=>{o.navigate(`notifications`)}),document.getElementById(`desktop-reset-btn`)?.addEventListener(`click`,()=>{confirm(`Reset CarZoo state to initial sample dealers & listings?`)&&(o.resetToDefaults(),l(`Sample marketplace data restored!`,`success`))})}document.addEventListener(`DOMContentLoaded`,()=>{Te(),o.subscribe(()=>{Te()})});
//# sourceMappingURL=index-6I64DI9B.js.map