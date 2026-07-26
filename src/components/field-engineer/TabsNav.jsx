import React from 'react';
import { Radio, BarChart4 } from 'lucide-react';

const TabsNav = ({ activeTab, setActiveTab }) => {
  return (
    <div className="bg-slate-900 border-b border-slate-800 px-6 flex gap-2 z-40 font-sans">
      <button
        onClick={() => setActiveTab('sensors')}
        className={`flex items-center gap-2 px-6 py-3.5 font-bold text-xs uppercase tracking-wider transition-all ${
          activeTab === 'sensors' 
            ? 'border-b-2 border-emerald-500 text-emerald-400 bg-slate-950/20' 
            : 'text-slate-400 hover:text-slate-200 hover:bg-slate-850/40'
        }`}
      >
        <Radio className="w-4 h-4 text-emerald-450" />
        Sensor Network & Ops
      </button>
      <button
        onClick={() => setActiveTab('soil-dashboard')}
        className={`flex items-center gap-2 px-6 py-3.5 font-bold text-xs uppercase tracking-wider transition-all ${
          activeTab === 'soil-dashboard' 
            ? 'border-b-2 border-emerald-500 text-emerald-400 bg-slate-950/20' 
            : 'text-slate-400 hover:text-slate-200 hover:bg-slate-850/40'
        }`}
      >
        <BarChart4 className="w-4 h-4 text-emerald-450" />
        Soil Analytics
      </button>
    </div>
  );
};

export default TabsNav;