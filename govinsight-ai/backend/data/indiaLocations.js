const STATE_GEO_ANCHORS = {
  'Andhra Pradesh': { lat: 15.80, lng: 79.80, districts: ['Amaravati', 'Visakhapatnam', 'Vijayawada', 'Tirupati'], aliases: ['amaravati', 'visakhapatnam', 'vijayawada', 'andhra', 'goap'] },
  'Arunachal Pradesh': { lat: 28.10, lng: 94.60, districts: ['Itanagar', 'Tawang', 'Pasighat'], aliases: ['itanagar', 'arunachal'] },
  'Assam': { lat: 26.15, lng: 92.80, districts: ['Guwahati', 'Silchar', 'Dibrugarh'], aliases: ['guwahati', 'assam', 'brahmaputra'] },
  'Bihar': { lat: 25.75, lng: 85.45, districts: ['Patna', 'Gaya', 'Muzaffarpur'], aliases: ['patna', 'bihar', 'gaya'] },
  'Chandigarh': { lat: 30.73, lng: 76.78, districts: ['Chandigarh Sector 17'], aliases: ['chandigarh'] },
  'Chhattisgarh': { lat: 21.25, lng: 81.90, districts: ['Raipur', 'Bilaspur', 'Durg'], aliases: ['raipur', 'chhattisgarh'] },
  'Delhi': { lat: 28.64, lng: 77.11, districts: ['New Delhi', 'Dwarka', 'Rohini'], aliases: ['delhi', 'ncr', 'dmrc'] },
  'Goa': { lat: 15.40, lng: 74.05, districts: ['Panaji', 'Margao'], aliases: ['goa', 'panaji'] },
  'Gujarat': { lat: 22.80, lng: 72.10, districts: ['Ahmedabad', 'Surat', 'Vadodara', 'Gandhinagar'], aliases: ['ahmedabad', 'surat', 'gujarat', 'gift city'] },
  'Haryana': { lat: 29.15, lng: 76.25, districts: ['Gurugram', 'Faridabad', 'Karnal'], aliases: ['gurugram', 'haryana', 'faridabad'] },
  'Himachal Pradesh': { lat: 31.85, lng: 77.15, districts: ['Shimla', 'Dharamshala', 'Mandi'], aliases: ['shimla', 'himachal'] },
  'Jammu & Kashmir': { lat: 33.40, lng: 75.20, districts: ['Srinagar', 'Jammu', 'Baramulla'], aliases: ['jammu', 'kashmir', 'srinagar'] },
  'Jharkhand': { lat: 23.60, lng: 85.40, districts: ['Ranchi', 'Jamshedpur', 'Dhanbad'], aliases: ['ranchi', 'jharkhand'] },
  'Karnataka': { lat: 14.25, lng: 75.95, districts: ['Bengaluru', 'Mysuru', 'Hubballi'], aliases: ['bengaluru', 'bangalore', 'karnataka', 'mysuru'] },
  'Kerala': { lat: 9.85, lng: 76.65, districts: ['Kochi', 'Thiruvananthapuram', 'Kozhikode'], aliases: ['kerala', 'kochi', 'thiruvananthapuram', 'kera'] },
  'Ladakh': { lat: 34.15, lng: 77.58, districts: ['Leh', 'Kargil'], aliases: ['ladakh', 'leh', 'kargil'] },
  'Madhya Pradesh': { lat: 23.45, lng: 77.85, districts: ['Bhopal', 'Indore', 'Jabalpur'], aliases: ['bhopal', 'indore', 'madhya pradesh', 'rewa'] },
  'Maharashtra': { lat: 19.85, lng: 76.65, districts: ['Mumbai', 'Pune', 'Nagpur', 'Nashik'], aliases: ['maharashtra', 'mumbai', 'pune', 'nagpur', 'daksh', 'mahastride'] },
  'Manipur': { lat: 24.75, lng: 93.90, districts: ['Imphal', 'Thoubal'], aliases: ['manipur', 'imphal'] },
  'Meghalaya': { lat: 25.55, lng: 91.35, districts: ['Shillong', 'Tura'], aliases: ['meghalaya', 'shillong'] },
  'Mizoram': { lat: 23.30, lng: 92.85, districts: ['Aizawl', 'Lunglei'], aliases: ['mizoram', 'aizawl'] },
  'Nagaland': { lat: 26.10, lng: 94.50, districts: ['Kohima', 'Dimapur'], aliases: ['nagaland', 'kohima'] },
  'Odisha': { lat: 20.50, lng: 84.40, districts: ['Bhubaneswar', 'Cuttack', 'Rourkela'], aliases: ['odisha', 'orissa', 'bhubaneswar'] },
  'Punjab': { lat: 30.95, lng: 75.45, districts: ['Ludhiana', 'Amritsar', 'Patiala'], aliases: ['punjab', 'ludhiana', 'amritsar'] },
  'Rajasthan': { lat: 26.50, lng: 73.50, districts: ['Jaipur', 'Jodhpur', 'Udaipur'], aliases: ['rajasthan', 'jaipur', 'jodhpur'] },
  'Sikkim': { lat: 27.55, lng: 88.50, districts: ['Gangtok', 'Namchi'], aliases: ['sikkim', 'gangtok'] },
  'Tamil Nadu': { lat: 10.65, lng: 78.30, districts: ['Chennai', 'Madurai', 'Coimbatore'], aliases: ['tamil nadu', 'chennai', 'madurai'] },
  'Telangana': { lat: 17.65, lng: 78.80, districts: ['Hyderabad', 'Warangal'], aliases: ['telangana', 'hyderabad'] },
  'Tripura': { lat: 23.75, lng: 91.65, districts: ['Agartala', 'Udaipur'], aliases: ['tripura', 'agartala'] },
  'Uttar Pradesh': { lat: 26.95, lng: 80.90, districts: ['Lucknow', 'Varanasi', 'Kanpur', 'Noida'], aliases: ['uttar pradesh', 'lucknow', 'varanasi', 'kanpur'] },
  'Uttarakhand': { lat: 30.15, lng: 78.90, districts: ['Dehradun', 'Haridwar', 'Haldwani'], aliases: ['uttarakhand', 'dehradun', 'haridwar'] },
  'West Bengal': { lat: 22.90, lng: 88.15, districts: ['Kolkata', 'Siliguri', 'Howrah'], aliases: ['west bengal', 'kolkata', 'hooghly'] }
};

