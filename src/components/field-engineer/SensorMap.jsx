import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, Rectangle, useMap } from 'react-leaflet';
import { Layers, Radio, Droplets, LeafyGreen, Zap, Beaker, Loader2, Compass, Sliders, MapPin, Database, ChevronRight, Activity, Thermometer, AlertTriangle, X } from 'lucide-react';
import axios from 'axios';
import 'leaflet/dist/leaflet.css';
import AddSensorForm from '../AddSensorForm';
import TelemetryForm from '../TelemetryForm';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';

// Helper component for panning and focusing map viewport
const MapFlyTo = ({ activeSensor }) => {
  const map = useMap();
  useEffect(() => {
    if (activeSensor && activeSensor.location) {
      const [lng, lat] = activeSensor.location;
      map.flyTo([lat, lng], 16, { animate: true, duration: 1.5 });
    }
  }, [activeSensor, map]);
  return null;
};

// Map click detector component
const MapClickDetector = ({ onMapClick }) => {
  const map = useMap();
  useEffect(() => {
    const handleMapClick = (e) => {
      onMapClick([e.latlng.lng, e.latlng.lat]);
    };
    map.on('click', handleMapClick);
    return () => {
      map.off('click', handleMapClick);
    };
  }, [map, onMapClick]);
  return null;
};

