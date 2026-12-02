import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { 
  LayoutDashboard, FolderKanban, Users, BarChart3, Map, Search as SearchIcon, 
  FileText, Settings, Bell, AlertTriangle, Eye
} from 'lucide-react';

import { MapContainer, GeoJSON, CircleMarker } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

// Mini Leaflet Map using real GeoJSON for accurate state borders
function MiniLeafletMap() {
  const [geoData, setGeoData] = useState(null);

  useEffect(() => {
    fetch('/india-states-new.json')
      .then(res => res.json())
      .then(data => setGeoData(data))
      .catch(err => console.error(err));
  }, []);

  // Risk heatmap locations (lat, lng) matching states
  const riskDots = [
    { pos: [19.7515, 75.7139], color: '#ef4444', radius: 12 }, // Maharashtra (High)
    { pos: [26.8467, 80.9462], color: '#f59e0b', radius: 10 }, // UP (Medium)
    { pos: [27.0238, 74.2179], color: '#ef4444', radius: 14 }, // Rajasthan (High)
    { pos: [15.3173, 75.7139], color: '#22c55e', radius: 8 },  // Karnataka (Low)
    { pos: [22.9868, 87.8550], color: '#f59e0b', radius: 10 }, // WB (Medium)
    { pos: [22.9734, 78.6569], color: '#ef4444', radius: 14 }, // MP (High)
    { pos: [22.2587, 71.1924], color: '#22c55e', radius: 8 },  // Gujarat (Low)
    { pos: [11.1271, 78.6569], color: '#f59e0b', radius: 9 },  // Tamil Nadu (Medium)
  ];

  if (!geoData) return <div className="w-full h-full bg-[#e2e8f0] animate-pulse" />;

  return (
    <div className="w-full h-full" style={{ pointerEvents: 'none' }}>
      <style>{`.leaflet-container { background: transparent !important; }`}</style>
      <MapContainer 
        center={[22, 80]} 
        zoom={2.5} 
        zoomSnap={0.1}
        zoomControl={false}
        scrollWheelZoom={false}
        doubleClickZoom={false}
        dragging={false}
        attributionControl={false}
        style={{ width: '100%', height: '100%', background: 'transparent' }}
      >
        <GeoJSON 
          data={geoData}
          style={{
            fillColor: '#bbf7d0',
            weight: 0.5,
            color: '#86efac',
            fillOpacity: 0.6
          }}
        />
        
        {/* Heatmap-style dots */}
        {riskDots.map((dot, i) => (
          <CircleMarker 
            key={i}
            center={dot.pos}
            radius={dot.radius}
            pathOptions={{ 
              fillColor: dot.color, 
              fillOpacity: 0.4, 
              color: 'transparent' 
            }}
          >
            {/* Center core of the heatmap dot */}
            <CircleMarker 
              center={dot.pos}
              radius={2}
              pathOptions={{ fillColor: '#000', fillOpacity: 0.6, color: 'transparent' }}
            />
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  );
}

export default function DashboardMockup() {
  const [chartDraw, setChartDraw] = useState(false);
  
  useEffect(() => {
    const t = setTimeout(() => setChartDraw(true), 800);
    return () => clearTimeout(t);
  }, []);

  const navItems = [
    { icon: LayoutDashboard, label: 'Dashboard', active: true },
    { icon: FolderKanban, label: 'Projects' },
    { icon: Users, label: 'Vendors' },
    { icon: BarChart3, label: 'Analytics' },
    { icon: Map, label: 'Map View' },
    { icon: Eye, label: 'Investigations' },
    { icon: FileText, label: 'Reports' },
    { icon: Settings, label: 'Settings' },
  ];

  const stats = [
    { value: '2,840', label: 'Total Projects', color: 'bg-blue-500', icon: '📊' },
    { value: '1,245', label: 'Active Projects', color: 'bg-emerald-500', icon: '🔄' },
    { value: '1,420', label: 'Completed', color: 'bg-green-500', icon: '✅' },
    { value: '37', label: 'High Risk', color: 'bg-red-500', icon: '⚠️' },
  ];

  const alerts = [
    { text: 'GP1025 flagged for cost anomaly', time: '2 hours ago', dotColor: 'bg-red-500' },
    { text: 'Unusual vendor concentration detected', time: '5 hours ago', dotColor: 'bg-orange-500' },
    { text: 'Project delay risk increased (78%)', time: '1 day ago', dotColor: 'bg-yellow-500' },
    { text: 'Document mismatch in GP1188', time: '1 day ago', dotColor: 'bg-blue-500' },
  ];

  const sectors = [
    { name: 'Roads', pct: '28%', color: 'bg-blue-500' },
    { name: 'Buildings', pct: '22%', color: 'bg-emerald-500' },
    { name: 'Water', pct: '18%', color: 'bg-yellow-500' },
    { name: 'Education', pct: '15%', color: 'bg-purple-500' },
    { name: 'Healthcare', pct: '9%', color: 'bg-red-500' },
    { name: 'Others', pct: '8%', color: 'bg-gray-400' },
  ];

  const cardVariants = {
    hidden: { opacity: 0, y: 15 },
    visible: (i) => ({
      opacity: 1, y: 0,
      transition: { delay: 0.6 + i * 0.1, duration: 0.5, ease: 'easeOut' }
    })
  };

  return (
    <div className="w-full max-w-[700px] ml-auto select-none pointer-events-none"
      style={{
        transform: 'perspective(1200px) rotateY(-6deg) rotateX(2deg)',
        transformStyle: 'preserve-3d',
      }}
    >
      <div className="bg-white rounded-2xl shadow-[0_30px_60px_-15px_rgba(0,0,0,0.3)] border border-gray-200/60 overflow-hidden flex" style={{ fontSize: '11px' }}>
        
        {/* Sidebar */}
        <div className="w-[140px] bg-[#0b1b36] text-white py-4 px-3 flex-shrink-0 flex flex-col">
          {/* Logo */}
          <div className="flex items-center gap-2 px-1 mb-5">
            <div className="w-5 h-5 bg-white/20 rounded flex items-center justify-center">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 21h18"/><path d="M4 21v-7"/><path d="M8 21v-7"/><path d="M12 21v-7"/><path d="M16 21v-7"/><path d="M20 21v-7"/><path d="M3 14h18"/><path d="M2 10l10-5 10 5"/>
              </svg>
            </div>
            <span className="font-bold text-[11px] tracking-tight">GovInsight AI</span>
          </div>

          {/* Nav Items */}
          <div className="space-y-0.5">
            {navItems.map((item, i) => (
              <motion.div 
                key={i} 
                initial={{ opacity: 0, x: -15 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 + i * 0.06, duration: 0.4 }}
                className={`flex items-center gap-2 px-2 py-[6px] rounded-lg text-[10px] font-medium transition-all ${
                  item.active ? 'bg-blue-600/80 text-white' : 'text-gray-400'
                }`}
              >
                <item.icon className="w-3.5 h-3.5 flex-shrink-0" />
                <span>{item.label}</span>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 bg-[#f0f4f8] min-w-0">
          {/* Top Bar */}
          <div className="bg-white px-4 py-2.5 flex items-center justify-between border-b border-gray-100">
            <div className="flex items-center bg-gray-50 rounded-lg px-2.5 py-1.5 w-[200px] border border-gray-100">
              <SearchIcon className="w-3 h-3 text-gray-400 mr-1.5" />
              <span className="text-[9px] text-gray-400">Search projects, departments...</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="relative">
                <Bell className="w-3.5 h-3.5 text-gray-400" />
                <div className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 bg-red-500 rounded-full" />
              </div>
              <div className="w-6 h-6 rounded-full bg-blue-500 flex items-center justify-center text-white text-[8px] font-bold">A</div>
              <div className="text-right">
                <p className="text-[9px] font-semibold text-gray-800 leading-tight">Admin</p>
                <p className="text-[7px] text-gray-400 leading-tight">Government Official</p>
              </div>
            </div>
          </div>

          <div className="p-3 space-y-3">
            {/* Stats Row */}
            <div className="grid grid-cols-4 gap-2">
              {stats.map((s, i) => (
                <motion.div 
                  key={i}
                  custom={i}
                  variants={cardVariants}
                  initial="hidden"
                  animate="visible"
                  className="bg-white rounded-lg px-2.5 py-2 border border-gray-100 shadow-sm"
                >
                  <div className="flex items-center gap-1.5 mb-1">
                    <div className={`w-5 h-5 ${s.color} rounded-full flex items-center justify-center text-white text-[8px]`}>
                      {s.icon}
                    </div>
                    <span className="text-[15px] font-extrabold text-gray-900 leading-none">{s.value}</span>
                  </div>
                  <p className="text-[8px] text-gray-500 font-medium">{s.label}</p>
                </motion.div>
              ))}
            </div>

            {/* Middle Row */}
            <div className="grid grid-cols-2 gap-2">
              {/* Risk Map Card with Real India Shape */}
              <motion.div 
                custom={4}
                variants={cardVariants}
                initial="hidden"
                animate="visible"
                className="bg-white rounded-lg p-2.5 border border-gray-100 shadow-sm"
              >
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-bold text-gray-800 text-[10px]">Project Risk by District</h4>
                </div>
                <div className="flex items-start gap-2 w-full h-[120px]">
                  {/* Real Leaflet Map for 100% accurate state borders */}
                  <div className="w-[140px] h-[120px] flex-shrink-0 relative rounded-md overflow-hidden bg-white">
                    <MiniLeafletMap />
                  </div>
                  {/* Legend */}
                  <div className="space-y-2 pt-2 ml-1">
                    <div className="flex items-center gap-1.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-red-500 relative">
                        <div className="absolute inset-0 rounded-full bg-red-500 animate-ping opacity-30" />
                      </div>
                      <span className="text-[9px] text-gray-700 font-medium">High Risk</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-yellow-500"/>
                      <span className="text-[9px] text-gray-700 font-medium">Medium Risk</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-green-500"/>
                      <span className="text-[9px] text-gray-700 font-medium">Low Risk</span>
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* Recent Alerts Card */}
              <motion.div 
                custom={5}
                variants={cardVariants}
                initial="hidden"
                animate="visible"
                className="bg-white rounded-lg p-2.5 border border-gray-100 shadow-sm"
              >
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-bold text-gray-800 text-[10px]">Recent Alerts</h4>
                  <span className="text-[8px] text-blue-500 font-semibold">View All</span>
                </div>
                <div className="space-y-2">
                  {alerts.map((a, i) => (
                    <motion.div 
                      key={i}
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 1.2 + i * 0.15, duration: 0.4 }}
                      className="flex items-start gap-1.5"
                    >
                      <div className={`w-4 h-4 rounded-full ${a.dotColor} flex items-center justify-center flex-shrink-0 mt-0.5`}>
                        <AlertTriangle className="w-2 h-2 text-white" />
                      </div>
                      <div>
                        <p className="text-[8px] text-gray-700 font-medium leading-tight">{a.text}</p>
                        <p className="text-[7px] text-gray-400">{a.time}</p>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            </div>

            {/* Bottom Row */}
            <div className="grid grid-cols-2 gap-2">
              {/* Completion Trend */}
              <motion.div 
                custom={6}
                variants={cardVariants}
                initial="hidden"
                animate="visible"
                className="bg-white rounded-lg p-2.5 border border-gray-100 shadow-sm"
              >
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-bold text-gray-800 text-[10px]">Project Completion Trend</h4>
                  <span className="text-[8px] text-gray-400 border border-gray-200 rounded px-1.5 py-0.5">This Year ▾</span>
                </div>
                <div className="h-[60px] relative">
                  <div className="absolute left-0 top-0 bottom-0 flex flex-col justify-between text-[7px] text-gray-400">
                    <span>1,500</span><span>1,000</span><span>500</span><span>0</span>
                  </div>
                  <svg viewBox="0 0 200 60" className="w-[calc(100%-25px)] h-full ml-[25px]">
                    <defs>
                      <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#10b981" stopOpacity="0.3"/>
                        <stop offset="100%" stopColor="#10b981" stopOpacity="0.02"/>
                      </linearGradient>
                    </defs>
                    <line x1="0" y1="15" x2="200" y2="15" stroke="#f1f5f9" strokeWidth="0.5"/>
                    <line x1="0" y1="30" x2="200" y2="30" stroke="#f1f5f9" strokeWidth="0.5"/>
                    <line x1="0" y1="45" x2="200" y2="45" stroke="#f1f5f9" strokeWidth="0.5"/>
                    
                    {/* Animated area fill */}
                    <path d="M0,50 L33,45 L66,42 L100,38 L133,30 L166,22 L200,15 L200,60 L0,60 Z" fill="url(#chartGrad)">
                      <animate attributeName="opacity" from="0" to="1" dur="1.5s" begin="0.8s" fill="freeze"/>
                    </path>
                    
                    {/* Animated line draw */}
                    <path 
                      d="M0,50 L33,45 L66,42 L100,38 L133,30 L166,22 L200,15" 
                      fill="none" stroke="#10b981" strokeWidth="1.5" strokeLinecap="round"
                      strokeDasharray="300"
                      strokeDashoffset={chartDraw ? '0' : '300'}
                      style={{ transition: 'stroke-dashoffset 2s ease-out' }}
                    />
                    
                    {/* Animated dot */}
                    <circle cx="200" cy="15" r="2.5" fill="#10b981" opacity={chartDraw ? 1 : 0} style={{ transition: 'opacity 0.5s ease 2s' }}/>
                  </svg>
                  <div className="flex justify-between ml-[25px] text-[7px] text-gray-400 mt-0.5">
                    <span>Jan</span><span>Feb</span><span>Mar</span><span>Apr</span><span>May</span><span>Jun</span>
                  </div>
                </div>
              </motion.div>

              {/* Projects by Sector */}
              <motion.div 
                custom={7}
                variants={cardVariants}
                initial="hidden"
                animate="visible"
                className="bg-white rounded-lg p-2.5 border border-gray-100 shadow-sm"
              >
                <h4 className="font-bold text-gray-800 text-[10px] mb-2">Projects by Sector</h4>
                <div className="flex items-center gap-3">
                  {/* Animated Donut Chart */}
                  <div className="w-[70px] h-[70px] rounded-full relative flex-shrink-0">
                    <motion.div
                      initial={{ rotate: -90, scale: 0.8, opacity: 0 }}
                      animate={{ rotate: 0, scale: 1, opacity: 1 }}
                      transition={{ delay: 1.2, duration: 1, type: 'spring' }}
                      className="w-full h-full rounded-full"
                      style={{
                        background: 'conic-gradient(#3b82f6 0deg 101deg, #22c55e 101deg 180deg, #f59e0b 180deg 245deg, #8b5cf6 245deg 299deg, #ef4444 299deg 331deg, #94a3b8 331deg 360deg)'
                      }}
                    >
                      <div className="absolute inset-[14px] bg-white rounded-full" />
                    </motion.div>
                  </div>
                  {/* Legend */}
                  <div className="space-y-1 flex-1">
                    {sectors.map((s, i) => (
                      <motion.div 
                        key={i}
                        initial={{ opacity: 0, x: 5 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 1.5 + i * 0.08, duration: 0.3 }}
                        className="flex items-center justify-between"
                      >
                        <div className="flex items-center gap-1">
                          <div className={`w-2 h-2 rounded-full ${s.color}`}/>
                          <span className="text-[8px] text-gray-600">{s.name}</span>
                        </div>
                        <span className="text-[8px] font-semibold text-gray-800">{s.pct}</span>
                      </motion.div>
                    ))}
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
