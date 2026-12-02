// Pure map project data, lookup, and detail normalization helpers shared across
// HeroInteractiveMap, RiskMapPage, and ProjectDetail without bundling Leaflet.

export const DEMO_STATE_RISK_MAP = {
  'Andaman & Nicobar': { risk: 'LOW', totalProjects: 18, lowRisk: 14, mediumRisk: 3, highRisk: 1, avgScore: 19, delayed: 1, budget: '₹620 Cr', spent: '₹340 Cr', image: '/images/projects/water_dam.jpg', districts: ['Port Blair', 'Car Nicobar', 'Diglipur'] },
  'Andhra Pradesh': { risk: 'MEDIUM', totalProjects: 112, lowRisk: 54, mediumRisk: 41, highRisk: 17, avgScore: 49, delayed: 7, budget: '₹7,400 Cr', spent: '₹4,900 Cr', image: '/images/projects/highway_corridor.jpg', districts: ['Visakhapatnam', 'Vijayawada', 'Tirupati'] },
  'Arunachal Pradesh': { risk: 'MEDIUM', totalProjects: 29, lowRisk: 13, mediumRisk: 11, highRisk: 5, avgScore: 53, delayed: 3, budget: '₹1,450 Cr', spent: '₹920 Cr', image: '/images/projects/water_dam.jpg', districts: ['Itanagar', 'Tawang', 'Pasighat'] },
  'Assam': { risk: 'HIGH', totalProjects: 68, lowRisk: 18, mediumRisk: 28, highRisk: 22, avgScore: 76, delayed: 8, budget: '₹3,900 Cr', spent: '₹3,100 Cr', image: '/images/projects/highway_corridor.jpg', districts: ['Guwahati', 'Silchar', 'Dibrugarh'] },
  'Bihar': { risk: 'HIGH', totalProjects: 135, lowRisk: 30, mediumRisk: 45, highRisk: 60, avgScore: 82, delayed: 18, budget: '₹6,100 Cr', spent: '₹5,100 Cr', image: '/images/projects/school_civic.jpg', districts: ['Patna', 'Gaya', 'Muzaffarpur'] },
  'Chandigarh': { risk: 'LOW', totalProjects: 22, lowRisk: 17, mediumRisk: 4, highRisk: 1, avgScore: 16, delayed: 0, budget: '₹940 Cr', spent: '₹510 Cr', image: '/images/projects/health_center.jpg', districts: ['Sector 17', 'Manimajra', 'Industrial Area'] },
  'Chhattisgarh': { risk: 'MEDIUM', totalProjects: 74, lowRisk: 31, mediumRisk: 29, highRisk: 14, avgScore: 55, delayed: 6, budget: '₹4,200 Cr', spent: '₹2,850 Cr', image: '/images/projects/water_dam.jpg', districts: ['Raipur', 'Bilaspur', 'Durg'] },
  'Dadra and Nagar Haveli and Daman and Diu': { risk: 'LOW', totalProjects: 16, lowRisk: 12, mediumRisk: 3, highRisk: 1, avgScore: 21, delayed: 1, budget: '₹580 Cr', spent: '₹320 Cr', image: '/images/projects/solar_power_plant.jpg', districts: ['Silvassa', 'Daman', 'Diu'] },
  'Delhi': { risk: 'MEDIUM', totalProjects: 88, lowRisk: 45, mediumRisk: 32, highRisk: 11, avgScore: 52, delayed: 5, budget: '₹14,200 Cr', spent: '₹8,900 Cr', image: '/images/projects/metro_rail.jpg', districts: ['New Delhi', 'Dwarka', 'Rohini'] },
  'Goa': { risk: 'LOW', totalProjects: 34, lowRisk: 28, mediumRisk: 5, highRisk: 1, avgScore: 14, delayed: 0, budget: '₹1,800 Cr', spent: '₹900 Cr', image: '/images/projects/water_dam.jpg', districts: ['Panaji', 'Margao', 'Vasco da Gama'] },
  'Gujarat': { risk: 'LOW', totalProjects: 182, lowRisk: 140, mediumRisk: 32, highRisk: 10, avgScore: 18, delayed: 2, budget: '₹15,600 Cr', spent: '₹7,900 Cr', image: '/images/projects/housing_project.jpg', districts: ['Ahmedabad', 'Surat', 'Vadodara'] },
  'Haryana': { risk: 'MEDIUM', totalProjects: 38, lowRisk: 20, mediumRisk: 14, highRisk: 4, avgScore: 48, delayed: 3, budget: '₹6,400 Cr', spent: '₹4,100 Cr', image: '/images/projects/highway_corridor.jpg', districts: ['Gurugram', 'Faridabad', 'Karnal'] },
  'Himachal Pradesh': { risk: 'LOW', totalProjects: 49, lowRisk: 36, mediumRisk: 11, highRisk: 2, avgScore: 22, delayed: 1, budget: '₹2,600 Cr', spent: '₹1,400 Cr', image: '/images/projects/water_dam.jpg', districts: ['Shimla', 'Dharamshala', 'Mandi'] },
  'Jammu & Kashmir': { risk: 'HIGH', totalProjects: 62, lowRisk: 15, mediumRisk: 28, highRisk: 19, avgScore: 74, delayed: 7, budget: '₹4,900 Cr', spent: '₹3,700 Cr', image: '/images/projects/highway_corridor.jpg', districts: ['Jammu', 'Baramulla', 'Srinagar'] },
  'Jharkhand': { risk: 'HIGH', totalProjects: 84, lowRisk: 22, mediumRisk: 34, highRisk: 28, avgScore: 71, delayed: 11, budget: '₹4,600 Cr', spent: '₹3,550 Cr', image: '/images/projects/water_dam.jpg', districts: ['Ranchi', 'Jamshedpur', 'Dhanbad'] },
  'Karnataka': { risk: 'LOW', totalProjects: 168, lowRisk: 125, mediumRisk: 35, highRisk: 8, avgScore: 25, delayed: 4, budget: '₹11,200 Cr', spent: '₹5,800 Cr', image: '/images/projects/water_dam.jpg', districts: ['Hubballi', 'Mysuru', 'Bengaluru'] },
  'Kerala': { risk: 'LOW', totalProjects: 72, lowRisk: 58, mediumRisk: 11, highRisk: 3, avgScore: 15, delayed: 1, budget: '₹3,400 Cr', spent: '₹1,800 Cr', image: '/images/projects/water_dam.jpg', districts: ['Kochi', 'Kozhikode', 'Thiruvananthapuram'] },
  'Ladakh': { risk: 'MEDIUM', totalProjects: 24, lowRisk: 14, mediumRisk: 7, highRisk: 3, avgScore: 42, delayed: 2, budget: '₹1,900 Cr', spent: '₹1,200 Cr', image: '/images/projects/solar_power_plant.jpg', districts: ['Kargil', 'Zanskar', 'Leh'] },
  'Lakshadweep': { risk: 'LOW', totalProjects: 12, lowRisk: 9, mediumRisk: 2, highRisk: 1, avgScore: 17, delayed: 0, budget: '₹410 Cr', spent: '₹230 Cr', image: '/images/projects/solar_power_plant.jpg', districts: ['Kavaratti', 'Agatti', 'Minicoy'] },
  'Madhya Pradesh': { risk: 'HIGH', totalProjects: 110, lowRisk: 32, mediumRisk: 42, highRisk: 36, avgScore: 75, delayed: 12, budget: '₹5,200 Cr', spent: '₹4,680 Cr', image: '/images/projects/water_dam.jpg', districts: ['Bhopal', 'Indore', 'Jabalpur'] },
  'Maharashtra': { risk: 'HIGH', totalProjects: 142, lowRisk: 45, mediumRisk: 52, highRisk: 45, avgScore: 87, delayed: 19, budget: '₹12,500 Cr', spent: '₹9,500 Cr', image: '/images/projects/highway_corridor.jpg', districts: ['Nagpur', 'Pune', 'Nashik'] },
  'Manipur': { risk: 'HIGH', totalProjects: 31, lowRisk: 8, mediumRisk: 13, highRisk: 10, avgScore: 69, delayed: 5, budget: '₹1,750 Cr', spent: '₹1,320 Cr', image: '/images/projects/highway_corridor.jpg', districts: ['Imphal', 'Thoubal', 'Churachandpur'] },
  'Meghalaya': { risk: 'MEDIUM', totalProjects: 27, lowRisk: 12, mediumRisk: 10, highRisk: 5, avgScore: 46, delayed: 2, budget: '₹1,320 Cr', spent: '₹840 Cr', image: '/images/projects/school_civic.jpg', districts: ['Shillong', 'Tura', 'Jowai'] },
  'Mizoram': { risk: 'LOW', totalProjects: 21, lowRisk: 15, mediumRisk: 5, highRisk: 1, avgScore: 24, delayed: 1, budget: '₹980 Cr', spent: '₹540 Cr', image: '/images/projects/housing_project.jpg', districts: ['Aizawl', 'Lunglei', 'Champhai'] },
  'Nagaland': { risk: 'MEDIUM', totalProjects: 25, lowRisk: 10, mediumRisk: 10, highRisk: 5, avgScore: 51, delayed: 3, budget: '₹1,180 Cr', spent: '₹760 Cr', image: '/images/projects/highway_corridor.jpg', districts: ['Kohima', 'Dimapur', 'Mokokchung'] },
  'Odisha': { risk: 'MEDIUM', totalProjects: 86, lowRisk: 40, mediumRisk: 34, highRisk: 12, avgScore: 54, delayed: 5, budget: '₹5,800 Cr', spent: '₹3,900 Cr', image: '/images/projects/water_dam.jpg', districts: ['Bhubaneswar', 'Cuttack', 'Rourkela'] },
  'Puducherry': { risk: 'LOW', totalProjects: 19, lowRisk: 14, mediumRisk: 4, highRisk: 1, avgScore: 20, delayed: 0, budget: '₹760 Cr', spent: '₹410 Cr', image: '/images/projects/health_center.jpg', districts: ['Puducherry', 'Karaikal', 'Yanam'] },
  'Punjab': { risk: 'HIGH', totalProjects: 42, lowRisk: 18, mediumRisk: 15, highRisk: 9, avgScore: 67, delayed: 8, budget: '₹2,900 Cr', spent: '₹2,480 Cr', image: '/images/projects/health_center.jpg', districts: ['Ludhiana', 'Patiala', 'Amritsar'] },
  'Rajasthan': { risk: 'HIGH', totalProjects: 98, lowRisk: 35, mediumRisk: 38, highRisk: 25, avgScore: 78, delayed: 14, budget: '₹4,800 Cr', spent: '₹3,650 Cr', image: '/images/projects/solar_power_plant.jpg', districts: ['Jodhpur', 'Jaipur', 'Udaipur'] },
  'Sikkim': { risk: 'LOW', totalProjects: 17, lowRisk: 13, mediumRisk: 3, highRisk: 1, avgScore: 18, delayed: 0, budget: '₹890 Cr', spent: '₹470 Cr', image: '/images/projects/water_dam.jpg', districts: ['Gangtok', 'Namchi', 'Gyalshing'] },
  'Tamil Nadu': { risk: 'MEDIUM', totalProjects: 154, lowRisk: 95, mediumRisk: 48, highRisk: 11, avgScore: 42, delayed: 6, budget: '₹9,800 Cr', spent: '₹4,600 Cr', image: '/images/projects/health_center.jpg', districts: ['Chennai', 'Coimbatore', 'Madurai'] },
  'Telangana': { risk: 'MEDIUM', totalProjects: 92, lowRisk: 42, mediumRisk: 38, highRisk: 12, avgScore: 50, delayed: 4, budget: '₹8,500 Cr', spent: '₹5,200 Cr', image: '/images/projects/metro_rail.jpg', districts: ['Hyderabad', 'Warangal', 'Nizamabad'] },
  'Tripura': { risk: 'MEDIUM', totalProjects: 26, lowRisk: 11, mediumRisk: 10, highRisk: 5, avgScore: 47, delayed: 2, budget: '₹1,240 Cr', spent: '₹790 Cr', image: '/images/projects/school_civic.jpg', districts: ['Agartala', 'Udaipur', 'Dharmanagar'] },
  'Uttar Pradesh': { risk: 'HIGH', totalProjects: 245, lowRisk: 80, mediumRisk: 105, highRisk: 60, avgScore: 72, delayed: 22, budget: '₹18,400 Cr', spent: '₹12,100 Cr', image: '/images/projects/highway_corridor.jpg', districts: ['Varanasi', 'Lucknow', 'Kanpur'] },
  'Uttarakhand': { risk: 'MEDIUM', totalProjects: 58, lowRisk: 26, mediumRisk: 24, highRisk: 8, avgScore: 51, delayed: 3, budget: '₹3,200 Cr', spent: '₹2,000 Cr', image: '/images/projects/water_dam.jpg', districts: ['Dehradun', 'Haridwar', 'Haldwani'] },
  'West Bengal': { risk: 'MEDIUM', totalProjects: 115, lowRisk: 48, mediumRisk: 46, highRisk: 21, avgScore: 58, delayed: 9, budget: '₹7,200 Cr', spent: '₹5,100 Cr', image: '/images/projects/metro_rail.jpg', districts: ['Kolkata', 'Siliguri', 'Howrah'] }
};

