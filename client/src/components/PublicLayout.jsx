import React, { useEffect, useState } from 'react';
import Navbar from './Navbar';
import Footer from './Footer';
import { api } from '../lib/api';

export default function PublicLayout({ children }) {
  const [settings, setSettings] = useState({});

  useEffect(() => {
    api.get('/api/public/settings')
      .then((res) => setSettings(res.settings || {}))
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#090909] text-[#F5F5F5]">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer settings={settings} />
    </div>
  );
}
