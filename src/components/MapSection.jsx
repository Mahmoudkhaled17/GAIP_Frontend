import React, { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, Polygon, useMap, GeoJSON } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet-draw';
import 'leaflet-draw/dist/leaflet.draw.css';
import { Sliders, Eye, EyeOff, Layers, MapPin, X } from 'lucide-react';

// Fix Leaflet Default Icon issue
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';
let DefaultIcon = L.icon({
  iconUrl: icon,
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;

// Custom styling for Leaflet Draw
const drawStyle = {
  color: '#f59e0b', // Amber-500
  fillColor: '#f59e0b',
  fillOpacity: 0.2,
  weight: 2
};

// Leaflet draw controls integration
const DrawHandler = ({ onGeometryCreated }) => {
  const map = useMap();
  const drawnItems = useRef(new L.FeatureGroup());

  useEffect(() => {
    map.addLayer(drawnItems.current);

    const drawControl = new L.Control.Draw({
      draw: {
        polygon: {
          allowIntersection: false,
          shapeOptions: drawStyle
        },
        rectangle: false,
        circle: false,
        circlemarker: false,
        marker: false,
        polyline: false,
      },
      edit: {
        featureGroup: drawnItems.current,
        remove: true
      }
    });

    map.addControl(drawControl);

    const handleCreated = (e) => {
      drawnItems.current.clearLayers();
      const layer = e.layer;
      drawnItems.current.addLayer(layer);

      const latlngs = layer.getLatLngs()[0];
      const coords = latlngs.map(p => [p.lng, p.lat]);
      coords.push(coords[0]);
      onGeometryCreated(coords);
    };

    map.on(L.Draw.Event.CREATED, handleCreated);
    map.on(L.Draw.Event.DELETED, () => drawnItems.current.clearLayers());

    return () => {
      map.removeControl(drawControl);
      map.off(L.Draw.Event.CREATED, handleCreated);
      map.off(L.Draw.Event.DELETED);
    };
  }, [map, onGeometryCreated]);

  return null;
};

// View panning controller
const MapController = ({ center, zoom }) => {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.flyTo(center, zoom, { animate: true, duration: 1.5 });
    }
  }, [center, zoom, map]);
  return null;
};

