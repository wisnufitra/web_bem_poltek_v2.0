// src/pages/Layanan.js
import React, { useState, useEffect, useMemo } from "react";
import { db } from "../firebase/firebaseConfig";
import { collection, onSnapshot, query, orderBy, where } from "firebase/firestore";

const Layanan = () => {
  const [layanan, setLayanan] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [selectedLayanan, setSelectedLayanan] = useState(null);
  const [activeCategory, setActiveCategory] = useState('Semua');

  useEffect(() => {
    const q = query(collection(db, "layanan"), where("isPublished", "==", true), orderBy("urutan", "asc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      setLayanan(data);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const { groupedLayanan, categories } = useMemo(() => {
      const grouped = layanan.reduce((acc, item) => {
          const category = item.kategori || 'Lainnya';
          if (!acc[category]) {
              acc[category] = [];
          }
          acc[category].push(item);
          return acc;
      }, {});
      const categories = ['Semua', ...Object.keys(grouped)];
      return { groupedLayanan: grouped, categories };
  }, [layanan]);

  const openModal = (item) => {
    setSelectedLayanan(item);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedLayanan(null);
  };

  const createDirectLink = (embedLink) => {
    if (!embedLink) return "#";
    if (embedLink.includes('?embedded=true')) {
      return embedLink.replace('?embedded=true', '');
    }
    return embedLink;
  };

  const pageStyle = { padding: "40px 20px", maxWidth: "1200px", margin: "0 auto" };
  const titleStyle = { fontSize: "32px", fontWeight: "bold", marginBottom: "30px", textAlign: "center", color: "#00092f" };
  const gridStyle = { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "24px", marginTop: '20px' };
  const cardStyle = { backgroundColor: "white", padding: "20px", borderRadius: "12px", boxShadow: "0 4px 12px rgba(0,0,0,0.08)", textAlign: 'center', cursor: 'pointer', transition: 'transform 0.2s, box-shadow 0.2s' };
  const filterContainerStyle = { display: 'flex', justifyContent: 'center', gap: '10px', marginBottom: '40px', flexWrap: 'wrap' };
  const filterButtonStyle = { padding: '8px 16px', border: '1px solid #ddd', borderRadius: '20px', background: 'white', cursor: 'pointer', fontWeight: 'bold' };
  const activeFilterButtonStyle = { ...filterButtonStyle, background: '#00092f', color: 'white', borderColor: '#00092f' };
  const modalOverlayStyle = { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0,0,0,0.7)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 2000 };
  const modalContentStyle = { backgroundColor: "white", padding: "30px", borderRadius: "10px", width: "90%", maxWidth: "800px", height: '80vh', display: 'flex', flexDirection: 'column' };
  const iframeStyle = { width: "100%", flexGrow: 1, borderRadius: "6px", border: "1px solid #ccc" };
  const buttonStyle = { padding: '12px 24px', backgroundColor: '#00092f', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' };

  return (
    <div style={pageStyle}>
      <h1 style={titleStyle}>Pusat Layanan BEM</h1>
      <p style={{textAlign: 'center', color: '#666', maxWidth: '700px', margin: '0 auto 30px'}}>Temukan berbagai layanan administrasi dan fasilitas yang kami sediakan untuk menunjang kegiatan Anda.</p>
      
      <div style={filterContainerStyle}>
          {categories.map(cat => (
              <button key={cat} onClick={() => setActiveCategory(cat)} style={activeCategory === cat ? activeFilterButtonStyle : filterButtonStyle}>{cat}</button>
          ))}
      </div>

      {loading ? <p style={{textAlign: 'center'}}>Memuat layanan...</p> : (
        Object.keys(groupedLayanan).length > 0 ? (
            Object.keys(groupedLayanan).map(category => (
                (activeCategory === 'Semua' || activeCategory === category) && (
                    <div key={category} style={{marginBottom: '40px'}}>
                        <h2 style={{color: '#00092f', borderBottom: '2px solid #ffd700', paddingBottom: '10px', display: 'inline-block'}}>{category}</h2>
                        <div style={gridStyle}>
                            {groupedLayanan[category].map((item) => (
                                <div 
                                    key={item.id} 
                                    style={cardStyle} 
                                    onClick={() => openModal(item)}
                                    onMouseOver={(e) => { e.currentTarget.style.transform = "translateY(-5px)"; e.currentTarget.style.boxShadow = "0 6px 16px rgba(0,0,0,0.12)"; }}
                                    onMouseOut={(e) => { e.currentTarget.style.transform = "none"; e.currentTarget.style.boxShadow = "0 4px 12px rgba(0,0,0,0.08)"; }}
                                >
                                    <span style={{fontSize: '48px'}}>{item.emoji}</span>
                                    <h3 style={{color: '#00092f', marginTop: '15px'}}>{item.judul}</h3>
                                    <p style={{color: '#666'}}>{item.deskripsi}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                )
            ))
        ) : (
            <p style={{textAlign: 'center', color: '#666'}}>Belum ada layanan yang dipublikasikan.</p>
        )
      )}

      {showModal && selectedLayanan && (
        <div style={modalOverlayStyle}>
          <div style={modalContentStyle}>
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px'}}>
                <h2 style={{color: '#00092f', margin: 0}}>{selectedLayanan.judul}</h2>
                <button onClick={closeModal} style={{...buttonStyle, backgroundColor: '#6c757d'}}>Tutup</button>
            </div>
            <iframe
                src={selectedLayanan.link}
                title={selectedLayanan.judul}
                style={iframeStyle}
                allowFullScreen
            ></iframe>
            <p style={{ marginTop: '15px', textAlign: 'center', fontSize: '14px' }}>
                Jika formulir tidak muncul,{' '}
                <a 
                    href={createDirectLink(selectedLayanan.link)} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    style={{ color: '#00092f', fontWeight: 'bold' }}
                >
                    buka di tab baru
                </a>.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default Layanan;