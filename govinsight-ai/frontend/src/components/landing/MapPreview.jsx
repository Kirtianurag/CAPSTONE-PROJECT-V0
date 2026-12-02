import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, GeoJSON } from 'react-leaflet';
import indiaStatesGeoJSON from '../../assets/maps/india-states.json';
import api from '../../services/api.js';

const sampleProjects = [
  { id: 1, name: 'NH-44 Highway Extension', state: 'Maharashtra', district: 'Nagpur', lat: 21.1458, lng: 79.0882, budget: 125, spent: 95, progress: 31, risk: 87, level: 'HIGH' },
  { id: 2, name: 'Smart City Water Network', state: 'Karnataka', district: 'Bengaluru', lat: 12.9716, lng: 77.5946, budget: 85, spent: 42, progress: 55, risk: 35, level: 'LOW' },
  { id: 3, name: 'Solar Power Plant Phase II', state: 'Rajasthan', district: 'Jodhpur', lat: 26.2389, lng: 73.0243, budget: 200, spent: 145, progress: 48, risk: 72, level: 'HIGH' },
  { id: 4, name: 'District Hospital Upgrade', state: 'Tamil Nadu', district: 'Madurai', lat: 9.9252, lng: 78.1198, budget: 45, spent: 28, progress: 67, risk: 28, level: 'LOW' },
  { id: 5, name: 'Rural Road Connectivity', state: 'Uttar Pradesh', district: 'Lucknow', lat: 26.8467, lng: 80.9462, budget: 60, spent: 52, progress: 40, risk: 65, level: 'MEDIUM' },
  { id: 6, name: 'Metro Rail Phase III', state: 'Delhi', district: 'New Delhi', lat: 28.6139, lng: 77.2090, budget: 500, spent: 320, progress: 58, risk: 45, level: 'MEDIUM' },
  { id: 7, name: 'Irrigation Canal Project', state: 'Punjab', district: 'Ludhiana', lat: 30.9010, lng: 75.8573, budget: 90, spent: 78, progress: 35, risk: 82, level: 'HIGH' },
  { id: 8, name: 'School Digital Infrastructure', state: 'Kerala', district: 'Thiruvananthapuram', lat: 8.5241, lng: 76.9366, budget: 30, spent: 22, progress: 80, risk: 18, level: 'LOW' },
  { id: 9, name: 'Bridge Construction', state: 'West Bengal', district: 'Kolkata', lat: 22.5726, lng: 88.3639, budget: 150, spent: 110, progress: 42, risk: 68, level: 'MEDIUM' },
  { id: 10, name: 'Affordable Housing Scheme', state: 'Gujarat', district: 'Ahmedabad', lat: 23.0225, lng: 72.5714, budget: 200, spent: 95, progress: 50, risk: 32, level: 'LOW' },
  { id: 11, name: 'Drinking Water Pipeline', state: 'Madhya Pradesh', district: 'Bhopal', lat: 23.2599, lng: 77.4126, budget: 75, spent: 68, progress: 25, risk: 85, level: 'HIGH' },
  { id: 12, name: 'Industrial Park Development', state: 'Telangana', district: 'Hyderabad', lat: 17.3850, lng: 78.4867, budget: 350, spent: 180, progress: 55, risk: 40, level: 'MEDIUM' },
  { id: 13, name: 'Dal Lake Eco-Restoration Promenade', state: 'Jammu & Kashmir', district: 'Srinagar', lat: 34.0837, lng: 74.8370, budget: 110, spent: 72, progress: 65, risk: 29, level: 'LOW' },
  { id: 14, name: 'High-Altitude Solar Microgrid Hub', state: 'Ladakh', district: 'Leh', lat: 34.1526, lng: 77.5771, budget: 85, spent: 38, progress: 68, risk: 24, level: 'LOW' }
];

function normalizeMarkers(rows = []) {
  const mapped = rows
    .filter(p => Number.isFinite(Number(p.latitude)) && Number.isFinite(Number(p.longitude)))
    .map(p => ({
      id: p._id || p.projectId || p.id,
      name: p.name,
      state: p.state,
      district: p.district || 'Central',
      lat: Number(p.latitude),
      lng: Number(p.longitude),
      budget: Math.round((Number(p.approvedBudget) || 0) / 10000000),
      spent: Math.round((Number(p.amountSpent) || 0) / 10000000),
      progress: Math.round(Number(p.physicalProgress) || 0),
      risk: Math.round(Number(p.riskScore) || 30),
      level: p.riskLevel === 'CRITICAL' ? 'HIGH' : (p.riskLevel || 'LOW')
    }));
  return mapped.length > 0 ? mapped : sampleProjects;
}

function getMarkerColor(level) {
  if (level === 'HIGH') return '#EF4444';
  if (level === 'MEDIUM') return '#F59E0B';
  return '#10B981';
}

