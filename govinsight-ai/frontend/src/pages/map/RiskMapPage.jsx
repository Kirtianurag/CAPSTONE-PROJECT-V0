import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate, Link } from 'react-router-dom';
import { MapContainer, TileLayer, CircleMarker, Popup, GeoJSON, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, Filter, AlertTriangle, IndianRupee, Layers, Globe, Search, ArrowRight, ExternalLink, Satellite, X, RotateCcw } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout.jsx';
import HeroInteractiveMap, { findMatchingStateFeature, getStateName } from '../../components/landing/HeroInteractiveMap.jsx';
import ResponsibleAIBanner from '../../components/common/ResponsibleAIBanner.jsx';
import indiaStatesGeoJSON from '../../assets/maps/india-states.json';
import api from '../../services/api.js';
import { DEFAULT_RISK_MAP_PROJECTS as defaultProjects } from '../../utils/mapProjectResolver.js';

const markerColor = (level) => level === 'HIGH' ? '#EF4444' : level === 'MEDIUM' ? '#F59E0B' : '#10B981';

function MapBoundsController({ flyRequest }) {
  const map = useMap();
  useEffect(() => {
    try {
      const INDIA_BOUNDS = [[6.5, 68.0], [37.5, 97.5]];
      map.fitBounds(INDIA_BOUNDS, { padding: [15, 15], maxZoom: 6, animate: false });
    } catch (e) {
      console.error(e);
    }
  }, [map]);

  useEffect(() => {
    if (!flyRequest || !flyRequest.nonce || !flyRequest.target) return;
    const { target } = flyRequest;
    try {
      if (target.type === 'state' && target.feature?.geometry) {
        const bounds = L.geoJSON(target.feature).getBounds();
        if (bounds.isValid()) {
          map.flyToBounds(bounds, { padding: [36, 36], maxZoom: 7, duration: 1.25 });
        }
      } else if (target.type === 'projects' && target.projects?.length === 1) {
        const p = target.projects[0];
        map.flyTo([p.lat, p.lng], 7, { duration: 1.25 });
      } else if (target.type === 'projects' && target.projects?.length > 1) {
        const bounds = L.latLngBounds(target.projects.map(p => [p.lat, p.lng]));
        if (bounds.isValid()) {
          map.flyToBounds(bounds, { padding: [45, 45], maxZoom: 7, duration: 1.25 });
        }
      } else if (target.type === 'india') {
        map.flyToBounds([[6.5, 68.0], [37.5, 97.5]], { padding: [15, 15], maxZoom: 6, duration: 1.0 });
      }
    } catch (e) {
      console.error('Map fly navigation error:', e);
    }
  }, [flyRequest, map]);

  return null;
}

