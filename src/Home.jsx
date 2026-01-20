import React, { useState } from 'react';
import { Monitor, Zap, Menu, X, ChevronDown, ChevronUp, Shield, Code, FileText, Activity, ArrowRight, MessageCircle } from 'lucide-react';
import { Link } from 'react-router-dom';

const Home = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [activeAccordion, setActiveAccordion] = useState(null);
  const [selectedPackage, setSelectedPackage] = useState(null);
  const [isTurboMode, setIsTurboMode] = useState(false);
  const [sliderPosition, setSliderPosition] = useState(50);
  const [formData, setFormData] = useState({ nama: '', whatsapp: '', email: '', catatan: '' });

  const services = [
    { id: 1, category: "WEB DEV", title: "Landing Page", basePrice: 250000, turboPrice: 375000, features: ["1 Halaman Responsive", "Gratis Hosting 1 Bulan", "Tombol WA Order", "Desain Modern"], icon: <Monitor size={40} className="text-cyan-400" /> },
    { id: 2, category: "ACADEMIC", title: "Makalah & Esai", basePrice: 50000, turboPrice: 85000, features: ["Riset Mendalam", "0% Plagiasi (Turnitin)", "Format Rapi (PDF/Doc)", "Revisi Gratis"], icon: <FileText size={40} className="text-purple-400" /> },
    { id: 3, category: "ACADEMIC", title: "PowerPoint Sultan", basePrice: 75000, turboPrice: 120000, features: ["Desain Estetik/Visual", "Animasi Transisi", "Gratis Gambar HD", "Max 15 Slide"], icon: <Zap size={40} className="text-yellow-400" /> }
  ];

  const faqs = [
    { question: "Apakah data saya aman?", answer: "Sangat aman. Sistem kami menghapus file Anda 24 jam setelah transaksi selesai (Ghost Protocol)." },
    { question: "Apa itu Turbo Mode?", answer: "Fitur untuk Anda yang butuh kilat (3-6 Jam Selesai). Harga sedikit lebih tinggi untuk prioritas antrian." },
    { question: "Revisi bayar lagi?", answer: "Gratis revisi minor 2x. Revisi total (ganti topik) akan dikenakan biaya baru." },
  ];

  const toggleAccordion = (index) => setActiveAccordion(activeAccordion === index ? null : index);
  
  const handleDrag = (e) => {
    const sliderRect = e.currentTarget.getBoundingClientRect();
    const newPosition = ((e.clientX - sliderRect.left) / sliderRect.width) * 100;
    if (newPosition >= 0 && newPosition <= 100) setSliderPosition(newPosition);
  };

  // --- LOGIKA ORDER + PAYMENT GATEWAY (DIPERBAIKI) ---
  const handleSubmitOrder = async (e) => {
    e.preventDefault();
    const finalPrice = isTurboMode ? selectedPackage.turboPrice : selectedPackage.basePrice;
    
    try {
        // 1. SIMPAN KE DATABASE (Status: Belum Bayar)
        const resDb = await fetch('http://localhost:5000/orders', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                customer_name: formData.nama,
                whatsapp: formData.whatsapp,
                email: formData.email,
                service_name: selectedPackage.title,
                price: finalPrice,
                notes: formData.catatan,
                is_turbo: isTurboMode
            })
        });
        const dataDb = await resDb.json();
        
        // Cek jika database error
        if (!dataDb.orderId) throw new Error("Gagal menyimpan order ke Database");

        const realOrderId = dataDb.orderId; 
        // ID Unik untuk Midtrans (Order ID DB + Waktu Detik Ini)
        const uniqueOrderId = `ORDER-${realOrderId}-${Math.floor(Date.now() / 1000)}`; 

        // 2. MINTA TOKEN PEMBAYARAN KE BACKEND
        const resToken = await fetch('http://localhost:5000/create-transaction', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                id: uniqueOrderId,
                customer_name: formData.nama,
                price: finalPrice,
                service_name: selectedPackage.title
            })
        });
        const dataToken = await resToken.json();

        // ⚠️ PENGECEKAN PENTING: Pastikan token benar-benar ada
        if (!dataToken.token) {
             throw new Error(dataToken.error || "Gagal mendapatkan Token dari Midtrans");
        }

        // 3. MUNCULKAN POPUP PEMBAYARAN MIDTRANS
        if (window.snap) {
            window.snap.pay(dataToken.token, {
                onSuccess: function(result){
                    console.log("Pembayaran Sukses!", result);

                    // Update status to 'Proses' after successful payment
                    fetch('http://localhost:5000/orders/update-status', {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ orderId: dataDb.orderId, status: 'Proses' })
                    }).catch(err => console.error("Failed to update status:", err));

                    // Format Pesan WA Lunas
                    const message = `✅ *PEMBAYARAN LUNAS* ✅\n---------------------------\n🆔 *Order ID:* ${uniqueOrderId}\n📦 *Paket:* ${selectedPackage.title}\n💰 *Total:* Rp ${finalPrice.toLocaleString('id-ID')}\n---------------------------\n👤 *Nama:* ${formData.nama}\n📱 *WA:* ${formData.whatsapp}\n📧 *Email:* ${formData.email}\n📝 *Catatan:* ${formData.catatan}\n---------------------------\n_Mohon segera diproses kak!_`;

                    window.open(`https://wa.me/6281234567890?text=${encodeURIComponent(message)}`, '_blank'); // Ganti nomor WA admin di sini
                    setSelectedPackage(null);
                    setFormData({ nama: '', whatsapp: '', email: '', catatan: '' });
                },
                onPending: function(result){
                    alert("Menunggu pembayaran! Silakan selesaikan pembayaran Anda.");
                },
                onError: function(result){
                    console.error("Pembayaran Gagal:", result);
                    alert("Pembayaran Gagal! Silakan coba lagi atau hubungi admin.");
                },
                onClose: function(){
                    alert("Yah, kok ditutup? Ayo bayar biar tugasnya cepat kelar! 😢");
                }
            });
        } else {
            alert("Sistem pembayaran belum siap (Script Midtrans belum dimuat). Refresh halaman.");
        }

    } catch (error) {
        console.error("Gagal proses order", error);
        alert("Terjadi kesalahan sistem: " + error.message);
    }
  };

  return (
    <div className="font-sans text-gray-100 bg-gray-950 min-h-screen selection:bg-purple-500 selection:text-white overflow-x-hidden">
      {/* NAVBAR */}
      <nav className="fixed w-full bg-gray-900/90 backdrop-blur-md border-b border-gray-800 z-50">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <div className="text-2xl font-black italic bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-transparent flex items-center gap-2">
              <Code size={28} className="text-purple-500" /> CHEATCODE
            </div>
            <div className="hidden md:flex items-center gap-2 px-3 py-1 bg-black/50 rounded-full border border-gray-700 text-xs font-mono text-green-400">
              <span className="relative flex h-2 w-2"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span><span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span></span>
              SERVER: ONLINE
            </div>
          </div>
          <div className="hidden md:flex items-center space-x-6 font-bold text-sm">
            <a href="#home" className="hover:text-cyan-400">HOME</a>
            <a href="#comparison" className="hover:text-cyan-400">HASIL</a>
            <a href="#services" className="hover:text-cyan-400">HARGA</a>
            <a href="#ghost" className="hover:text-cyan-400">PRIVASI</a>
          </div>
          <button className="md:hidden text-white" onClick={() => setIsMenuOpen(!isMenuOpen)}>{isMenuOpen ? <X /> : <Menu />}</button>
        </div>
        {isMenuOpen && <div className="md:hidden bg-gray-900 border-b border-gray-800 p-4 space-y-3 font-bold text-center"><a href="#home" onClick={() => setIsMenuOpen(false)}>HOME</a><a href="#services" onClick={() => setIsMenuOpen(false)}>ORDER</a></div>}
      </nav>

      {/* HERO */}
      <section id="home" className="pt-32 pb-20 px-6 text-center relative">
        <div className="absolute top-20 left-10 opacity-20 animate-pulse text-purple-600"><Code size={48} /></div>
        <div className="absolute bottom-20 right-10 opacity-20 animate-bounce text-cyan-600"><Zap size={48} /></div>
        <h1 className="text-5xl md:text-7xl font-black mb-6 leading-tight">UNLOCK YOUR <br /><span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-pink-500 to-cyan-400">POTENTIAL</span></h1>
        <p className="text-gray-400 text-lg mb-8 max-w-2xl mx-auto">Jasa Web & Joki Tugas No.1. Aktifkan <span className="text-yellow-400 font-bold">Turbo Mode</span> untuk hasil kilat.</p>
        <a href="#services" className="bg-gradient-to-r from-purple-600 to-cyan-600 text-white px-8 py-4 rounded font-bold hover:opacity-90 transition inline-flex items-center gap-2 shadow-[0_0_20px_rgba(168,85,247,0.5)]"><Zap size={20} /> START MISSION</a>
      </section>

      {/* COMPARISON SLIDER */}
      <section id="comparison" className="py-20 bg-gray-900/50">
        <div className="container mx-auto px-6 max-w-4xl">
          <h2 className="text-3xl font-black text-center mb-8 flex items-center justify-center gap-2"><Activity className="text-cyan-400"/> VISUAL UPGRADE</h2>
          <div className="relative w-full h-80 rounded-2xl overflow-hidden cursor-ew-resize border-2 border-gray-700 select-none" onMouseMove={handleDrag} onTouchMove={(e) => handleDrag(e.touches[0])}>
            <div className="absolute inset-0 bg-gradient-to-br from-purple-900 to-black flex items-center justify-center"><div className="text-center p-8"><h3 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-400 mb-2">PROFESIONAL</h3><p className="text-cyan-200 font-bold">Desain Premium & Rapi</p></div></div>
            <div className="absolute inset-0 bg-gray-200 flex items-center justify-center border-r-4 border-white" style={{ width: `${sliderPosition}%` }}><div className="text-center p-8 opacity-60"><h3 className="text-4xl font-black text-gray-800 mb-2">AMATIRAN</h3><p className="text-gray-600 font-bold">Slide Polos & Tulisan Kecil</p></div></div>
            <div className="absolute top-0 bottom-0 w-1 bg-white cursor-ew-resize z-10 flex items-center justify-center shadow-[0_0_10px_black]" style={{ left: `${sliderPosition}%` }}><div className="w-8 h-8 bg-white rounded-full flex items-center justify-center shadow-lg text-black"><ArrowRight size={14} className="rotate-45" /></div></div>
          </div>
        </div>
      </section>

      {/* PRICING */}
      <section id="services" className="py-20 px-6">
        <div className="container mx-auto max-w-5xl">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-black mb-4">CHOOSE YOUR WEAPON</h2>
            <div className="flex items-center justify-center gap-4 mt-6">
              <span className={`font-bold ${!isTurboMode ? 'text-white' : 'text-gray-600'}`}>Standard</span>
              <button onClick={() => setIsTurboMode(!isTurboMode)} className={`relative w-16 h-8 rounded-full transition-colors duration-300 ${isTurboMode ? 'bg-yellow-500 shadow-[0_0_15px_yellow]' : 'bg-gray-700'}`}><div className={`absolute top-1 left-1 bg-white w-6 h-6 rounded-full transition-transform duration-300 flex items-center justify-center ${isTurboMode ? 'translate-x-8' : ''}`}>{isTurboMode && <Zap size={14} className="text-yellow-600" />}</div></button>
              <span className={`font-bold flex items-center gap-1 ${isTurboMode ? 'text-yellow-400 animate-pulse' : 'text-gray-600'}`}><Zap size={16} /> MODE DIKEJAR DEADLINE</span>
            </div>
            {isTurboMode && <p className="text-yellow-500 text-xs mt-2 font-bold animate-bounce">⚡ PRIORITAS UTAMA: SELESAI 3-6 JAM! ⚡</p>}
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {services.map((item) => (
              <div key={item.id} className={`bg-gray-900 border p-8 rounded-2xl relative group transition duration-300 ${isTurboMode ? 'border-yellow-500/50 shadow-[0_0_20px_rgba(234,179,8,0.2)]' : 'border-gray-800 hover:border-purple-500'}`}>
                {isTurboMode && <div className="absolute top-0 right-0 bg-yellow-500 text-black text-[10px] font-black px-3 py-1 rounded-bl-lg flex items-center gap-1"><Zap size={10} /> FAST</div>}
                <div className="mb-6">{item.icon}</div>
                <h3 className="text-2xl font-bold mb-2">{item.title}</h3>
                <div className={`text-3xl font-black mb-6 transition-all duration-300 ${isTurboMode ? 'text-yellow-400' : 'text-white'}`}>Rp {(isTurboMode ? item.turboPrice : item.basePrice).toLocaleString()}</div>
                <button onClick={() => setSelectedPackage(item)} className={`w-full py-3 rounded-lg font-bold transition ${isTurboMode ? 'bg-yellow-500 text-black hover:bg-yellow-400' : 'bg-gray-800 text-gray-300 hover:bg-purple-600 hover:text-white'}`}>{isTurboMode ? 'ORDER KILAT' : 'PILIH PAKET'}</button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PRIVACY */}
      <section id="ghost" className="py-20 px-6 bg-black">
        <div className="container mx-auto max-w-4xl border border-green-900 bg-green-950/10 rounded-xl p-8 relative overflow-hidden">
           <div className="relative z-10 flex items-center gap-8"><Shield size={64} className="text-green-500" /><div><h2 className="text-2xl font-black text-green-500 font-mono">GHOST PROTOCOL ACTIVATED</h2><p className="text-gray-400 mt-2">Data Anda akan dihapus permanen dalam 24 jam.</p></div></div>
        </div>
      </section>
      
      {/* FAQ */}
      <section className="py-20 px-6 max-w-3xl mx-auto">
        <h2 className="text-3xl font-black text-center mb-8">FAQ</h2>
        <div className="space-y-4">
            {faqs.map((faq, idx) => (
                <div key={idx} className="border border-gray-800 rounded bg-gray-900">
                    <button onClick={() => toggleAccordion(idx)} className="w-full p-4 text-left font-bold flex justify-between">
                        {faq.question} {activeAccordion === idx ? <ChevronUp/> : <ChevronDown/>}
                    </button>
                    {activeAccordion === idx && <div className="p-4 text-gray-400 text-sm border-t border-gray-800">{faq.answer}</div>}
                </div>
            ))}
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-black py-8 text-center text-gray-600 text-sm border-t border-gray-900">
        <p>&copy; 2024 CHEATCODE.</p>
        <Link to="/AdminDashboard" className="mt-4 inline-block text-[10px] text-gray-900 hover:text-gray-600 uppercase tracking-widest">[ SYSTEM ]</Link>
      </footer>

      {/* FLOATING & MODAL */}
      <a href="https://wa.me/6281234567890" className="fixed bottom-6 right-6 bg-green-600 p-4 rounded-full text-white shadow-lg z-40 animate-bounce-slow"><MessageCircle size={24} /></a>
      
      {selectedPackage && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-sm flex justify-center items-center z-50 px-4">
          <div className="bg-gray-900 border border-gray-700 rounded-2xl w-full max-w-md p-6 relative">
            <button onClick={() => setSelectedPackage(null)} className="absolute top-4 right-4 text-gray-400"><X/></button>
            <h3 className="text-xl font-bold mb-4">Konfirmasi Order</h3>
            <form onSubmit={handleSubmitOrder} className="space-y-4">
               <div className="p-3 bg-gray-800 rounded border border-gray-700">
                 <p className="text-gray-400">{selectedPackage.title}</p>
                 <p className="text-xl font-bold text-cyan-400">Rp {(isTurboMode ? selectedPackage.turboPrice : selectedPackage.basePrice).toLocaleString()}</p>
               </div>
               
               <input required placeholder="Nama Lengkap" className="w-full bg-black border border-gray-700 p-3 rounded text-white focus:border-cyan-500 outline-none" onChange={(e) => setFormData({...formData, nama: e.target.value})} />
               
               <input required type="number" placeholder="Nomor WhatsApp (08xxxx)" className="w-full bg-black border border-gray-700 p-3 rounded text-white focus:border-cyan-500 outline-none" onChange={(e) => setFormData({...formData, whatsapp: e.target.value})} />
               
               <input type="email" placeholder="Email (Opsional)" className="w-full bg-black border border-gray-700 p-3 rounded text-white focus:border-cyan-500 outline-none" onChange={(e) => setFormData({...formData, email: e.target.value})} />
               
               <textarea placeholder="Catatan Tambahan (Misal: Deadline besok, request warna biru, dll)" className="w-full bg-black border border-gray-700 p-3 rounded text-white h-24 focus:border-cyan-500 outline-none" onChange={(e) => setFormData({...formData, catatan: e.target.value})}></textarea>
               
               <button className="w-full py-3 bg-cyan-600 hover:bg-cyan-500 rounded font-bold text-white shadow-[0_0_15px_rgba(8,145,178,0.5)] transition">
                 KIRIM & ORDER SEKARANG
               </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Home;