export default function MapPreview({ projects: passedProjects }) {
  const [markers, setMarkers] = useState(() =>
    Array.isArray(passedProjects) && passedProjects.length > 0
      ? normalizeMarkers(passedProjects)
      : sampleProjects
  );

  useEffect(() => {
    if (Array.isArray(passedProjects) && passedProjects.length > 0) {
      setMarkers(normalizeMarkers(passedProjects));
      return;
    }
    let active = true;
    api.get('/projects/public?limit=100')
      .then((res) => {
        if (active && Array.isArray(res.data?.data) && res.data.data.length > 0) {
          setMarkers(normalizeMarkers(res.data.data));
        }
      })
      .catch(() => {});
    return () => { active = false; };
  }, [passedProjects]);

  return (
    <div className="relative z-0 rounded-xl overflow-hidden shadow-inner" style={{ height: '500px' }}>
      <MapContainer
        center={[23.5, 78.9]}
        zoom={4.8}
        style={{ height: '100%', width: '100%', borderRadius: '12px' }}
        scrollWheelZoom={false}
        zoomControl={true}
      >
        <TileLayer
          attribution='&copy; Esri &mdash; Esri, DeLorme, NAVTEQ'
          url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}"
          maxNativeZoom={16}
          maxZoom={18}
        />

        {indiaStatesGeoJSON && (
          <GeoJSON
            data={indiaStatesGeoJSON}
            style={() => ({
              fillColor: '#1e293b',
              weight: 1.0,
              opacity: 0.9,
              color: '#475569',
              fillOpacity: 0.12
            })}
          />
        )}

        {markers.map(project => (
          <CircleMarker
            key={project.id}
            center={[project.lat, project.lng]}
            radius={Math.max(6, Math.min(14, (project.risk || 30) / 8))}
            pathOptions={{
              fillColor: getMarkerColor(project.level),
              color: getMarkerColor(project.level),
              weight: 2,
              opacity: 0.85,
              fillOpacity: 0.55
            }}
          >
            <Popup>
              <div style={{ minWidth: '250px', fontFamily: 'Inter, sans-serif', color: '#E2E8F0' }}>
                <h3 style={{ fontSize: '14px', fontWeight: 700, marginBottom: '4px', color: '#fff' }}>{project.name}</h3>
                <p style={{ fontSize: '11px', color: '#94A3B8', marginBottom: '8px' }}>{project.district}, {project.state}</p>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', marginBottom: '8px' }}>
                  <div style={{ padding: '6px', background: 'rgba(255,255,255,0.05)', borderRadius: '6px' }}>
                    <div style={{ fontSize: '10px', color: '#94A3B8' }}>Budget</div>
                    <div style={{ fontSize: '13px', fontWeight: 600, color: '#fff' }}>₹{project.budget} Cr</div>
                  </div>
                  <div style={{ padding: '6px', background: 'rgba(255,255,255,0.05)', borderRadius: '6px' }}>
                    <div style={{ fontSize: '10px', color: '#94A3B8' }}>Spent</div>
                    <div style={{ fontSize: '13px', fontWeight: 600, color: '#fff' }}>₹{project.spent} Cr</div>
                  </div>
                  <div style={{ padding: '6px', background: 'rgba(255,255,255,0.05)', borderRadius: '6px' }}>
                    <div style={{ fontSize: '10px', color: '#94A3B8' }}>Progress</div>
                    <div style={{ fontSize: '13px', fontWeight: 600, color: '#fff' }}>{project.progress}%</div>
                  </div>
                  <div style={{ padding: '6px', background: `rgba(${project.level === 'HIGH' ? '239,68,68' : project.level === 'MEDIUM' ? '245,158,11' : '16,185,129'},0.1)`, borderRadius: '6px' }}>
                    <div style={{ fontSize: '10px', color: '#94A3B8' }}>Risk Score</div>
                    <div style={{ fontSize: '13px', fontWeight: 700, color: getMarkerColor(project.level) }}>{project.risk}/100</div>
                  </div>
                </div>

                <div style={{ padding: '6px', background: 'rgba(255,255,255,0.03)', borderRadius: '6px', marginBottom: '6px' }}>
                  <div style={{ fontSize: '10px', color: '#94A3B8', marginBottom: '2px' }}>Status</div>
                  <span style={{
                    fontSize: '11px',
                    fontWeight: 600,
                    padding: '2px 8px',
                    borderRadius: '10px',
                    background: `rgba(${project.level === 'HIGH' ? '239,68,68' : project.level === 'MEDIUM' ? '245,158,11' : '16,185,129'},0.15)`,
                    color: getMarkerColor(project.level)
                  }}>
                    {project.level} RISK
                  </span>
                </div>
              </div>
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  );
}
