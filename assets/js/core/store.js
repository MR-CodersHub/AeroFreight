/* ==========================================================================
   AeroFreight — Modular Demonstration Data & Persistence Layer
   LocalStorage-backed storefront/operations state engineered for clean swap
   to REST / GraphQL aviation APIs in production.
   ========================================================================== */
(function (global) {
  'use strict';

  const AF = (global.AeroFreight = global.AeroFreight || {});

  const STORAGE_KEYS = {
    DB: 'aerofreight_db_v1',
    SESSION: 'aerofreight_session_v1',
    CUSTOMER_SESSION: 'aerofreight_customer_session_v1',
    THEME: 'aerofreight_theme_v1'
  };

  const MILESTONES = [
    'Booking Received',
    'Cargo Accepted',
    'Processing',
    'Departed',
    'In Transit',
    'Arrived at Destination',
    'Customs Clearance',
    'Out for Delivery',
    'Delivered'
  ];

  const HUBS = [
    { code: 'ANC', city: 'Anchorage', country: 'USA', region: 'North America', lat: 61.17, lon: -149.99, domesticZone: 'US', capacityTons: 4200, terminal: 'North Airpark T4' },
    { code: 'MEM', city: 'Memphis', country: 'USA', region: 'North America', lat: 35.04, lon: -89.98, domesticZone: 'US', capacityTons: 6800, terminal: 'SuperHub Ramp A' },
    { code: 'ORD', city: 'Chicago', country: 'USA', region: 'North America', lat: 41.97, lon: -87.90, domesticZone: 'US', capacityTons: 3100, terminal: 'Cargo Plaza 518' },
    { code: 'MIA', city: 'Miami', country: 'USA', region: 'Americas', lat: 25.79, lon: -80.29, domesticZone: 'US', capacityTons: 2950, terminal: 'Cold-Chain Gate 9' },
    { code: 'FRA', city: 'Frankfurt', country: 'Germany', region: 'Europe', lat: 50.03, lon: 8.56, domesticZone: 'EU', capacityTons: 5400, terminal: 'CargoCity South B2' },
    { code: 'LHR', city: 'London', country: 'United Kingdom', region: 'Europe', lat: 51.47, lon: -0.45, domesticZone: 'UK', capacityTons: 3400, terminal: 'World Cargo Centre' },
    { code: 'DXB', city: 'Dubai', country: 'UAE', region: 'Middle East', lat: 24.89, lon: 55.16, domesticZone: 'AE', capacityTons: 5900, terminal: 'DWC Freighter Concourse' },
    { code: 'SIN', city: 'Singapore', country: 'Singapore', region: 'Asia-Pacific', lat: 1.36, lon: 103.99, domesticZone: 'SG', capacityTons: 4800, terminal: 'Changi Airfreight Centre' },
    { code: 'HKG', city: 'Hong Kong', country: 'China', region: 'Asia-Pacific', lat: 22.31, lon: 113.91, domesticZone: 'HK', capacityTons: 6100, terminal: 'SuperTerminal West' },
    { code: 'NRT', city: 'Tokyo', country: 'Japan', region: 'Asia-Pacific', lat: 35.77, lon: 140.39, domesticZone: 'JP', capacityTons: 3900, terminal: 'Narita Cargo Bldg 7' },
    { code: 'MAA', city: 'Chennai', country: 'India', region: 'Asia-Pacific', lat: 12.99, lon: 80.17, domesticZone: 'IN', capacityTons: 2400, terminal: 'Meenambakkam Intl Cargo' },
    { code: 'GRU', city: 'São Paulo', country: 'Brazil', region: 'South America', lat: -23.43, lon: -46.47, domesticZone: 'BR', capacityTons: 2600, terminal: 'TECA Guarulhos Gate 3' }
  ];

  const SEED_RATES = [
    { id: 'RT-DOM-01', scope: 'Domestic', origin: 'MEM', destination: 'MIA', service: 'Standard Air', basePerKg: 2.85, minCharge: 95, fuelPct: 14, transitHours: '8–12 hrs', breaks: { b45: 2.55, b100: 2.25, b300: 1.95, b500: 1.72, b1000: 1.54 } },
    { id: 'RT-DOM-02', scope: 'Domestic', origin: 'ORD', destination: 'ANC', service: 'Priority Air', basePerKg: 4.10, minCharge: 135, fuelPct: 16, transitHours: '6–9 hrs', breaks: { b45: 3.70, b100: 3.30, b300: 2.90, b500: 2.65, b1000: 2.35 } },
    { id: 'RT-DOM-03', scope: 'Domestic', origin: 'MEM', destination: 'ORD', service: 'Express NFO', basePerKg: 5.45, minCharge: 175, fuelPct: 16, transitHours: '3–5 hrs', breaks: { b45: 4.95, b100: 4.40, b300: 3.95, b500: 3.60, b1000: 3.25 } },
    { id: 'RT-DOM-04', scope: 'Domestic', origin: 'MIA', destination: 'ORD', service: 'Cold-Chain Pharma', basePerKg: 6.20, minCharge: 220, fuelPct: 18, transitHours: '5–7 hrs', breaks: { b45: 5.75, b100: 5.20, b300: 4.70, b500: 4.30, b1000: 3.95 } },
    { id: 'RT-INT-01', scope: 'International', origin: 'ANC', destination: 'FRA', service: 'Priority Air', basePerKg: 6.80, minCharge: 280, fuelPct: 19, transitHours: '12–16 hrs', breaks: { b45: 6.10, b100: 5.45, b300: 4.85, b500: 4.40, b1000: 3.95 } },
    { id: 'RT-INT-02', scope: 'International', origin: 'SIN', destination: 'LHR', service: 'Standard Air', basePerKg: 5.90, minCharge: 245, fuelPct: 18, transitHours: '18–24 hrs', breaks: { b45: 5.25, b100: 4.65, b300: 4.10, b500: 3.70, b1000: 3.35 } },
    { id: 'RT-INT-03', scope: 'International', origin: 'DXB', destination: 'MAA', service: 'Express NFO', basePerKg: 4.95, minCharge: 210, fuelPct: 17, transitHours: '5–8 hrs', breaks: { b45: 4.45, b100: 3.95, b300: 3.55, b500: 3.20, b1000: 2.90 } },
    { id: 'RT-INT-04', scope: 'International', origin: 'HKG', destination: 'ANC', service: 'Standard Air', basePerKg: 5.60, minCharge: 240, fuelPct: 18, transitHours: '11–15 hrs', breaks: { b45: 5.05, b100: 4.50, b300: 4.00, b500: 3.60, b1000: 3.20 } },
    { id: 'RT-INT-05', scope: 'International', origin: 'FRA', destination: 'GRU', service: 'Cold-Chain Pharma', basePerKg: 8.40, minCharge: 360, fuelPct: 20, transitHours: '14–18 hrs', breaks: { b45: 7.75, b100: 7.10, b300: 6.45, b500: 5.90, b1000: 5.40 } },
    { id: 'RT-INT-06', scope: 'International', origin: 'NRT', destination: 'SIN', service: 'Priority Air', basePerKg: 5.15, minCharge: 220, fuelPct: 17, transitHours: '8–11 hrs', breaks: { b45: 4.65, b100: 4.15, b300: 3.75, b500: 3.40, b1000: 3.05 } }
  ];

  const SEED_FLIGHTS = [
    { id: 'FLT-804', flightNumber: 'AF-804', aircraft: 'Boeing 777-200F', origin: 'ANC', destination: 'FRA', date: '2026-12-10', etd: '21:40 UTC', eta: '08:15 UTC', loadPct: 88, maxTons: 102, status: 'Airborne' },
    { id: 'FLT-612', flightNumber: 'AF-612', aircraft: 'Boeing 747-8F', origin: 'SIN', destination: 'LHR', date: '2026-12-10', etd: '16:20 UTC', eta: '05:45 UTC', loadPct: 93, maxTons: 137, status: 'Landed' },
    { id: 'FLT-440', flightNumber: 'AF-440', aircraft: 'Airbus A330-200F', origin: 'DXB', destination: 'MAA', date: '2026-12-10', etd: '19:05 UTC', eta: '23:30 UTC', loadPct: 79, maxTons: 70, status: 'Airborne' },
    { id: 'FLT-901', flightNumber: 'AF-901', aircraft: 'Boeing 747-8F', origin: 'HKG', destination: 'ANC', date: '2026-12-10', etd: '07:15 UTC', eta: '17:50 UTC', loadPct: 91, maxTons: 137, status: 'Landed' },
    { id: 'FLT-218', flightNumber: 'AF-218', aircraft: 'Boeing 737-800BCF', origin: 'MEM', destination: 'MIA', date: '2026-12-10', etd: '09:30 UTC', eta: '12:05 UTC', loadPct: 84, maxTons: 23, status: 'Landed' },
    { id: 'FLT-115', flightNumber: 'AF-115', aircraft: 'Boeing 737-800BCF', origin: 'ORD', destination: 'MEM', date: '2026-12-10', etd: '14:00 UTC', eta: '15:40 UTC', loadPct: 76, maxTons: 23, status: 'Landed' },
    { id: 'FLT-730', flightNumber: 'AF-730', aircraft: 'Boeing 777-200F', origin: 'FRA', destination: 'GRU', date: '2026-12-11', etd: '02:30 UTC', eta: '14:10 UTC', loadPct: 68, maxTons: 102, status: 'Boarding Cargo' },
    { id: 'FLT-508', flightNumber: 'AF-508', aircraft: 'Airbus A330-200F', origin: 'NRT', destination: 'SIN', date: '2026-12-11', etd: '06:45 UTC', eta: '13:55 UTC', loadPct: 54, maxTons: 70, status: 'Scheduled' }
  ];

  const SEED_BOOKINGS = [
    {
      awb: 'AF-774-902184',
      customerId: 'CUS-101',
      customerName: 'Dr. Elena Rostova',
      company: 'NordicBio Therapeutics GmbH',
      email: 'logistics@nordicbio.demo',
      origin: 'ANC',
      destination: 'FRA',
      cargoType: 'Pharma Cold-Chain',
      serviceType: 'Cold-Chain Pharma',
      pieces: 8,
      actualWeight: 1420,
      volumetricWeight: 1480,
      chargeableWeight: 1480,
      dimensions: '120 × 100 × 148 cm',
      handling: ['Temp Control (+2°C to +8°C)', 'Priority Ramp'],
      flightNumber: 'AF-804',
      aircraft: 'Boeing 777-200F',
      status: 'In Transit',
      milestoneIndex: 4,
      estimatedTotal: 9640,
      createdAt: '2026-12-09T14:22:00Z',
      eta: '2026-12-11 08:15 UTC',
      sensor: { tempC: '+4.1°C', shockG: '0.08 G', humidity: '44%' },
      events: [
        { status: 'Booking Received', location: 'ANC · North Airpark T4', time: '2026-12-09 14:22 UTC', note: 'Electronic Air Waybill validated and pallet slot reserved.' },
        { status: 'Cargo Accepted', location: 'ANC · Cold Dock B2', time: '2026-12-09 18:10 UTC', note: 'Active Envirotainer RAP e2 verified at +4.2°C core temperature.' },
        { status: 'Processing', location: 'ANC · Screening Bay 4', time: '2026-12-09 20:05 UTC', note: 'X-ray & explosive trace screening cleared; ULD locked.' },
        { status: 'Departed', location: 'ANC · Runway 33', time: '2026-12-10 21:40 UTC', note: 'Airborne aboard AF-804 (Boeing 777-200F).' },
        { status: 'In Transit', location: 'Polar Corridor · FL370', time: '2026-12-11 02:15 UTC', note: 'Cruising 495 kts; active telemetry nominal (+4.1°C).' }
      ]
    },
    {
      awb: 'AF-512-338910',
      customerId: 'CUS-101',
      customerName: 'Dr. Elena Rostova',
      company: 'NordicBio Therapeutics GmbH',
      email: 'logistics@nordicbio.demo',
      origin: 'SIN',
      destination: 'LHR',
      cargoType: 'Precision Avionics',
      serviceType: 'Priority Air',
      pieces: 4,
      actualWeight: 890,
      volumetricWeight: 780,
      chargeableWeight: 890,
      dimensions: '110 × 90 × 118 cm',
      handling: ['Shock Monitor', 'Security Escort'],
      flightNumber: 'AF-612',
      aircraft: 'Boeing 747-8F',
      status: 'Customs Clearance',
      milestoneIndex: 6,
      estimatedTotal: 5412,
      createdAt: '2026-12-08T09:10:00Z',
      eta: '2026-12-10 18:30 UTC',
      sensor: { tempC: '+18.4°C', shockG: '0.12 G', humidity: '39%' },
      events: [
        { status: 'Booking Received', location: 'SIN · Changi Airfreight', time: '2026-12-08 09:10 UTC', note: 'AOG priority booking confirmed.' },
        { status: 'Cargo Accepted', location: 'SIN · Gate C7', time: '2026-12-09 11:00 UTC', note: '4 shock-mounted avionics crates weighed and tagged.' },
        { status: 'Processing', location: 'SIN · Main-Deck Load', time: '2026-12-09 14:40 UTC', note: 'Loaded onto PMC pallet #PMC-4491AF.' },
        { status: 'Departed', location: 'SIN · Runway 02C', time: '2026-12-10 16:20 UTC', note: 'Departed on AF-612.' },
        { status: 'In Transit', location: 'Arabian Sea Airspace', time: '2026-12-10 21:50 UTC', note: 'En route over Gulf corridor.' },
        { status: 'Arrived at Destination', location: 'LHR · World Cargo Centre', time: '2026-12-10 05:45 UTC', note: 'Nose-door offloaded within 22 minutes of chocks-on.' },
        { status: 'Customs Clearance', location: 'LHR · HMRC Bonded Shed 3', time: '2026-12-10 08:12 UTC', note: 'Electronic entry submitted; awaiting customs release token.' }
      ]
    },
    {
      awb: 'AF-908-661204',
      customerId: 'CUS-101',
      customerName: 'Dr. Elena Rostova',
      company: 'NordicBio Therapeutics GmbH',
      email: 'logistics@nordicbio.demo',
      origin: 'MEM',
      destination: 'MIA',
      cargoType: 'Medical Diagnostics',
      serviceType: 'Express NFO',
      pieces: 12,
      actualWeight: 310,
      volumetricWeight: 345,
      chargeableWeight: 345,
      dimensions: '60 × 50 × 58 cm',
      handling: ['Priority Ramp', 'Keep Dry'],
      flightNumber: 'AF-218',
      aircraft: 'Boeing 737-800BCF',
      status: 'Delivered',
      milestoneIndex: 8,
      estimatedTotal: 1980,
      createdAt: '2026-12-07T06:00:00Z',
      eta: 'Delivered 2026-12-10 14:40 UTC',
      sensor: { tempC: '+16.0°C', shockG: '0.05 G', humidity: '41%' },
      events: MILESTONES.map((status, idx) => ({
        status,
        location: idx < 5 ? 'MEM · SuperHub Ramp A' : 'MIA · Cold-Chain Gate 9',
        time: `2026-12-10 0${idx + 1}:15 UTC`,
        note: idx === 8 ? 'Signed proof-of-delivery captured by Consignee Lab Desk.' : `${status} completed on schedule.`
      }))
    },
    {
      awb: 'AF-319-104552',
      customerId: 'CUS-102',
      customerName: 'Arjun Subramanian',
      company: 'Vanguard Semiconductors Pvt Ltd',
      email: 'freight@vanguardsemi.demo',
      origin: 'DXB',
      destination: 'MAA',
      cargoType: 'Semiconductor Tooling',
      serviceType: 'Express NFO',
      pieces: 3,
      actualWeight: 2650,
      volumetricWeight: 2510,
      chargeableWeight: 2650,
      dimensions: '180 × 140 × 135 cm',
      handling: ['Air-Ride Only', 'Zero Tilt', 'Security Escort'],
      flightNumber: 'AF-440',
      aircraft: 'Airbus A330-200F',
      status: 'Departed',
      milestoneIndex: 3,
      estimatedTotal: 9215,
      createdAt: '2026-12-10T11:30:00Z',
      eta: '2026-12-10 23:30 UTC',
      sensor: { tempC: '+20.2°C', shockG: '0.03 G', humidity: '35%' },
      events: MILESTONES.slice(0, 4).map((status, idx) => ({
        status,
        location: 'DXB · DWC Freighter Concourse',
        time: `2026-12-10 1${idx + 4}:05 UTC`,
        note: idx === 3 ? 'Main-deck secured; departed on AF-440.' : `${status} cleared by DWC team.`
      }))
    },
    {
      awb: 'AF-641-782019',
      customerId: 'CUS-103',
      customerName: 'Kenji Takahashi',
      company: 'Kuroda Robotics Corp',
      email: 'supply@kurodarobotics.demo',
      origin: 'HKG',
      destination: 'ANC',
      cargoType: 'Industrial Robotics',
      serviceType: 'Standard Air',
      pieces: 6,
      actualWeight: 4180,
      volumetricWeight: 4410,
      chargeableWeight: 4410,
      dimensions: '220 × 150 × 140 cm',
      handling: ['Forklift Accessible', 'Lithium UN3481'],
      flightNumber: 'AF-901',
      aircraft: 'Boeing 747-8F',
      status: 'Arrived at Destination',
      milestoneIndex: 5,
      estimatedTotal: 16240,
      createdAt: '2026-12-08T22:00:00Z',
      eta: '2026-12-10 17:50 UTC',
      sensor: { tempC: '+15.8°C', shockG: '0.14 G', humidity: '47%' },
      events: MILESTONES.slice(0, 6).map((status, idx) => ({
        status,
        location: idx < 5 ? 'HKG · SuperTerminal West' : 'ANC · North Airpark T4',
        time: `2026-12-10 0${idx + 2}:40 UTC`,
        note: `${status} verified.`
      }))
    },
    {
      awb: 'AF-205-449182',
      customerId: 'CUS-101',
      customerName: 'Dr. Elena Rostova',
      company: 'NordicBio Therapeutics GmbH',
      email: 'logistics@nordicbio.demo',
      origin: 'ORD',
      destination: 'MEM',
      cargoType: 'Aero Calibration Kits',
      serviceType: 'Priority Air',
      pieces: 5,
      actualWeight: 540,
      volumetricWeight: 510,
      chargeableWeight: 540,
      dimensions: '100 × 80 × 76 cm',
      handling: ['Priority Ramp'],
      flightNumber: 'AF-115',
      aircraft: 'Boeing 737-800BCF',
      status: 'Out for Delivery',
      milestoneIndex: 7,
      estimatedTotal: 2180,
      createdAt: '2026-12-09T08:40:00Z',
      eta: 'Today 18:00 CST',
      sensor: { tempC: '+17.5°C', shockG: '0.07 G', humidity: '40%' },
      events: MILESTONES.slice(0, 8).map((status, idx) => ({
        status,
        location: idx < 5 ? 'ORD · Cargo Plaza 518' : 'MEM · Final Mile Fleet 07',
        time: `2026-12-10 0${idx + 1}:50 UTC`,
        note: idx === 7 ? 'Dispatched on air-ride shuttle to consignee dock.' : `${status} logged.`
      }))
    },
    {
      awb: 'AF-883-551290',
      customerId: 'CUS-104',
      customerName: 'Camila Ferreira',
      company: 'Atlas Aerospace Brasil',
      email: 'import@atlasaero.demo',
      origin: 'FRA',
      destination: 'GRU',
      cargoType: 'Turbine Assemblies',
      serviceType: 'Cold-Chain Pharma',
      pieces: 4,
      actualWeight: 3200,
      volumetricWeight: 3390,
      chargeableWeight: 3390,
      dimensions: '240 × 140 × 150 cm',
      handling: ['Heavy Lift', 'Moisture Seal'],
      flightNumber: 'AF-730',
      aircraft: 'Boeing 777-200F',
      status: 'Processing',
      milestoneIndex: 2,
      estimatedTotal: 22640,
      createdAt: '2026-12-10T16:05:00Z',
      eta: '2026-12-11 14:10 UTC',
      sensor: { tempC: '+14.0°C', shockG: '0.02 G', humidity: '38%' },
      events: MILESTONES.slice(0, 3).map((status, idx) => ({
        status,
        location: 'FRA · CargoCity South B2',
        time: `2026-12-10 1${idx + 6}:20 UTC`,
        note: `${status} in progress at Bay 14.`
      }))
    },
    {
      awb: 'AF-417-220941',
      customerId: 'CUS-103',
      customerName: 'Kenji Takahashi',
      company: 'Kuroda Robotics Corp',
      email: 'supply@kurodarobotics.demo',
      origin: 'NRT',
      destination: 'SIN',
      cargoType: 'Optical Instruments',
      serviceType: 'Priority Air',
      pieces: 2,
      actualWeight: 620,
      volumetricWeight: 690,
      chargeableWeight: 690,
      dimensions: '140 × 110 × 130 cm',
      handling: ['Shock Monitor', 'Keep Upright'],
      flightNumber: 'AF-508',
      aircraft: 'Airbus A330-200F',
      status: 'Cargo Accepted',
      milestoneIndex: 1,
      estimatedTotal: 2945,
      createdAt: '2026-12-10T17:30:00Z',
      eta: '2026-12-11 13:55 UTC',
      sensor: { tempC: '+19.1°C', shockG: '0.01 G', humidity: '42%' },
      events: MILESTONES.slice(0, 2).map((status, idx) => ({
        status,
        location: 'NRT · Cargo Bldg 7',
        time: `2026-12-10 17:4${idx} UTC`,
        note: `${status} confirmed by Narita acceptance desk.`
      }))
    }
  ];

  const SEED_INVOICES = [
    { id: 'INV-2026-4418', awb: 'AF-774-902184', customerId: 'CUS-101', issued: '2026-12-09', due: '2026-12-23', amount: 9640, status: 'Pending', method: 'Corporate Wire / Net-14' },
    { id: 'INV-2026-4392', awb: 'AF-512-338910', customerId: 'CUS-101', issued: '2026-12-08', due: '2026-12-22', amount: 5412, status: 'Pending', method: 'Corporate Wire / Net-14' },
    { id: 'INV-2026-4310', awb: 'AF-908-661204', customerId: 'CUS-101', issued: '2026-12-07', due: '2026-12-14', amount: 1980, status: 'Paid', method: 'ACH Settlement' },
    { id: 'INV-2026-4287', awb: 'AF-205-449182', customerId: 'CUS-101', issued: '2026-12-09', due: '2026-12-23', amount: 2180, status: 'Paid', method: 'Corporate Card' }
  ];

  const SEED_CUSTOMERS = [
    { id: 'CUS-101', name: 'Dr. Elena Rostova', company: 'NordicBio Therapeutics GmbH', email: 'logistics@nordicbio.demo', phone: '+49 69 9001 4410', defaultHub: 'FRA', tier: 'Enterprise', status: 'Verified', shipmentsCount: 18 },
    { id: 'CUS-102', name: 'Arjun Subramanian', company: 'Vanguard Semiconductors Pvt Ltd', email: 'freight@vanguardsemi.demo', phone: '+91 44 2256 8900', defaultHub: 'MAA', tier: 'Enterprise', status: 'Verified', shipmentsCount: 11 },
    { id: 'CUS-103', name: 'Kenji Takahashi', company: 'Kuroda Robotics Corp', email: 'supply@kurodarobotics.demo', phone: '+81 3 5550 8821', defaultHub: 'NRT', tier: 'Priority', status: 'Verified', shipmentsCount: 9 },
    { id: 'CUS-104', name: 'Camila Ferreira', company: 'Atlas Aerospace Brasil', email: 'import@atlasaero.demo', phone: '+55 11 4004 9120', defaultHub: 'GRU', tier: 'Standard', status: 'Review', shipmentsCount: 4 }
  ];

  function createSeedDb() {
    return {
      version: 1,
      bookings: JSON.parse(JSON.stringify(SEED_BOOKINGS)),
      flights: JSON.parse(JSON.stringify(SEED_FLIGHTS)),
      rates: JSON.parse(JSON.stringify(SEED_RATES)),
      invoices: JSON.parse(JSON.stringify(SEED_INVOICES)),
      customers: JSON.parse(JSON.stringify(SEED_CUSTOMERS)),
      inquiries: [],
      settings: {
        showMaintenanceBanner: false,
        maintenanceReopenIso: '2026-12-12T04:00:00Z',
        maintenanceNotice: 'Scheduled core dispatch telemetry upgrade in progress. All physical freighter flights remain 100% operational.',
        fuelSurchargeBase: 18,
        volumetricDivisor: 6000
      }
    };
  }

  function loadDb() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEYS.DB);
      if (!raw) {
        const seed = createSeedDb();
        global.localStorage.setItem(STORAGE_KEYS.DB, JSON.stringify(seed));
        return seed;
      }
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.bookings)) {
        const seed = createSeedDb();
        global.localStorage.setItem(STORAGE_KEYS.DB, JSON.stringify(seed));
        return seed;
      }
      return parsed;
    } catch (_) {
      return createSeedDb();
    }
  }

  function saveDb(db) {
    try {
      global.localStorage.setItem(STORAGE_KEYS.DB, JSON.stringify(db));
    } catch (_) {
      /* Storage full or private mode fallback */
    }
    return db;
  }

  function simpleDigest(str) {
    let hash = 2166136261;
    for (let i = 0; i < str.length; i += 1) {
      hash ^= str.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return 'af_' + (hash >>> 0).toString(16);
  }

  function getHub(code) {
    return HUBS.find((h) => h.code === code) || HUBS[0];
  }

  function haversineKm(codeA, codeB) {
    const a = getHub(codeA);
    const b = getHub(codeB);
    const toRad = (d) => (d * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(b.lat - a.lat);
    const dLon = toRad(b.lon - a.lon);
    const s1 = Math.sin(dLat / 2);
    const s2 = Math.sin(dLon / 2);
    const q = s1 * s1 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * s2 * s2;
    return Math.round(2 * R * Math.atan2(Math.sqrt(q), Math.sqrt(1 - q)));
  }

  function computeEstimate({ origin, destination, actualWeightKg, lengthCm, widthCm, heightCm, pieces, serviceType, includeInsurance, includeCustoms }) {
    const db = loadDb();
    const oHub = getHub(origin);
    const dHub = getHub(destination);
    const isDomestic = oHub.country === dHub.country;
    const distKm = Math.max(350, haversineKm(origin, destination));
    const qty = Math.max(1, Number(pieces) || 1);
    const actual = Math.max(0.5, Number(actualWeightKg) || 1);
    const L = Math.max(1, Number(lengthCm) || 60);
    const W = Math.max(1, Number(widthCm) || 50);
    const H = Math.max(1, Number(heightCm) || 50);

    const divisor = db.settings?.volumetricDivisor || 6000;
    const volumetricPerPiece = (L * W * H) / divisor;
    const volumetricWeight = Number((volumetricPerPiece * qty).toFixed(1));
    const chargeableWeight = Number(Math.max(actual, volumetricWeight).toFixed(1));

    // Match configured lane rate or derive transparent illustrative corridor tariff
    let lane = db.rates.find((r) => r.origin === origin && r.destination === destination && r.service === serviceType) ||
               db.rates.find((r) => r.origin === origin && r.destination === destination);

    let perKg = lane ? lane.basePerKg : (isDomestic ? 2.65 : 4.25 + (distKm / 3600) * 1.45);
    const breaks = lane ? lane.breaks : { b45: perKg * 0.9, b100: perKg * 0.8, b300: perKg * 0.72, b500: perKg * 0.65, b1000: perKg * 0.58 };

    if (chargeableWeight >= 1000) perKg = breaks.b1000;
    else if (chargeableWeight >= 500) perKg = breaks.b500;
    else if (chargeableWeight >= 300) perKg = breaks.b300;
    else if (chargeableWeight >= 100) perKg = breaks.b100;
    else if (chargeableWeight >= 45) perKg = breaks.b45;

    const tierFactorMap = {
      'Standard Air': 1.0,
      'Priority Air': 1.24,
      'Express NFO': 1.55,
      'Cold-Chain Pharma': 1.68,
      'Dedicated Charter': 2.35
    };
    const factor = lane ? (lane.service === serviceType ? 1 : (tierFactorMap[serviceType] || 1) / (tierFactorMap[lane.service] || 1)) : (tierFactorMap[serviceType] || 1);
    const effectiveRate = Number((perKg * factor).toFixed(2));
    const minCharge = lane ? lane.minCharge : (isDomestic ? 110 : 240);

    const baseFreight = Math.max(minCharge, Math.round(chargeableWeight * effectiveRate));
    const fuelPct = lane ? lane.fuelPct : (db.settings?.fuelSurchargeBase || 18);
    const fuelSurcharge = Math.round(baseFreight * (fuelPct / 100));
    const securityScreening = Math.round(Math.max(35, chargeableWeight * 0.14));
    const insuranceFee = includeInsurance ? Math.round(Math.max(48, baseFreight * 0.035)) : 0;
    const customsFee = includeCustoms ? (isDomestic ? 0 : 145) : 0;
    const total = baseFreight + fuelSurcharge + securityScreening + insuranceFee + customsFee;

    return {
      isDomestic,
      distanceKm: distKm,
      actualWeight: actual,
      volumetricWeight,
      chargeableWeight,
      billedByVolumetric: volumetricWeight > actual,
      ratePerKg: effectiveRate,
      baseFreight,
      fuelPct,
      fuelSurcharge,
      securityScreening,
      insuranceFee,
      customsFee,
      total,
      estimatedHours: isDomestic ? '4–10 hrs' : `${Math.max(6, Math.round(distKm / 780) + 3)}–${Math.max(9, Math.round(distKm / 650) + 6)} hrs`,
      disclaimer: 'Illustrative demonstration estimate using configurable local tariff tables.'
    };
  }

  AF.Store = {
    HUBS,
    MILESTONES,
    getHub,
    haversineKm,
    computeEstimate,

    resetDemoData() {
      const fresh = createSeedDb();
      saveDb(fresh);
      return fresh;
    },

    getSettings() {
      return loadDb().settings;
    },
    updateSettings(patch) {
      const db = loadDb();
      db.settings = Object.assign({}, db.settings, patch);
      saveDb(db);
      return db.settings;
    },

    getBookings() {
      return loadDb().bookings;
    },
    getBookingByAwb(awb) {
      if (!awb) return null;
      const raw = String(awb).trim().toUpperCase();
      const extracted = raw.match(/AF[-\s]?(\d{3})[-\s]?(\d{6})/);
      const canonical = extracted ? `AF-${extracted[1]}-${extracted[2]}` : raw;
      const compact = canonical.replace(/[^A-Z0-9]/g, '');
      const bookings = loadDb().bookings;
      return (
        bookings.find((b) => {
          const code = b.awb.toUpperCase();
          return code === canonical || code === raw || code.replace(/[^A-Z0-9]/g, '') === compact;
        }) || null
      );
    },
    createBooking(payload) {
      const db = loadDb();
      const rand = String(Math.floor(100000 + Math.random() * 899999));
      const prefix = String(Math.floor(100 + Math.random() * 899));
      const awb = payload.awb || `AF-${prefix}-${rand}`;
      const milestoneIdx = Math.max(0, MILESTONES.indexOf(payload.status || 'Booking Received'));
      const originHub = getHub(payload.origin);
      const nowIso = new Date().toISOString();
      const newRecord = Object.assign(
        {
          awb,
          customerId: payload.customerId || 'CUS-101',
          customerName: payload.customerName || 'Guest Shipper',
          company: payload.company || 'Independent Freight',
          email: payload.email || 'dispatch@client.demo',
          origin: 'ANC',
          destination: 'FRA',
          cargoType: 'General Air Cargo',
          serviceType: 'Priority Air',
          pieces: 1,
          actualWeight: 120,
          volumetricWeight: 120,
          chargeableWeight: 120,
          dimensions: '100 × 80 × 90 cm',
          handling: [],
          flightNumber: 'AF-804',
          aircraft: 'Boeing 777-200F',
          status: 'Booking Received',
          milestoneIndex: milestoneIdx,
          estimatedTotal: 980,
          createdAt: nowIso,
          eta: 'Scheduled +18 hrs',
          sensor: { tempC: '+18.0°C', shockG: '0.02 G', humidity: '42%' },
          events: [
            {
              status: payload.status || 'Booking Received',
              location: `${originHub.code} · ${originHub.terminal}`,
              time: nowIso.replace('T', ' ').slice(0, 16) + ' UTC',
              note: payload.note || 'Digital AWB issued and assigned to departure wave.'
            }
          ]
        },
        payload,
        { awb, milestoneIndex: milestoneIdx }
      );
      db.bookings.unshift(newRecord);

      // Generate linked invoice entry
      db.invoices.unshift({
        id: `INV-2026-${Math.floor(5000 + Math.random() * 4999)}`,
        awb,
        customerId: newRecord.customerId,
        issued: nowIso.slice(0, 10),
        due: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
        amount: newRecord.estimatedTotal,
        status: 'Pending',
        method: 'Demo Freight Invoice'
      });

      saveDb(db);
      return newRecord;
    },
    updateBooking(awb, patch) {
      const db = loadDb();
      const idx = db.bookings.findIndex((b) => b.awb === awb);
      if (idx === -1) return null;
      const existing = db.bookings[idx];
      const nextStatus = patch.status || existing.status;
      const nextMileIdx = MILESTONES.indexOf(nextStatus);
      const updated = Object.assign({}, existing, patch, {
        milestoneIndex: nextMileIdx >= 0 ? nextMileIdx : existing.milestoneIndex
      });
      if (patch.status && patch.status !== existing.status) {
        const hubCode = nextMileIdx >= 5 ? updated.destination : updated.origin;
        const hub = getHub(hubCode);
        updated.events = [
          ...(updated.events || []),
          {
            status: patch.status,
            location: patch.checkpointLocation || `${hub.code} · ${hub.terminal}`,
            time: new Date().toISOString().replace('T', ' ').slice(0, 16) + ' UTC',
            note: patch.checkpointNote || `Operational status updated to ${patch.status}.`
          }
        ];
      }
      db.bookings[idx] = updated;
      saveDb(db);
      return updated;
    },
    deleteBooking(awb) {
      const db = loadDb();
      db.bookings = db.bookings.filter((b) => b.awb !== awb);
      saveDb(db);
      return true;
    },

    getFlights() {
      return loadDb().flights;
    },
    saveFlight(flight) {
      const db = loadDb();
      const idx = db.flights.findIndex((f) => f.id === flight.id);
      if (idx >= 0) {
        db.flights[idx] = Object.assign({}, db.flights[idx], flight);
      } else {
        db.flights.unshift(Object.assign({ id: `FLT-${Math.floor(100 + Math.random() * 899)}` }, flight));
      }
      saveDb(db);
      return db.flights;
    },
    deleteFlight(id) {
      const db = loadDb();
      db.flights = db.flights.filter((f) => f.id !== id);
      saveDb(db);
      return db.flights;
    },

    getRates() {
      return loadDb().rates;
    },
    saveRate(rate) {
      const db = loadDb();
      const idx = db.rates.findIndex((r) => r.id === rate.id);
      if (idx >= 0) {
        db.rates[idx] = Object.assign({}, db.rates[idx], rate);
      } else {
        db.rates.unshift(Object.assign({ id: `RT-USR-${Math.floor(10 + Math.random() * 89)}` }, rate));
      }
      saveDb(db);
      return db.rates;
    },
    deleteRate(id) {
      const db = loadDb();
      db.rates = db.rates.filter((r) => r.id !== id);
      saveDb(db);
      return db.rates;
    },

    getInvoices(customerId) {
      const all = loadDb().invoices;
      return customerId ? all.filter((i) => i.customerId === customerId) : all;
    },
    markInvoicePaid(id) {
      const db = loadDb();
      const inv = db.invoices.find((i) => i.id === id);
      if (inv) {
        inv.status = 'Paid';
        saveDb(db);
      }
      return inv;
    },

    getCustomers() {
      return loadDb().customers;
    },
    updateCustomer(id, patch) {
      const db = loadDb();
      const c = db.customers.find((x) => x.id === id);
      if (c) {
        Object.assign(c, patch);
        saveDb(db);
      }
      return c;
    },

    addInquiry(inquiry) {
      const db = loadDb();
      const entry = Object.assign(
        {
          id: `INQ-${Math.floor(10000 + Math.random() * 89999)}`,
          createdAt: new Date().toISOString(),
          status: 'Queued for Desk Review'
        },
        inquiry
      );
      db.inquiries.unshift(entry);
      saveDb(db);
      return entry;
    },

    /* Demonstration Auth & Session (non-production local demo persistence) */
    getSession() {
      try {
        const sLocal = global.localStorage.getItem(STORAGE_KEYS.SESSION);
        const sSess = global.sessionStorage.getItem(STORAGE_KEYS.SESSION);
        const raw = sLocal || sSess;
        return raw ? JSON.parse(raw) : null;
      } catch (_) {
        return null;
      }
    },
    setSession(userObj, remember = true) {
      const payload = JSON.stringify(userObj);
      try {
        global.localStorage.removeItem(STORAGE_KEYS.SESSION);
        global.sessionStorage.removeItem(STORAGE_KEYS.SESSION);
        if (remember) global.localStorage.setItem(STORAGE_KEYS.SESSION, payload);
        else global.sessionStorage.setItem(STORAGE_KEYS.SESSION, payload);
        if (userObj && userObj.role === 'customer') {
          global.localStorage.setItem(STORAGE_KEYS.CUSTOMER_SESSION, payload);
        }
      } catch (_) {}
      return userObj;
    },
    getCustomerSession() {
      const current = this.getSession();
      if (current && current.role === 'customer') return current;
      try {
        const raw = global.localStorage.getItem(STORAGE_KEYS.CUSTOMER_SESSION);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && parsed.role === 'customer') return parsed;
        }
      } catch (_) {}
      return null;
    },
    ensureRoleSession(role) {
      const current = this.getSession();
      if (current && current.role === role) return current;
      if (role === 'customer') {
        const savedCust = this.getCustomerSession();
        if (savedCust) return this.setSession(savedCust, true);
        return this.loginDemo('customer', true);
      }
      return this.loginDemo('admin', true);
    },
    logout() {
      try {
        global.localStorage.removeItem(STORAGE_KEYS.SESSION);
        global.sessionStorage.removeItem(STORAGE_KEYS.SESSION);
        global.localStorage.removeItem(STORAGE_KEYS.CUSTOMER_SESSION);
      } catch (_) {}
    },
    loginDemo(role = 'customer', remember = true) {
      const session =
        role === 'admin'
          ? {
              id: 'ADM-001',
              name: 'Capt. Vikram Narayanan',
              company: 'AeroFreight Global Operations Control',
              email: 'ops-director@aerofreight.demo',
              role: 'admin',
              defaultHub: 'FRA',
              demoMode: true
            }
          : {
              id: 'CUS-101',
              name: 'Dr. Elena Rostova',
              company: 'NordicBio Therapeutics GmbH',
              email: 'logistics@nordicbio.demo',
              role: 'customer',
              defaultHub: 'FRA',
              demoMode: true
            };
      return this.setSession(session, remember);
    },
    registerCustomer(form) {
      const db = loadDb();
      const id = `CUS-${Math.floor(200 + Math.random() * 799)}`;
      const newCust = {
        id,
        name: form.name,
        company: form.company || 'Independent Shipper',
        email: form.email.toLowerCase(),
        phone: form.phone || '+1 555 0100',
        defaultHub: form.defaultHub || 'MEM',
        tier: form.company ? 'Enterprise' : 'Standard',
        status: 'Verified',
        shipmentsCount: 0,
        authDigest: simpleDigest(`${form.email.toLowerCase()}::${form.secretLength || 8}`)
      };
      db.customers.unshift(newCust);
      saveDb(db);
      const session = {
        id: newCust.id,
        name: newCust.name,
        company: newCust.company,
        email: newCust.email,
        role: 'customer',
        defaultHub: newCust.defaultHub,
        demoMode: true
      };
      this.setSession(session, true);
      return session;
    },
    authenticateEmail(email, secretInput, remember = true) {
      const cleanEmail = String(email || '').trim().toLowerCase();
      if (!cleanEmail || !secretInput || String(secretInput).length < 6) {
        return { ok: false, error: 'Please enter a valid email address and at least 6 characters.' };
      }
      if (cleanEmail.includes('admin') || cleanEmail.includes('ops')) {
        return { ok: true, session: this.loginDemo('admin', remember) };
      }
      const db = loadDb();
      const matched = db.customers.find((c) => c.email.toLowerCase() === cleanEmail);
      if (matched) {
        const session = {
          id: matched.id,
          name: matched.name,
          company: matched.company,
          email: matched.email,
          role: 'customer',
          defaultHub: matched.defaultHub || 'FRA',
          demoMode: true
        };
        return { ok: true, session: this.setSession(session, remember) };
      }
      return {
        ok: true,
        session: this.setSession(
          {
            id: 'CUS-101',
            name: cleanEmail.split('@')[0].replace(/[._-]/g, ' '),
            company: 'AeroFreight Shipper Portal (Demo)',
            email: cleanEmail,
            role: 'customer',
            defaultHub: 'ANC',
            demoMode: true
          },
          remember
        )
      };
    }
  };
})(window);
