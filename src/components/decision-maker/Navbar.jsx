import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Leaf, LogOut, Compass } from 'lucide-react';

const Navbar = () => {
  const navigate = useNavigate();

  const handleSignOut = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user_info');
    navigate('/');
  };

  return (
    <header className="bg-slate-900 border-b border-slate-800 text-slate-100 px-6 py-3.5 flex justify-between items-center z-50 shadow-lg font-sans">
      <div className="flex items-center gap-3">
        <div className="bg-emerald-950 p-2.5 rounded-xl border border-emerald-500/20 text-emerald-400">
          <Leaf className="w-5 h-5 animate-pulse" />
        </div>
        <div>
          <h1 className="font-extrabold text-sm uppercase tracking-wider text-slate-200">Wall-E GAIP</h1>
          <p className="text-[9px] text-slate-400 uppercase tracking-widest font-mono">Geospatial Agricultural Intelligence</p>
        </div>
      </div>
      
      <div className="flex items-center gap-6">
        <div className="text-right">
          <p className="font-bold text-xs text-slate-200">Decision Maker</p>
          <p className="text-[10px] text-slate-400 font-mono">WFP Operations Gateway</p>
        </div>

        <Link 
          to="/iot-simulator"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-500/25 bg-emerald-950/40 hover:bg-emerald-950 text-xs text-emerald-455 transition-all font-medium"
        >
          <Compass className="w-3.5 h-3.5" />
          IoT Simulator
        </Link>

        <button 
          onClick={handleSignOut} 
          className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors"
        >
          <LogOut className="w-4 h-4 text-slate-500" />
          <span className="text-xs font-semibold">Sign Out</span>
        </button>
      </div>
    </header>
  );
};

export default Navbar;