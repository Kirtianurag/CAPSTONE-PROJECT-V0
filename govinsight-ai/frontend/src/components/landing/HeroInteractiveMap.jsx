import React, { useState, useEffect, useMemo } from 'react';
import { MapContainer, GeoJSON, CircleMarker, Popup, useMap, TileLayer } from 'react-leaflet';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Satellite, Search, RotateCcw, AlertTriangle, MapPin, Building2, TrendingUp, 
  Clock, IndianRupee, Activity, ArrowRight, ShieldAlert, CheckCircle2, ChevronDown, X, Locate, ZoomIn, ZoomOut
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

import indiaStatesGeoJSON from '../../assets/maps/india-states.json';
import { useAuth } from '../../context/AuthContext.jsx';
import api from '../../services/api.js';
import {
  DEMO_STATE_RISK_MAP,
  PROJECT_MARKERS as projectMarkers,
  normalizeStateName,
  getStateFullData,
  getRegionProjects
} from '../../utils/mapProjectResolver.js';

export { DEMO_STATE_RISK_MAP, normalizeStateName, getStateFullData };

export function getStateName(feature) {
  if (!feature || !feature.properties) return '';
  const p = feature.properties;
  return p.ST_NM || p.st_nm || p.NAME_1 || p.state || p.name || p.ST_NAME || p.STATE || p.State || '';
}

export function getStateRisk(stateName) {
  if (!stateName) return 'MEDIUM';
  const norm = normalizeStateName(stateName);
  const data = DEMO_STATE_RISK_MAP[norm];
  return data ? data.risk : 'MEDIUM';
}

const STATE_QUERY_ALIASES = {
  up: 'Uttar Pradesh',
  mp: 'Madhya Pradesh',
  hp: 'Himachal Pradesh',
  jk: 'Jammu & Kashmir',
  'j&k': 'Jammu & Kashmir',
  ap: 'Andhra Pradesh',
  tn: 'Tamil Nadu',
  wb: 'West Bengal',
  uk: 'Uttarakhand',
  ua: 'Uttarakhand',
  mh: 'Maharashtra',
  rj: 'Rajasthan',
  pb: 'Punjab',
  gj: 'Gujarat',
  ka: 'Karnataka',
  kl: 'Kerala',
  dl: 'Delhi',
  br: 'Bihar',
  ts: 'Telangana',
  tg: 'Telangana',
  ga: 'Goa',
  hr: 'Haryana',
  cg: 'Chhattisgarh',
  jh: 'Jharkhand',
  od: 'Odisha',
  as: 'Assam'
};

export function findMatchingStateFeature(rawQuery, features) {
  if (!rawQuery || !Array.isArray(features) || features.length === 0) return null;
  const q = String(rawQuery).trim().toLowerCase();
  if (!q) return null;

  const aliased = STATE_QUERY_ALIASES[q];
  const target = (aliased || q).toLowerCase();

  let match = features.find(f => normalizeStateName(getStateName(f)).toLowerCase() === target);
  if (match) return match;

  if (target.length >= 2) {
    match = features.find(f => normalizeStateName(getStateName(f)).toLowerCase().startsWith(target));
    if (match) return match;
  }

  if (target.length >= 3) {
    match = features.find(f => normalizeStateName(getStateName(f)).toLowerCase().includes(target));
    if (match) return match;
  }

  return null;
}

export function getProjectImage(title = '', type = '') {
  const text = `${title} ${type}`.toLowerCase();
  if (text.includes('solar') || text.includes('energy') || text.includes('power') || text.includes('microgrid')) {
    return '/images/projects/solar_power_plant.jpg';
  }
  if (text.includes('metro') || text.includes('rail')) {
    return '/images/projects/metro_rail.jpg';
  }
  if (text.includes('highway') || text.includes('road') || text.includes('bridge') || text.includes('corridor') || text.includes('transit')) {
    return '/images/projects/highway_corridor.jpg';
  }
  if (text.includes('dam') || text.includes('water') || text.includes('irrigation') || text.includes('drainage') || text.includes('pipeline') || text.includes('lake')) {
    return '/images/projects/water_dam.jpg';
  }
  if (text.includes('hospital') || text.includes('health')) {
    return '/images/projects/health_center.jpg';
  }
  if (text.includes('housing')) {
    return '/images/projects/housing_project.jpg';
  }
  if (text.includes('school') || text.includes('civic') || text.includes('digital')) {
    return '/images/projects/school_civic.jpg';
  }
  return '/images/projects/highway_corridor.jpg';
}

function mapSectorToFilterType(projectType = '', title = '') {
  const text = `${projectType} ${title}`.toLowerCase();
  if (/road|highway|bridge|corridor|metro|rail/.test(text)) return 'Highway';
  if (/water|irrigation|dam|pipeline|sanitation/.test(text)) return 'Water';
  if (/health|hospital/.test(text)) return 'Health';
  if (/solar|energy|power|grid/.test(text)) return 'Energy';
  return 'Civic';
}

function formatInrCompact(amount = 0) {
  if (!amount) return '₹0';
  if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(1)} Cr`;
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(1)} L`;
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

