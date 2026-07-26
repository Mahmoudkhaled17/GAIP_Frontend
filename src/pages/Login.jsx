import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import axios from 'axios';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);

    const formData = new URLSearchParams();
    formData.append('username', email);
    formData.append('password', password);

    try {
      const response = await axios.post('http://127.0.0.1:8000/user/login', formData, {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
      });

      localStorage.setItem('token', response.data.access_token);
      localStorage.setItem('user_info', JSON.stringify(response.data.user_info));
      
      const userRole = response.data.user_info.role;
      if (userRole === 'manager') {
        navigate('/decision-maker');
      } else if (userRole === 'engineer') {
        navigate('/field-engineer');
      } else {
        alert("دور المستخدم غير معروف، اطلب من الدعم الفني المساعدة.");
      }
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.detail || "فشل تسجيل الدخول");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full font-sans">
      <style>{`
        @keyframes fadeSlideUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        .animate-fade-in { animation: fadeSlideUp 0.6s ease-out forwards; opacity: 0; }
        .delay-100 { animation-delay: 0.1s; }
      `}</style>

      {/* Left Side - Form */}
      <div className="flex flex-col justify-center w-full lg:w-1/2 px-8 lg:px-24 py-12 bg-[#f9fbf9] relative">
        <div className="max-w-100 w-full mx-auto relative z-10">

          {/* Logo */}
          <div className="flex justify-center items-center mb-4">
            <div className="bg-[#e9f3ec] p-3.5 rounded-2xl shadow-sm border border-[#d2e8d9]">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-leaf w-8 h-8 text-[#1b9a4c]" aria-hidden="true">
                <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"></path>
                <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"></path>
              </svg>
            </div>
          </div>

          <div className="text-center mb-8 animate-fade-in">
            <h1 className="text-[26px] font-extrabold text-gray-900">Wall-E</h1>
            <p className="text-[9px] text-gray-400 mt-2 uppercase tracking-[0.15em] font-bold">Agricultural Intelligence Platform</p>
          </div>

          <div className="bg-white p-8 rounded-[1.5rem] shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-gray-100 animate-fade-in delay-100">
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase mb-2">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-[#fbfcfb] text-[13px] focus:ring-1 focus:ring-[#1b9a4c] outline-none"
                  placeholder="email@walle.eg"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase mb-2">Password</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-[#fbfcfb] text-[13px] focus:ring-1 focus:ring-[#1b9a4c] outline-none"
                  placeholder="••••••••"
                />
              </div>
              
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-[#1b9a4c] hover:bg-[#167c3e] text-white font-bold py-3.5 rounded-xl transition-all flex items-center justify-center gap-2 mt-6"
              >
                {loading ? "Logging in..." : "Access Platform"} <ArrowRight className="w-4 h-4" />
              </button>
            </form>
            
            <div className="relative flex items-center py-2">
              <div className="grow border-t border-gray-100"></div>
              <span className="shrink-0 mx-4 text-[10px] text-gray-400 font-bold uppercase tracking-wider">Or</span>
              <div className="grow border-t border-gray-100"></div>
            </div>

            <button 
              type="button" 
              onClick={() => navigate('/Signup')}
              className="w-full bg-white border-[1.5px] border-gray-200 hover:border-[#1b9a4c] text-gray-600 hover:text-[#1b9a4c] font-bold py-3.5 px-4 rounded-xl transition-all duration-200 flex items-center justify-center"
            >
              Create New Account
            </button>
          </div>
        </div>
      </div>

      {/* Right Side - Sticky Info */}
      <div className="hidden lg:flex lg:w-1/2 bg-[#175431] flex-col justify-center px-[8%] text-white">
        <h2 className="text-[40px] font-bold mb-6 leading-[1.2]">Geospatial Agriculture <br/> Intelligence Platform</h2>
        <p className="text-[#a5cdb6] text-[15px] font-light">Empowering WFP officers and decision-makers in Egypt with real-time GeoAI insights. Identify agricultural field boundaries accurately, monitor crop health, and anticipate food security risks ahead of time.</p>
      </div>
    </div>
  );
};

export default Login;