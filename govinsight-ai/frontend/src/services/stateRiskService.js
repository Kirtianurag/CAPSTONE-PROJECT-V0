// Comprehensive State Risk & Anomaly Service for India Map

export const STATE_RISK_DICTIONARY = {
  'Maharashtra': {
    id: 1,
    name: 'NH-44 Highway Extension',
    state: 'Maharashtra',
    district: 'Nagpur',
    location: 'Nagpur-Wardha Corridor',
    risk: 'HIGH',
    score: 87,
    projects: 142,
    budget: '₹12,500 Cr',
    spent: '₹9,500 Cr',
    progress: 31,
    delay: '89 days',
    image: '/images/parliament_bg.png',
    problems: [
      'High expenditure vs. physical progress (76% spent, 31% progress)',
      'Unusual vendor payments & collusion across 3 tenders',
      'Critical 89-day completion delay beyond expected milestone date'
    ],
    department: 'NHAI & PWD Maharashtra',
    flaggedVendor: 'Bharat Infra Pvt Ltd'
  },
  'Rajasthan': {
    id: 2,
    name: 'Solar Power Plant Phase II',
    state: 'Rajasthan',
    district: 'Jodhpur',
    location: 'Thar Solar Park',
    risk: 'HIGH',
    score: 82,
    projects: 98,
    budget: '₹4,800 Cr',
    spent: '₹3,650 Cr',
    progress: 42,
    delay: '65 days',
    image: '/images/parliament_bg.png',
    problems: [
      'Sub-contracting anomaly detected with non-verified local firms',
      'Expenditure velocity spikes before milestone certification',
      'Solar grid expansion progress delayed by 65 days'
    ],
    department: 'Rajasthan Renewable Energy Corp (RRECL)',
    flaggedVendor: 'Desert Solar Tech Corp'
  },
  'Punjab': {
    id: 3,
    name: 'Community Health Center & Irrigation',
    state: 'Punjab',
    district: 'Ludhiana',
    location: 'Ludhiana Sector 4',
    risk: 'HIGH',
    score: 84,
    projects: 64,
    budget: '₹2,900 Cr',
    spent: '₹2,480 Cr',
    progress: 35,
    delay: '92 days',
    image: '/images/parliament_bg.png',
    problems: [
      'Irrigation canal material quality check failed in audit',
      'Split tendering anomaly: 8 small contracts below CVC threshold',
      'Physical progress lagging budget disbursement by 45%'
    ],
    department: 'Water Resources Dept Punjab',
    flaggedVendor: 'Majha Infra Construct'
  },
  'Madhya Pradesh': {
    id: 4,
    name: 'Drinking Water Pipeline Project',
    state: 'Madhya Pradesh',
    district: 'Bhopal',
    location: 'Bhopal Rural Corridor',
    risk: 'HIGH',
    score: 85,
    projects: 110,
    budget: '₹5,200 Cr',
    spent: '₹4,680 Cr',
    progress: 25,
    delay: '110 days',
    image: '/images/parliament_bg.png',
    problems: [
      'Critical drinking water pipeline progress lagging behind timeline',
      'Geotagged milestone photo location mismatch detected by GIS AI',
      'Over-billing invoice submitted for uncompleted pipe laying'
    ],
    department: 'Jal Nigam MP & PHED',
    flaggedVendor: 'Narmada Valley Builders'
  },
  'Bihar': {
    id: 5,
    name: 'Ganga Bridge Connection Project',
    state: 'Bihar',
    district: 'Patna',
    location: 'Patna Bypass',
    risk: 'HIGH',
    score: 89,
    projects: 135,
    budget: '₹6,100 Cr',
    spent: '₹5,100 Cr',
    progress: 28,
    delay: '124 days',
    image: '/images/parliament_bg.png',
    problems: [
      'Bridge construction milestone verified false by satellite GIS',
      'Rapid disbursement spike within 48 hours of tender allocation',
      'Duplicate vendor GST registration detected across 4 bids'
    ],
    department: 'Rural Works Department (RWD Bihar)',
    flaggedVendor: 'Patliputra Engineering Works'
  },
  'Uttar Pradesh': {
    id: 6,
    name: 'Rural Road Connectivity',
    state: 'Uttar Pradesh',
    district: 'Lucknow',
    location: 'Lucknow Outer Ring',
    risk: 'MEDIUM',
    score: 65,
    projects: 245,
    budget: '₹18,400 Cr',
    spent: '₹12,100 Cr',
    progress: 58,
    delay: '40 days',
    image: '/images/parliament_bg.png',
    problems: [
      'Split tendering anomaly detected across 4 urban road projects',
      'Moderate delay in Smart City drainage network installation',
      'Pending vendor compliance certificates'
    ],
    department: 'UP PWD & Lucknow Metro Rail',
    flaggedVendor: 'Purvanchal Roadways Ltd'
  },
  'West Bengal': {
    id: 7,
    name: 'Bridge Reconstruction Phase II',
    state: 'West Bengal',
    district: 'Kolkata',
    location: 'Hooghly Riverfront',
    risk: 'MEDIUM',
    score: 68,
    projects: 115,
    budget: '₹7,200 Cr',
    spent: '₹5,100 Cr',
    progress: 44,
    delay: '52 days',
    image: '/images/parliament_bg.png',
    problems: [
      'Bridge repair milestone expenditure exceeds progress curve',
      'Delay in environmental clearance documentation',
      'Vendor associated with 2 pending compliance inquiries'
    ],
    department: 'Kolkata Metropolitan Dev Authority (KMDA)',
    flaggedVendor: 'Hooghly Bridge Builders'
  },
  'Delhi': {
    id: 8,
    name: 'Metro Rail Phase IV Extension',
    state: 'Delhi',
    district: 'New Delhi',
    location: 'Central Secretariat-Aerocity',
    risk: 'MEDIUM',
    score: 55,
    projects: 88,
    budget: '₹14,200 Cr',
    spent: '₹8,900 Cr',
    progress: 62,
    delay: '45 days',
    image: '/images/parliament_bg.png',
    problems: [
      'Metro Phase IV extension delayed by 45 days',
      'Vendor bidding pattern similarity flag in electrical contracts',
      'Minor material cost escalation under review'
    ],
    department: 'DMRC & Delhi PWD',
    flaggedVendor: 'Capital Metro Works'
  },
  'Telangana': {
    id: 9,
    name: 'Industrial Park Development',
    state: 'Telangana',
    district: 'Hyderabad',
    location: 'HITEC Corridor',
    risk: 'MEDIUM',
    score: 58,
    projects: 92,
    budget: '₹8,500 Cr',
    spent: '₹5,200 Cr',
    progress: 52,
    delay: '30 days',
    image: '/images/parliament_bg.png',
    problems: [
      'Industrial park infrastructure phase II spending variance',
      'Sub-contractor registration pending verification',
      'Project completion timeline extended by 30 days'
    ],
    department: 'TSIIC & Telangana Irrigation',
    flaggedVendor: 'Deccan Infra Projects'
  },
  'Karnataka': {
    id: 10,
    name: 'Smart City Water Network',
    state: 'Karnataka',
    district: 'Bengaluru',
    location: 'Electronic City Phase I',
    risk: 'LOW',
    score: 25,
    projects: 168,
    budget: '₹11,200 Cr',
    spent: '₹5,800 Cr',
    progress: 74,
    delay: '0 days',
    image: '/images/parliament_bg.png',
    problems: [
      'All 168 projects progressing within budget limits',
      'Smart City water network phase I verified on target',
      'No critical risk anomalies detected'
    ],
    department: 'BBMP & Karnataka Urban Infrastructure',
    flaggedVendor: 'Silicon Valley Infra'
  },
  'Gujarat': {
    id: 11,
    name: 'Affordable Housing Scheme',
    state: 'Gujarat',
    district: 'Ahmedabad',
    location: 'GIFT City Zone',
    risk: 'LOW',
    score: 18,
    projects: 182,
    budget: '₹15,600 Cr',
    spent: '₹7,900 Cr',
    progress: 81,
    delay: '0 days',
    image: '/images/parliament_bg.png',
    problems: [
      'Affordable Housing Scheme phase III ahead of schedule',
      'Financial disbursement velocity aligned with ground progress',
      'Clean audit logs verified'
    ],
    department: 'GIDC & Gujarat Housing Board',
    flaggedVendor: 'Sabarmati Developers'
  },
  'Tamil Nadu': {
    id: 12,
    name: 'District Hospital Upgrade',
    state: 'Tamil Nadu',
    district: 'Madurai',
    location: 'Madurai Central Hospital',
    risk: 'LOW',
    score: 22,
    projects: 154,
    budget: '₹9,800 Cr',
    spent: '₹4,600 Cr',
    progress: 78,
    delay: '0 days',
    image: '/images/parliament_bg.png',
    problems: [
      'District hospital upgrade progressing smoothly',
      'Physical verification matches billing cycle 100%',
      'Low anomaly probability index'
    ],
    department: 'TN PWD & Health Infrastructure Corp',
    flaggedVendor: 'Coromandel Builders'
  },
  'Kerala': {
    id: 13,
    name: 'School Digital Infrastructure',
    state: 'Kerala',
    district: 'Thiruvananthapuram',
    location: 'Trivandrum Smart Zone',
    risk: 'LOW',
    score: 15,
    projects: 72,
    budget: '₹3,400 Cr',
    spent: '₹1,800 Cr',
    progress: 85,
    delay: '0 days',
    image: '/images/parliament_bg.png',
    problems: [
      'School digital infrastructure deployment completed early',
      'Full public transparency compliance recorded',
      'Zero financial irregularities flagged'
    ],
    department: 'KITE & Kerala PWD',
    flaggedVendor: 'Malabar Tech Systems'
  }
};