// ----------------------------------------------------
// 3. Leaflet Bounds & View Controller
// ----------------------------------------------------
function MapController({ selectedFeature, resetTrigger, flyTrigger }) {
  const map = useMap();

  // Initial fitBounds to India full bounds so Northern India (J&K, Ladakh) is fully visible without clipping
  useEffect(() => {
    try {
      const INDIA_BOUNDS = [[6.5, 68.0], [37.5, 97.5]];
      map.fitBounds(INDIA_BOUNDS, { padding: [12, 12], maxZoom: 6, animate: false });
    } catch (e) {
      console.error('Fit initial bounds error:', e);
    }
  }, [map]);

  useEffect(() => {
    if (selectedFeature && selectedFeature.geometry) {
      try {
        const layer = L.geoJSON(selectedFeature);
        const bounds = layer.getBounds();
        if (bounds.isValid()) {
          map.flyToBounds(bounds, { padding: [30, 30], maxZoom: 7, duration: 1.15 });
        }
      } catch (e) {
        console.error('Fit bounds error:', e);
      }
    }
  }, [selectedFeature, flyTrigger, map]);

  useEffect(() => {
    if (resetTrigger) {
      try {
        const INDIA_BOUNDS = [[6.5, 68.0], [37.5, 97.5]];
        map.flyToBounds(INDIA_BOUNDS, { padding: [12, 12], maxZoom: 6, duration: 0.9 });
      } catch (e) {
        map.setView([22.5, 82], 4.5, { animate: true });
      }
    }
  }, [resetTrigger, map]);

  return null;
}