export const PROJECT_MARKERS = [
  {
    id: 101,
    title: 'Community Health Center',
    state: 'Punjab',
    district: 'Ludhiana',
    code: 'GP1025',
    type: 'Health',
    image: '/images/projects/health_center.jpg',
    lat: 30.95,
    lng: 75.45,
    risk: 'HIGH',
    score: 87,
    budget: '₹50 Lakh',
    spent: '₹38 Lakh',
    progress: 31,
    delay: '89 days',
    anomalies: [
      'High expenditure vs. physical progress (76% spent vs 31% progress)',
      'Unusual vendor payments detected',
      'Delay in project completion'
    ]
  },
  {
    id: 102,
    title: 'School Construction',
    state: 'Bihar',
    district: 'Patna',
    code: 'BH2048',
    type: 'Civic',
    image: '/images/projects/school_civic.jpg',
    lat: 25.75,
    lng: 85.45,
    risk: 'HIGH',
    score: 78,
    budget: '₹85 Lakh',
    spent: '₹72 Lakh',
    progress: 40,
    delay: '64 days',
    anomalies: [
      'Expenditure velocity spike before milestone certification',
      'Sub-contracting anomaly detected',
      'Geotag photo timestamp mismatch'
    ]
  },
  {
    id: 103,
    title: 'NH-44 Highway Extension',
    state: 'Maharashtra',
    district: 'Nagpur',
    code: 'MH4421',
    type: 'Highway',
    image: '/images/projects/highway_corridor.jpg',
    lat: 19.85,
    lng: 76.65,
    risk: 'HIGH',
    score: 82,
    budget: '₹125 Cr',
    spent: '₹95 Cr',
    progress: 35,
    delay: '105 days',
    anomalies: [
      '76% budget utilized, physical progress lagging at 35%',
      'Vendor collusion across 3 highway tenders',
      'Over-billing invoice submitted for uncompleted road stretch'
    ]
  },
  {
    id: 104,
    title: 'Solar Power Grid Phase II',
    state: 'Rajasthan',
    district: 'Jodhpur',
    code: 'RJ9012',
    type: 'Energy',
    image: '/images/projects/solar_power_plant.jpg',
    lat: 26.50,
    lng: 73.50,
    risk: 'HIGH',
    score: 82,
    budget: '₹200 Cr',
    spent: '₹145 Cr',
    progress: 48,
    delay: '65 days',
    anomalies: [
      'Vendor bidding pattern similarity index 82%',
      'Expenditure ahead of progress curve',
      'Sub-contractor registration pending verification'
    ]
  },
  {
    id: 105,
    title: 'Rural Road Connectivity',
    state: 'Uttar Pradesh',
    district: 'Lucknow',
    code: 'UP3340',
    type: 'Highway',
    image: '/images/projects/highway_corridor.jpg',
    lat: 26.95,
    lng: 80.90,
    risk: 'MEDIUM',
    score: 65,
    budget: '₹60 Cr',
    spent: '₹52 Cr',
    progress: 40,
    delay: '40 days',
    anomalies: [
      'Split tendering anomaly detected across 4 contracts',
      'Moderate delay in drainage work'
    ]
  },
  {
    id: 106,
    title: 'Smart City Water Network',
    state: 'Karnataka',
    district: 'Bengaluru',
    code: 'KA1109',
    type: 'Water',
    image: '/images/projects/water_dam.jpg',
    lat: 14.25,
    lng: 75.95,
    risk: 'LOW',
    score: 35,
    budget: '₹85 Cr',
    spent: '₹42 Cr',
    progress: 55,
    delay: '0 days',
    anomalies: [
      'Progressing within expected budget and timeline parameters'
    ]
  },
  {
    id: 107,
    title: 'Metro Rail Extension Phase IV',
    state: 'Delhi',
    district: 'New Delhi',
    code: 'DL7701',
    type: 'Highway',
    image: '/images/projects/metro_rail.jpg',
    lat: 28.64,
    lng: 77.11,
    risk: 'MEDIUM',
    score: 55,
    budget: '₹500 Cr',
    spent: '₹320 Cr',
    progress: 58,
    delay: '45 days',
    anomalies: [
      'Minor material cost escalation under review',
      'Electrical tender vendor similarity flag'
    ]
  },
  {
    id: 108,
    title: 'District Hospital Upgrade',
    state: 'Tamil Nadu',
    district: 'Madurai',
    code: 'TN8832',
    type: 'Health',
    image: '/images/projects/health_center.jpg',
    lat: 10.65,
    lng: 78.30,
    risk: 'LOW',
    score: 28,
    budget: '₹45 Cr',
    spent: '₹28 Cr',
    progress: 67,
    delay: '0 days',
    anomalies: [
      'Clean physical and billing milestone verification'
    ]
  },
  {
    id: 109,
    title: 'Affordable Housing Scheme',
    state: 'Gujarat',
    district: 'Ahmedabad',
    code: 'GJ4099',
    type: 'Civic',
    image: '/images/projects/housing_project.jpg',
    lat: 22.80,
    lng: 72.10,
    risk: 'LOW',
    score: 18,
    budget: '₹200 Cr',
    spent: '₹95 Cr',
    progress: 81,
    delay: '0 days',
    anomalies: [
      'Ahead of schedule, verified audit compliance'
    ]
  },
  {
    id: 110,
    title: 'Drinking Water Pipeline',
    state: 'Madhya Pradesh',
    district: 'Bhopal',
    code: 'MP5501',
    type: 'Water',
    image: '/images/projects/water_dam.jpg',
    lat: 23.45,
    lng: 77.85,
    risk: 'HIGH',
    score: 85,
    budget: '₹75 Cr',
    spent: '₹68 Cr',
    progress: 25,
    delay: '110 days',
    anomalies: [
      'Critical pipeline progress lagging behind timeline',
      'Geotagged photo location mismatch'
    ]
  },
  {
    id: 111,
    title: 'Dal Lake Eco-Restoration & Heritage Promenade',
    state: 'Jammu & Kashmir',
    district: 'Srinagar',
    code: 'JK1001',
    type: 'Water',
    image: '/images/projects/water_dam.jpg',
    lat: 33.85,
    lng: 75.05,
    risk: 'LOW',
    score: 29,
    budget: '₹110 Cr',
    spent: '₹72 Cr',
    progress: 65,
    delay: '0 days',
    anomalies: [
      'Eco-sensitive dredging operational under MoSPI supervision',
      'Geotagged telemetry verified'
    ]
  },
  {
    id: 112,
    title: 'High-Altitude Solar Microgrid & Energy Storage',
    state: 'Ladakh',
    district: 'Leh',
    code: 'LK2001',
    type: 'Energy',
    image: '/images/projects/solar_power_plant.jpg',
    lat: 34.15,
    lng: 77.58,
    risk: 'LOW',
    score: 24,
    budget: '₹85 Cr',
    spent: '₹38 Cr',
    progress: 68,
    delay: '0 days',
    anomalies: [
      'Sub-zero battery insulation telemetry verified',
      'Civil works ahead of timeline'
    ]
  },
  {
    id: 113,
    title: 'Jammu Smart Transit Corridor & Ring Road',
    state: 'Jammu & Kashmir',
    district: 'Jammu',
    code: 'JK1002',
    type: 'Highway',
    image: '/images/projects/highway_corridor.jpg',
    lat: 32.98,
    lng: 75.35,
    risk: 'HIGH',
    score: 79,
    budget: '₹140 Cr',
    spent: '₹112 Cr',
    progress: 42,
    delay: '84 days',
    anomalies: [
      'Terrain excavation revision variance',
      'Milestone payment ahead of progress'
    ]
  }
];