export default function RiskMapPage() {
  const navigate = useNavigate();
  const [projectList, setProjectList] = useState(defaultProjects);
  const [filter, setFilter] = useState('');
  const [search, setSearch] = useState('');
  const [focusedStateName, setFocusedStateName] = useState('');
  const [flyRequest, setFlyRequest] = useState({ target: null, nonce: 0 });
  const [viewMode, setViewMode] = useState('state'); // 'state', 'pins', or 'satellite'
  const [mapStyle, setMapStyle] = useState('satellite'); // 'satellite', 'dark', 'street'

  useEffect(() => {
    loadProjects();
  }, []);

  const getGeoJSONStyle = (feature) => {
    const name = feature?.properties?.ST_NM || getStateName(feature);
    const isFocused = Boolean(focusedStateName) && name === focusedStateName;
    if (isFocused) {
      return {
        fillColor: mapStyle === 'satellite' ? '#60a5fa' : '#3b82f6',
        weight: 2.5,
        opacity: 1,
        color: mapStyle === 'satellite' ? '#ffffff' : '#1d4ed8',
        fillOpacity: mapStyle === 'satellite' ? 0.24 : 0.28
      };
    }
    return {
      fillColor: mapStyle === 'satellite' ? '#38bdf8' : mapStyle === 'dark' ? '#1e293b' : '#dbeafe',
      weight: 1.2,
      opacity: 0.85,
      color: mapStyle === 'satellite' ? '#38bdf8' : mapStyle === 'dark' ? '#475569' : '#3b82f6',
      fillOpacity: mapStyle === 'satellite' ? 0.08 : mapStyle === 'dark' ? 0.12 : 0.2
    };
  };

  const onEachState = (feature, layer) => {
    const name = feature?.properties?.ST_NM || getStateName(feature);
    layer.bindTooltip(`
      <div style="font-family: Inter, sans-serif; font-size: 11px; font-weight: 700; color: #0f172a; padding: 2px 4px;">
        ${name}
      </div>
    `, { sticky: true });
    layer.on({
      click: () => {
        setFocusedStateName(name);
        setFlyRequest({ target: { type: 'state', feature }, nonce: Date.now() });
      }
    });
  };

  const loadProjects = async () => {
    try {
      const res = await api.get('/projects?limit=100');
      if (res.data?.data && res.data.data.length > 0) {
        const mapped = res.data.data.map(p => ({
          id: p._id,
          name: p.name,
          state: p.state,
          district: p.district,
          lat: p.latitude || 20.5937,
          lng: p.longitude || 78.9629,
          budget: Math.round((p.approvedBudget || 0) / 10000000),
          spent: Math.round((p.amountSpent || 0) / 10000000),
          progress: p.physicalProgress || 0,
          risk: p.riskScore || 0,
          level: p.riskLevel || 'LOW'
        }));
        setProjectList(mapped);
      }
    } catch {
      setProjectList(defaultProjects);
    }
  };

  const filtered = projectList.filter(p => {
    const matchLevel = !filter || p.level === filter;
    const matchSearch = !search ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.state.toLowerCase().includes(search.toLowerCase()) ||
      p.district.toLowerCase().includes(search.toLowerCase());
    return matchLevel && matchSearch;
  });

  const handleSearchNavigate = (e) => {
    if (e) e.preventDefault();
    const q = search.trim();
    if (!q) {
      setFocusedStateName('');
      setFlyRequest({ target: { type: 'india' }, nonce: Date.now() });
      return;
    }

    const matchedFeature = findMatchingStateFeature(q, indiaStatesGeoJSON?.features);
    if (matchedFeature) {
      setFocusedStateName(getStateName(matchedFeature));
      setFlyRequest({ target: { type: 'state', feature: matchedFeature }, nonce: Date.now() });
      return;
    }

    if (filtered.length > 0) {
      setFocusedStateName('');
      setFlyRequest({ target: { type: 'projects', projects: filtered }, nonce: Date.now() });
    }
  };

  const handleClearSearch = () => {
    setSearch('');
    setFocusedStateName('');
    setFlyRequest({ target: { type: 'india' }, nonce: Date.now() });
  };

  return (
    <DashboardLayout light={true}>
      <div className="space-y-6 max-w-7xl mx-auto">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-2 border-b border-slate-200/80">
          <div className="min-w-0">
            <h1 className="text-2xl lg:text-3xl font-display font-extrabold text-slate-900 tracking-tight">Geospatial MPLADS Risk Map</h1>
            <p className="text-sm text-slate-600 font-medium mt-1">
              Interactive multi-layer visualization: State administrative boundaries and ground geo-pinned project risk clusters.
            </p>
          </div>

          <div className="flex items-center shrink-0">
            {/* View Mode Switch */}
            <div className="bg-white p-1.5 rounded-2xl border border-slate-200/90 shadow-2xs inline-flex items-center gap-1 flex-nowrap shrink-0 overflow-x-auto max-w-full">
              <button 
                onClick={() => setViewMode('state')}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-all cursor-pointer ${
                  viewMode === 'state' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <Globe className="w-3.5 h-3.5 shrink-0" /> State Boundaries
              </button>
              <button 
                onClick={() => { setViewMode('pins'); setMapStyle('dark'); }}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-all cursor-pointer ${
                  viewMode === 'pins' && mapStyle !== 'satellite' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <MapPin className="w-3.5 h-3.5 shrink-0" /> Project Coordinates
              </button>
              <button 
                onClick={() => { setViewMode('satellite'); setMapStyle('satellite'); }}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-all cursor-pointer ${
                  viewMode === 'satellite' || (viewMode === 'pins' && mapStyle === 'satellite') ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <Satellite className="w-3.5 h-3.5 shrink-0" /> Satellite View
              </button>
            </div>
          </div>
        </div>

        {/* Responsible AI Banner */}
        <ResponsibleAIBanner compact={true} />

        {/* Legend */}
        <div className="flex items-center gap-6 bg-white p-3.5 rounded-xl border border-slate-200/90 shadow-2xs flex-wrap">
          {[{ label: 'Low Risk', color: '#10B981' }, { label: 'Medium Risk', color: '#F59E0B' }, { label: 'High Risk', color: '#EF4444' }].map(l => (
            <div key={l.label} className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full" style={{ background: l.color }} />
              <span className="text-xs text-slate-700 font-semibold">{l.label}</span>
            </div>
          ))}
          <span className="text-xs text-slate-500 sm:ml-auto font-medium">
            {viewMode === 'state' ? 'Administrative State GeoJSON Loaded' : `${filtered.length} Active Geo-Coordinates Pinpointed (${mapStyle === 'satellite' ? 'Esri World Satellite Imagery' : mapStyle === 'street' ? 'OpenStreetMap' : 'Dark GIS Canvas'})`}
          </span>
        </div>

        {/* Dedicated Search & Risk Filter Bar for Pin/Satellite Views */}
        {viewMode !== 'state' && (
          <div className="bg-white p-3.5 rounded-2xl border border-slate-200/90 shadow-xs flex flex-wrap items-center gap-3">
            <form onSubmit={handleSearchNavigate} className="relative flex-1 min-w-[240px] flex items-center">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
              <input
                type="text"
                placeholder="Search state or project & press Enter..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 transition-all"
              />
              {search && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  title="Clear search"
                  className="absolute right-2.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </form>
            <select
              value={filter}
              onChange={e => setFilter(e.target.value)}
              className="px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:bg-white focus:outline-none focus:border-blue-500 shadow-2xs cursor-pointer"
            >
              <option value="" className="bg-white text-slate-900">All Risk Levels</option>
              <option value="LOW" className="bg-white text-slate-900">Low Risk</option>
              <option value="MEDIUM" className="bg-white text-slate-900">Medium Risk</option>
              <option value="HIGH" className="bg-white text-slate-900">High Risk</option>
            </select>
            <button
              type="button"
              onClick={() => { setFilter(''); handleClearSearch(); }}
              className="bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-bold text-blue-600 flex items-center gap-1.5 transition-all shadow-2xs cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </button>
          </div>
        )}

        {/* Map View */}
        <div className="relative z-0">
          {viewMode === 'state' ? (
            <HeroInteractiveMap initialSatellite={mapStyle === 'satellite'} />
          ) : (
            <div className="glass-card p-2 lg:p-4 rounded-2xl overflow-hidden relative" style={{ height: '620px' }}>
              {/* Floating Basemap Style Switcher (Top Right) */}
              <div className="absolute top-5 right-5 z-[1000] flex items-center gap-1.5 bg-slate-900/90 backdrop-blur-md p-1.5 rounded-xl border border-white/10 shadow-xl">
                <button
                  type="button"
                  onClick={() => setMapStyle('satellite')}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                    mapStyle === 'satellite' ? 'bg-emerald-600 text-white shadow-md' : 'text-gray-300 hover:text-white hover:bg-white/10'
                  }`}
                  title="Switch to High-Resolution Satellite View"
                >
                  <Satellite className="w-3.5 h-3.5" /> Satellite
                </button>
                <button
                  type="button"
                  onClick={() => setMapStyle('dark')}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                    mapStyle === 'dark' ? 'bg-royal-600 text-white shadow-md' : 'text-gray-300 hover:text-white hover:bg-white/10'
                  }`}
                  title="Switch to Dark GIS Vector Basemap"
                >
                  <Layers className="w-3.5 h-3.5" /> Dark GIS
                </button>
                <button
                  type="button"
                  onClick={() => setMapStyle('street')}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                    mapStyle === 'street' ? 'bg-royal-600 text-white shadow-md' : 'text-gray-300 hover:text-white hover:bg-white/10'
                  }`}
                  title="Switch to Street / Road Map"
                >
                  <Globe className="w-3.5 h-3.5" /> Street
                </button>
              </div>

              <MapContainer 
                center={[22.5, 78.9]} 
                zoom={4.5}
                zoomSnap={0.25}
                minZoom={4}
                maxZoom={18}
                style={{ height: '100%', width: '100%', borderRadius: '12px' }} 
                scrollWheelZoom={true} 
                zoomControl={true}
              >
                <MapBoundsController flyRequest={flyRequest} />

                {/* Tile Layers based on mapStyle */}
                {mapStyle === 'satellite' ? (
                  <TileLayer
                    key="esri-world-imagery"
                    attribution='&copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics'
                    url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
                    maxNativeZoom={17}
                    maxZoom={18}
                  />
                ) : mapStyle === 'street' ? (
                  <TileLayer
                    key="esri-street-basemap"
                    attribution='&copy; Esri &mdash; World Street Map'
                    url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}"
                    maxNativeZoom={17}
                    maxZoom={18}
                  />
                ) : (
                  <TileLayer
                    key="arcgis-dark-gray"
                    attribution='&copy; Esri &mdash; Dark Gray Canvas'
                    url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}"
                    maxNativeZoom={16}
                    maxZoom={18}
                  />
                )}

                {/* Official Survey of India Sovereign Administrative GeoJSON Layer */}
                {indiaStatesGeoJSON && (
                  <GeoJSON
                    key={`india-geojson-${mapStyle}`}
                    data={indiaStatesGeoJSON}
                    style={getGeoJSONStyle}
                    onEachFeature={onEachState}
                  />
                )}

                {filtered.map(p => (
                  <CircleMarker
                    key={p.id}
                    center={[p.lat, p.lng]}
                    radius={p.state === 'Delhi' ? 4 : Math.max(4.5, Math.min(7, p.risk / 14))}
                    pathOptions={{
                      fillColor: markerColor(p.level),
                      color: mapStyle === 'satellite' ? '#ffffff' : markerColor(p.level),
                      weight: 1.5,
                      opacity: 0.95,
                      fillOpacity: mapStyle === 'satellite' ? 0.85 : 0.65
                    }}
                  >
                      <Popup>
                        <div style={{ minWidth: '240px', fontFamily: 'Inter', color: '#E2E8F0', padding: '4px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                            <span style={{ fontSize: '10px', fontWeight: 700, padding: '2px 6px', borderRadius: '4px', background: p.level === 'HIGH' ? '#EF4444' : p.level === 'MEDIUM' ? '#F59E0B' : '#10B981', color: '#fff' }}>
                              {p.level} RISK
                            </span>
                            <span style={{ fontSize: '11px', fontWeight: 700, color: '#fff' }}>{p.risk}/100</span>
                          </div>
                          <h3 style={{ fontSize: '14px', fontWeight: 700, color: '#fff', marginBottom: '2px' }}>{p.name}</h3>
                          <p style={{ fontSize: '11px', color: '#94A3B8', marginBottom: '8px' }}>{p.district}, {p.state}</p>

                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px', marginBottom: '10px' }}>
                            <div style={{ padding: '4px 6px', background: 'rgba(255,255,255,0.08)', borderRadius: '4px' }}>
                              <div style={{ fontSize: '9px', color: '#94A3B8' }}>Budget</div>
                              <div style={{ fontSize: '12px', fontWeight: 600, color: '#fff' }}>₹{p.budget} Cr</div>
                            </div>
                            <div style={{ padding: '4px 6px', background: 'rgba(255,255,255,0.08)', borderRadius: '4px' }}>
                              <div style={{ fontSize: '9px', color: '#94A3B8' }}>Spent</div>
                              <div style={{ fontSize: '12px', fontWeight: 600, color: '#F59E0B' }}>₹{p.spent} Cr</div>
                            </div>
                            <div style={{ padding: '4px 6px', background: 'rgba(255,255,255,0.08)', borderRadius: '4px' }}>
                              <div style={{ fontSize: '9px', color: '#94A3B8' }}>Progress</div>
                              <div style={{ fontSize: '12px', fontWeight: 600, color: '#fff' }}>{p.progress}%</div>
                            </div>
                            <div style={{ padding: '4px 6px', background: 'rgba(255,255,255,0.08)', borderRadius: '4px' }}>
                              <div style={{ fontSize: '9px', color: '#94A3B8' }}>Gap</div>
                              <div style={{ fontSize: '12px', fontWeight: 700, color: '#EF4444' }}>
                                +{Math.max(0, (p.spent/Math.max(p.budget,1))*100 - p.progress).toFixed(0)}%
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => navigate(`/projects/${encodeURIComponent(p.id)}`, { state: { mapProject: p } })}
                            style={{
                              display: 'block',
                              width: '100%',
                              textAlign: 'center',
                              background: '#1E3A5F',
                              color: '#fff',
                              padding: '6px 10px',
                              borderRadius: '6px',
                              fontSize: '11px',
                              fontWeight: 600,
                              border: 'none',
                              cursor: 'pointer'
                            }}
                          >
                            Inspect Full Dossier ➔
                          </button>
                        </div>
                      </Popup>
                    </CircleMarker>
                ))}
              </MapContainer>
            </div>
          )}
        </div>

        {/* Summary Tiers */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl p-4 text-center border border-red-200 shadow-xs">
            <p className="text-xl font-display font-extrabold text-red-600">
              {filtered.filter(p => p.level === 'HIGH').length} Projects
            </p>
            <p className="text-xs text-slate-500 font-semibold mt-1">High Risk Priority Targets</p>
          </div>
          <div className="bg-white rounded-2xl p-4 text-center border border-amber-200 shadow-xs">
            <p className="text-xl font-display font-extrabold text-amber-600">
              {filtered.filter(p => p.level === 'MEDIUM').length} Projects
            </p>
            <p className="text-xs text-slate-500 font-semibold mt-1">Moderate Variance Signals</p>
          </div>
          <div className="bg-white rounded-2xl p-4 text-center border border-emerald-200 shadow-xs">
            <p className="text-xl font-display font-extrabold text-emerald-600">
              {filtered.filter(p => p.level === 'LOW').length} Projects
            </p>
            <p className="text-xs text-slate-500 font-semibold mt-1">Normal Operational Baseline</p>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