export function getStateData(stateName) {
  if (!stateName) return STATE_RISK_DICTIONARY['Maharashtra'];
  let normalized = stateName;
  if (stateName.includes('Delhi')) normalized = 'Delhi';
  if (stateName.includes('Jammu')) normalized = 'Jammu & Kashmir';
  if (stateName.includes('Orissa')) normalized = 'Odisha';
  if (stateName.includes('Pondicherry')) normalized = 'Puducherry';

  return STATE_RISK_DICTIONARY[normalized] || {
    id: 99,
    name: `${normalized} Infrastructure Project`,
    state: normalized,
    district: 'Capital Region',
    location: `${normalized} Central`,
    risk: 'MEDIUM',
    score: 45,
    projects: 35,
    budget: '₹1,500 Cr',
    spent: '₹950 Cr',
    progress: 55,
    delay: '15 days',
    image: '/images/parliament_bg.png',
    problems: [
      'Regular project monitoring in progress',
      'Standard milestone payment verification active'
    ],
    department: 'State Public Works Department',
    flaggedVendor: 'Registered Regional Contractors'
  };
}

export function getStateRiskColorsLight(riskLevel, isHovered = false) {
  switch (riskLevel) {
    case 'HIGH':
      return {
        fillColor: isHovered ? '#f87171' : '#fca5a5',
        strokeColor: isHovered ? '#b91c1c' : '#ef4444',
        fillOpacity: isHovered ? 0.95 : 0.75,
        weight: isHovered ? 2.5 : 1.2,
        badgeBg: 'bg-red-100 text-red-700 border border-red-200'
      };
    case 'MEDIUM':
      return {
        fillColor: isHovered ? '#fbbf24' : '#fef08a',
        strokeColor: isHovered ? '#b45309' : '#eab308',
        fillOpacity: isHovered ? 0.95 : 0.75,
        weight: isHovered ? 2.5 : 1.2,
        badgeBg: 'bg-amber-100 text-amber-700 border border-amber-200'
      };
    case 'LOW':
      return {
        fillColor: isHovered ? '#4ade80' : '#bbf7d0',
        strokeColor: isHovered ? '#15803d' : '#22c55e',
        fillOpacity: isHovered ? 0.95 : 0.75,
        weight: isHovered ? 2.5 : 1.2,
        badgeBg: 'bg-emerald-100 text-emerald-700 border border-emerald-200'
      };
    default:
      return {
        fillColor: isHovered ? '#cbd5e1' : '#e2e8f0',
        strokeColor: isHovered ? '#475569' : '#94a3b8',
        fillOpacity: isHovered ? 0.8 : 0.6,
        weight: isHovered ? 1.5 : 1,
        badgeBg: 'bg-gray-100 text-gray-700 border border-gray-200'
      };
  }
}
