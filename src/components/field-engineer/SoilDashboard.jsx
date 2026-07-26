import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet';
import { Loader2, Droplets, Zap, Beaker, Thermometer, AlertTriangle, X, Activity, BarChart2 } from 'lucide-react';
import axios from 'axios';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, BarChart, Bar, CartesianGrid } from 'recharts';
import 'leaflet/dist/leaflet.css';

// Component to fly to selected sensor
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

const SoilDashboard = ({ isActive }) => {
  const [sensors, setSensors] = useState([]);
  const [activeSensor, setActiveSensor] = useState(null);
  const [sensorDetails, setSensorDetails] = useState(null);
  const [summaryData, setSummaryData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // When the component mounts, trigger initial load for the whole area
    // The bounds are optional. Let's pass a default or leave it empty to fetch everything initially.
    fetchSensors();
  }, [isActive]);

  const fetchSensors = async (bounds) => {
    setLoading(true);
    try {
      let url = `http://127.0.0.1:8000/sensor/sensorswithreadingslastday`;
      if (bounds) {
        url += `?minLat=${bounds.getSouthWest().lat}&minLng=${bounds.getSouthWest().lng}&maxLat=${bounds.getNorthEast().lat}&maxLng=${bounds.getNorthEast().lng}`;
      }
      const res = await axios.get(url);
      setSensors(res.data);
      fetchSummary(bounds);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const fetchSummary = async (bounds) => {
    try {
      let url = `http://127.0.0.1:8000/sensor/analytics/summary`;
      if (bounds) {
        url += `?minLat=${bounds.getSouthWest().lat}&minLng=${bounds.getSouthWest().lng}&maxLat=${bounds.getNorthEast().lat}&maxLng=${bounds.getNorthEast().lng}`;
      }
      const res = await axios.get(url);
      setSummaryData(res.data);
    } catch (err) { console.error(err); }
  };

  // Replace MapInteractionHandler
  const MapBoundsHandler = ({ onBoundsChange }) => {
    const map = useMap();
    useEffect(() => {
      const handleMove = () => onBoundsChange(map.getBounds());
      map.on('moveend', handleMove);
      return () => map.off('moveend', handleMove);
    }, [map, onBoundsChange]);
    return null;
  };

  useEffect(() => {
    if (activeSensor) fetchDetails(activeSensor.sensor_id);
  }, [activeSensor]);

  const fetchDetails = async (id) => {
    try {
      const res = await axios.get(`http://127.0.0.1:8000/sensor/details/${id}`);
      setSensorDetails(res.data);
    } catch (err) { console.error(err); }
  };

  if (!isActive) return null;

  return (
    <div className="absolute inset-0 bg-slate-950 p-4 flex flex-col gap-4 text-slate-100">
      {/* Top Section: Sensor Grid - Reduced size */}
      <div className="h-32 bg-slate-900 rounded-2xl p-3 border border-slate-800 overflow-y-auto">
        <h3 className="text-xs font-bold mb-2 flex items-center gap-2"><Activity className="w-3 h-3"/> Sensor Sessions</h3>
        <div className="grid grid-cols-3 md:grid-cols-6 lg:grid-cols-8 gap-2">
          {sensors.map(s => {
            const isCritical = s.latest_reading?.soil_moisture < 20 || s.latest_reading?.temperature > 40;
            return (
              <button key={s.sensor_id} onClick={() => setActiveSensor(s)}
                className={`p-2 rounded-lg border text-right transition text-[10px] ${activeSensor?.sensor_id === s.sensor_id ? 'border-emerald-500 bg-slate-800' : 'border-slate-800 bg-slate-950'}`}>
                <p className="font-bold truncate">{s.name}</p>
                {isCritical && <p className="text-[9px] text-red-500 font-bold truncate">CRITICAL</p>}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex-1 flex gap-4 overflow-hidden">
        {/* Map Side - Even smaller */}
        <div className="w-1/4 bg-slate-900 rounded-2xl overflow-hidden border border-slate-800 relative">
          <MapContainer center={[30.565, 30.932]} zoom={10} className="w-full h-full">
            <TileLayer url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}" />
            {sensors.map(s => (
              <CircleMarker key={s.sensor_id} center={[s.location[1], s.location[0]]} radius={6} 
                pathOptions={{ color: (s.latest_reading?.soil_moisture < 20 || s.latest_reading?.temperature > 40) ? 'red' : 'green' }}
                eventHandlers={{ click: () => setActiveSensor(s) }}>
                <Popup>{s.name}</Popup>
              </CircleMarker>
            ))}
            <MapFlyTo activeSensor={activeSensor} />
            <MapBoundsHandler onBoundsChange={(b) => { fetchSensors(b); }} />
          </MapContainer>
        </div>

        {/* Analytics Panel - Larger */}
        <div className="flex-1 bg-slate-900 p-4 rounded-2xl border border-slate-800 overflow-y-auto">
          {activeSensor ? (
            /* Selected Sensor Analytics */
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-emerald-400">Sensor: {activeSensor.name} <span className="text-slate-400 font-normal text-lg">| Full Session Analytics</span></h2>
                <button onClick={() => setActiveSensor(null)} className="hover:text-red-400"><X /></button>
              </div>
              
              {sensorDetails?.is_critical && (
                <div className="bg-red-900/50 p-4 rounded-xl flex items-center gap-3 text-red-200 border border-red-500">
                  <AlertTriangle className="w-6 h-6" />
                  <div><p className="font-bold">Critical Alert</p><p className="text-xs">Sensor requires immediate inspection.</p></div>
                </div>
              )}

              <div className="h-64 bg-slate-950 p-4 rounded-xl border border-slate-800">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={sensorDetails?.history || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis dataKey="timestamp" stroke="#64748b" fontSize={10} />
                    <YAxis stroke="#64748b" fontSize={10} />
                    <Tooltip contentStyle={{backgroundColor: '#0f172a', borderColor: '#334155'}} />
                    <Legend />
                    <Line type="monotone" dataKey="temperature" stroke="#f97316" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="soil_moisture" stroke="#3b82f6" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="soil_ph" stroke="#2dd4bf" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          ) : (
            /* Global Comparison Analytics */
            <div className="space-y-6">
              <h2 className="text-xl font-bold flex items-center gap-2"><BarChart2 className="text-emerald-400"/> Global Soil Analytics Comparison</h2>
              
              {summaryData && (
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                  <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                    <p className="text-xs text-slate-400 mb-2">Moisture Comparison (%)</p>
                    <ResponsiveContainer width="100%" height={250}>
                      <BarChart data={summaryData.all_stats}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                        <XAxis dataKey="name" stroke="#64748b" fontSize={10} />
                        <YAxis stroke="#64748b" fontSize={10} />
                        <Tooltip contentStyle={{backgroundColor: '#0f172a'}} />
                        <Bar dataKey="latest_moisture" fill="#3b82f6" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                    <p className="text-xs text-slate-400 mb-2">Temp (°C) & pH Comparison</p>
                    <ResponsiveContainer width="100%" height={250}>
                      <BarChart data={summaryData.all_stats}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                        <XAxis dataKey="name" stroke="#64748b" fontSize={10} />
                        <YAxis stroke="#64748b" fontSize={10} />
                        <Tooltip contentStyle={{backgroundColor: '#0f172a'}} />
                        <Legend />
                        <Bar dataKey="latest_temp" name="Temp (°C)" fill="#f97316" />
                        <Bar dataKey="latest_ph" name="pH" fill="#2dd4bf" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  
                  <div className="bg-red-900/20 border border-red-900 p-4 rounded-xl col-span-full">
                    <p className="text-sm font-bold text-red-400 flex items-center gap-2"><AlertTriangle className="w-4 h-4"/> Critical Sensors ({summaryData.summary.critical_count})</p>
                    <div className="mt-2 grid grid-cols-2 lg:grid-cols-4 gap-2">
                      {summaryData.summary.critical_sensors.map(s => <p key={s.sensor_id} className="text-xs text-slate-200">{s.name} - {s.latest_moisture}% Moisture</p>)}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SoilDashboard;
