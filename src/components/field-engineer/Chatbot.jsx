import { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { Sprout, MessageSquare, X, Send, Loader2, FileText, Droplets, Thermometer, Beaker } from 'lucide-react';

const Chatbot = () => {
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [chatHistory, setChatHistory] = useState([
    { sender: 'bot', text: 'مرحباً بك في مساعد الري الذكي! اسألني عن حالة التربة، مواعيد الري، أو صحة المحاصيل بناءً على قراءات الحساسات.' }
  ]);
  const [loading, setLoading] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory, loading]);

  const handleSendMessage = async (e) => {
    if (e) e.preventDefault();
    if (!message.trim() || loading) return;

    const userText = message;
    setMessage('');
    setChatHistory(prev => [...prev, { sender: 'user', text: userText }]);
    setLoading(true);

    try {
      const currentHost = window.location.hostname || "127.0.0.1";
      const res = await axios.post(`http://${currentHost}:8000/api/chatbot/engineer`, {
        user_message: userText
      });
      setChatHistory(prev => [...prev, { sender: 'bot', text: res.data.response }]);
    } catch (err) {
      const errMsg = err.response?.data?.detail || "عذراً، حدث خطأ في معالجة طلبك.";
      setChatHistory(prev => [...prev, { sender: 'bot', text: `❌ ${errMsg}` }]);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPDF = async () => {
    setPdfLoading(true);
    try {
      const currentHost = window.location.hostname || "127.0.0.1";
      const token = localStorage.getItem('token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const res = await axios.post(`http://${currentHost}:8000/api/chatbot/engineer/pdf`, {}, { headers, responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `irrigation_report.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('PDF download failed:', err);
      alert('فشل تحميل تقرير PDF');
    } finally {
      setPdfLoading(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-100 flex flex-col items-end" dir="rtl">
      <div className={`bg-white w-85 mb-4 rounded-2xl shadow-[0_10px_40px_rgba(0,0,0,0.12)] border border-gray-200 overflow-hidden transition-all duration-300 origin-bottom-right ${isChatOpen ? 'scale-100 opacity-100' : 'scale-0 opacity-0 pointer-events-none'}`}>
        <div className="bg-[#175431] p-4 text-white flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Sprout className="w-5 h-5 text-[#4ade80]" />
            <span className="font-bold text-sm">مساعد الري الذكي</span>
          </div>
          <button onClick={() => setIsChatOpen(false)} className="hover:text-gray-300">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="h-72 p-4 overflow-y-auto bg-gray-50 text-xs space-y-3 flex flex-col">
          {chatHistory.map((chat, index) => (
            <div key={index} className="flex flex-col gap-1 self-end">
              <div className={`p-3 rounded-xl shadow-sm max-w-[85%] border transition-all ${
                chat.sender === 'user'
                  ? 'bg-green-50 border-green-100 text-green-800 rounded-tr-none self-start text-right'
                  : 'bg-white border-gray-100 text-gray-700 rounded-tl-none self-end text-right whitespace-pre-wrap'
              }`}>
                {chat.text}
              </div>
              {chat.sender === 'bot' && index === chatHistory.length - 1 && (
                <button
                  onClick={handleDownloadPDF}
                  disabled={pdfLoading}
                  className="flex items-center gap-1 text-[10px] text-[#1b9a4c] hover:text-[#167c3e] self-start mr-1 transition-colors disabled:opacity-40"
                >
                  <FileText className="w-3 h-3" />
                  {pdfLoading ? 'جاري التحميل...' : '📄 تحميل التقرير PDF'}
                </button>
              )}
            </div>
          ))}
          {loading && (
            <div className="bg-white border border-gray-100 p-2 rounded-xl rounded-tl-none shadow-sm flex items-center gap-2 self-end">
              <Loader2 className="w-4 h-4 text-[#1b9a4c] animate-spin" />
              <span className="text-[10px] text-gray-400">جاري تحليل بيانات التربة...</span>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        <form onSubmit={handleSendMessage} className="p-3 border-t border-gray-100 bg-white flex gap-2">
          <input
            type="text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            disabled={loading}
            placeholder="اسأل عن الري، التربة، أو المحاصيل..."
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
