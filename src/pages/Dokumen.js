import React, { useState, useEffect, useMemo } from "react";
import { db } from "../firebase/firebaseConfig";
import { collection, onSnapshot, query, orderBy } from "firebase/firestore";

const Dokumen = () => {
  const [dokumen, setDokumen] = useState([]);
  const [kategoriList, setKategoriList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('Semua');
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    const qDokumen = query(collection(db, "dokumen"), orderBy("urutan", "asc"));
    const unsubDokumen = onSnapshot(qDokumen, (snapshot) => {
      setDokumen(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    });

    const qKategori = query(collection(db, "dokumen_kategori"), orderBy("nama", "asc"));
    const unsubKategori = onSnapshot(qKategori, (snapshot) => {
      setKategoriList(snapshot.docs.map((doc) => doc.data().nama));
    });

    return () => {
        unsubDokumen();
        unsubKategori();
    };
  }, []);

  const groupedDokumen = useMemo(() => {
      const filtered = dokumen.filter(doc => 
          doc.judul.toLowerCase().includes(searchTerm.toLowerCase())
      );
      return filtered.reduce((acc, item) => {
          const category = item.kategori || 'Lainnya';
          if (!acc[category]) {
              acc[category] = [];
          }
          acc[category].push(item);
          return acc;
      }, {});
  }, [dokumen, searchTerm]);
  
  const pageStyle = { padding: "40px 20px", maxWidth: "900px", margin: "0 auto" };
  const titleStyle = { fontSize: "32px", fontWeight: "bold", marginBottom: "30px", textAlign: "center", color: "#00092f" };
  const filterContainerStyle = { display: 'flex', justifyContent: 'center', gap: '10px', marginBottom: '20px', flexWrap: 'wrap' };
  const filterButtonStyle = { padding: '8px 16px', border: '1px solid #ddd', borderRadius: '20px', background: 'white', cursor: 'pointer', fontWeight: 'bold' };
  const activeFilterButtonStyle = { ...filterButtonStyle, background: '#00092f', color: 'white', borderColor: '#00092f' };
  const itemStyle = { backgroundColor: "#ffffff", padding: "15px 20px", borderRadius: "8px", marginBottom: "15px", boxShadow: "0 2px 5px rgba(0, 0, 0, 0.08)", display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '15px' };
  const linkStyle = { color: "#00092f", fontWeight: "bold", textDecoration: "none", fontSize: "18px" };
  const buttonStyle = { padding: '8px 16px', backgroundColor: '#00092f', color: 'white', textDecoration: 'none', borderRadius: '6px', fontWeight: 'bold', whiteSpace: 'nowrap' };
  const searchInputStyle = { width: '100%', padding: '12px', fontSize: '16px', borderRadius: '8px', border: '1px solid #ccc', marginBottom: '10px', boxSizing: 'border-box' };

  return (
    <div style={pageStyle}>
      <h1 style={titleStyle}>Pusat Dokumen BEM</h1>
      
      <input 
        type="text"
        placeholder="🔍 Cari dokumen..."
        style={searchInputStyle}
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
      />

      <div style={filterContainerStyle}>
          <button onClick={() => setActiveCategory('Semua')} style={activeCategory === 'Semua' ? activeFilterButtonStyle : filterButtonStyle}>Semua</button>
          {kategoriList.map(cat => (
              <button key={cat} onClick={() => setActiveCategory(cat)} style={activeCategory === cat ? activeFilterButtonStyle : filterButtonStyle}>{cat}</button>
          ))}
      </div>

      {loading ? <p style={{textAlign: 'center'}}>Memuat dokumen...</p> : (
        Object.keys(groupedDokumen).length > 0 ? (
            Object.keys(groupedDokumen).map(category => (
                (activeCategory === 'Semua' || activeCategory === category) && (
                    <div key={category} style={{marginBottom: '40px'}}>
                        <h2 style={{color: '#00092f', borderBottom: '2px solid #ffd700', paddingBottom: '10px', display: 'inline-block'}}>{category}</h2>
                        <ul style={{listStyleType: 'none', padding: 0, marginTop: '20px'}}>
                            {groupedDokumen[category].map((doc) => (
                              <li key={doc.id} style={itemStyle}>
                                <span style={linkStyle}>� {doc.judul}</span>
                                <a href={doc.link} target="_blank" rel="noopener noreferrer" style={buttonStyle}>Buka Dokumen</a>
                              </li>
                            ))}
                        </ul>
                    </div>
                )
            ))
        ) : (
            <p style={{textAlign: 'center', color: '#666'}}>
                {searchTerm ? 'Dokumen tidak ditemukan.' : 'Belum ada dokumen yang dipublikasikan.'}
            </p>
        )
      )}
    </div>
  );
};

export default Dokumen;