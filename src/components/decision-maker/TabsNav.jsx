import React from 'react';
import { Map, BarChart3, Target, Shield } from 'lucide-react';

const TabsNav = ({ activeTab, setActiveTab }) => {
  return (
    <div className="bg-slate-900 border-b border-slate-800 px-6 flex gap-2 z-40 font-sans">
      <button
        onClick={() => setActiveTab('intelligence')}
        className={`flex items-center gap-2 px-6 py-3.5 font-bold text-xs uppercase tracking-wider transition-all ${
          activeTab === 'intelligence' 
            ? 'border-b-2 border-emerald-500 text-emerald-400 bg-slate-950/20' 
            : 'text-slate-400 hover:text-slate-200 hover:bg-slate-850/40'
        }`}
      >
        <Map className="w-4 h-4 text-emerald-450" />
        Intelligence Center
      </button>

      <button
        onClick={() => setActiveTab('dashboard')}
        className={`flex items-center gap-2 px-6 py-3.5 font-bold text-xs uppercase tracking-wider transition-all ${
          activeTab === 'dashboard' 
            ? 'border-b-2 border-emerald-500 text-emerald-400 bg-slate-950/20' 
            : 'text-slate-400 hover:text-slate-200 hover:bg-slate-850/40'
        }`}
      >
        <BarChart3 className="w-4 h-4 text-emerald-450" />
        Performance Dashboard
      </button>

      <button
        onClick={() => setActiveTab('prediction')}
        className={`flex items-center gap-2 px-6 py-3.5 font-bold text-xs uppercase tracking-wider transition-all ${
          activeTab === 'prediction' 
            ? 'border-b-2 border-emerald-500 text-emerald-400 bg-slate-950/20' 
            : 'text-slate-400 hover:text-slate-200 hover:bg-slate-850/40'
        }`}
      >
        <Target className="w-4 h-4 text-emerald-450" />
        Prediction Engine
      </button>

      <button
        onClick={() => setActiveTab('management')}
        className={`flex items-center gap-2 px-6 py-3.5 font-bold text-xs uppercase tracking-wider transition-all ${
          activeTab === 'management' 
            ? 'border-b-2 border-emerald-500 text-emerald-400 bg-slate-950/20' 
            : 'text-slate-400 hover:text-slate-200 hover:bg-slate-850/40'
        }`}
      >
        <Shield className="w-4 h-4 text-emerald-450" />
        System Controls
      </button>
    </div>
  );
};

export default TabsNav;