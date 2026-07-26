import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Leaf } from 'lucide-react';
import axios from 'axios';

const Signup = () => {
  // 1. تعريف حالات البيانات (State)
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    phoneNumber: ''
  });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSignup = async (e) => {
    e.preventDefault();
    setLoading(true);

    // تجهيز البيانات بالتنسيق الذي يتوقعه الـ backend (Form Data)
    const data = new FormData();
    data.append('first_name', formData.firstName);
    data.append('last_name', formData.lastName);
    data.append('email', formData.email);
    data.append('password', formData.password);
    data.append('phone_number', formData.phoneNumber);

    try {
      await axios.post('http://127.0.0.1:8000/user/new', data, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      alert("تم إنشاء الحساب بنجاح!");
      navigate('/'); // العودة لصفحة تسجيل الدخول
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.detail || "فشل إنشاء الحساب");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full font-sans">
      {/* ... (CSS Animations نفس الكود السابق) ... */}
      

      <div className="flex flex-col justify-center w-full lg:w-1/2 px-8 lg:px-24 py-12 bg-[#f9fbf9] relative">
      <div class="text-center mb-8 animate-fade-in"><div class="flex justify-center items-center mb-4"><div class="bg-[#e9f3ec] p-3.5 rounded-2xl shadow-sm border border-[#d2e8d9]"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-leaf w-8 h-8 text-[#1b9a4c]" aria-hidden="true"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"></path><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"></path></svg></div></div><h1 class="text-[26px] font-extrabold text-gray-900 tracking-tight">Create Account</h1><p class="text-[9px] text-gray-400 mt-2 uppercase tracking-[0.15em] font-bold">Join GAIP Platform</p></div>
        <div className="absolute inset-0 opacity-[0.4] pointer-events-none" style={{ backgroundImage: 'radial-gradient(#b8d8c2 2px, transparent 2px)', backgroundSize: '24px 24px' }}></div>
        
        <div className="max-w-[400px] w-full mx-auto relative z-10">
          <div className="bg-white p-8 rounded-[1.5rem] shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-gray-100">
            <form onSubmit={handleSignup} className="space-y-4">
              
              {/* الحقول المحدثة */}
              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase mb-2">First Name</label>
                <input type="text" required onChange={(e) => setFormData({...formData, firstName: e.target.value})} className="w-full px-4 py-3 rounded-xl border border-gray-200" placeholder="First Name" />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase mb-2">Last Name</label>
                <input type="text" required onChange={(e) => setFormData({...formData, lastName: e.target.value})} className="w-full px-4 py-3 rounded-xl border border-gray-200" placeholder="Last Name" />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase mb-2">Email Address</label>
                <input type="email" required onChange={(e) => setFormData({...formData, email: e.target.value})} className="w-full px-4 py-3 rounded-xl border border-gray-200" placeholder="email@walle.eg" />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase mb-2">Phone Number</label>
                <input type="text" required onChange={(e) => setFormData({...formData, phoneNumber: e.target.value})} className="w-full px-4 py-3 rounded-xl border border-gray-200" placeholder="01xxxxxxxxx" />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase mb-2">Password</label>
                <input type="password" required onChange={(e) => setFormData({...formData, password: e.target.value})} className="w-full px-4 py-3 rounded-xl border border-gray-200" placeholder="••••••••" />
              </div>
              
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-[#1b9a4c] text-white font-bold py-3.5 rounded-xl transition-all flex items-center justify-center gap-2 mt-6"
              >
                {loading ? "Creating..." : "Create Account"} <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => navigate('/')}
                className="w-full bg-white border-[1.5px] border-gray-200 text-gray-600 font-bold py-3.5 rounded-xl"
              >
                Already have an account? Sign In
              </button>
            </form>
          </div>
        </div>
      </div>
      {/* ... (Right Side نفس الكود السابق) ... */}
      <div className="hidden lg:flex lg:w-1/2 bg-[#175431] flex-col justify-center px-[8%] text-white relative lg:sticky lg:top-0 lg:h-screen">
        <div className="animate-fade-in delay-200">
          <div className="w-10 h-[3px] bg-[#23c35d] mb-6 rounded-full"></div>
          <h2 className="text-[40px] font-bold mb-6 leading-[1.2] tracking-tight">
            The AI Trinity Strategy
          </h2>
          <p className="text-[#a5cdb6] text-[15px] mb-12 max-w-[480px] leading-relaxed font-light">
            Register to access the GIS AI Assistant. We seamlessly integrate Large Language Models (Intelligence), RAG (Knowledge Retrieval), and Autonomous Agents (Action) to translate natural language queries into complex spatial analyses.
          </p>
          
          <div className="flex gap-16">
            <div>
              <p className="text-[34px] font-bold mb-1 text-[#4ade80]">LLM</p>
              <p className="text-[10px] text-[#a5cdb6] font-bold uppercase tracking-[0.1em]">Reasoning Engine</p>
            </div>
            <div>
              <p className="text-[34px] font-bold mb-1 text-[#4ade80]">RAG</p>
              <p className="text-[10px] text-[#a5cdb6] font-bold uppercase tracking-[0.1em]">Spatial Knowledge</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Signup;