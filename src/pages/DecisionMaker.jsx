import { useState, useRef } from 'react';
import Navbar from '../components/decision-maker/Navbar';
import TabsNav from '../components/decision-maker/TabsNav';
import IntelligenceCenter from '../components/decision-maker/IntelligenceCenter';
import PerformanceDashboard from '../components/decision-maker/PerformanceDashboard';
import PredictionDashboard from '../components/decision-maker/PredictionDashboard';
import SystemManagement from '../components/decision-maker/SystemManagement';
import Chatbot from '../components/decision-maker/Chatbot';

const DecisionMaker = () => {
  const [activeTab, setActiveTab] = useState('intelligence'); 
  
  const [sharedMetadata, setSharedGeoMetadata] = useState(null);
  const intelligenceRef = useRef(null);

  const handleChatbotData = (data) => {
    if (intelligenceRef.current) {
      intelligenceRef.current.loadChatbotResults(data);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-slate-950 font-sans overflow-hidden">
      
      <Navbar />
      <TabsNav activeTab={activeTab} setActiveTab={setActiveTab} />

      <main className="flex-1 relative overflow-hidden">
        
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
        <IntelligenceCenter 
          ref={intelligenceRef}
          isActive={activeTab === 'intelligence'} 
          onAnalysisComplete={(metadata) => setSharedGeoMetadata(metadata)}
        />
        
        <PerformanceDashboard 
          isActive={activeTab === 'dashboard'} 
          sharedMetadata={sharedMetadata}
        />

        {activeTab === 'prediction' && (
          <PredictionDashboard 
            isActive={activeTab === 'prediction'} 
            sharedMetadata={sharedMetadata}
          />

        )}
          {activeTab === 'management' && (
          <SystemManagement 
            isActive={activeTab === 'management'} 
          />


        )}
      </main>

      <Chatbot onDataLoaded={handleChatbotData} />
    </div>
  );
};

export default DecisionMaker;