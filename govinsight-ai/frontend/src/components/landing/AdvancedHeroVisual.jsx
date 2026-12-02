import React, { useState, useEffect, useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { MapContainer, GeoJSON, CircleMarker, Popup, ZoomControl } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Brain, Activity, TrendingUp, AlertTriangle,
  Building2, Server, Search, ShieldAlert, ArrowRight
} from 'lucide-react';

/* ──────────────────────────────────────────────
   Leaflet + OpenStreetMap India Risk Map
   ────────────────────────────────────────────── */
const projects = [
  { pos: [19.75, 75.71], state: 'Maharashtra',    name: 'Highway Expansion Phase II', id: 'MH-1025', riskScore: 87, riskLevel: 'HIGH',   progress: '34%', color: '#ef4444', r: 9 },
  { pos: [26.85, 80.95], state: 'Uttar Pradesh',  name: 'Rural Water Supply',         id: 'UP-4011', riskScore: 65, riskLevel: 'MEDIUM', progress: '52%', color: '#f59e0b', r: 8 },
  { pos: [27.02, 74.22], state: 'Rajasthan',      name: 'Solar Grid Extension',       id: 'RJ-2099', riskScore: 92, riskLevel: 'HIGH',   progress: '12%', color: '#ef4444', r: 10 },
  { pos: [15.32, 75.71], state: 'Karnataka',      name: 'Tech Park Access Roads',     id: 'KA-8812', riskScore: 24, riskLevel: 'LOW',    progress: '88%', color: '#22c55e', r: 7 },
  { pos: [22.99, 87.86], state: 'West Bengal',    name: 'Coastal Defence Wall',       id: 'WB-3301', riskScore: 58, riskLevel: 'MEDIUM', progress: '45%', color: '#f59e0b', r: 8 },
  { pos: [22.97, 78.66], state: 'Madhya Pradesh', name: 'Community Health Centre',    id: 'MP-5510', riskScore: 87, riskLevel: 'HIGH',   progress: '60%', color: '#ef4444', r: 10 },
  { pos: [22.26, 71.19], state: 'Gujarat',        name: 'Port Logistics Hub',         id: 'GJ-9022', riskScore: 18, riskLevel: 'LOW',    progress: '94%', color: '#22c55e', r: 7 },
  { pos: [11.13, 78.66], state: 'Tamil Nadu',     name: 'Urban Metro Extension',      id: 'TN-7740', riskScore: 42, riskLevel: 'MEDIUM', progress: '71%', color: '#f59e0b', r: 7 },
  { pos: [28.70, 77.10], state: 'Delhi',          name: 'Smart City Phase III',       id: 'DL-1100', riskScore: 55, riskLevel: 'MEDIUM', progress: '48%', color: '#f59e0b', r: 7 },
  { pos: [31.10, 77.17], state: 'Himachal Pradesh',name: 'Tunnel Construction',       id: 'HP-6040', riskScore: 12, riskLevel: 'LOW',    progress: '91%', color: '#22c55e', r: 6 },
];

const riskBadgeClass = (level) =>
  level === 'HIGH'   ? 'bg-red-100 text-red-600'
: level === 'MEDIUM' ? 'bg-yellow-100 text-yellow-700'
:                      'bg-emerald-100 text-emerald-700';

