import { useState } from 'react';
import Navbar from '../components/field-engineer/Navbar';
import TabsNav from '../components/field-engineer/TabsNav';
import SensorMap from '../components/field-engineer/SensorMap';
import SoilDashboard from '../components/field-engineer/SoilDashboard';
import Chatbot from '../components/field-engineer/Chatbot';

const FieldEngineer = () => {
  const [activeTab, setActiveTab] = useState('sensors'); 

  return (
    <div className="flex flex-col h-screen bg-slate-950 font-sans overflow-hidden">
      
      <style>
        {`
          @keyframes slideFadeUp {
            from { opacity: 0; transform: translateY(20px); }
            to { opacity: 1; transform: translateY(0); }
          }
          .animate-card {
            animation: slideFadeUp 0.6s ease-out forwards;
            opacity: 0;
          }
          .delay-100 { animation-delay: 0.1s; }
          .delay-200 { animation-delay: 0.2s; }
          .delay-300 { animation-delay: 0.3s; }
          .leaflet-container { z-index: 10; }
        `}
      </style>

      <Navbar />
      <TabsNav activeTab={activeTab} setActiveTab={setActiveTab} />

      <main className="flex-1 relative overflow-hidden">
        <SensorMap isActive={activeTab === 'sensors'} />
        <SoilDashboard isActive={activeTab === 'soil-dashboard'} />
      </main>

      <Chatbot />
    </div>
  );
};

export default FieldEngineer;