export const DEFAULT_RISK_MAP_PROJECTS = [
  { id: '1', name: 'NH-44 Highway Extension', state: 'Maharashtra', district: 'Nagpur', lat: 19.85, lng: 76.65, budget: 125, spent: 95, progress: 31, risk: 87, level: 'HIGH' },
  { id: '2', name: 'Smart City Water Network', state: 'Karnataka', district: 'Bengaluru', lat: 14.25, lng: 75.95, budget: 85, spent: 42, progress: 55, risk: 35, level: 'LOW' },
  { id: '3', name: 'Solar Power Plant Phase II', state: 'Rajasthan', district: 'Jodhpur', lat: 26.50, lng: 73.50, budget: 200, spent: 145, progress: 48, risk: 72, level: 'HIGH' },
  { id: '4', name: 'District Hospital Upgrade', state: 'Tamil Nadu', district: 'Madurai', lat: 10.65, lng: 78.30, budget: 45, spent: 28, progress: 67, risk: 28, level: 'LOW' },
  { id: '5', name: 'Rural Road Connectivity', state: 'Uttar Pradesh', district: 'Lucknow', lat: 26.95, lng: 80.90, budget: 60, spent: 52, progress: 40, risk: 65, level: 'MEDIUM' },
  { id: '6', name: 'Metro Rail Phase III', state: 'Delhi', district: 'New Delhi', lat: 28.64, lng: 77.11, budget: 500, spent: 320, progress: 58, risk: 45, level: 'MEDIUM' },
  { id: '7', name: 'Irrigation Canal Project', state: 'Punjab', district: 'Ludhiana', lat: 30.95, lng: 75.45, budget: 90, spent: 78, progress: 35, risk: 82, level: 'HIGH' },
  { id: '8', name: 'School Digital Infrastructure', state: 'Kerala', district: 'Thiruvananthapuram', lat: 9.85, lng: 76.65, budget: 30, spent: 22, progress: 80, risk: 18, level: 'LOW' },
  { id: '9', name: 'Bridge Construction', state: 'West Bengal', district: 'Kolkata', lat: 22.90, lng: 88.15, budget: 150, spent: 110, progress: 42, risk: 68, level: 'MEDIUM' },
  { id: '10', name: 'Affordable Housing', state: 'Gujarat', district: 'Ahmedabad', lat: 22.80, lng: 72.10, budget: 200, spent: 95, progress: 50, risk: 32, level: 'LOW' },
  { id: '11', name: 'Drinking Water Pipeline', state: 'Madhya Pradesh', district: 'Bhopal', lat: 23.45, lng: 77.85, budget: 75, spent: 68, progress: 25, risk: 85, level: 'HIGH' },
  { id: '12', name: 'Industrial Park', state: 'Telangana', district: 'Hyderabad', lat: 17.65, lng: 78.80, budget: 350, spent: 180, progress: 55, risk: 40, level: 'MEDIUM' },
  { id: '13', name: 'Dal Lake Eco Restoration & Heritage Promenade', state: 'Jammu & Kashmir', district: 'Srinagar', lat: 33.85, lng: 75.05, budget: 110, spent: 72, progress: 65, risk: 29, level: 'LOW' },
  { id: '14', name: 'Jammu Smart Urban Mobility & Transit Corridor', state: 'Jammu & Kashmir', district: 'Jammu', lat: 32.98, lng: 75.35, budget: 140, spent: 98, progress: 45, risk: 78, level: 'HIGH' },
  { id: '15', name: 'High-Altitude Solar Microgrid & Storage Hub', state: 'Ladakh', district: 'Leh', lat: 34.15, lng: 77.58, budget: 85, spent: 38, progress: 68, risk: 24, level: 'LOW' }
];

