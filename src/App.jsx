import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Home from './Home';
import AdminDashboard from './AdminDashboard';

const App = () => {
  return (
    <Router>
      <Routes>
        {/* Jalan untuk Klien (Website Utama) */}
        <Route path="/" element={<Home />} />
        
        {/* Jalan untuk Admin (Dashboard) */}
        <Route path="/AdminDashboard" element={<AdminDashboard />} />
      </Routes>
    </Router>
  );
};

export default App;