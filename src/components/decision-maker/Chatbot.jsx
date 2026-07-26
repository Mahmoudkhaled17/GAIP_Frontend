import { useState } from 'react';
import axios from 'axios'; 
import { Leaf, MessageSquare, X, Send, Loader2 } from 'lucide-react';

const Chatbot = ({ onDataLoaded }) => {
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [message, setMessage] = useState('');
  
  const [chatHistory, setChatHistory] = useState([
    { sender: 'bot', text: "أهلاً بك يا فندم! أنا مساعد الـ GeoAI ومستشعرات الفضاء. اكتب لي المحصول (قمح أو ذرة) والمحافظة أو المركز والسنة المطلوب جردها حياً!" }
  ]);
  const [loading, setLoading] = useState(false);

  // 🚀 [التصحيح الرياضي والجغرافي الساحر لمنع الـ 422]
  const triggerGeospatialAnalysis = async (geoPayload) => {
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };
      const currentHost = window.location.hostname || "127.0.0.1";

      // 🎯 1. عكس ترتيب المصفوفة الراجعة من الشات بوت [lat, lng] لتصبح [lng, lat] المتوافقة مع السيرفر والخرائط
      const correctedCoords = geoPayload.geometry.map(point => [point[1], point[0]]);

      // 🎯 2. ضبط الهيكل والمسميات بالملي طبقاً للـ Schema المتوقعة في السيرفر الأصلي بمشروعك
      const strictServerPayload = {
        testStartDate: geoPayload.testStartDate,
        testEndDate: geoPayload.testEndDate,
        geometry: correctedCoords
      };

      // 1. إطلاق طلب التصنيف الزراعي السحابي حياً
      const classifyRes = await axios.post(`http://${currentHost}:8000/api/classify`, strictServerPayload, { headers });
      
      // 2. إطلاق طلب المقارنة التاريخية للـ 3 سنوات بالتوازي
      const compareRes = await axios.post(`http://${currentHost}:8000/api/compare`, strictServerPayload, { headers });

      // حقن البيانات حياً وتمريرها للأب لتحديث الكروت، والـ Auto Zoom، والـ GEE Map الملونة!
      const classifyData = classifyRes.data;
      if (onDataLoaded) {
        onDataLoaded({
          metadata: strictServerPayload,
          cropTileUrl: classifyData?.maps_urls?.crop_type_tiles,
          healthTileUrl: classifyData?.maps_urls?.crop_health_tiles,
          cropAreas: classifyData?.crop_areas_feddans,
          cropHealth: classifyData?.crop_health_feddans,
          comparisonReport: compareRes.data?.comparison_report
        });
      }

      // عرض رسالة نجاح بالنتائج في الشات
      const areas = classifyData?.crop_areas_feddans;
      if (areas) {
        setChatHistory(prev => [...prev, {
          sender: 'bot',
          text: `✅ تم الانتهاء من تحليل المحاصيل بنجاح!\n🌾 القمح: ${areas.Wheat_1} فدان\n🌽 الذرة: ${areas.Corn_0} فدان\n🏢 غير زراعي: ${areas.Non_agricultural_2} فدان`
        }]);
      }
    } catch (err) {
      console.error("❌ فشل تمرير مخرجات الشات بوت للـ Classification Endpoints:", err);
    }
  };

  const handleSendMessage = async (e) => {
    if (e) e.preventDefault();
    if (!message.trim() || loading) return;

    const userText = message;
    setMessage('');
    setChatHistory(prev => [...prev, { sender: 'user', text: userText }]);
    setLoading(true);

    try {
      const currentHost = window.location.hostname || "127.0.0.1";
      
      // ضرب روت الشات بوت الذكي بمفتاح OpenRouter
      const response = await axios.post(`http://${currentHost}:8000/api/chatbot/process_message`, {
        user_message: userText
      });

      const geoPayload = response.data;

      setChatHistory(prev => [...prev, { 
        sender: 'bot', 
        text: `🎯 رائع! قمت بتحليل النص وبدء معالجة النطاق الجغرافي للموسم الزراعي: (${geoPayload.testStartDate} إلى ${geoPayload.testEndDate})` 
      }]);

      // إطلاق الـ GeoAI Pipeline لتحديث الخريطة واللوحة ديناميكياً أمام عين المستخدم
      await triggerGeospatialAnalysis(geoPayload);

    } catch (err) {
      const errMsg = err.response?.data?.detail || "عذراً، حدث خطأ في معالجة النص الجغرافي.";
      setChatHistory(prev => [...prev, { sender: 'bot', text: `❌ ${errMsg}` }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end" dir="rtl">
      
      {/* نافذة الشات الطائرة التفاعلية المحمية بالمواسم الزراعية الجغرافية */}
      <div className={`bg-white w-85 mb-4 rounded-2xl shadow-[0_10px_40px_rgba(0,0,0,0.12)] border border-gray-200 overflow-hidden transition-all duration-300 origin-bottom-right ${isChatOpen ? 'scale-100 opacity-100' : 'scale-0 opacity-0 pointer-events-none'}`}>
        
        {/* هيدر نافذة المساعد الذكي */}
        <div className="bg-[#175431] p-4 text-white flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Leaf className="w-5 h-5 text-[#4ade80]" />
            <span className="font-bold text-sm font-sans">مساعد الـ GeoAI ومستشعرات الفضاء</span>
          </div>
          <button onClick={() => setIsChatOpen(false)} className="hover:text-gray-300 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>
        
        {/* جسم الشات وحلقة عرض الرسائل الحية المتبادلة بين الطرفين */}
        <div className="h-72 p-4 overflow-y-auto bg-gray-50 text-xs space-y-3 flex flex-col">
          {chatHistory.map((chat, index) => (
            <div 
              key={index} 
              className={`p-3 rounded-xl shadow-sm max-w-[85%] border transition-all ${
                chat.sender === 'user' 
                  ? 'bg-green-50 border-green-100 text-green-800 rounded-tr-none self-start text-right' 
                  : 'bg-white border-gray-100 text-gray-700 rounded-tl-none self-end text-right whitespace-pre-wrap'
              }`}
            >
              {chat.text}
            </div>
          ))}
          {loading && (
            <div className="bg-white border border-gray-100 p-2 rounded-xl rounded-tl-none shadow-sm flex items-center gap-2 self-end">
              <Loader2 className="w-4 h-4 text-[#1b9a4c] animate-spin" />
              <span className="text-[10px] text-gray-400">جاري معالجة الـ GeoAI Pipeline الحركي...</span>
            </div>
          )}
        </div>
        
        {/* فورمة الإدخال لرسائل المستخدم */}
        <form onSubmit={handleSendMessage} className="p-3 border-t border-gray-100 bg-white flex gap-2">
          <input 
            type="text" 
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            disabled={loading}
            placeholder="اكتب: حددلى القمح بمركز منوف سنة 2014..." 
            className="flex-1 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#1b9a4c] disabled:opacity-60 text-right"
          />
          <button 
            type="submit"
            disabled={loading || !message.trim()}
            className="bg-[#1b9a4c] text-white p-2 rounded-lg hover:bg-[#167c3e] transition-colors disabled:opacity-40 flex items-center justify-center shrink-0"
          >
            <Send className="w-4 h-4 transform rotate-180" />
          </button>
        </form>
      </div>

      {/* زر الـ FAB العائم الرئيسي في قاع الصفحة */}
      <button 
        onClick={() => setIsChatOpen(!isChatOpen)}
        className={`w-14 h-14 rounded-full flex items-center justify-center shadow-lg transition-transform hover:scale-105 ${isChatOpen ? 'bg-gray-800 text-white' : 'bg-[#1b9a4c] text-white shadow-green-900/20'}`}
      >
        {isChatOpen ? <X className="w-6 h-6" /> : <MessageSquare className="w-6 h-6" />}
      </button>
    </div>
  );
};

export default Chatbot;