// ----------------------------------------------------
// 4. Main HeroInteractiveMap Component
// ----------------------------------------------------
export default function HeroInteractiveMap({ initialSatellite = false }) {
  const [selectedStateName, setSelectedStateName] = useState('');
  const [selectedProject, setSelectedProject] = useState(null);
  const [hoveredState, setHoveredState] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [riskFilter, setRiskFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [activeTab, setActiveTab] = useState('state'); // 'state' or 'project'
  const [resetTrigger, setResetTrigger] = useState(0);
  const [flyTrigger, setFlyTrigger] = useState(0);
  const [isNavigating, setIsNavigating] = useState(false);
  const [isSatellite, setIsSatellite] = useState(initialSatellite);
  const [liveMarkers, setLiveMarkers] = useState([]);

  useEffect(() => {
    if (initialSatellite !== undefined) {
      setIsSatellite(initialSatellite);
    }
  }, [initialSatellite]);

  useEffect(() => {
    let mounted = true;
    api.get('/projects?limit=100')
      .then((res) => {
        if (!mounted || !Array.isArray(res.data?.data)) return;
        const mapped = res.data.data
          .filter(p => p.latitude && p.longitude && p.state)
          .map(p => ({
            id: p._id,
            title: p.name,
            state: normalizeStateName(p.state),
            district: p.district || 'Central District',
            code: p.projectId || 'GOV-LIVE',
            type: mapSectorToFilterType(p.projectType, p.name),
            image: getProjectImage(p.name, p.projectType),
            lat: Number(p.latitude),
            lng: Number(p.longitude),
            risk: p.riskLevel === 'CRITICAL' ? 'HIGH' : (p.riskLevel || 'LOW'),
            score: Math.round(p.riskScore || 25),
            budget: formatInrCompact(p.approvedBudget),
            spent: formatInrCompact(p.amountSpent),
            progress: Math.round(p.physicalProgress || 0),
            delay: p.status === 'Delayed' ? '60+ days' : '0 days',
            anomalies: (p.riskFactors && p.riskFactors.length > 0)
              ? p.riskFactors.map(f => f.detail || f.factor)
              : [`Status: ${p.status} · Department: ${p.department}`]
          }));
        setLiveMarkers(mapped);
      })
      .catch(() => {
        // Fallback to curated project markers silently
      });
    return () => { mounted = false; };
  }, []);

  const combinedMarkers = useMemo(() => {
    if (liveMarkers.length === 0) return projectMarkers;
    const merged = [...liveMarkers];
    for (const pm of projectMarkers) {
      const existsInState = merged.some(m => normalizeStateName(m.state) === normalizeStateName(pm.state) && m.title.toLowerCase() === pm.title.toLowerCase());
      if (!existsInState) merged.push(pm);
    }
    return merged;
  }, [liveMarkers]);

  const navigate = useNavigate();
  const { isAuthenticated, login } = useAuth();

  // Validate GeoJSON Structure once during dev initialization (Prompt Requirement 3)
  useEffect(() => {
    if (indiaStatesGeoJSON && indiaStatesGeoJSON.features) {
      const names = indiaStatesGeoJSON.features.map(f => getStateName(f));
      console.log('[DataMeet GeoJSON Validation]', {
        type: indiaStatesGeoJSON.type,
        featuresCount: indiaStatesGeoJSON.features.length,
        availableStatesAndUTs: names
      });
    }
  }, []);

  // Selected State Feature for auto-zooming
  const selectedFeature = useMemo(() => {
    if (!selectedStateName || !indiaStatesGeoJSON?.features) return null;
    const targetNorm = normalizeStateName(selectedStateName).toLowerCase();
    return indiaStatesGeoJSON.features.find(f => {
      const name = normalizeStateName(getStateName(f)).toLowerCase();
      return name === targetNorm || name.includes(targetNorm);
    });
  }, [selectedStateName]);

  // Filtered Project Markers
  const filteredMarkers = useMemo(() => {
    const activeStateNorm = selectedStateName ? normalizeStateName(selectedStateName) : '';
    return combinedMarkers.filter(p => {
      if (activeStateNorm && normalizeStateName(p.state) !== activeStateNorm) return false;
      if (riskFilter !== 'ALL' && p.risk !== riskFilter) return false;
      if (typeFilter !== 'ALL' && p.type !== typeFilter) return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchesName = p.title.toLowerCase().includes(q);
        const matchesState = p.state.toLowerCase().includes(q);
        const matchesDistrict = p.district.toLowerCase().includes(q);
        if (!matchesName && !matchesState && !matchesDistrict) return false;
      }
      return true;
    });
  }, [combinedMarkers, selectedStateName, riskFilter, typeFilter, searchQuery]);

  // State Polygon Style (Clean Light GIS Style with visible borders)
  const getPolygonStyle = (feature) => {
    const name = normalizeStateName(getStateName(feature));
    const risk = getStateRisk(name);
    const isHovered = hoveredState && normalizeStateName(hoveredState.name) === name;
    const isSelected = Boolean(selectedStateName) && normalizeStateName(selectedStateName) === name;

    let fillColor = '#bbf7d0'; // GREEN (LOW)
    let strokeColor = '#16a34a';

    if (risk === 'MEDIUM') {
      fillColor = '#fef08a'; // YELLOW/ORANGE (MEDIUM)
      strokeColor = '#ca8a04';
    } else if (risk === 'HIGH') {
      fillColor = '#fca5a5'; // RED (HIGH)
      strokeColor = '#dc2626';
    }

    if (isSatellite) {
      return {
        fillColor: fillColor,
        weight: isSelected ? 3.0 : isHovered ? 2.4 : 1.2,
        opacity: 1,
        color: isSelected ? '#ffffff' : isHovered ? '#60a5fa' : '#38bdf8',
        fillOpacity: isSelected ? 0.6 : isHovered ? 0.45 : 0.2,
        transition: 'all 0.2s ease-in-out'
      };
    }

    return {
      fillColor: fillColor,
      weight: isSelected ? 2.8 : isHovered ? 2.2 : 1.0,
      opacity: 1,
      color: isSelected ? '#1e3a8a' : isHovered ? '#1e293b' : strokeColor,
      fillOpacity: isSelected ? 0.85 : isHovered ? 0.78 : 0.55,
      transition: 'all 0.2s ease-in-out'
    };
  };

  const onEachStateFeature = (feature, layer) => {
    const name = getStateName(feature);
    const risk = getStateRisk(name);
    const fullData = getStateFullData(name);

    // Dynamic Tooltip (State Name, Risk, Total Projects, High Risk Projects)
    layer.bindTooltip(`
      <div style="font-family: Inter, sans-serif; padding: 2px 4px;">
        <strong style="font-size: 11px; color: #0f172a; display: block; margin-bottom: 2px;">${name}</strong>
        <span style="font-size: 10px; font-weight: 700; color: ${risk === 'HIGH' ? '#dc2626' : risk === 'MEDIUM' ? '#d97706' : '#16a34a'};">
          ● ${risk} RISK
        </span>
        <div style="font-size: 9.5px; color: #475569; margin-top: 2px;">
          ${fullData.totalProjects} Projects | ${fullData.highRisk} High-Risk
        </div>
      </div>
    `, {
      direction: 'top',
      sticky: true,
      className: 'custom-state-leaflet-tooltip'
    });

    layer.on({
      mouseover: () => {
        setHoveredState({ name, ...fullData });
        layer.bringToFront();
      },
      mouseout: () => {
        setHoveredState(null);
      },
      click: () => {
        const canonical = normalizeStateName(name);
        setSelectedStateName(canonical);
        setSelectedProject(null);
        setActiveTab('state');
      }
    });
  };

  const handleResetMap = () => {
    setSearchQuery('');
    setRiskFilter('ALL');
    setTypeFilter('ALL');
    setSelectedStateName('');
    setSelectedProject(null);
    setActiveTab('state');
    setResetTrigger(prev => prev + 1);
  };

  const handleViewFullDetails = async (target) => {
    const projectObj = typeof target === 'object' && target !== null ? target : null;
    const projectId = projectObj ? (projectObj.id || projectObj._id || projectObj.code) : target;
    const targetPath = `/projects/${encodeURIComponent(projectId || 1)}`;
    const navOptions = projectObj ? { state: { mapProject: projectObj } } : undefined;
    setIsNavigating(true);
    try {
      if (!isAuthenticated) {
        const res = await login('investigator@govinsight.in', 'password123');
        if (res.success) {
          navigate(targetPath, navOptions);
        } else {
          navigate('/login');
        }
      } else {
        navigate(targetPath, navOptions);
      }
    } catch {
      navigate('/login');
    } finally {
      setIsNavigating(false);
    }
  };

  const activeRegionName = normalizeStateName(selectedStateName || selectedProject?.state || '');
  const selectedStateFullData = getStateFullData(activeRegionName);
  const regionProjects = useMemo(() => {
    return activeRegionName ? getRegionProjects(activeRegionName, combinedMarkers) : [];
  }, [activeRegionName, combinedMarkers]);

  const filteredRegionProjects = useMemo(() => {
    return regionProjects.filter(p => {
      if (riskFilter !== 'ALL' && p.risk !== riskFilter) return false;
      if (typeFilter !== 'ALL' && p.type !== typeFilter) return false;
      return true;
    });
  }, [regionProjects, riskFilter, typeFilter]);

  return (
    <div className="hero-interactive-map w-full bg-white rounded-3xl shadow-[0_10px_40px_rgba(0,0,0,0.06)] border border-gray-200 p-4 lg:p-6 overflow-hidden text-gray-900 font-sans">
      
      {/* 1. TOP SEARCH & MULTI-FILTER BAR */}
      <div className="flex flex-wrap items-center gap-3 mb-5 pb-4 border-b border-gray-100">
        {/* Search Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const q = searchQuery.trim();
            if (!q) {
              handleResetMap();
              return;
            }
            const stateFeature = findMatchingStateFeature(q, indiaStatesGeoJSON?.features);
            if (stateFeature) {
              const canonical = normalizeStateName(getStateName(stateFeature));
              setSelectedStateName(canonical);
              setSelectedProject(null);
              setActiveTab('state');
              setFlyTrigger(prev => prev + 1);
              return;
            }
            const lowerQ = q.toLowerCase();
            const matchedProj = combinedMarkers.find(p =>
              p.title.toLowerCase().includes(lowerQ) ||
              p.district.toLowerCase().includes(lowerQ) ||
              p.state.toLowerCase().includes(lowerQ) ||
              p.code.toLowerCase().includes(lowerQ)
            );
            if (matchedProj) {
              setSelectedStateName(normalizeStateName(matchedProj.state));
              setSelectedProject(matchedProj);
              setActiveTab('project');
              setFlyTrigger(prev => prev + 1);
            }
          }}
          className="relative flex-1 min-w-[240px]"
        >
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              const val = e.target.value;
              setSearchQuery(val);
              if (val.trim().length > 2) {
                const stateFeature = findMatchingStateFeature(val, indiaStatesGeoJSON?.features);
                if (stateFeature) {
                  setSelectedStateName(normalizeStateName(getStateName(stateFeature)));
                  setSelectedProject(null);
                  setActiveTab('state');
                }
              }
            }}
            placeholder="Search state, district, or project & press Enter (e.g. Punjab, UP)..."
            className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-10 pr-8 py-2 text-xs font-medium text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-royal-500/20 focus:border-royal-500 transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={handleResetMap}
              title="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </form>

        {/* Dropdowns */}
        <div className="flex flex-wrap items-center gap-2">
          {/* State Dropdown */}
          <select 
            value={selectedStateName || ''} 
            onChange={(e) => {
              const val = e.target.value;
              setSelectedStateName(val);
              setSelectedProject(null);
              setActiveTab('state');
              if (!val) {
                setResetTrigger(prev => prev + 1);
              }
            }}
            className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs font-medium text-gray-700 focus:outline-none cursor-pointer hover:bg-gray-100 transition-all"
          >
            <option value="">Select Region / State</option>
            {Object.keys(DEMO_STATE_RISK_MAP).sort().map(st => (
              <option key={st} value={st}>State: {st}</option>
            ))}
          </select>

          {/* Project Type */}
          <select 
            value={typeFilter} 
            onChange={(e) => setTypeFilter(e.target.value)}
            className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs font-medium text-gray-700 focus:outline-none cursor-pointer hover:bg-gray-100 transition-all"
          >
            <option value="ALL">Project Type: All Types</option>
            <option value="Highway">Roads & Highways</option>
            <option value="Water">Water & Irrigation</option>
            <option value="Health">Healthcare</option>
            <option value="Energy">Renewable Energy</option>
            <option value="Civic">Schools & Civic</option>
          </select>

          {/* Risk Level */}
          <select 
            value={riskFilter} 
            onChange={(e) => setRiskFilter(e.target.value)}
            className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs font-medium text-gray-700 focus:outline-none cursor-pointer hover:bg-gray-100 transition-all"
          >
            <option value="ALL">Risk Level: All Levels</option>
            <option value="HIGH">High Risk Only</option>
            <option value="MEDIUM">Medium Risk</option>
            <option value="LOW">Low Risk</option>
          </select>

          {/* Reset Button */}
          <button 
            onClick={handleResetMap}
            className="bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded-xl px-3.5 py-2 text-xs font-bold text-royal-600 flex items-center gap-1.5 transition-all shadow-sm active:scale-95"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      {/* 2. MAIN RESPONSIVE GRID (Desktop 65% Map + 35% Panel) */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        
        {/* LEFT SIDE: CLEAN LIGHT GIS MAP CONTAINER (7 cols) */}
        <div className={`lg:col-span-7 xl:col-span-7 relative h-[540px] rounded-2xl overflow-hidden border border-blue-100 shadow-sm transition-colors duration-300 ${isSatellite ? 'bg-slate-900' : 'bg-[#f0f9ff]'}`}>
          
          {/* Leaflet Map */}
          <MapContainer
            center={[22.5, 82]}
            zoom={4.5}
            zoomSnap={0.25}
            minZoom={4}
            maxBounds={[[4.0, 64.0], [39.5, 100.0]]}
            maxBoundsViscosity={0.85}
            zoomControl={false}
            scrollWheelZoom={false}
            dragging={true}
            style={{ height: '100%', width: '100%', backgroundColor: isSatellite ? '#0f172a' : '#f0f9ff' }}
          >
            <MapController selectedFeature={selectedFeature} resetTrigger={resetTrigger} flyTrigger={flyTrigger} />

            {/* Satellite Imagery Base Layer */}
            {isSatellite && (
              <TileLayer
                attribution='&copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics'
                url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
                maxNativeZoom={17}
                maxZoom={18}
              />
            )}

            {/* GeoJSON State Boundary Layer */}
            {indiaStatesGeoJSON && (
              <GeoJSON 
                data={indiaStatesGeoJSON} 
                style={getPolygonStyle}
                onEachFeature={onEachStateFeature}
              />
            )}

            {/* Project Pins / Markers Layer */}
            {filteredMarkers.map((proj) => {
              const isInSelectedRegion = Boolean(activeRegionName) && normalizeStateName(proj.state) === activeRegionName;
              const baseRadius = proj.state === 'Delhi' ? 4 : proj.risk === 'HIGH' ? 5.5 : 4.5;
              return (
                <CircleMarker
                  key={proj.id}
                  center={[proj.lat, proj.lng]}
                  radius={baseRadius + (isInSelectedRegion ? 1.5 : 0)}
                  pathOptions={{
                    fillColor: proj.risk === 'HIGH' ? '#dc2626' : proj.risk === 'MEDIUM' ? '#d97706' : '#16a34a',
                    color: isInSelectedRegion ? '#1e3a8a' : '#ffffff',
                    weight: isInSelectedRegion ? 2 : 1.5,
                    opacity: 1,
                    fillOpacity: 0.95
                  }}
                  eventHandlers={{
                    click: () => {
                      setSelectedProject(proj);
                      setSelectedStateName(normalizeStateName(proj.state));
                      setActiveTab('project');
                    }
                  }}
                >
                  <Popup>
                    <div style={{ fontFamily: 'Inter, sans-serif', padding: '2px' }}>
                      <strong style={{ fontSize: '12px', color: '#0f172a', display: 'block', marginBottom: '2px' }}>{proj.title}</strong>
                      <span style={{ fontSize: '11px', color: '#475569' }}>{proj.district}, {proj.state}</span>
                      <div style={{ marginTop: '4px', fontSize: '11px', fontWeight: 700, color: proj.risk === 'HIGH' ? '#dc2626' : proj.risk === 'MEDIUM' ? '#d97706' : '#16a34a' }}>
                        Risk Score: {proj.score}/100 ({proj.risk} RISK)
                      </div>
                    </div>
                  </Popup>
                </CircleMarker>
              );
            })}
          </MapContainer>

          {/* Custom Leaflet Tooltip & Popup Overrides */}
          <style>{`
            .hero-interactive-map .leaflet-container {
              background: #f0f9ff !important;
            }
            .hero-interactive-map .leaflet-popup-content-wrapper {
              background: #ffffff !important;
              color: #0f172a !important;
              border: 1px solid #e2e8f0 !important;
              border-radius: 12px !important;
              box-shadow: 0 10px 25px rgba(15, 23, 42, 0.14) !important;
            }
            .hero-interactive-map .leaflet-popup-tip {
              background: #ffffff !important;
            }
            .hero-interactive-map .leaflet-popup-close-button {
              color: #64748b !important;
            }
            .hero-interactive-map .leaflet-popup-close-button:hover {
              color: #0f172a !important;
            }
            .custom-state-leaflet-tooltip {
              background: rgba(255, 255, 255, 0.95) !important;
              border: 1px solid rgba(0, 0, 0, 0.12) !important;
              border-radius: 8px !important;
              box-shadow: 0 4px 12px rgba(0,0,0,0.1) !important;
              padding: 6px 10px !important;
            }
            .custom-state-leaflet-tooltip::before {
              display: none !important;
            }
          `}</style>

          {/* Map Floating Controls (Top Left) */}
          <div className="absolute top-4 left-4 z-[1000] flex flex-col gap-1.5 bg-white/95 backdrop-blur-md p-1.5 rounded-xl border border-gray-200 shadow-md">
            <button 
              onClick={handleResetMap}
              className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-700 transition-all flex items-center justify-center" 
              title="Reset Center"
            >
              <Locate className="w-4 h-4 text-royal-600" />
            </button>
            <button 
              onClick={() => setIsSatellite(prev => !prev)}
              className={`p-1.5 rounded-lg transition-all flex items-center justify-center ${
                isSatellite ? 'bg-royal-600 text-white shadow-sm' : 'hover:bg-gray-100 text-gray-700'
              }`}
              title={isSatellite ? "Switch to Vector GIS Mode" : "Switch to High-Res Satellite View"}
            >
              <Satellite className="w-4 h-4" />
            </button>
          </div>

          {/* Bottom Left Legend (Matching Specification 13) */}
          <div className="absolute bottom-4 left-4 bg-white/95 backdrop-blur-md px-3.5 py-2.5 rounded-xl border border-gray-200 shadow-md z-[1000] space-y-1.5">
            <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Map Legend</div>
            <div className="flex items-center gap-4 text-xs font-semibold text-gray-700">
              <span className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-emerald-500 shadow-sm" /> Low Risk</span>
              <span className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-amber-500 shadow-sm" /> Medium Risk</span>
              <span className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-red-500 shadow-sm" /> High Risk</span>
            </div>
            <div className="text-[10px] text-gray-500 italic">
              State Color = Overall State Risk | Circle Marker = Project Risk
            </div>
          </div>
        </div>

        {/* RIGHT SIDE: SELECTED PANEL (5 cols - Specification 7 & 14) */}
        <div className="lg:col-span-5 xl:col-span-5 bg-white rounded-2xl border border-gray-200 p-5 shadow-sm flex flex-col justify-between h-[540px] overflow-y-auto">
          {!activeRegionName && !selectedProject ? (
            <div className="flex flex-col h-full">
              <div className="flex items-center mb-4 pb-3 border-b border-gray-100">
                <span className="text-xs font-bold uppercase tracking-wider text-royal-600 flex items-center gap-1.5">
                  <Locate className="w-3.5 h-3.5" /> Region & Project Inspector
                </span>
              </div>

              <div className="flex-1 flex items-center justify-center">
                <div className="bg-slate-50 border border-dashed border-slate-300 rounded-2xl p-6 text-center w-full">
                  <div className="w-12 h-12 rounded-2xl bg-royal-50 text-royal-600 flex items-center justify-center mx-auto mb-3 border border-royal-100">
                    <MapPin className="w-6 h-6" />
                  </div>
                  <h4 className="text-sm font-extrabold text-gray-900 mb-1.5">
                    Select a Region or State on the Map
                  </h4>
                  <p className="text-xs text-gray-600 leading-relaxed max-w-sm mx-auto">
                    Click any state boundary on the map, pick a region from the dropdown above, or click a project pin to inspect its regional photo along with Low, Medium, and High risk project details.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <>
              <div>
                {/* Minimalist Panel Selector Bar */}
                <div className="flex items-center justify-between gap-2 mb-3 pb-2.5 border-b border-slate-100">
                  <div className="inline-flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
                    <button 
                      onClick={() => setActiveTab('state')}
                      className={`px-3 py-1 rounded-md text-xs font-semibold transition-all ${
                        activeTab === 'state' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      {activeRegionName}
                    </button>
                    <button 
                      onClick={() => setActiveTab('project')}
                      className={`px-3 py-1 rounded-md text-xs font-semibold transition-all ${
                        activeTab === 'project' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      Project Detail
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={handleResetMap}
                    title="Clear Selection"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* TAB 1: SELECTED REGION PANEL (MINIMALIST & EXECUTIVE) */}
                {activeTab === 'state' && activeRegionName && selectedStateFullData && (
                  <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
                    {/* Clean Region Header with Thumbnail */}
                    <div className="flex items-center gap-3.5 mb-3 p-3 rounded-xl border border-slate-200 bg-slate-50/70">
                      <img
                        src={selectedStateFullData.image || '/images/projects/highway_corridor.jpg'}
                        alt={`${activeRegionName} Infrastructure`}
                        className="w-16 h-16 rounded-lg object-cover border border-slate-200 flex-shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-base font-bold text-slate-900 truncate tracking-tight">{activeRegionName}</h3>
                          <span className={`inline-flex items-center gap-1.5 text-[10.5px] font-semibold px-2.5 py-0.5 rounded-full border flex-shrink-0 ${
                            selectedStateFullData.risk === 'HIGH' ? 'bg-red-50 text-red-700 border-red-200' :
                            selectedStateFullData.risk === 'MEDIUM' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                            'bg-emerald-50 text-emerald-700 border-emerald-200'
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${
                              selectedStateFullData.risk === 'HIGH' ? 'bg-red-500' :
                              selectedStateFullData.risk === 'MEDIUM' ? 'bg-amber-500' : 'bg-emerald-500'
                            }`} />
                            {selectedStateFullData.risk}
                          </span>
                        </div>
                        <div className="text-xs text-slate-600 font-medium mt-1 tabular-nums">
                          {selectedStateFullData.totalProjects} Projects &middot; Score {selectedStateFullData.avgScore}/100 &middot; <span className="text-red-600">{selectedStateFullData.delayed} Delayed</span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                          Budget <span className="font-semibold text-slate-700">{selectedStateFullData.budget}</span> &middot; Spent <span className="font-semibold text-slate-700">{selectedStateFullData.spent}</span>
                        </div>
                      </div>
                    </div>

                    {/* Regional Project List */}
                    <div className="mb-2">
                      <div className="space-y-2">
                        {filteredRegionProjects.length === 0 ? (
                          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-center text-xs text-slate-500">
                            No projects match the current filter in {activeRegionName}.
                          </div>
                        ) : (
                          filteredRegionProjects.map((proj) => (
                            <div
                              key={proj.id}
                              onClick={() => {
                                setSelectedProject(proj);
                                setActiveTab('project');
                              }}
                              className="p-2.5 rounded-xl bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50/70 cursor-pointer transition-all"
                            >
                              <div className="flex items-start gap-2.5">
                                <img
                                  src={proj.image || getProjectImage(proj.title, proj.type)}
                                  alt={proj.title}
                                  className="w-11 h-11 rounded-lg object-cover border border-slate-200 flex-shrink-0"
                                />
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center justify-between gap-2">
                                    <h4 className="text-[13px] font-semibold text-slate-900 truncate">{proj.title}</h4>
                                    <span className={`inline-flex items-center gap-1.5 text-[10px] font-semibold px-2 py-0.5 rounded-md border flex-shrink-0 tabular-nums ${
                                      proj.risk === 'HIGH' ? 'bg-red-50/80 text-red-700 border-red-200/80' :
                                      proj.risk === 'MEDIUM' ? 'bg-amber-50/80 text-amber-700 border-amber-200/80' :
                                      'bg-emerald-50/80 text-emerald-700 border-emerald-200/80'
                                    }`}>
                                      <span className={`w-1.5 h-1.5 rounded-full ${
                                        proj.risk === 'HIGH' ? 'bg-red-500' :
                                        proj.risk === 'MEDIUM' ? 'bg-amber-500' : 'bg-emerald-500'
                                      }`} />
                                      {proj.risk === 'MEDIUM' ? 'MED' : proj.risk} &middot; {proj.score}
                                    </span>
                                  </div>
                                  <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                                    {proj.district} &middot; {proj.code} &middot; {proj.type}
                                  </div>
                                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-600 mt-1.5 pt-1.5 border-t border-slate-100 tabular-nums">
                                    <span className="truncate">Budget {proj.budget} &middot; Spent {proj.spent}</span>
                                    <span className="flex-shrink-0">
                                      {proj.progress}% &middot;{' '}
                                      <span className={proj.delay === '0 days' ? 'text-emerald-600 font-medium' : 'text-red-600 font-medium'}>
                                        {proj.delay === '0 days' ? 'On time' : proj.delay}
                                      </span>
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* TAB 2: SELECTED PROJECT PANEL */}
                {activeTab === 'project' && (
                  selectedProject ? (
                    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
                      <button
                        type="button"
                        onClick={() => setActiveTab('state')}
                        className="text-xs font-medium text-slate-500 hover:text-slate-900 mb-2.5 inline-flex items-center gap-1 transition-colors"
                      >
                        &larr; Back to {activeRegionName}
                      </button>

                      {/* Project Header */}
                      <div className="flex items-center gap-3 mb-3 p-3 bg-slate-50/70 rounded-xl border border-slate-200">
                        <img
                          src={selectedProject.image || getProjectImage(selectedProject.title, selectedProject.type)}
                          alt={selectedProject.title}
                          className="w-14 h-14 rounded-lg object-cover border border-slate-200 flex-shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <h4 className="text-sm font-bold text-slate-900 leading-snug truncate">{selectedProject.title}</h4>
                          <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5 truncate">
                            <MapPin className="w-3 h-3 text-slate-400 flex-shrink-0" />
                            {selectedProject.state} &middot; {selectedProject.district}
                          </p>
                          <div className="flex items-center gap-1.5 mt-1">
                            <span className="text-[10.5px] font-medium text-slate-600 bg-white px-2 py-0.5 rounded border border-slate-200">
                              {selectedProject.code}
                            </span>
                            {selectedProject.type && (
                              <span className="text-[10.5px] font-medium text-slate-600 bg-white px-2 py-0.5 rounded border border-slate-200">
                                {selectedProject.type}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Risk Score Banner */}
                      <div className={`border rounded-xl p-3 mb-3 flex items-center justify-between ${
                        selectedProject.risk === 'HIGH' ? 'bg-red-50/60 border-red-200/80' :
                        selectedProject.risk === 'MEDIUM' ? 'bg-amber-50/60 border-amber-200/80' :
                        'bg-emerald-50/60 border-emerald-200/80'
                      }`}>
                        <div className="flex items-center gap-2.5">
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                            selectedProject.risk === 'HIGH' ? 'bg-red-100 text-red-600' :
                            selectedProject.risk === 'MEDIUM' ? 'bg-amber-100 text-amber-600' :
                            'bg-emerald-100 text-emerald-600'
                          }`}>
                            {selectedProject.risk === 'LOW' ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold block">Risk Score</span>
                            <div className="flex items-baseline gap-1 tabular-nums">
                              <span className={`text-lg font-bold ${
                                selectedProject.risk === 'HIGH' ? 'text-red-600' :
                                selectedProject.risk === 'MEDIUM' ? 'text-amber-600' :
                                'text-emerald-600'
                              }`}>{selectedProject.score}</span>
                              <span className="text-xs text-slate-400 font-medium">/100</span>
                            </div>
                          </div>
                        </div>

                        <span className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full border ${
                          selectedProject.risk === 'HIGH' ? 'bg-white text-red-700 border-red-200' :
                          selectedProject.risk === 'MEDIUM' ? 'bg-white text-amber-700 border-amber-200' :
                          'bg-white text-emerald-700 border-emerald-200'
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${
                            selectedProject.risk === 'HIGH' ? 'bg-red-500' :
                            selectedProject.risk === 'MEDIUM' ? 'bg-amber-500' : 'bg-emerald-500'
                          }`} />
                          {selectedProject.risk} RISK
                        </span>
                      </div>

                      {/* Metrics Grid */}
                      <div className="grid grid-cols-2 gap-2 mb-3">
                        <div className="bg-slate-50/70 p-2.5 rounded-xl border border-slate-200/80">
                          <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block">Budget</span>
                          <span className="text-xs font-bold text-slate-900 tabular-nums">{selectedProject.budget}</span>
                        </div>
                        <div className="bg-slate-50/70 p-2.5 rounded-xl border border-slate-200/80">
                          <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block">Spent</span>
                          <span className="text-xs font-bold text-slate-900 tabular-nums">{selectedProject.spent}</span>
                        </div>
                        <div className="bg-slate-50/70 p-2.5 rounded-xl border border-slate-200/80">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">Progress</span>
                            <span className="text-xs font-bold text-slate-800 tabular-nums">{selectedProject.progress}%</span>
                          </div>
                          <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                            <div className="bg-emerald-500 h-full rounded-full transition-all" style={{ width: `${selectedProject.progress}%` }} />
                          </div>
                        </div>
                        <div className="bg-slate-50/70 p-2.5 rounded-xl border border-slate-200/80">
                          <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block">Delay</span>
                          <span className={`text-xs font-semibold flex items-center gap-1 tabular-nums ${selectedProject.delay === '0 days' ? 'text-emerald-600' : 'text-red-600'}`}>
                            <Clock className="w-3 h-3" /> {selectedProject.delay === '0 days' ? 'On schedule' : selectedProject.delay}
                          </span>
                        </div>
                      </div>

                      {/* Key Anomalies */}
                      <div className="mb-2">
                        <h5 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                          {selectedProject.risk === 'LOW' ? 'Audit Observations' : 'Key Findings'}
                        </h5>
                        <ol className="space-y-1.5 text-[11.5px] text-slate-700">
                          {selectedProject.anomalies.map((anom, idx) => (
                            <li
                              key={idx}
                              className="flex items-start gap-2 p-2 rounded-lg bg-slate-50 border border-slate-200/80"
                            >
                              <span className={`font-semibold flex-shrink-0 tabular-nums ${
                                selectedProject.risk === 'HIGH' ? 'text-red-600' :
                                selectedProject.risk === 'MEDIUM' ? 'text-amber-600' :
                                'text-emerald-600'
                              }`}>{idx + 1}.</span>
                              <span>{anom}</span>
                            </li>
                          ))}
                        </ol>
                      </div>
                    </motion.div>
                  ) : (
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 text-center">
                      <p className="text-xs text-slate-600 mb-3">
                        Select any Low, Medium, or High risk project from {activeRegionName} or click a pin on the map.
                      </p>
                      <button
                        type="button"
                        onClick={() => setActiveTab('state')}
                        className="px-3.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold"
                      >
                        View {activeRegionName} Projects
                      </button>
                    </div>
                  )
                )}
              </div>

              {/* Minimalist Action Button */}
              <button
                onClick={() => handleViewFullDetails(
                  (activeTab === 'project' && selectedProject)
                    ? selectedProject
                    : (selectedProject || filteredRegionProjects[0] || regionProjects[0])
                )}
                disabled={isNavigating}
                className="w-full bg-slate-900 hover:bg-slate-800 active:scale-[0.99] text-white py-2.5 rounded-xl font-semibold text-xs flex items-center justify-center gap-2 transition-all mt-2 flex-shrink-0"
              >
                {isNavigating ? (
                  <div className="flex items-center gap-2">
                    <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Opening Workstation...</span>
                  </div>
                ) : (
                  <>
                    {activeTab === 'project' && selectedProject ? 'View Full Project Details' : `Inspect ${activeRegionName} Workstation`} <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