const SensorMap = ({ isActive, geeTileUrl }) => {
  const [activeSensor, setActiveSensor] = useState(null);
  const [sensors, setSensors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [clickedCoords, setClickedCoords] = useState(null);
  const [sidebarTab, setSidebarTab] = useState('catalog'); // 'catalog' | 'controls'
  const [controlSubTab, setControlSubTab] = useState('deploy'); // 'deploy' | 'telemetry'
  const [sensorDetails, setSensorDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [interpolationRange, setInterpolationRange] = useState(5000);
  const [interpolationMaps, setInterpolationMaps] = useState(null);
  const [activeLayers, setActiveLayers] = useState({ moisture: true, temperature: true, ph: true });
  const [geometry, setGeometry] = useState(null);

  const toggleLayer = (layer) => {
    setActiveLayers(prev => ({ ...prev, [layer]: !prev[layer] }));
  };

  const BACKEND_URL = "http://127.0.0.1:8000";

  useEffect(() => {
    if (activeSensor) {
      fetchSensorDetails(activeSensor.id);
    }
  }, [activeSensor]);

  const fetchSensorDetails = async (sensorId) => {
    try {
      setDetailsLoading(true);
      const currentHost = window.location.hostname || "127.0.0.1";
      const res = await axios.get(`http://${currentHost}:8000/sensor/details/${sensorId}`);
      setSensorDetails(res.data);
    } catch (err) {
      console.error("❌ Failed to fetch sensor details:", err);
    } finally {
      setDetailsLoading(false);
    }
  };

  useEffect(() => {
    if (isActive) {
      fetchLiveLatestReadings();
    }
  }, [isActive]);

  const fetchLiveLatestReadings = async (bounds) => {
    try {
      setLoading(true);
      const currentHost = window.location.hostname || "127.0.0.1";
      let url = `http://${currentHost}:8000/sensor/sensorswithreadingslastday`;
      if (bounds) {
        url += `?minLat=${bounds.getSouthWest().lat}&minLng=${bounds.getSouthWest().lng}&maxLat=${bounds.getNorthEast().lat}&maxLng=${bounds.getNorthEast().lng}`;
      }
      const res = await axios.get(url);
      
      const processed = res.data.map(s => {
        const reading = s.latest_reading || {};
        const moisture = reading.soil_moisture || 0;
        const salinity = (reading.temperature ? (reading.temperature * 0.15).toFixed(1) : (Math.random() * 3 + 1).toFixed(1)); 

        let status = 'Normal';
        if (moisture === 0) status = 'Warning';
        else if (moisture < 20) status = 'Critical';
        else if (moisture < 35) status = 'Warning';

        return {
          id: s.sensor_id,
          name: s.name,
          description: s.description || 'No description provided.',
          location: s.location, // [lng, lat]
          salinity: salinity,
          moisture: Math.floor(moisture),
          ph: parseFloat(reading.soil_ph || 7.2).toFixed(1),
          temperature: reading.temperature || 24.0,
          status: status,
          timestamp: reading.timestamp || "No server timestamp"
        };
      });

      setSensors(processed);
    } catch (err) {
      console.error("❌ Failed to fetch live sensor nodes:", err);
    } finally {
      setLoading(false);
    }
  };

  const toggleInterpolation = () => {
    if (interpolationMaps) {
      setInterpolationMaps(null); // This will trigger the useEffect cleanup or conditional rendering
    } else {
      handleExecuteInterpolation();
    }
  };

  const handleExecuteInterpolation = async () => {
    // Generate a bounding box polygon automatically from all sensor points if no geometry is drawn
    let analysisGeometry = geometry;
    if (!analysisGeometry || analysisGeometry.length === 0) {
      if (sensors.length === 0) {
        alert("No sensors available to define an area of interest.");
        return;
      }
      // Create a bounding box from all sensors
      const lats = sensors.map(s => s.location[1]);
      const lngs = sensors.map(s => s.location[0]);
      const minLat = Math.min(...lats) - 0.05;
      const maxLat = Math.max(...lats) + 0.05;
      const minLng = Math.min(...lngs) - 0.05;
      const maxLng = Math.max(...lngs) + 0.05;
      
      analysisGeometry = [
        [minLng, minLat], [maxLng, minLat],
        [maxLng, maxLat], [minLng, maxLat],
        [minLng, minLat]
      ];
    }
    
    // Calculate the diagonal of the bounding box to determine a suitable buffer
    const lats = analysisGeometry.map(p => p[1]);
    const lngs = analysisGeometry.map(p => p[0]);
    const width = Math.max(...lngs) - Math.min(...lngs);
    const height = Math.max(...lats) - Math.min(...lats);
    // Use a tighter factor (diagonal / 4) to keep interpolation within the AOI
    const diagonal = Math.sqrt(width * width + height * height) * 111000; // approximate meters
    const buffer = diagonal / 4; 
    
    setLoading(true);
    try {
      const res = await axios.post(`http://127.0.0.1:8000/sensor/analytics/interpolate`, {
        geometry: analysisGeometry,
        buffer_range: buffer
      });
      setInterpolationMaps(res.data.maps);
    } catch (err) {
      console.error(err);
      alert("Interpolation failed: " + (err.response?.data?.detail || err.message));
    } finally {
      setLoading(false);
    }
  };

  const handleMapTap = (coords) => {
    setClickedCoords(coords);
    setSidebarTab('controls');
    setControlSubTab('deploy');
  };

  const onSensorAdded = (newSensor) => {
    fetchLiveLatestReadings();
  };

  const onTelemetrySubmitted = () => {
    fetchLiveLatestReadings();
  };

  if (!isActive) return null;

  return (
    <div className="absolute inset-0 flex bg-slate-950 font-sans text-slate-100 overflow-hidden">
      
      {/* ---------------- SIDEBAR: Tactical Node Command Sidebar ---------------- */}
      <div className="w-96 bg-slate-900/90 backdrop-blur-md border-r border-slate-800 h-full flex flex-col z-30 relative shadow-2xl">
        
        {/* Navigation Tabs in Sidebar */}
        <div className="flex border-b border-slate-800 bg-slate-950/40">
          <button
            onClick={() => setSidebarTab('catalog')}
            className={`flex-1 py-4 text-center text-xs font-bold uppercase tracking-wider transition-colors flex items-center justify-center gap-1.5 ${
              sidebarTab === 'catalog'
                ? 'border-b-2 border-emerald-500 text-emerald-450 bg-slate-900/10'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            Nodes Catalog
          </button>
          <button
            onClick={() => setSidebarTab('controls')}
            className={`flex-1 py-4 text-center text-xs font-bold uppercase tracking-wider transition-colors flex items-center justify-center gap-1.5 ${
              sidebarTab === 'controls'
                ? 'border-b-2 border-emerald-500 text-emerald-450 bg-slate-900/10'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            Node Operations
          </button>
        </div>

        {/* Tab Content Display */}
        <div className="flex-1 overflow-y-auto p-4">
          {activeSensor && sidebarTab === 'catalog' && (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 mb-4">
              <div className="flex justify-between items-start mb-4">
                <h3 className="text-sm font-bold text-emerald-400">تحليل الحساس: {activeSensor.name}</h3>
                <button onClick={() => setActiveSensor(null)} className="text-slate-500 hover:text-white"><X className="w-4 h-4"/></button>
              </div>
              {detailsLoading ? <Loader2 className="animate-spin w-6 h-6 mx-auto text-emerald-500" /> : sensorDetails && (
                <div className="space-y-4">
                  {sensorDetails.is_critical && (
                    <div className="bg-red-950/50 border border-red-500 p-3 rounded-lg flex items-center gap-2 text-red-200">
                      <AlertTriangle className="w-5 h-5"/>
                      <span className="text-xs font-bold">تحذير: القراءات في مستوى حرج</span>
                    </div>
                  )}
                  <div className="h-48">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={sensorDetails.history}>
                        <XAxis dataKey="timestamp" hide />
                        <YAxis hide />
                        <Tooltip contentStyle={{backgroundColor: '#0f172a', border: '1px solid #334155'}}/>
                        <Legend />
                        <Line type="monotone" dataKey="temperature" stroke="#f97316" dot={false} />
                        <Line type="monotone" dataKey="soil_moisture" stroke="#3b82f6" dot={false} />
                        <Line type="monotone" dataKey="soil_ph" stroke="#2dd4bf" dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}
            </div>
          )}
          
          {sidebarTab === 'catalog' ? (
            <div className="space-y-3">
              {loading ? (
                <div className="flex flex-col items-center justify-center h-48 gap-3 text-slate-500">
                  <Loader2 className="w-6 h-6 text-emerald-500 animate-spin" />
                  <span className="text-xs font-sans">Connecting to PostGIS DB...</span>
                </div>
              ) : sensors.length === 0 ? (
                <div className="text-center p-6 border border-dashed border-slate-800 rounded-xl text-slate-500 space-y-2">
                  <Activity className="w-6 h-6 mx-auto text-slate-600" />
                  <p className="text-xs font-medium">No deployed nodes found.</p>
                  <button 
                    onClick={() => { setSidebarTab('controls'); setControlSubTab('deploy'); }}
                    className="text-[10px] text-emerald-400 font-bold underline"
                  >
                    Deploy your first node now
                  </button>
                </div>
              ) : (
                sensors.map((sensor) => {
                  const isSelected = activeSensor?.id === sensor.id;
                  const isCritical = sensor.moisture < 20;
                  const statusColor = isCritical ? 'bg-red-500' : sensor.status === 'Warning' ? 'bg-yellow-500' : 'bg-emerald-500';
                  
                  return (
                    <div 
                      key={sensor.id} 
                      onClick={() => setActiveSensor(sensor)}
                      className={`cursor-pointer p-4 rounded-xl border transition-all duration-200 ${
                        isSelected 
                          ? 'border-emerald-500/50 bg-slate-900 shadow-md ring-1 ring-emerald-500/30' 
                          : 'border-slate-800 bg-slate-900/30 hover:bg-slate-900/50 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex justify-between items-center mb-3">
                        <div className="flex items-center gap-2">
                          <span className={`w-2.5 h-2.5 rounded-full ${statusColor} ${isCritical ? 'animate-ping' : ''}`}></span>
                          <p className="text-xs font-bold text-slate-200 font-mono">Node: {sensor.name}</p>
                        </div>
                        <p className={`text-[8px] font-bold px-2 py-0.5 rounded uppercase tracking-wider ${
                          isCritical ? 'bg-red-950 text-red-400 border border-red-500/10' : sensor.status === 'Warning' ? 'bg-yellow-950 text-yellow-450 border border-yellow-500/10' : 'bg-emerald-950 text-emerald-450 border border-emerald-500/10'
                        }`}>
                          {isCritical ? 'Critical' : sensor.status}
                        </p>
                      </div>

                      {/* Explicit Model Schema Attributes Display */}
                      <div className="grid grid-cols-3 gap-1.5 text-center font-mono">
                        <div className="bg-slate-950 p-2 rounded border border-slate-850">
                          <p className="text-[7.5px] text-slate-500 uppercase tracking-wider">Moisture</p>
                          <p className={`text-xs font-bold ${isCritical ? 'text-red-400' : 'text-slate-350'}`}>{sensor.moisture}%</p>
                        </div>
                        <div className="bg-slate-950 p-2 rounded border border-slate-850">
                          <p className="text-[7.5px] text-slate-500 uppercase tracking-wider">Temp</p>
                          <p className="text-xs font-bold text-slate-350">{sensor.temperature}°C</p>
                        </div>
                        <div className="bg-slate-950 p-2 rounded border border-slate-850">
                          <p className="text-[7.5px] text-slate-500 uppercase tracking-wider">pH Level</p>
                          <p className="text-xs font-bold text-slate-350">{sensor.ph}</p>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          ) : (
            <div className="space-y-4 flex flex-col items-center">
              {/* Form Subtabs selectors */}
              <div className="flex w-full bg-slate-950/80 p-1 rounded-xl border border-slate-850 mb-3 text-center">
                <button
                  onClick={() => setControlSubTab('deploy')}
                  className={`flex-1 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all ${
                    controlSubTab === 'deploy'
                      ? 'bg-emerald-600 text-white shadow'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Deploy Node
                </button>
                <button
                  onClick={() => setControlSubTab('telemetry')}
                  className={`flex-1 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all ${
                    controlSubTab === 'telemetry'
                      ? 'bg-emerald-600 text-white shadow'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Inject Telemetry
                </button>
              </div>

              {controlSubTab === 'deploy' ? (
                <AddSensorForm
                  initialCoordinates={clickedCoords}
                  onSensorAdded={onSensorAdded}
                  onCancel={() => setClickedCoords(null)}
                />
              ) : (
                <TelemetryForm
                  sensors={sensors}
                  selectedSensorId={activeSensor?.id}
                  onTelemetrySubmitted={onTelemetrySubmitted}
                />
              )}
            </div>
          )}
        </div>

        {/* BOTTOM ACTION AREA: Interpolation control & Legend */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/40 space-y-3">
          <button
            onClick={toggleInterpolation}
            className={`flex items-center justify-center gap-2 px-4 py-3 w-full rounded-xl font-bold text-xs transition-all shadow-sm border ${
              interpolationMaps 
                ? 'bg-red-600 border-red-600 text-white hover:bg-red-500 shadow-red-950/20' 
                : 'bg-emerald-600 border-emerald-600 text-white hover:bg-emerald-500 shadow-emerald-950/20'
            }`}
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin"/> : <Layers className="w-4 h-4" />}
            {interpolationMaps ? 'Hide Interpolation' : 'Execute Soil Interpolation'}
          </button>
          
          {interpolationMaps && (
            <div className="mt-4 space-y-3 bg-slate-950 p-3 rounded-xl border border-slate-800 text-[10px]">
              <p className="font-bold text-slate-400 uppercase tracking-wider">Layer Controls & Legend</p>
              
              {/* Moisture Legend */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="capitalize">Moisture</span>
                  <input type="checkbox" checked={activeLayers.moisture} onChange={() => toggleLayer('moisture')} />
                </div>
                <div className="h-2 w-full bg-gradient-to-r from-[#8B4513] via-[#FFFF00] to-[#006400] rounded"></div>
                <div className="flex justify-between text-[9px] text-slate-500"><span>15%</span><span>50%</span></div>
              </div>

              {/* Temperature Legend */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="capitalize">Temp</span>
                  <input type="checkbox" checked={activeLayers.temperature} onChange={() => toggleLayer('temperature')} />
                </div>
                <div className="h-2 w-full bg-gradient-to-r from-blue-500 via-yellow-400 to-red-500 rounded"></div>
                <div className="flex justify-between text-[9px] text-slate-500"><span>20°C</span><span>40°C</span></div>
              </div>

              {/* pH Legend */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="capitalize">pH</span>
                  <input type="checkbox" checked={activeLayers.ph} onChange={() => toggleLayer('ph')} />
                </div>
                <div className="h-2 w-full bg-gradient-to-r from-red-500 via-yellow-400 to-green-500 rounded"></div>
                <div className="flex justify-between text-[9px] text-slate-500"><span>6</span><span>8</span></div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ---------------- MAP CONTAINER: Satellite Map canvas ---------------- */}
      <div className="flex-1 h-full relative">
        <MapContainer 
          center={[30.565, 30.932]} 
          zoom={12} 
          className="w-full h-full z-10" 
          zoomControl={false}
        >
          {/* Base Satellite Map Imagery */}
          <TileLayer 
            url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
            attribution='&copy; ESRI Satellite'
          />
          <TileLayer 
            url="https://{s}.basemaps.cartocdn.com/dark_only_labels/{z}/{x}/{y}{r}.png"
            attribution='&copy; CartoDB'
            zIndex={5}
          />

          {/* GEE Tile URL if available */}
          {geeTileUrl && (
            <TileLayer 
              url={geeTileUrl} 
              opacity={0.80}
              zIndex={15}
            />
          )}
          
          <MapFlyTo activeSensor={activeSensor} />
          <MapClickDetector onMapClick={handleMapTap} />

          {/* Interpolation IDW layer overlay */}
          {interpolationMaps && (
            <>
              {activeLayers.moisture && <TileLayer url={interpolationMaps.moisture} opacity={0.6} zIndex={20} />}
              {activeLayers.temperature && <TileLayer url={interpolationMaps.temperature} opacity={0.6} zIndex={21} />}
              {activeLayers.ph && <TileLayer url={interpolationMaps.ph} opacity={0.6} zIndex={22} />}
            </>
          )}

          {/* Plotting PostGIS sensors with pulsing circles on critical soil moisture bounds */}
          {!interpolationMaps && sensors.map((sensor) => {
            const isSelected = activeSensor?.id === sensor.id;
            const isCritical = sensor.moisture < 20;
            const markerColor = isCritical ? '#ef4444' : sensor.status === 'Warning' ? '#facc15' : '#10b981';
            const [lng, lat] = sensor.location;

            return (
              <CircleMarker 
                key={sensor.id}
                center={[lat, lng]}
                radius={isSelected ? 11 : 7}
                pathOptions={{ 
                  color: isSelected ? '#ffffff' : markerColor, 
                  weight: isSelected ? 3 : 1.5, 
                  fillColor: markerColor, 
                  fillOpacity: isCritical ? 0.95 : 0.8 
                }}
                className={isCritical ? 'animate-pulse' : ''}
                eventHandlers={{
                  click: () => setActiveSensor(sensor)
                }}
              >
                {/* Elegant Glassmorphic Popup */}
                <Popup closeButton={false} offset={[0, -10]}>
                  <div className="w-56 p-1 text-slate-100 bg-slate-950 border border-slate-800 rounded-xl text-right font-sans" dir="rtl">
                    <div className="flex justify-between items-center border-b border-slate-800 pb-2 mb-2">
                      <span className="font-bold text-emerald-450 text-xs">حساس: {sensor.name}</span>
                      <span className={`text-[8px] font-bold px-2 py-0.5 rounded uppercase tracking-wider ${
                        isCritical ? 'bg-red-950 text-red-400' : 'bg-emerald-950 text-emerald-400'
                      }`}>
                        {isCritical ? 'CRITICAL' : sensor.status}
                      </span>
                    </div>
                    
                    <div className="space-y-2 text-xs font-mono">
                      <div className="flex justify-between items-center">
                        <span className="text-slate-400 font-sans flex items-center gap-1"><Droplets className="w-3.5 h-3.5 text-blue-500"/> رطوبة التربة:</span>
                        <span className={`font-bold ${isCritical ? 'text-red-400' : 'text-slate-200'}`}>{sensor.moisture}%</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-slate-400 font-sans flex items-center gap-1"><Thermometer className="w-3.5 h-3.5 text-orange-500"/> درجة الحرارة:</span>
                        <span className="font-bold text-slate-200">{sensor.temperature}°م</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-slate-400 font-sans flex items-center gap-1"><Beaker className="w-3.5 h-3.5 text-teal-500"/> مستوى الـ pH:</span>
                        <span className="font-bold text-slate-200">{sensor.ph}</span>
                      </div>
                      <div className="flex justify-between items-center border-t border-slate-850 pt-2 mt-1">
                        <span className="text-slate-400 font-sans flex items-center gap-1"><Zap className="w-3.5 h-3.5 text-yellow-500"/> ملوحة التربة:</span>
                        <span className="font-bold text-slate-200">{sensor.salinity} dS/m</span>
                      </div>
                    </div>
                    
                    <div className="flex flex-col border-t border-slate-850 pt-2 mt-2 text-[8px] text-slate-500 text-center tracking-wider font-mono">
                      <span>Server Timestamp:</span>
                      <span className="text-slate-400 font-bold mt-0.5">{sensor.timestamp}</span>
                    </div>
                  </div>
                </Popup>
              </CircleMarker>
            );
          })}
        </MapContainer>
        
        {/* Floating click instruction */}
        <div className="absolute top-6 left-6 z-40 bg-slate-900/80 backdrop-blur-md border border-slate-800 text-slate-300 rounded-xl px-4 py-2.5 flex items-center gap-2 shadow-lg text-[10px] pointer-events-none uppercase tracking-wider font-medium">
          <MapPin className="w-4 h-4 text-emerald-400 animate-bounce" />
          Click anywhere on map to select deployment coordinates
        </div>
      </div>
    </div>
  );
};

export default SensorMap;