export function normalizeStateName(stateName) {
  if (!stateName) return '';
  const norm = String(stateName).trim();
  if (norm.includes('Delhi')) return 'Delhi';
  if (norm.includes('Jammu') || norm.includes('Kashmir')) return 'Jammu & Kashmir';
  if (norm.includes('Ladakh')) return 'Ladakh';
  if (norm.includes('Orissa')) return 'Odisha';
  if (norm.includes('Dadra') || norm.includes('Daman')) return 'Dadra and Nagar Haveli and Daman and Diu';
  if (norm.includes('Andaman')) return 'Andaman & Nicobar';
  return norm;
}

export function getStateFullData(stateName) {
  if (!stateName) return null;
  const norm = normalizeStateName(stateName);

  return DEMO_STATE_RISK_MAP[norm] || {
    risk: 'MEDIUM',
    totalProjects: 35,
    lowRisk: 18,
    mediumRisk: 12,
    highRisk: 5,
    avgScore: 45,
    delayed: 2,
    budget: '₹1,500 Cr',
    spent: '₹950 Cr',
    image: '/images/projects/highway_corridor.jpg',
    districts: ['Central District', 'North Zone', 'South Zone']
  };
}

export function toStateSlug(stateName = '') {
  return normalizeStateName(stateName)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'in';
}