const CENTRAL_ROTATION_STATES = [
  'Rajasthan', 'Gujarat', 'Maharashtra', 'Uttar Pradesh',
  'Karnataka', 'Tamil Nadu', 'Madhya Pradesh', 'Punjab', 'Odisha', 'Bihar'
];

function hashSeed(str = '') {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) >>> 0;
  }
  return h;
}

function normalizeStateName(raw = '') {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (/delhi/i.test(s)) return 'Delhi';
  if (/jammu|kashmir/i.test(s)) return 'Jammu & Kashmir';
  if (/orissa|odisha/i.test(s)) return 'Odisha';
  for (const key of Object.keys(STATE_GEO_ANCHORS)) {
    if (s.toLowerCase() === key.toLowerCase()) return key;
  }
  return s;
}

function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchesToken(haystack, token) {
  if (!haystack || !token) return false;
  const re = new RegExp(`\\b${escapeRegex(token)}\\b`, 'i');
  return re.test(haystack);
}

function resolveIndiaLocation(text = '', preferredState = '', preferredDistrict = '', seedKey = '') {
  const fullText = `${preferredState} ${preferredDistrict} ${text}`;
  let matchedState = normalizeStateName(preferredState);

  // Pass 1: exact full state name match with word boundaries
  if (!STATE_GEO_ANCHORS[matchedState]) {
    matchedState = '';
    for (const stateName of Object.keys(STATE_GEO_ANCHORS)) {
      if (matchesToken(fullText, stateName)) {
        matchedState = stateName;
        break;
      }
    }
  }

  // Pass 2: alias match with strict word boundaries (avoids partial hits like "increase" -> "ncr")
  if (!matchedState) {
    for (const [stateName, meta] of Object.entries(STATE_GEO_ANCHORS)) {
      if (meta.aliases.some(alias => matchesToken(fullText, alias))) {
        matchedState = stateName;
        break;
      }
    }
  }

  const seed = hashSeed(seedKey || text || 'india');
  if (!matchedState) {
    matchedState = CENTRAL_ROTATION_STATES[seed % CENTRAL_ROTATION_STATES.length];
  }

  const anchor = STATE_GEO_ANCHORS[matchedState] || STATE_GEO_ANCHORS['Maharashtra'];
  const district = (preferredDistrict && String(preferredDistrict).trim())
    ? String(preferredDistrict).trim()
    : anchor.districts[seed % anchor.districts.length];

  // Small deterministic offset keeps multi-project clusters readable while remaining strictly interior
  const latOffset = ((seed % 5) - 2) * 0.04;
  const lngOffset = (((seed >> 3) % 5) - 2) * 0.04;

  return {
    state: matchedState,
    district,
    location: `${district}, ${matchedState}`,
    latitude: Number((anchor.lat + latOffset).toFixed(4)),
    longitude: Number((anchor.lng + lngOffset).toFixed(4))
  };
}

module.exports = {
  STATE_GEO_ANCHORS,
  normalizeStateName,
  resolveIndiaLocation,
  hashSeed
};
