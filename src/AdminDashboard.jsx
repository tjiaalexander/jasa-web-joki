import React, { useState, useEffect } from 'react';
import { LayoutDashboard, Users, DollarSign, Trash2, LogOut, Activity, Zap, MessageCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [password, setPassword] = useState('');

  // --- FUNGSI LOAD DATA DARI MYSQL ---
  const fetchOrders = async () => {
    try {
      const response = await fetch('http://localhost:5000/orders');
      const data = await response.json();
      setOrders(data);
    } catch (error) {
      console.error("Gagal ambil data:", error);
    }
  };

  // Ambil data saat komponen pertama kali dimuat dan user sudah login
  useEffect(() => {
    if (isLoggedIn) {
      fetchOrders();
    }
  }, [isLoggedIn]);

  // --- HITUNG STATISTIK ---
  const totalRevenue = orders.reduce((acc, curr) => acc + parseFloat(curr.price), 0);
  const activeMissions = orders.filter(o => o.status !== 'Selesai').length;
  const turboOrders = orders.filter(o => o.is_turbo === 1).length;

  // --- DELETE DATA ---
  const handleDelete = async (id) => {
    if(window.confirm('Hapus data misi ini permanen?')) {
      await fetch(`http://localhost:5000/orders/${id}`, { method: 'DELETE' });
      fetchOrders(); // Refresh tabel
    }
  };

  // --- UPDATE STATUS ---
  const handleStatusChange = async (id, currentStatus) => {
    const newStatus = currentStatus === 'Belum Bayar' ? 'Proses' : (currentStatus === 'Proses' ? 'Selesai' : 'Belum Bayar');

    await fetch(`http://localhost:5000/orders/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus })
    });
    fetchOrders(); // Refresh tabel
  };

  // --- TAMPILAN LOGIN (GATEKEEPER) ---
  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center text-white">
        <div className="bg-gray-900 p-8 rounded-xl border border-gray-800 text-center space-y-4 shadow-2xl">
          <h2 className="text-2xl font-black text-purple-500 tracking-widest">COMMAND CENTER</h2>
          <p className="text-gray-500 text-sm">Restricted Area. Enter Passcode.</p>
          <input 
            type="password" 
            placeholder="Masukkan Pascode!!" 
            className="w-full bg-black border border-gray-700 p-3 rounded text-center text-white focus:border-purple-500 outline-none"
            onChange={(e) => setPassword(e.target.value)}
          />
          <button 
            onClick={() => password === 'admin' ? setIsLoggedIn(true) : alert('ACCESS DENIED')}
            className="w-full bg-purple-600 hover:bg-purple-500 py-3 rounded font-bold"
          >
            LOGIN
          </button>
          <button onClick={() => navigate('/')} className="text-xs text-gray-500 hover:text-white mt-4 block mx-auto">Back to Home</button>
        </div>
      </div>
    );
  }

  // --- TAMPILAN DASHBOARD UTAMA ---
  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 font-sans selection:bg-purple-500">
      <nav className="bg-gray-900 border-b border-gray-800 p-4 flex justify-between items-center sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="bg-purple-600 p-2 rounded"><LayoutDashboard size={20} className="text-white"/></div>
          <div><h1 className="font-black text-xl italic">COMMAND CENTER</h1><p className="text-xs text-gray-400">DATABASE CONNECTED 🟢</p></div>
        </div>
        <button onClick={() => setIsLoggedIn(false)} className="flex items-center gap-2 text-sm font-bold text-gray-400 hover:text-red-500 transition"><LogOut size={16} /> LOCK SYSTEM</button>
      </nav>

      <main className="p-6 max-w-7xl mx-auto">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-gray-900 border border-gray-800 p-6 rounded-xl group relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-10"><DollarSign size={60}/></div>
            <p className="text-gray-400 text-sm font-bold">TOTAL REVENUE</p>
            <h3 className="text-3xl font-black text-green-400">Rp {totalRevenue.toLocaleString()}</h3>
          </div>
          <div className="bg-gray-900 border border-gray-800 p-6 rounded-xl group relative overflow-hidden">
             <div className="absolute top-0 right-0 p-4 opacity-10"><Activity size={60}/></div>
            <p className="text-gray-400 text-sm font-bold">ACTIVE MISSIONS</p>
            <h3 className="text-3xl font-black text-cyan-400">{activeMissions} <span className="text-sm text-gray-500">Tasks</span></h3>
          </div>
           <div className="bg-gray-900 border border-yellow-900/50 p-6 rounded-xl group relative overflow-hidden">
             <div className="absolute top-0 right-0 p-4 opacity-10"><Zap size={60}/></div>
            <p className="text-yellow-600 text-sm font-bold">TURBO ORDERS</p>
            <h3 className="text-3xl font-black text-yellow-500">{turboOrders} <span className="text-sm text-yellow-700">Priority</span></h3>
          </div>
        </div>

        {/* Order Table */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
          <div className="p-6 border-b border-gray-800"><h2 className="text-xl font-bold flex items-center gap-2"><Users className="text-purple-500"/> INCOMING MISSIONS</h2></div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-gray-400">
              <thead className="bg-gray-950 text-gray-200 uppercase font-bold">
                <tr><th className="p-4">ID</th><th className="p-4">Klien</th><th className="p-4">Layanan</th><th className="p-4">Mode</th><th className="p-4">Harga</th><th className="p-4">Status</th><th className="p-4 text-center">Aksi</th></tr>
              </thead>
              <tbody className="divide-y divide-gray-800">
                {orders.map((order) => (
                  <tr key={order.id} className="hover:bg-gray-800/50 transition">
                    <td className="p-4 font-mono text-xs text-gray-600">{order.id}</td>
                    <td className="p-4 font-bold text-white">
                        {order.customer_name} <br/>
                        <span className="text-xs text-gray-500 font-normal">{order.whatsapp}</span>
                    </td>
                    <td className="p-4">{order.service_name}</td>
                    <td className="p-4">
                        {order.is_turbo === 1 ? (
                            <span className="px-2 py-1 rounded bg-yellow-500/10 text-yellow-500 text-xs font-bold border border-yellow-500/20">TURBO</span>
                        ) : (
                            <span className="px-2 py-1 bg-gray-800 text-gray-500 rounded text-xs">Standard</span>
                        )}
                    </td>
                    <td className="p-4 font-mono text-green-400">Rp {parseFloat(order.price).toLocaleString()}</td>
                    <td className="p-4">
                        <button 
                            onClick={() => handleStatusChange(order.id, order.status)} 
                            className={`px-3 py-1 rounded-full text-xs font-bold ${order.status === 'Selesai' ? 'bg-green-500/20 text-green-400' : order.status === 'Proses' ? 'bg-blue-500/20 text-blue-400' : 'bg-red-500/20 text-red-400'}`}
                        >
                            {order.status}
                        </button>
                    </td>
                    <td className="p-4 flex justify-center gap-2">
                        <a href={`https://wa.me/${order.whatsapp}`} target="_blank" rel="noreferrer" className="p-2 hover:bg-gray-700 rounded text-cyan-400"><MessageCircle size={16} /></a>
                        <button onClick={() => handleDelete(order.id)} className="p-2 hover:bg-red-900/30 rounded text-red-500"><Trash2 size={16} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {orders.length === 0 && <div className="p-8 text-center text-gray-600">Menunggu data dari Database...</div>}
          </div>
        </div>
      </main>
    </div>
  );
};

export default AdminDashboard;