export function getRegionProjects(stateName, liveMarkers = []) {
  const norm = normalizeStateName(stateName);
  if (!norm) return [];
  const stateData = getStateFullData(norm);
  const districts = stateData?.districts || ['Central District', 'North District', 'South District'];
  const prefix = norm.replace(/[^A-Z]/gi, '').slice(0, 2).toUpperCase() || 'IN';
  const stateSlug = toStateSlug(norm);

  const sourceList = liveMarkers.length > 0 ? liveMarkers : PROJECT_MARKERS;
  const existing = sourceList.filter(p => normalizeStateName(p.state) === norm);
  const hasHigh = existing.some(p => p.risk === 'HIGH');
  const hasMedium = existing.some(p => p.risk === 'MEDIUM');
  const hasLow = existing.some(p => p.risk === 'LOW');

  const combined = [...existing];

  if (!hasHigh) {
    combined.push({
      id: `${stateSlug}-H1`,
      title: `${norm} State Highway & Bridge Widening`,
      state: norm,
      district: districts[0],
      code: `${prefix}8401`,
      type: 'Highway',
      image: '/images/projects/highway_corridor.jpg',
      risk: 'HIGH',
      score: Math.min(92, Math.max(74, (stateData?.avgScore || 65) + 14)),
      budget: '₹92 Cr',
      spent: '₹74 Cr',
      progress: 34,
      delay: '78 days',
      anomalies: [
        'Disbursement (80%) significantly exceeds physical completion (34%)',
        'Repeated vendor concentration across regional tenders',
        'Delayed structural milestone inspection'
      ]
    });
  }

  if (!hasMedium) {
    combined.push({
      id: `${stateSlug}-M1`,
      title: `${districts[1] || districts[0]} Regional Dam & Water Grid`,
      state: norm,
      district: districts[1] || districts[0],
      code: `${prefix}5204`,
      type: 'Water',
      image: '/images/projects/water_dam.jpg',
      risk: 'MEDIUM',
      score: Math.min(64, Math.max(44, stateData?.avgScore || 50)),
      budget: '₹48 Cr',
      spent: '₹29 Cr',
      progress: 52,
      delay: '26 days',
      anomalies: [
        'Moderate material procurement variance under verification',
        'Minor contractor schedule revision logged'
      ]
    });
  }

  if (!hasLow) {
    combined.push({
      id: `${stateSlug}-L1`,
      title: `${districts[2] || districts[0]} Solar Power Plant & Microgrid`,
      state: norm,
      district: districts[2] || districts[0],
      code: `${prefix}1902`,
      type: 'Energy',
      image: '/images/projects/solar_power_plant.jpg',
      risk: 'LOW',
      score: Math.max(14, Math.min(31, Math.round((stateData?.avgScore || 30) * 0.45))),
      budget: '₹18 Cr',
      spent: '₹11.5 Cr',
      progress: 74,
      delay: '0 days',
      anomalies: [
        'Verified geotagged milestones & compliant sanction records'
      ]
    });
  }

  const tierOrder = { HIGH: 0, MEDIUM: 1, LOW: 2 };
  return combined.sort((a, b) => tierOrder[a.risk] - tierOrder[b.risk]);
}