const MapSection = ({
  center = [30.565, 30.932],
  zoom = 12,
  onGeometryCreated,
  cropTileUrl,
  healthTileUrl,
  cropOpacity = 0.7,
  healthOpacity = 0.7,
  onCropOpacityChange,
  onHealthOpacityChange,
  cropVisible = true,
  healthVisible = true,
  onCropVisibleChange,
  onHealthVisibleChange,
  showDrawControls = true,
  polygonGeometry = null,
  cropGeoJSON = null,
  healthGeoJSON = null,
  cropVectorVisible = true,
  healthVectorVisible = true,
  onCropVectorVisibleChange,
  onHealthVectorVisibleChange,
  onClearVectors,
  selectedCropCategories,
  onSelectedCropCategoriesChange,
  selectedHealthStatuses,
  onSelectedHealthStatusesChange,
  onGenerateVectors,
  vectorDataLoaded,
  children
}) => {
  const filterGeoJSON = (data, field, values) => {
    if (!data) return null;
    return {
      ...data,
      features: data.features.filter(f => values.includes(f.properties[field]))
    };
  };

  const filteredCropGeoJSON = filterGeoJSON(cropGeoJSON, 'category', selectedCropCategories);
  const filteredHealthGeoJSON = filterGeoJSON(healthGeoJSON, 'health_status', selectedHealthStatuses);

  // Helper to determine if we are in vector mode
  const isVectorMode = (cropGeoJSON || healthGeoJSON) && (cropVectorVisible || healthVectorVisible);

  return (
    <div className="w-full h-full relative rounded-2xl overflow-hidden border border-slate-800 bg-slate-950">
      <MapContainer
        center={center}
        zoom={zoom}
        className="w-full h-full z-10"
        zoomControl={false}
      >
        <TileLayer
          url="https://{s}.google.com/vt/lyrs=s,h&x={x}&y={y}&z={z}"
          maxZoom={20}
          subdomains={['mt0', 'mt1', 'mt2', 'mt3']}
          attribution="&copy; Google Satellite"
        />

        {/* Dynamic GEE Crop Classification Layer - Only show if NOT in vector mode */}
        {!isVectorMode && cropTileUrl && cropVisible && (
          <TileLayer
            url={cropTileUrl}
            opacity={cropOpacity}
            zIndex={15}
            maxZoom={20}
          />
        )}

        {/* Dynamic GEE Crop Health (NDVI) Layer - Only show if NOT in vector mode */}
        {!isVectorMode && healthTileUrl && healthVisible && (
          <TileLayer
            url={healthTileUrl}
            opacity={healthOpacity}
            zIndex={16}
            maxZoom={20}
          />
        )}

        {/* Vector Layers */}
        {cropGeoJSON && cropVectorVisible && (
          <GeoJSON 
            key={`crop-${JSON.stringify(selectedCropCategories)}`}
            data={filteredCropGeoJSON} 
            style={feature => ({ color: feature.properties.color, weight: 1, fillOpacity: 0.5 })} 
          />
        )}
        {healthGeoJSON && healthVectorVisible && (
          <GeoJSON 
            key={`health-${JSON.stringify(selectedHealthStatuses)}`}
            data={filteredHealthGeoJSON} 
            style={feature => ({ color: feature.properties.color, weight: 1, fillOpacity: 0.5 })} 
          />
        )}

        {polygonGeometry && polygonGeometry.length > 0 && (
          <Polygon
            positions={polygonGeometry.map(p => [p[1], p[0]])}
            pathOptions={{
              color: '#f59e0b',
              fillColor: 'transparent',
              weight: 2.5
            }}
          />
        )}

        {showDrawControls && <DrawHandler onGeometryCreated={onGeometryCreated} />}
        <MapController center={center} zoom={zoom} />
        {children}
      </MapContainer>

      {/* Raster Legend */}
      {(cropTileUrl || healthTileUrl) && (
        <div className="absolute bottom-6 left-6 z-40 bg-slate-900/90 backdrop-blur-md border border-slate-700 text-white rounded-xl p-4 w-60 shadow-2xl font-sans text-right" dir="rtl">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-2 border-b border-slate-800 pb-1">تحكم الطبقات (Raster)</h3>
          {cropTileUrl && (
            <div className="space-y-1 mb-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-emerald-400">تصنيف المحصول</span>
                <button onClick={() => onCropVisibleChange(!cropVisible)}>{cropVisible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5 text-slate-600" />}</button>
              </div>
              <input type="range" min="0" max="1" step="0.1" value={cropOpacity} onChange={(e) => onCropOpacityChange(parseFloat(e.target.value))} className="w-full h-1 bg-slate-700 rounded-lg cursor-pointer" />
            </div>
          )}
          {healthTileUrl && (
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-cyan-400">صحة النبات (NDVI)</span>
                <button onClick={() => onHealthVisibleChange(!healthVisible)}>{healthVisible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5 text-slate-600" />}</button>
              </div>
              <input type="range" min="0" max="1" step="0.1" value={healthOpacity} onChange={(e) => onHealthOpacityChange(parseFloat(e.target.value))} className="w-full h-1 bg-slate-700 rounded-lg cursor-pointer" />
            </div>
          )}
          {!vectorDataLoaded && (
            <button onClick={onGenerateVectors} className="w-full mt-3 bg-emerald-700 hover:bg-emerald-600 text-white text-[10px] py-1.5 rounded">تحويل إلى متجهات</button>
          )}
        </div>
      )}

      {/* Vector Legend */}
      {vectorDataLoaded && (cropGeoJSON || healthGeoJSON) && (
        <div className="absolute bottom-6 right-6 z-40 bg-slate-900/90 backdrop-blur-md border border-emerald-500/20 text-white rounded-xl p-4 w-72 shadow-2xl font-sans text-right" dir="rtl">
          <div className="flex items-center justify-between mb-3 border-b border-slate-800 pb-1">
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400">تحكم المتجهات</h3>
            <button onClick={onClearVectors} className="text-[10px] bg-red-950/50 text-red-400 px-2 py-0.5 rounded hover:bg-red-900">مسح</button>
          </div>
          <div className="space-y-3">
            {cropGeoJSON && (
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-emerald-300">تصنيف المحاصيل</span>
                  <button onClick={() => onCropVectorVisibleChange(!cropVectorVisible)}>{cropVectorVisible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5 text-slate-600" />}</button>
                </div>
                <div className="flex flex-wrap gap-1">
                  {['Wheat', 'Corn', 'Non-Agricultural'].map(cat => (
                    <button key={cat} onClick={() => onSelectedCropCategoriesChange(selectedCropCategories.includes(cat) ? selectedCropCategories.filter(c => c !== cat) : [...selectedCropCategories, cat])} className={`text-[10px] px-1.5 py-0.5 rounded ${selectedCropCategories.includes(cat) ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-400'}`}>
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {healthGeoJSON && (
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-cyan-300">حالة الصحة</span>
                  <button onClick={() => onHealthVectorVisibleChange(!healthVectorVisible)}>{healthVectorVisible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5 text-slate-600" />}</button>
                </div>
                <div className="flex flex-wrap gap-1">
                  {['Good Health', 'Median Health', 'Bad Health'].map(status => (
                    <button key={status} onClick={() => onSelectedHealthStatusesChange(selectedHealthStatuses.includes(status) ? selectedHealthStatuses.filter(s => s !== status) : [...selectedHealthStatuses, status])} className={`text-[10px] px-1.5 py-0.5 rounded ${selectedHealthStatuses.includes(status) ? 'bg-cyan-600 text-white' : 'bg-slate-800 text-slate-400'}`}>
                      {status}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
};

export default MapSection;
