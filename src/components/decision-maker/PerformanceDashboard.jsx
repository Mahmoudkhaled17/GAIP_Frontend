import React, { useEffect, useState, useRef } from 'react';
import axios from 'axios';
import { MapContainer, TileLayer, Polygon, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend 
} from 'recharts';
import { 
  TrendingUp, 
  TrendingDown, 
  Loader2, 
  RefreshCw, 
  Calendar, 
  Activity, 
  Table,
  Sparkles
} from 'lucide-react';

const PerformanceDashboard = ({ isActive, sharedMetadata }) => {
  const [loading, setLoading] = useState(false);
  const [chartData, setChartData] = useState(null);
  const [error, setError] = useState(null);
  const [geeTileUrl, setGeeTileUrl] = useState(null);
  
  // Track parameters of the last completed API call to prevent redundant requests
  const lastFetchedMetadataRef = useRef(null);

  // Default coordinates and dummy polygon
  const deltaCenter = [30.565, 30.932];
  const dummyPolygon = [
    [30.5814, 30.9212],
    [30.5789, 30.9177],
    [30.5750, 30.9250],
    [30.5814, 30.9212]
  ];

  const fetchComparisonData = async () => {
    if (!sharedMetadata) return;
    
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const currentHost = window.location.hostname || "127.0.0.1";

      const payload = {
        testStartDate: sharedMetadata.testStartDate,
        testEndDate: sharedMetadata.testEndDate,
        geometry: sharedMetadata.geometry
      };

      // Parallel API calls
      const [compareResponse, classifyResponse] = await Promise.all([
        axios.post(`http://${currentHost}:8000/api/compare`, payload, { headers }),
        axios.post(`http://${currentHost}:8000/api/classify`, payload, { headers })
      ]);

      if (classifyResponse.data?.maps_urls?.crop_type_tiles) {
        setGeeTileUrl(classifyResponse.data.maps_urls.crop_type_tiles);
      }

      if (compareResponse.data?.status === "success") {
        setChartData(compareResponse.data.comparison_report);
        lastFetchedMetadataRef.current = { ...sharedMetadata };
      } else {
        throw new Error("Invalid response format");
      }
    } catch (err) {
      console.error(err);
      setError("❌ Failed to fetch historical comparison data. Verify your python server connection.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isActive) return;
    if (!sharedMetadata) return;

    const paramsChanged = !lastFetchedMetadataRef.current ||
      lastFetchedMetadataRef.current.testStartDate !== sharedMetadata.testStartDate ||
      lastFetchedMetadataRef.current.testEndDate !== sharedMetadata.testEndDate ||
      JSON.stringify(lastFetchedMetadataRef.current.geometry) !== JSON.stringify(sharedMetadata.geometry);

    if (paramsChanged) {
      fetchComparisonData();
    }
  }, [isActive, sharedMetadata]);

  // Leaflet view panning handler
  const MapController = ({ center, zoom }) => {
    const map = useMap();
    useEffect(() => {
      if (center) {
        map.setView(center, zoom, { animate: true });
      }
    }, [center, zoom, map]);
    return null;
  };

  const getPolygonCenter = (geoCoords) => {
    if (!geoCoords || geoCoords.length === 0) return deltaCenter;
    let latSum = 0, lngSum = 0;
    geoCoords.forEach(p => {
      lngSum += p[0];
      latSum += p[1];
    });
    return [latSum / geoCoords.length, lngSum / geoCoords.length];
  };

  const hasGeometry = sharedMetadata?.geometry && sharedMetadata.geometry.length > 0;
  const currentCenter = hasGeometry ? getPolygonCenter(sharedMetadata.geometry) : deltaCenter;
  const currentZoom = hasGeometry ? 15 : 13;

  // Compile datasets for Recharts
  const getProcessedData = () => {
    if (!chartData) return [];
    
    return Object.entries(chartData)
      .map(([key, value]) => {
        const year = key.replace('Year_', '');
        const wheat = value.crop_areas_feddans?.Wheat_1 || 0;
        const corn = value.crop_areas_feddans?.Corn_0 || 0;
        const nonAgri = value.crop_areas_feddans?.Non_agricultural_2 || 0;
        
        const totalArea = wheat + corn + nonAgri;
        const agriArea = wheat + corn;

        // NDVI breakdowns
        const highH = value.crop_health_feddans?.High_Quality_Green || 0;
        const medH = value.crop_health_feddans?.Medium_Quality_Yellow || 0;
        const lowH = value.crop_health_feddans?.Low_Quality_Red || 0;
        const totalVeg = highH + medH + lowH || 1;
        const healthIndex = Math.round(((highH * 100) + (medH * 60) + (lowH * 20)) / totalVeg);

        const wheatYield = wheat * 2.8;
        const cornYield = corn * 3.5;
        const totalYield = wheatYield + cornYield;

        return {
          name: year,
          wheat: parseFloat(wheat.toFixed(1)),
          corn: parseFloat(corn.toFixed(1)),
          nonAgri: parseFloat(nonAgri.toFixed(1)),
          totalArea: parseFloat(totalArea.toFixed(1)),
          agriArea: parseFloat(agriArea.toFixed(1)),
          healthIndex: healthIndex,
          highH: parseFloat(highH.toFixed(1)),
          medH: parseFloat(medH.toFixed(1)),
          lowH: parseFloat(lowH.toFixed(1)),
          wheatYield: Math.round(wheatYield),
          cornYield: Math.round(cornYield),
          totalYield: Math.round(totalYield)
        };
      })
      .sort((a, b) => parseInt(a.name) - parseInt(b.name));
  };

  const formattedChartData = getProcessedData();

  // YoY Fluctuations calculations
  const calculateFluctuations = () => {
    if (formattedChartData.length === 0) return [];

    const report = [];
    for (let i = 0; i < formattedChartData.length; i++) {
      const curr = formattedChartData[i];
      let diffText = '—';
      let type = 'neutral';

      if (i > 0) {
        const prev = formattedChartData[i - 1];
        const prevYield = prev.totalYield || 1;
        const diff = ((curr.totalYield - prev.totalYield) / prevYield) * 100;
        
        diffText = diff > 0 ? `+${diff.toFixed(1)}%` : `${diff.toFixed(1)}%`;
        type = diff > 0 ? 'positive' : diff < 0 ? 'negative' : 'neutral';
      }

      report.push({
        year: curr.name,
        totalArea: curr.totalArea,
        agriArea: curr.agriArea,
        wheatArea: curr.wheat,
        wheatYield: curr.wheatYield,
        cornArea: curr.corn,
        cornYield: curr.cornYield,
        nonAgriArea: curr.nonAgri,
        healthIndex: curr.healthIndex,
        highH: curr.highH,
        medH: curr.medH,
        lowH: curr.lowH,
        totalYield: curr.totalYield,
        yoyChange: diffText,
        yoyType: type
      });
    }
    return report;
  };

  const fluctuationTable = calculateFluctuations();

  if (!isActive) return null;

  return (
    <div className="absolute inset-0 bg-slate-950 p-8 lg:p-10 overflow-y-auto font-sans text-slate-100" dir="rtl">
      
      {/* Background Neon Grid */}
      <div className="absolute inset-0 opacity-[0.02] pointer-events-none" style={{ backgroundImage: 'radial-gradient(#10b981 1.5px, transparent 1.5px)', backgroundSize: '24px 24px' }}></div>

      <div className="max-w-7xl mx-auto space-y-8 relative z-10">
        
        {/* HEADER AREA */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-slate-900 pb-6 gap-4">
          <div className="text-right">
            <h2 className="text-3xl font-black text-slate-100 uppercase tracking-wide flex items-center gap-3">
              <Sparkles className="w-7 h-7 text-emerald-400 animate-pulse" />
              لوحة المقارنة الإحصائية التاريخية والتقلابات السنوية
            </h2>
            <p className="text-sm text-slate-400 font-mono mt-1">Multi-diagram spatial analysis comparing 3 years temporal changes and vegetation indexes</p>
          </div>

          {sharedMetadata && (
            <button
              onClick={fetchComparisonData}
              disabled={loading}
              className="flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-900 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-950/40 hover:border-emerald-500/50 disabled:opacity-40 transition-all font-black text-sm shadow-xl"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh Comparative Data
            </button>
          )}
        </div>

        {/* Caching Status Log */}
        {!loading && chartData && (
          <div className="text-xs text-slate-500 font-mono tracking-wider text-left -mt-5">
            DATABASE SESSION STATE: CACHED (Optimized tab-switching. Redundant requests bypassed)
          </div>
        )}

        {/* Dashboard Content Container */}
        {!sharedMetadata ? (
          <div className="border border-dashed border-slate-900 rounded-3xl p-20 text-center text-slate-500 max-w-2xl mx-auto flex flex-col items-center justify-center gap-4">
            <Calendar className="w-12 h-12 text-slate-750" />
            <p className="text-lg font-black text-slate-400">بانتظار تصنيف الحقول في لوحة الـ Intelligence Center</p>
            <p className="text-sm text-slate-600 leading-relaxed">
              يرجى رسم حدود حقل والضغط على "Calculate Crop Map" لتغذية هذه اللوحة التاريخية وتحليل التقلبات المقارنة للسنوات السابقة فوراً.
            </p>
          </div>
        ) : (
          <div className="space-y-8 animate-in fade-in duration-400">
            
            {/* ADVANCED MULTI-PLOT SUITE: 4-Grid Dashboard Cockpit */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-8 relative">
              
              {loading && (
                <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-[3px] z-30 flex items-center justify-center rounded-3xl">
                  <div className="flex items-center gap-3 bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl">
                    <Loader2 className="w-7 h-7 text-emerald-455 animate-spin" />
                    <span className="text-sm font-black font-mono text-slate-205">Fetching multi-year spatial grids...</span>
                  </div>
                </div>
              )}

              {/* PLOT 1: Crop Type Area Comparison (Stacked BarChart) */}
              <div className="bg-slate-900/60 border border-slate-850 p-6 rounded-2xl shadow-xl backdrop-blur-sm flex flex-col h-[400px]">
                <h3 className="text-sm font-black text-slate-350 uppercase tracking-wider mb-4 flex items-center gap-2">
                  <span className="w-2 h-2 bg-emerald-500 rounded-full"></span>
                  تغير هيكل المحاصيل والمساحة (فدان)
                </h3>
                <div className="flex-1 w-full text-xs font-mono">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={formattedChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" opacity={0.3} />
                      <XAxis dataKey="name" stroke="#64748b" tickLine={false} style={{ fontSize: '11px', fontWeight: 'bold' }} />
                      <YAxis stroke="#64748b" tickLine={false} style={{ fontSize: '11px', fontWeight: 'bold' }} />
                      <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', color: '#f8fafc', fontSize: '12px', textAlign: 'right' }} />
                      <Legend iconSize={8} iconType="circle" style={{ fontSize: '12px' }} />
                      <Bar name="🌾 القمح" dataKey="wheat" fill="#10b981" radius={[4, 4, 0, 0]} />
                      <Bar name="🌽 الذرة" dataKey="corn" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                      <Bar name="🏢 غير زراعي" dataKey="nonAgri" fill="#64748b" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* PLOT 2: Health Detection & Quality Compare (Stacked BarChart for High, Med, Low quality) */}
              <div className="bg-slate-900/60 border border-slate-850 p-6 rounded-2xl shadow-xl backdrop-blur-sm flex flex-col h-[400px]">
                <h3 className="text-sm font-black text-slate-350 uppercase tracking-wider mb-4 flex items-center gap-2">
                  <span className="w-2 h-2 bg-cyan-400 rounded-full"></span>
                  تغير مستويات جودة وصحة المحاصيل (NDVI)
                </h3>
                <div className="flex-1 w-full text-xs font-mono">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={formattedChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" opacity={0.3} />
                      <XAxis dataKey="name" stroke="#64748b" tickLine={false} style={{ fontSize: '11px', fontWeight: 'bold' }} />
                      <YAxis stroke="#64748b" tickLine={false} style={{ fontSize: '11px', fontWeight: 'bold' }} />
                      <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', color: '#f8fafc', fontSize: '12px', textAlign: 'right' }} />
                      <Legend iconSize={8} iconType="circle" style={{ fontSize: '12px' }} />
                      <Bar name="🟢 جودة ممتازة" dataKey="highH" stackId="a" fill="#10b981" />
                      <Bar name="🟡 جودة متوسطة" dataKey="medH" stackId="a" fill="#eab308" />
                      <Bar name="🔴 جودة ضعيفة" dataKey="lowH" stackId="a" fill="#ef4444" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* PLOT 3: Total Agricultural Footprint Trend (AreaChart) */}
              <div className="bg-slate-900/60 border border-slate-850 p-6 rounded-2xl shadow-xl backdrop-blur-sm flex flex-col h-[400px]">
                <h3 className="text-sm font-black text-slate-350 uppercase tracking-wider mb-4 flex items-center gap-2">
                  <span className="w-2 h-2 bg-indigo-500 rounded-full"></span>
                  مسار إجمالي الرقعة الزراعية النشطة (فدان)
                </h3>
                <div className="flex-1 w-full text-xs font-mono">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={formattedChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorAgri" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#818cf8" stopOpacity={0.25}/>
                          <stop offset="95%" stopColor="#818cf8" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" opacity={0.3} />
                      <XAxis dataKey="name" stroke="#64748b" tickLine={false} style={{ fontSize: '11px', fontWeight: 'bold' }} />
                      <YAxis stroke="#64748b" tickLine={false} style={{ fontSize: '11px', fontWeight: 'bold' }} />
                      <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', color: '#f8fafc', fontSize: '12px', textAlign: 'right' }} />
                      <Legend iconSize={8} iconType="circle" style={{ fontSize: '12px' }} />
                      <Area 
                        type="monotone" 
                        name="🌾 الرقعة الزراعية الكلية" 
                        dataKey="agriArea" 
                        stroke="#6366f1" 
                        strokeWidth={3}
                        fillOpacity={1} 
                        fill="url(#colorAgri)" 
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* MAP CONTEXT: Leaflet Map Viewer */}
              <div className="bg-slate-900/60 border border-slate-850 p-2 rounded-2xl shadow-xl h-[400px] relative overflow-hidden">
                <span className="absolute top-4 left-4 z-40 bg-slate-900/90 backdrop-blur-sm text-[10px] font-bold text-slate-400 px-3 py-1.5 rounded-lg border border-slate-800 shadow-md uppercase tracking-wider font-mono">
                  Interactive Context Map
                </span>
                
                <MapContainer center={currentCenter} zoom={currentZoom} className="h-full w-full rounded-xl z-10" zoomControl={false}>
                  <MapController center={currentCenter} zoom={currentZoom} />
                  {geeTileUrl ? (
                    <TileLayer url={geeTileUrl} maxZoom={20} attribution="&copy; Google Earth Engine" />
                  ) : (
                    <TileLayer url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}" maxZoom={20} />
                  )}
                  <Polygon 
                    positions={hasGeometry ? sharedMetadata.geometry.map(p => [p[1], p[0]]) : dummyPolygon} 
                    pathOptions={{ color: '#eab308', fillColor: 'transparent', weight: 2.5 }} 
                  />
                </MapContainer>
              </div>

            </div>

            {/* BLOCK 2: Crop Type Fluctuations Table */}
            <div className="bg-slate-900/60 border border-slate-850 p-6 rounded-2xl shadow-xl backdrop-blur-sm space-y-4">
              <div className="flex items-center gap-3 border-b border-slate-850 pb-4">
                <Table className="w-5 h-5 text-emerald-450" />
                <h3 className="text-base font-black text-slate-200 uppercase tracking-wider">
                  جدول قياس ومراقبة التغير التاريخي والإنتاجية (3 سنوات)
                </h3>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs text-slate-300 font-sans border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-500 font-black text-[10px] uppercase tracking-wider">
                      <th className="py-4 px-4">موسم الزراعة</th>
                      <th className="py-4 px-4">إجمالي المساحة (فدان)</th>
                      <th className="py-4 px-4 text-emerald-400">الرقعة الزراعية (فدان)</th>
                      <th className="py-4 px-4">القمح (فدان / طن)</th>
                      <th className="py-4 px-4">الذرة (فدان / طن)</th>
                      <th className="py-4 px-4">غير زراعي (فدان)</th>
                      <th className="py-4 px-4 text-left">معدل التذبذب (YoY)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {fluctuationTable.length === 0 ? (
                      <tr>
                        <td colSpan="7" className="py-10 text-center text-slate-500 font-mono text-sm">
                          NO DATA AVAILABLE
                        </td>
                      </tr>
                    ) : (
                      fluctuationTable.map((row) => (
                        <tr key={row.year} className="border-b border-slate-855 hover:bg-slate-900/60 transition-colors font-mono text-sm">
                          <td className="py-4.5 px-4 font-sans font-extrabold text-slate-200">موسم {row.year}</td>
                          <td className="py-4.5 px-4 font-black">{row.totalArea} ف</td>
                          <td className="py-4.5 px-4 text-emerald-400 font-bold">{row.agriArea} ف</td>
                          <td className="py-4.5 px-4">
                            <span className="text-slate-300">{row.wheatArea} ف</span>
                            <span className="text-slate-500 mx-1">/</span>
                            <span className="text-emerald-450 font-bold">{row.wheatYield} طن</span>
                          </td>
                          <td className="py-4.5 px-4">
                            <span className="text-slate-300">{row.cornArea} ف</span>
                            <span className="text-slate-500 mx-1">/</span>
                            <span className="text-amber-400 font-bold">{row.cornYield} طن</span>
                          </td>
                          <td className="py-4.5 px-4 text-slate-450">{row.nonAgriArea} ف</td>
                          <td className="py-4.5 px-4 text-left">
                            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-black ${
                              row.yoyType === 'positive' ? 'bg-emerald-950 text-emerald-400 border border-emerald-500/20' :
                              row.yoyType === 'negative' ? 'bg-red-950/80 text-red-400 border border-red-500/20' :
                              'bg-slate-950 text-slate-500'
                            }`}>
                              {row.yoyType === 'positive' && <TrendingUp className="w-3.5 h-3.5" />}
                              {row.yoyType === 'negative' && <TrendingDown className="w-3.5 h-3.5" />}
                              {row.yoyChange}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* BLOCK 3: Crop Health (NDVI) Quality Comparison Table */}
            <div className="bg-slate-900/60 border border-slate-850 p-6 rounded-2xl shadow-xl backdrop-blur-sm space-y-4">
              <div className="flex items-center gap-3 border-b border-slate-855 pb-4">
                <Activity className="w-5 h-5 text-cyan-400 animate-pulse" />
                <h3 className="text-base font-black text-slate-200 uppercase tracking-wider">
                  جدول مقارنة جودة المحاصيل وصحة النبات (NDVI) في السنين الثلاثة
                </h3>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs text-slate-300 font-sans border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-500 font-black text-[10px] uppercase tracking-wider">
                      <th className="py-4 px-4">موسم الزراعة</th>
                      <th className="py-4 px-4 text-emerald-400">🟢 جودة ممتازة (فدان)</th>
                      <th className="py-4 px-4 text-yellow-450">🟡 جودة متوسطة (فدان)</th>
                      <th className="py-4 px-4 text-red-450">🔴 جودة ضعيفة (فدان)</th>
                      <th className="py-4 px-4 text-cyan-400">مؤشر الصحة العام (Health Index)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {fluctuationTable.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="py-10 text-center text-slate-500 font-mono text-sm">
                          NO DATA AVAILABLE
                        </td>
                      </tr>
                    ) : (
                      fluctuationTable.map((row) => (
                        <tr key={row.year} className="border-b border-slate-855 hover:bg-slate-900/60 transition-colors font-mono text-sm">
                          <td className="py-4.5 px-4 font-sans font-extrabold text-slate-200">موسم {row.year}</td>
                          <td className="py-4.5 px-4 text-emerald-400 font-bold">{row.highH} فدان</td>
                          <td className="py-4.5 px-4 text-yellow-400 font-bold">{row.medH} فدان</td>
                          <td className="py-4.5 px-4 text-red-400 font-bold">{row.lowH} فدان</td>
                          <td className="py-4.5 px-4 text-cyan-400 font-black">{row.healthIndex}%</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}

      </div>
    </div>
  );
};

export default PerformanceDashboard;