const SECTOR_META = {
  Energy: { projectType: 'Renewable Energy', department: 'Ministry of New & Renewable Energy (MNRE)', peerNormCr: 22 },
  Highway: { projectType: 'Road & Highway Infrastructure', department: 'NHAI / State PWD', peerNormCr: 85 },
  Water: { projectType: 'Water & Irrigation', department: 'Ministry of Jal Shakti', peerNormCr: 55 },
  Health: { projectType: 'Public Healthcare', department: 'Ministry of Health & Family Welfare', peerNormCr: 35 },
  Civic: { projectType: 'Education & Civic Infrastructure', department: 'Ministry of Housing & Urban Affairs', peerNormCr: 45 }
};

function inferSectorKey(typeOrName = '') {
  const t = String(typeOrName).toLowerCase();
  if (/energy|solar|power|microgrid|grid/.test(t)) return 'Energy';
  if (/water|irrigation|dam|pipeline|canal|lake/.test(t)) return 'Water';
  if (/health|hospital|clinic/.test(t)) return 'Health';
  if (/school|housing|civic|industrial|digital/.test(t)) return 'Civic';
  return 'Highway';
}

export function parseBudgetRs(val) {
  if (typeof val === 'number' && Number.isFinite(val)) {
    // RiskMapPage stores numeric Crore values (e.g. 200 means ₹200 Cr)
    return val < 100000 ? Math.round(val * 10000000) : Math.round(val);
  }
  if (!val) return 0;
  const s = String(val).replace(/,/g, '');
  const match = s.match(/([\d.]+)/);
  if (!match) return 0;
  const num = parseFloat(match[1]);
  if (!Number.isFinite(num)) return 0;
  if (/cr/i.test(s)) return Math.round(num * 10000000);
  if (/lakh|lac|\bL\b/i.test(s)) return Math.round(num * 100000);
  return Math.round(num);
}