function InteractiveIndiaMap() {
  const [geoData, setGeoData] = useState(null);

  useEffect(() => {
    fetch('/india-states-new.json')
      .then(r => r.json())
      .then(setGeoData)
      .catch(console.error);
  }, []);

  if (!geoData) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-blue-300 border-t-blue-600 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <>
      {/* Override Leaflet defaults */}
      <style>{`
        .adv-map .leaflet-container{background:transparent!important;font-family:inherit}
        .adv-map .leaflet-popup-content-wrapper{border-radius:.75rem;box-shadow:0 8px 24px -4px rgba(0,0,0,.12);padding:0}
        .adv-map .leaflet-popup-content{margin:0;min-width:210px}
        .adv-map .leaflet-popup-tip{display:none}
        .adv-map .leaflet-control-attribution{font-size:8px!important;opacity:.35;background:transparent!important}
        .adv-map .leaflet-control-zoom a{width:26px;height:26px;line-height:26px;font-size:13px;border-radius:8px;border:1px solid #e2e8f0!important;color:#64748b;background:#fff!important}
        .adv-map .leaflet-control-zoom{border:none!important;box-shadow:0 2px 8px rgba(0,0,0,.08)!important;border-radius:10px!important;overflow:hidden}
      `}</style>
      <div className="adv-map w-full h-full">
        <MapContainer
          center={[22.5, 80]}
          zoom={4.2}
          zoomSnap={0.1}
          zoomControl={false}
          style={{ width: '100%', height: '100%', background: 'transparent' }}
        >
          <ZoomControl position="bottomleft" />
          <GeoJSON
            data={geoData}
            style={{
              fillColor: '#dcfce7',
              weight: 0.8,
              color: '#86efac',
              fillOpacity: 0.65,
            }}
            onEachFeature={(feature, layer) => {
              layer.on({
                mouseover: (e) => e.target.setStyle({ fillOpacity: 0.9, weight: 1.2, color: '#4ade80' }),
                mouseout:  (e) => e.target.setStyle({ fillOpacity: 0.65, weight: 0.8, color: '#86efac' }),
              });
            }}
          />

          {projects.map((p, i) => (
            <CircleMarker
              key={i}
              center={p.pos}
              radius={p.r}
              pathOptions={{ fillColor: p.color, fillOpacity: 0.45, color: p.color, weight: 1.5 }}
              eventHandlers={{ mouseover: (e) => e.target.openPopup() }}
            >
              {/* inner white core */}
              <CircleMarker
                center={p.pos}
                radius={2.5}
                pathOptions={{ fillColor: '#fff', fillOpacity: 1, color: p.color, weight: 1 }}
              />
              <Popup>
                <div className="p-3">
                  <div className="flex items-center justify-between gap-3 mb-2 pb-2 border-b border-gray-100">
                    <h4 className="font-bold text-gray-900 text-[13px] m-0 leading-tight">{p.name}</h4>
                    <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap ${riskBadgeClass(p.riskLevel)}`}>
                      {p.riskLevel}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-y-1.5 gap-x-4 text-[11px] mb-3">
                    <span className="text-gray-400">Project ID</span>  <span className="font-semibold text-gray-800">{p.id}</span>
                    <span className="text-gray-400">State</span>       <span className="font-semibold text-gray-800">{p.state}</span>
                    <span className="text-gray-400">Risk Score</span>  <span className="font-bold text-gray-900">{p.riskScore} / 100</span>
                  </div>
                  <div>
                    <div className="flex justify-between text-[10px] text-gray-500 mb-1">
                      <span>Progress</span><span className="font-semibold">{p.progress}</span>
                    </div>
                    <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                      <div className="h-full rounded-full bg-blue-500" style={{ width: p.progress }} />
                    </div>
                  </div>
                </div>
              </Popup>
            </CircleMarker>
          ))}
        </MapContainer>
      </div>
    </>
  );
}

/* ──────────────────────────────────────────────
   Data-Flow Strip
   ────────────────────────────────────────────── */
function DataFlowStrip() {
  const steps = [
    { icon: Server,     label: 'Project Data' },
    { icon: Brain,      label: 'AI Analysis' },
    { icon: ShieldAlert,label: 'Risk Detection' },
    { icon: Search,     label: 'Investigation' },
  ];

  return (
    <div className="flex items-center justify-center gap-0.5 bg-white/80 backdrop-blur-sm px-4 py-2.5 rounded-xl shadow-sm border border-gray-100 w-max mx-auto mt-5">
      {steps.map((s, i) => (
        <React.Fragment key={i}>
          <div className="flex flex-col items-center gap-1 w-[72px]">
            <div className={`w-7 h-7 rounded-lg flex items-center justify-center
              ${i === 1 ? 'bg-purple-100 text-purple-600' : 'bg-slate-100 text-slate-500'}`}>
              <s.icon className="w-3.5 h-3.5" />
            </div>
            <span className="text-[8px] font-bold text-gray-500 uppercase tracking-wider text-center leading-tight">
              {s.label}
            </span>
          </div>
          {i < steps.length - 1 && (
            <div className="w-7 h-[2px] bg-gray-200 rounded-full overflow-hidden relative mx-0.5">
              <motion.div
                className="absolute top-0 left-0 w-3 h-full bg-blue-500 rounded-full"
                animate={{ x: [-12, 28] }}
                transition={{ repeat: Infinity, duration: 1.8, ease: 'linear', delay: i * 0.35 }}
              />
            </div>
          )}
        </React.Fragment>
      ))}
    </div>
  );
}

/* ──────────────────────────────────────────────
   Main Export
   ────────────────────────────────────────────── */
export default function AdvancedHeroVisual() {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });

  return (
    <div ref={ref} className="relative w-full flex flex-col items-center lg:items-end">

      {/* ── Subtle background depth ── */}
      <div className="absolute inset-0 -z-10 pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-blue-100/40 blur-[100px]" />
        <div className="absolute top-[20%] right-[10%] w-[200px] h-[200px] rounded-full bg-emerald-100/30 blur-[60px]" />
      </div>

      {/* ── Floating Card 1 — top-left outside dashboard ── */}
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={inView ? { opacity: 1, x: 0 } : {}}
        transition={{ delay: 0.6, duration: 0.6 }}
        className="hidden lg:block absolute top-[2%] left-[-6%] z-30"
      >
        <motion.div
          animate={{ y: [0, -8, 0] }}
          transition={{ repeat: Infinity, duration: 7, ease: 'easeInOut' }}
          className="bg-white/95 backdrop-blur-xl p-3.5 rounded-xl shadow-[0_8px_30px_rgba(0,0,0,0.08)] border border-gray-100/80 flex items-center gap-3"
        >
          <div className="w-9 h-9 bg-blue-50 rounded-lg flex items-center justify-center text-blue-600">
            <Activity className="w-4 h-4" />
          </div>
          <div>
            <p className="text-[9px] text-gray-400 font-bold uppercase tracking-widest">Projects Monitored</p>
            <div className="flex items-end gap-1.5">
              <span className="text-lg font-black text-gray-900 leading-none">12,450</span>
              <span className="text-[9px] text-emerald-500 font-semibold mb-0.5 flex items-center gap-0.5">
                <TrendingUp className="w-3 h-3" />+12%
              </span>
            </div>
          </div>
        </motion.div>
      </motion.div>

      {/* ── Floating Card 2 — right outside dashboard ── */}
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={inView ? { opacity: 1, x: 0 } : {}}
        transition={{ delay: 0.9, duration: 0.6 }}
        className="hidden lg:block absolute top-[22%] right-[-8%] z-30"
      >
        <motion.div
          animate={{ y: [0, -6, 0] }}
          transition={{ repeat: Infinity, duration: 8, ease: 'easeInOut', delay: 1.5 }}
          className="bg-white/95 backdrop-blur-xl p-3 rounded-xl shadow-[0_8px_30px_rgba(0,0,0,0.08)] border border-gray-100/80 w-[140px]"
        >
          <p className="text-[9px] text-gray-400 font-bold uppercase tracking-widest mb-1.5">Live Risk Score</p>
          <div className="flex items-baseline gap-1 mb-2">
            <span className="text-xl font-black text-yellow-500 leading-none">42</span>
            <span className="text-[10px] text-gray-400 font-semibold">/ 100</span>
          </div>
          <div className="w-full h-1 bg-gray-100 rounded-full overflow-hidden mb-1.5">
            <motion.div
              initial={{ width: 0 }}
              animate={inView ? { width: '42%' } : {}}
              transition={{ delay: 1.4, duration: 1.2, ease: 'easeOut' }}
              className="h-full bg-gradient-to-r from-emerald-400 to-yellow-400 rounded-full"
            />
          </div>
          <p className="text-[10px] text-gray-600 font-medium flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-yellow-400 inline-block" /> Moderate
          </p>
        </motion.div>
      </motion.div>

      {/* ══════════════════════════════════════════
           MAIN UNIFIED DASHBOARD
         ══════════════════════════════════════════ */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={inView ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.8, type: 'spring', stiffness: 60, damping: 18 }}
        className="relative z-10 w-full max-w-[640px]"
        style={{
          transform: 'perspective(1200px) rotateY(-3deg) rotateX(1deg)',
          transformStyle: 'preserve-3d',
        }}
      >
        {/* Outer glow */}
        <div className="absolute -inset-3 bg-gradient-to-br from-blue-200/20 via-transparent to-emerald-200/20 rounded-3xl blur-xl pointer-events-none" />

        <div className="relative bg-white rounded-2xl overflow-hidden border border-gray-200/70
          shadow-[0_4px_6px_rgba(0,0,0,0.03),0_12px_24px_rgba(0,0,0,0.06),0_24px_48px_rgba(11,27,54,0.08)]">

          {/* ── HEADER ── */}
          <div className="bg-gradient-to-r from-[#f8fafc] to-white px-5 py-3 border-b border-gray-100 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 bg-[#0b1b36] rounded-lg flex items-center justify-center shadow-sm">
                <Building2 className="w-3.5 h-3.5 text-white" />
              </div>
              <div>
                <h3 className="text-[13px] font-bold text-gray-900 leading-none">GovInsight AI</h3>
                <p className="text-[10px] text-gray-400 font-medium mt-0.5">Project Intelligence</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-100">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              <span className="text-[9px] font-bold text-emerald-700 uppercase tracking-wide">Live Monitoring</span>
            </div>
          </div>

          {/* ── KPI ROW ── */}
          <div className="grid grid-cols-3 border-b border-gray-100">
            {[
              { val: '2,840', label: 'Total Projects', accent: 'bg-blue-500' },
              { val: '₹42.6 Cr', label: 'Budget Tracked', accent: 'bg-emerald-500' },
              { val: '37', label: 'High Risk', accent: 'bg-red-500' },
            ].map((kpi, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 10 }}
                animate={inView ? { opacity: 1, y: 0 } : {}}
                transition={{ delay: 0.4 + i * 0.1, duration: 0.5 }}
                className={`px-4 py-3 ${i < 2 ? 'border-r border-gray-100' : ''}`}
              >
                <div className="flex items-center gap-2">
                  <div className={`w-1 h-8 ${kpi.accent} rounded-full`} />
                  <div>
                    <p className="text-lg font-black text-gray-900 leading-none">{kpi.val}</p>
                    <p className="text-[9px] text-gray-400 font-bold uppercase tracking-wider mt-1">{kpi.label}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          {/* ── MAP AREA (main focal point) ── */}
          <div className="relative w-full h-[380px] sm:h-[420px] bg-[#f0f7ff]">
            <InteractiveIndiaMap />
            
            {/* Map legend (bottom-left, out of the way of AI panel) */}
            <div className="absolute bottom-3 left-3 z-[1000] bg-white/90 backdrop-blur-sm rounded-lg px-3 py-2 shadow-sm border border-gray-100/80 pointer-events-none">
              <p className="text-[8px] text-gray-500 font-bold uppercase tracking-wider mb-1.5">Project Risk</p>
              <div className="space-y-1">
                {[
                  { color: 'bg-emerald-500', label: 'Low Risk' },
                  { color: 'bg-yellow-500', label: 'Medium Risk' },
                  { color: 'bg-red-500', label: 'High Risk' },
                ].map((l, i) => (
                  <div key={i} className="flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${l.color}`} />
                    <span className="text-[9px] text-gray-600 font-medium">{l.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ══════════════════════════════════════════
             AI RISK ENGINE — floating bottom-right
           ══════════════════════════════════════════ */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ delay: 0.7, duration: 0.7 }}
          className="absolute -bottom-28 right-2 w-[320px] sm:w-[360px] z-20"
          style={{ transform: 'translateZ(30px)' }}
        >
          <div className="bg-gradient-to-br from-[#0b1b36] to-[#132a54] text-white rounded-xl
            shadow-[0_8px_30px_rgba(11,27,54,0.25),0_0_40px_rgba(59,130,246,0.08)]
            border border-blue-800/30 p-4">

            {/* Header */}
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-white/10">
              <div className="flex items-center gap-2">
                <Brain className="w-4 h-4 text-purple-400" />
                <span className="font-bold text-[10px] uppercase tracking-[0.15em] text-purple-200">AI Risk Engine</span>
              </div>
              <span className="text-[9px] text-blue-300 bg-blue-900/50 px-2 py-0.5 rounded-full font-medium">Scan Complete</span>
            </div>

            {/* Project + Score */}
            <div className="flex justify-between items-start mb-3">
              <div>
                <p className="text-[9px] text-gray-500 uppercase tracking-wider font-medium">Flagged Project</p>
                <p className="font-semibold text-[13px] mt-0.5">Community Health Centre</p>
              </div>
              <div className="text-right">
                <p className="text-[9px] text-gray-500 uppercase tracking-wider font-medium">Risk Score</p>
                <p className="font-black text-xl text-red-400 mt-0.5 leading-none">
                  87<span className="text-sm text-gray-500 font-medium"> / 100</span>
                </p>
              </div>
            </div>

            {/* Animated progress bar */}
            <div className="w-full h-1.5 bg-blue-950 rounded-full mb-2 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={inView ? { width: '87%' } : {}}
                transition={{ duration: 1.8, ease: 'easeOut', delay: 1 }}
                className="h-full bg-gradient-to-r from-red-500 to-red-400 rounded-full shadow-[0_0_12px_rgba(239,68,68,0.5)]"
              />
            </div>
            <p className="text-[9px] font-bold text-red-400 uppercase tracking-[0.2em] mb-3">High Risk</p>

            {/* Detection reasons */}
            <div className="space-y-1.5 mb-4">
              <p className="text-[9px] text-gray-500 font-semibold uppercase tracking-wider mb-1">Detection Reasons</p>
              {[
                'High expenditure relative to physical progress',
                'Project delay detected (4 months behind)',
                'Unusual vendor spending pattern',
              ].map((reason, i) => (
                <div key={i} className="flex items-start gap-2">
                  <AlertTriangle className="w-3 h-3 text-red-400 flex-shrink-0 mt-0.5" />
                  <p className="text-[11px] text-gray-300 leading-tight">{reason}</p>
                </div>
              ))}
            </div>

            {/* CTA */}
            <button className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold rounded-lg transition-colors flex items-center justify-center gap-1.5 pointer-events-auto">
              View Full Analysis <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </motion.div>
      </motion.div>

      {/* ── Data-Flow Strip ── */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={inView ? { opacity: 1 } : {}}
        transition={{ delay: 1.1, duration: 0.8 }}
        className="mt-28 lg:mt-40"
      >
        <DataFlowStrip />
      </motion.div>
    </div>
  );
}
