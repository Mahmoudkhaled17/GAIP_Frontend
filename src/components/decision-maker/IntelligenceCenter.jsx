import React, { useState, useEffect, forwardRef, useImperativeHandle } from 'react';
import axios from 'axios';
import MapSection from '../MapSection';
import { Calendar, TrendingUp, Search, Loader2, CheckCircle2, AlertTriangle, Wheat, Sprout, Building2, Activity, BarChart2, Percent, TrendingDown, FileDown} from 'lucide-react';

const IntelligenceCenter = forwardRef(({ isActive, onAnalysisComplete }, ref) => {
  const [startDate, setStartDate] = useState("2025-03-01");
  const [endDate, setEndDate] = useState("2025-03-28");
  const [loading, setLoading] = useState(false);
  const [geometry, setGeometry] = useState(null);
  const [sidebarWidth, setSidebarWidth] = useState(400); // Scalable width state
  
  // Results states
  const [results, setResults] = useState(null);
  const [vectorData, setVectorData] = useState({ crop: null, health: null });
  
  // Filtering states
  const [selectedCropCategories, setSelectedCropCategories] = useState(['Wheat', 'Corn', 'Non-Agricultural']);
  const [selectedHealthStatuses, setSelectedHealthStatuses] = useState(['Good Health', 'Median Health', 'Bad Health']);
  
  // Overlay visibility and opacity states (passed to MapSection)
  const [cropTileUrl, setCropTileUrl] = useState(null);
  const [healthTileUrl, setHealthTileUrl] = useState(null);
  const [mapThumbnailB64, setMapThumbnailB64] = useState(null);
  const [cropOpacity, setCropOpacity] = useState(0.75);
  const [healthOpacity, setHealthOpacity] = useState(0.70);
  const [cropVisible, setCropVisible] = useState(true);
  const [healthVisible, setHealthVisible] = useState(true);
  
  // Vector visibility states
  const [cropVectorVisible, setCropVectorVisible] = useState(true);
  const [healthVectorVisible, setHealthVectorVisible] = useState(true);
  
  // Map viewport states
  const [mapCenter, setMapCenter] = useState([30.565, 30.932]);
  const [mapZoom, setMapZoom] = useState(13);

  useImperativeHandle(ref, () => ({
    loadChatbotResults(data) {
      const { metadata, cropTileUrl, healthTileUrl, cropAreas, cropHealth } = data;

      if (metadata?.geometry) {
        setGeometry(metadata.geometry);
      }

      if (cropAreas && cropHealth) {
        setResults({ crop_areas_feddans: cropAreas, crop_health_feddans: cropHealth });
      }

      if (cropTileUrl) setCropTileUrl(cropTileUrl);
      if (healthTileUrl) setHealthTileUrl(healthTileUrl);

      if (metadata?.geometry?.length > 0) {
        let latSum = 0, lngSum = 0;
        metadata.geometry.forEach(p => { lngSum += p[0]; latSum += p[1]; });
        setMapCenter([latSum / metadata.geometry.length, lngSum / metadata.geometry.length]);
        setMapZoom(14);
      }

      if (onAnalysisComplete && metadata) {
        onAnalysisComplete(metadata);
      }
    }
  }));

  const handleGeometryCreated = (coords) => {
    setGeometry(coords);
  };

  const clearVectors = () => {
    setVectorData({ crop: null, health: null });
    setCropVectorVisible(false);
    setHealthVectorVisible(false);
  };

  const handleAnalyze = async () => {
    if (!geometry) {
      alert("Please draw an analysis boundary (polygon) on the map first!");
      return;
    }
    setLoading(true);
    setResults(null);
    setVectorData({ crop: null, health: null });
    
    const token = localStorage.getItem('token');
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const currentHost = window.location.hostname || "127.0.0.1";
    const payload = { testStartDate: startDate, testEndDate: endDate, geometry: geometry };

    try {
      // First API call: Classify
      const classifyResponse = await axios.post(`http://${currentHost}:8000/api/classify`, payload, { headers });
      const { crop_areas_feddans, crop_health_feddans, maps_urls, passed_metadata, map_thumbnail_base64 } = classifyResponse.data;
      
      setResults({ crop_areas_feddans, crop_health_feddans });
      if (maps_urls) {
        setCropTileUrl(maps_urls.crop_type_tiles || null);
        setHealthTileUrl(maps_urls.crop_health_tiles || null);
      }
      if (map_thumbnail_base64) setMapThumbnailB64(map_thumbnail_base64);
      if (onAnalysisComplete && passed_metadata) {
        onAnalysisComplete(passed_metadata);
      }
      
      // Secondary API call: Generate Vectors (Triggered only by button now)
      // Removed automatic trigger
      
      if (geometry && geometry.length > 0) {
        let latSum = 0, lngSum = 0;
        geometry.forEach(p => { lngSum += p[0]; latSum += p[1]; });
        setMapCenter([latSum / geometry.length, lngSum / geometry.length]);
        setMapZoom(14);
      }
    } catch (err) {
      console.error(err);
      alert("GeoAI Classification Pipeline execution failed. Please verify python server status.");
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateVectors = async () => {
    if (!geometry) {
      alert("Please draw an analysis boundary (polygon) on the map first!");
      return;
    }
    setLoading(true);
    
    const token = localStorage.getItem('token');
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const currentHost = window.location.hostname || "127.0.0.1";
    const payload = { testStartDate: startDate, testEndDate: endDate, geometry: geometry };

    try {
        const vectorResponse = await axios.post(`http://${currentHost}:8000/api/analysis/generate_vectors`, payload, { headers });
        const { crop_classification_geojson, vegetation_health_geojson } = vectorResponse.data;
        setVectorData({ crop: crop_classification_geojson, health: vegetation_health_geojson });
        setCropVectorVisible(true);
        setHealthVectorVisible(true);
    } catch (vectorErr) {
        console.error("Vector generation failed:", vectorErr);
        alert("Vector generation failed.");
    } finally {
        setLoading(false);
    }
  };

  const [reportLoading, setReportLoading] = useState(false);

  const handleDownloadReport = async () => {
    if (!results) return;
    setReportLoading(true);
    try {
      const token = localStorage.getItem('token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const currentHost = window.location.hostname || "127.0.0.1";
      const res = await axios.post(`http://${currentHost}:8000/api/report/generate`, {
        testStartDate: startDate,
        testEndDate: endDate,
        geometry: geometry,
        crop_areas: results.crop_areas_feddans,
        crop_health: results.crop_health_feddans,
        map_image_base64: mapThumbnailB64
      }, { headers, responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `crop_report_${startDate}_${endDate}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("PDF report failed:", err);
      alert("فشل إنشاء تقرير PDF");
    } finally {
      setReportLoading(false);
    }
  };

  // Drag handler for scaling sidebar width
  const startResize = (mouseDownEvent) => {
    mouseDownEvent.preventDefault();
    const startWidth = sidebarWidth;
    const startX = mouseDownEvent.clientX;

    const doDrag = (mouseMoveEvent) => {
      const deltaX = startX - mouseMoveEvent.clientX;
      const newWidth = startWidth + deltaX;
      if (newWidth > 320 && newWidth < 700) {
        setSidebarWidth(newWidth);
      }
    };

    const stopDrag = () => {
      document.removeEventListener('mousemove', doDrag);
      document.removeEventListener('mouseup', stopDrag);
    };

    document.addEventListener('mousemove', doDrag);
    document.addEventListener('mouseup', stopDrag);
  };

  const computeClassificationMetrics = () => {
    if (!results) return null;
    const wheat = results.crop_areas_feddans?.Wheat_1 || 0;
    const corn = results.crop_areas_feddans?.Corn_0 || 0;
    const nonAgri = results.crop_areas_feddans?.Non_agricultural_2 || 0;
    const total = wheat + corn + nonAgri || 1;
    const wheatPct = ((wheat / total) * 100).toFixed(1);
    const cornPct = ((corn / total) * 100).toFixed(1);
    const nonAgriPct = ((nonAgri / total) * 100).toFixed(1);
    const highH = results.crop_health_feddans?.High_Quality_Green || 0;
    const medH = results.crop_health_feddans?.Medium_Quality_Yellow || 0;
    const lowH = results.crop_health_feddans?.Low_Quality_Red || 0;
    const totalH = highH + medH + lowH || 1;
    const healthIndex = Math.round(((highH * 100) + (medH * 60) + (lowH * 20)) / totalH);
    const dominantCrop = wheat >= corn ? 'Wheat' : 'Corn';
    return { wheat, corn, nonAgri, total, wheatPct, cornPct, nonAgriPct, highH, medH, lowH, totalH, healthIndex, dominantCrop };
  };

  const metrics = computeClassificationMetrics();

  const getGrowthStage = (cropType, dateStr) => {
    if (!cropType || !dateStr) return "N/A";
    const end = new Date(dateStr);
    let plantingDate;

    if (cropType === 'Wheat') {
      const year = end.getMonth() >= 10 ? end.getFullYear() : end.getFullYear() - 1;
      plantingDate = new Date(`${year}-11-01`);
    } else if (cropType === 'Corn') {
      plantingDate = new Date(`${end.getFullYear()}-05-01`);
    } else {
      return "N/A";
    }

    const diffDays = Math.floor((end - plantingDate) / (1000 * 60 * 60 * 24));

    if (cropType === 'Wheat') {
      if (diffDays < 40) return "Seedling";
      if (diffDays < 90) return "Vegetative";
      return "Maturation";
    } else {
      if (diffDays < 30) return "Seedling";
      if (diffDays < 70) return "Vegetative";
      return "Maturation";
    }
  };

  if (!isActive) return null;

  return (
    <div className="absolute inset-0 flex bg-slate-950 font-sans text-slate-105 overflow-hidden">
      {/* PANEL 2: Live Map Canvas View (Dominates left screen viewport) */}
      <div className="flex-1 h-full relative">
          <MapSection
            center={mapCenter}
            zoom={mapZoom}
            onGeometryCreated={handleGeometryCreated}
            cropTileUrl={cropTileUrl}
            healthTileUrl={healthTileUrl}
            cropOpacity={cropOpacity}
            healthOpacity={healthOpacity}
            onCropOpacityChange={setCropOpacity}
            onHealthOpacityChange={setHealthOpacity}
            cropVisible={cropVisible}
            healthVisible={healthVisible}
            onCropVisibleChange={setCropVisible}
            onHealthVisibleChange={setHealthVisible}
            polygonGeometry={geometry}
            // Vector props
            cropGeoJSON={vectorData.crop}
            healthGeoJSON={vectorData.health}
            cropVectorVisible={cropVectorVisible}
            healthVectorVisible={healthVectorVisible}
            onCropVectorVisibleChange={setCropVectorVisible}
            onHealthVectorVisibleChange={setHealthVectorVisible}
            onClearVectors={clearVectors}
            selectedCropCategories={selectedCropCategories}
            onSelectedCropCategoriesChange={setSelectedCropCategories}
            selectedHealthStatuses={selectedHealthStatuses}
            onSelectedHealthStatusesChange={setSelectedHealthStatuses}
            onGenerateVectors={handleGenerateVectors}
            vectorDataLoaded={!!vectorData.crop || !!vectorData.health}
          />


        {/* Floating Drawing Instruction HUD */}
        {!geometry && (
          <div className="absolute top-8 left-8 z-40 bg-slate-900/90 backdrop-blur-md border border-emerald-500/30 text-white rounded-2xl px-6 py-4 flex items-center gap-4 shadow-2xl max-w-md pointer-events-none">
            <div className="bg-emerald-500/10 border border-emerald-500/40 p-2 rounded-xl text-emerald-400 animate-pulse">
              <Sprout className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-black uppercase tracking-wider text-emerald-400">GeoAI Boundary Required</p>
              <p className="text-[11px] text-slate-450 mt-0.5">Click the polygon drawing tool on the map to define field bounds.</p>
            </div>
          </div>
        )}
      </div>{/* PANEL 1: Control & Concept Analytics Panel (Fixed right-hand sidebar - width is resizable) */}
      <div 
        style={{ width: `${sidebarWidth}px` }}
        className="border-r border-slate-900 bg-slate-950/90 backdrop-blur-lg h-full flex flex-col shrink-0 text-right overflow-y-auto relative" 
        dir="rtl"
      >
        {/* Scalable resize handle on the left edge */}
        <div 
          onMouseDown={startResize}
          className="absolute top-0 left-0 w-1.5 h-full cursor-col-resize hover:bg-red-500/50 bg-slate-800 transition-colors z-50"
        />

        {/* HEADER: command center name */}
        <div className="p-8 border-b border-slate-900 bg-slate-950/60 pl-10">
          <h2 className="text-2xl font-black text-slate-100 uppercase tracking-wide mb-1 flex items-center gap-2">
            <span className="w-3.5 h-3.5 rounded-full bg-emerald-500 animate-pulse"></span>
            GeoAI Classification Console
          </h2>
          <p className="text-xs text-slate-400 uppercase tracking-widest font-mono">Agricultural Real-Time Telemetry Control</p>
        </div>

        {/* Date Inputs Form */}
        <div className="p-6 border-b border-slate-900 space-y-4">
  <div className="grid grid-cols-2 gap-3 text-slate-300">
    {/* Start Date */}
    <div className="space-y-1">
      <label className="block text-[10px] font-bold text-slate-400 uppercase">تاريخ البدء</label>
      <div className="relative">
        <input 
          type="date" 
          value={startDate} 
          onChange={(e) => setStartDate(e.target.value)}
          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500 transition-colors font-mono" 
        />
      </div>
    </div>
    
    {/* End Date */}
    <div className="space-y-1">
      <label className="block text-[10px] font-bold text-slate-400 uppercase">تاريخ الانتهاء</label>
      <div className="relative">
        <input 
          type="date" 
          value={endDate} 
          onChange={(e) => setEndDate(e.target.value)}
          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500 transition-colors font-mono" 
        />
      </div>
    </div>
  </div>

  {/* Action Button */}
  <button 
    onClick={handleAnalyze} 
    disabled={loading} 
    className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-800/80 text-white font-bold py-3 rounded-xl text-xs transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/20"
  >
    {loading ? (
      <>
        <Loader2 className="w-4 h-4 animate-spin text-emerald-200" />
        <span>جاري المعالجة...</span>
      </>
    ) : (
      <>
        <Search className="w-4 h-4" />
        <span>تشغيل تحليلات المحاصيل (Calculate)</span>
      </>
    )}
  </button>
      </div>

        {/* Premium High-Impact Metrics Output */}
        <div className="flex-1 p-8 space-y-8 pl-10">
          {metrics ? (
            <div className="space-y-8 animate-in fade-in duration-500">
              
              {/* HERO DATA LAYOUT: Massive Hyper-readable Hero Stats */}
              <div className="space-y-4">
                <h3 className="text-sm font-black text-slate-400 uppercase tracking-wider border-b border-slate-900 pb-2">
                  📊 مؤشرات الإنتاج الحالية للموسم
                </h3>
                
                <div className="grid grid-cols-1 gap-4">
                  {/* KPI 1: TOTAL AREA (Sublabeled with feddan unit) */}
                  <div className="bg-slate-900 border border-slate-800/60 p-5 rounded-2xl flex flex-col justify-between hover:border-emerald-500/20 transition-all text-right relative overflow-hidden group">
                    <div className="absolute top-0 left-0 w-1.5 h-full bg-emerald-500" />
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-sans">TOTAL AREA</span>
                    <div className="flex items-baseline justify-start gap-2 mt-2">
                      <span className="text-6xl font-black text-slate-100 tracking-tight font-mono">
                        {Math.round(metrics.total)}
                      </span>
                      <span className="text-sm font-bold text-slate-450 uppercase tracking-wider font-sans">feddan</span>
                    </div>
                  </div>


                  {/* KPI 2 & 3: CROP TYPE & GROWTH STAGE (Annual Progress card removed as requested) */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-slate-900 border border-slate-800/60 p-5 rounded-2xl flex flex-col justify-between hover:border-amber-500/20 transition-all text-right relative overflow-hidden">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-sans">CROP TYPE</span>
                      <div className="mt-3 flex items-center gap-2">
                        {metrics.dominantCrop === 'Wheat' ? (
                          <Wheat className="w-5 h-5 text-amber-550 shrink-0" />
                        ) : (
                          <Sprout className="w-5 h-5 text-emerald-450 shrink-0" />
                        )}
                        <span className="text-2xl font-black text-slate-100 tracking-wide">
                          {metrics.dominantCrop}
                        </span>
                      </div>
                    </div>

                    <div className="bg-slate-900 border border-slate-800/60 p-5 rounded-2xl flex flex-col justify-between hover:border-cyan-500/20 transition-all text-right relative overflow-hidden">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-sans">GROWTH STAGE</span>
                      <div className="mt-3 flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse" />
                        <span className="text-xl font-black text-cyan-400 tracking-wide">
                          {getGrowthStage(metrics.dominantCrop, endDate)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>{/* BLOCK 2: Crop Health Quality Index */}
              <div className="space-y-4">
                <h3 className="text-sm font-black text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Activity className="w-4 h-4 text-cyan-400" />
                  مؤشر جودة صحة النبات (NDVI Index)
                </h3>

                <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-slate-300 font-bold">معدل الحيوية العام للتربة</span>
                    <span className={`text-base font-black font-mono px-3 py-1 rounded-lg ${
                      metrics.healthIndex > 75 ? 'text-emerald-400 bg-emerald-950/50 border border-emerald-500/20' : 
                      metrics.healthIndex > 45 ? 'text-yellow-400 bg-yellow-950/50 border border-yellow-500/20' : 
                      'text-red-400 bg-red-950/50 border border-red-500/20'
                    }`}>
                      {metrics.healthIndex}%
                    </span>
                  </div>

                  <div className="w-full bg-slate-950 h-3 rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full transition-all duration-1000 ${
                        metrics.healthIndex > 75 ? 'bg-gradient-to-l from-emerald-500 to-teal-400' :
                        metrics.healthIndex > 45 ? 'bg-gradient-to-l from-yellow-500 to-amber-400' :
                        'bg-gradient-to-l from-red-500 to-orange-400'
                      }`}
                      style={{ width: `${metrics.healthIndex}%` }}
                    />
                  </div>

                  <div className="space-y-2 text-xs font-mono border-t border-slate-850 pt-4">
                    <div className="flex justify-between">
                      <span className="text-slate-400">🟢 جودة ممتازة (High Quality):</span>
                      <span className="text-slate-200 font-bold">{metrics.highH.toFixed(1)} ف ({((metrics.highH / metrics.totalH) * 100).toFixed(0)}%)</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">🟡 جودة متوسطة (Medium Quality):</span>
                      <span className="text-slate-200 font-bold">{metrics.medH.toFixed(1)} ف ({((metrics.medH / metrics.totalH) * 100).toFixed(0)}%)</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">🔴 جودة ضعيفة (Low Quality):</span>
                      <span className="text-slate-200 font-bold">{metrics.lowH.toFixed(1)} ف ({((metrics.lowH / metrics.totalH) * 100).toFixed(0)}%)</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* BLOCK 3: Area Percentage Distribution */}
              <div className="space-y-4">
                <h3 className="text-sm font-black text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Percent className="w-4 h-4 text-indigo-400" />
                  توزيع النسب المئوية للمساحة
                </h3>

                <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-4">
                  <div className="w-full bg-slate-950 h-3.5 rounded-full overflow-hidden flex">
                    <div style={{ width: `${metrics.wheatPct}%` }} className="bg-emerald-500 h-full" />
                    <div style={{ width: `${metrics.cornPct}%` }} className="bg-amber-500 h-full" />
                    <div style={{ width: `${metrics.nonAgriPct}%` }} className="bg-slate-700 h-full" />
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs font-mono">
                    <div className="space-y-1 text-center">
                      <span className="text-emerald-400 font-black text-sm block">{metrics.wheatPct}%</span>
                      <span className="text-slate-500 font-sans">القمح</span>
                    </div>
                    <div className="space-y-1 text-center">
                      <span className="text-amber-400 font-black text-sm block">{metrics.cornPct}%</span>
                      <span className="text-slate-500 font-sans">الذرة</span>
                    </div>
                    <div className="space-y-1 text-center font-sans">
                      <span className="text-slate-400 font-mono font-black text-sm block">{metrics.nonAgriPct}%</span>
                      <span className="text-slate-500">مباني</span>
                    </div>
                  </div>
                </div>
              </div>

              <button
                onClick={handleDownloadReport}
                disabled={reportLoading}
                className="w-full bg-slate-900 hover:bg-slate-800 border border-emerald-500/30 text-emerald-400 font-bold py-3 rounded-xl text-xs transition-all flex items-center justify-center gap-2 shadow-lg disabled:opacity-40"
              >
                {reportLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
                ) : (
                  <FileDown className="w-4 h-4" />
                )}
                <span>تحميل تقرير PDF</span>
              </button>

            </div>
          ) : (
            <div className="h-56 border border-dashed border-slate-900 rounded-3xl flex flex-col items-center justify-center text-slate-500 text-center p-6">
              <TrendingUp className="w-8 h-8 text-slate-600 mb-3" />
              <p className="text-sm font-black text-slate-400">بانتظار تحديد الحدود الجغرافية...</p>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">ارسم مضلعاً على خريطة القمر الصناعي ثم اضغط على زر التحليل لبدء الاستكشاف الحركي</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
});

export default IntelligenceCenter;