export function resolveMapProjectById(idOrCode) {
  if (!idOrCode) return null;
  const key = decodeURIComponent(String(idOrCode)).trim();

  const directMarker = PROJECT_MARKERS.find(pm => String(pm.id) === key || pm.code === key);
  if (directMarker) return directMarker;

  for (const stateName of Object.keys(DEMO_STATE_RISK_MAP)) {
    const slug = toStateSlug(stateName);
    const prefix = normalizeStateName(stateName).replace(/[^A-Z]/gi, '').slice(0, 2).toUpperCase();
    if (key.startsWith(`${slug}-`) || key.startsWith(`${prefix}-`) || key.startsWith(prefix)) {
      const regionList = getRegionProjects(stateName);
      const found = regionList.find(
        p => String(p.id) === key || p.code === key || String(p.id).replace(`${slug}-`, `${prefix}-`) === key
      );
      if (found) return found;
    }
  }

  const defaultPin = DEFAULT_RISK_MAP_PROJECTS.find(dp => String(dp.id) === key);
  if (defaultPin) return defaultPin;

  return null;
}

export function buildRecommendationsForLevel(riskLevel = 'LOW') {
  const lvl = String(riskLevel).toUpperCase();
  if (lvl === 'HIGH' || lvl === 'CRITICAL') {
    return [
      'Conduct a joint physical inspection with executive engineers to verify on-ground progress.',
      'Reconcile contractor measurement books (MB) against billed RA-bill vouchers.',
      'Review vendor mobilization schedule and initiate corrective milestone actions.'
    ];
  }
  if (lvl === 'MEDIUM') {
    return [
      'Schedule intermediate quality and progress audit for active work packages.',
      'Monitor expenditure velocity against physical milestone certifications.',
      'Confirm updated revised completion schedule from executing agency.'
    ];
  }
  return [
    'Maintain periodic geotagged photographic verification at upcoming milestone gates.',
    'Continue routine Utilization Certificate (UC) reconciliation upon tranche closure.'
  ];
}

export function evaluateLocalProjectRisk(project) {
  if (!project) return null;
  const budget = Number(project.approvedBudget) || 1;
  const spent = Number(project.amountSpent) || 0;
  const util = Math.round((spent / budget) * 100);
  const progress = Math.round(Number(project.physicalProgress) || 0);
  const gap = util - progress;
  const delayDays = Number(project.delayDays) || (project.status === 'Delayed' ? 60 : 0);

  let score = Number(project.riskScore);
  if (!Number.isFinite(score)) {
    score = Math.min(95, Math.max(12, Math.round(Math.max(0, gap) * 0.9 + delayDays * 0.35 + (util > 80 ? 15 : 5))));
  }
  const level = score >= 70 ? 'HIGH' : score >= 45 ? 'MEDIUM' : 'LOW';

  const factorBreakdown = [];
  if (gap > 20 || level === 'HIGH') {
    factorBreakdown.push({
      factor: 'Financial-Progress Mismatch',
      points: Math.max(12, Math.min(30, Math.abs(gap) + 6)),
      severity: gap > 25 ? 'HIGH' : 'MEDIUM',
      detail: `Budget utilization (${util}%) vs physical progress (${progress}%) shows a ${Math.abs(gap)} percentage point variance`
    });
  } else {
    factorBreakdown.push({
      factor: 'Expenditure-Progress Alignment',
      points: Math.max(4, Math.min(14, Math.round(score * 0.35))),
      severity: 'LOW',
      detail: `Budget utilization (${util}%) tracks proportionally with ${progress}% physical completion`
    });
  }

  if (delayDays > 0) {
    factorBreakdown.push({
      factor: 'Schedule Adherence Check',
      points: Math.min(25, Math.max(8, Math.round(delayDays * 0.25))),
      severity: delayDays > 45 ? 'HIGH' : 'MEDIUM',
      detail: `${delayDays} days elapsed beyond baseline project schedule target`
    });
  } else {
    factorBreakdown.push({
      factor: 'Timeline Compliance',
      points: Math.max(4, Math.round(score * 0.25)),
      severity: 'LOW',
      detail: 'Milestones tracking within approved execution timeline'
    });
  }

  return {
    riskScore: score,
    riskLevel: level,
    anomalyDetected: level !== 'LOW',
    factorBreakdown,
    reasons: factorBreakdown.map(f => f.detail),
    recommendations: buildRecommendationsForLevel(level)
  };
}

