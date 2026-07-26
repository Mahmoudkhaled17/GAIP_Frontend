import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Trash2, PlusCircle, UserPlus } from 'lucide-react';

const PredictionDashboard = () => {
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(false);

  // جلب البيانات عند التحميل
  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const usersRes = await axios.get('http://127.0.0.1:8000/user/all_with_no_role');
      const rolesRes = await axios.get('http://127.0.0.1:8000/role/roles');
      setUsers(usersRes.data);
      setRoles(rolesRes.data);
    } catch (err) {
      console.error("Error fetching data", err);
    }
  };

  const assignRole = async (userId, email, roleName) => {
    try {
      await axios.post('http://127.0.0.1:8000/role/assign_role', {
        name: roleName,
        user_id: userId,
        email: email
      });
      alert("تم إسناد الدور بنجاح");
      fetchData();
    } catch (err) {
      alert("فشل إسناد الدور");
    }
  };

  const deleteRole = async (roleId) => {
    if (!window.confirm("هل أنت متأكد من حذف هذا الدور؟")) return;
    try {
      await axios.delete(`http://127.0.0.1:8000/role/roles/${roleId}`);
      fetchData();
    } catch (err) {
      alert("فشل حذف الدور");
    }
  };

  return (
    <div className="p-8 space-y-8 bg-gray-50 min-h-screen">
      <h1 className="text-2xl font-bold text-gray-800">Prediction Dashboard</h1>

      
    
    </div>
  );
};

export default PredictionDashboard;