export function mapMarkerToProjectDetail(marker) {
  if (!marker) return null;
  // Already in backend Project schema shape
  if (marker.approvedBudget !== undefined && marker.name) {
    return marker;
  }

  const name = marker.title || marker.name || 'Infrastructure Project';
  const sectorKey = inferSectorKey(`${marker.type || ''} ${name}`);
  const meta = SECTOR_META[sectorKey] || SECTOR_META.Highway;

  const isRiskMapShape = typeof marker.risk === 'number' || typeof marker.level === 'string';
  const riskLevel = (isRiskMapShape ? (marker.level || 'LOW') : (marker.risk || 'LOW')).toUpperCase();
  const riskScore = Math.round(
    isRiskMapShape ? (Number(marker.risk) || 30) : (Number(marker.score) || 30)
  );

  const approvedBudget = parseBudgetRs(marker.budget) || 50000000;
  const amountSpent = parseBudgetRs(marker.spent) || Math.round(approvedBudget * 0.5);
  const physicalProgress = Math.round(Number(marker.progress) || 50);
  const expectedProgress =
    riskLevel === 'HIGH'
      ? Math.min(100, physicalProgress + 35)
      : riskLevel === 'MEDIUM'
      ? Math.min(100, physicalProgress + 18)
      : Math.min(100, Math.max(physicalProgress, physicalProgress + 2));

  const delayStr = String(marker.delay || '');
  const delayMatch = delayStr.match(/(\d+)/);
  const delayDays = delayMatch ? parseInt(delayMatch[1], 10) : (riskLevel === 'HIGH' ? 68 : riskLevel === 'MEDIUM' ? 28 : 0);
  const status = delayDays > 0 ? 'Delayed' : physicalProgress >= 95 ? 'Completed' : 'In Progress';

  const startYear = 2023;
  const startDate = `${startYear}-04-15`;
  const expectedCompletion = delayDays > 0 ? '2024-09-30' : '2026-12-31';

  const state = normalizeStateName(marker.state || 'India');
  const district = marker.district || 'Central District';
  const code = marker.code || `${toStateSlug(state).slice(0, 2).toUpperCase()}-${String(marker.id || '01').toUpperCase()}`;

  const rawAnomalies = Array.isArray(marker.anomalies) && marker.anomalies.length > 0
    ? marker.anomalies
    : [`Status: ${status} · Department: ${meta.department}`];

  const pointShare = Math.max(5, Math.round(riskScore / rawAnomalies.length));
  const riskFactors = rawAnomalies.map((detail, idx) => ({
    factor: riskLevel === 'LOW'
      ? (idx === 0 ? 'Audit Verification Check' : `Compliance Parameter #${idx + 1}`)
      : (idx === 0 ? 'Primary AI Signal' : `Risk Observation #${idx + 1}`),
    points: idx === 0 ? Math.min(riskScore, Math.max(pointShare, riskScore - pointShare * (rawAnomalies.length - 1))) : pointShare,
    severity: riskLevel,
    detail
  }));

  return {
    _id: String(marker.id || code),
    projectId: code,
    name,
    description: `${meta.projectType} project in ${district}, ${state} (${code}) overseen by ${meta.department}. Tracked with ${physicalProgress}% verified physical completion against sanctioned outlay.`,
    department: marker.department || meta.department,
    state,
    district,
    location: `${district}, ${state}`,
    latitude: marker.lat,
    longitude: marker.lng,
    projectType: meta.projectType,
    approvedBudget,
    amountSpent,
    physicalProgress,
    expectedProgress,
    startDate,
    expectedCompletion,
    delayDays,
    status,
    riskScore,
    riskLevel,
    peerNormCr: meta.peerNormCr,
    anomalyCount: riskLevel === 'LOW' ? 0 : rawAnomalies.length,
    riskFactors,
    aiRecommendations: buildRecommendationsForLevel(riskLevel)
  };
}
