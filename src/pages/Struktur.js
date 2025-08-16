// src/pages/Struktur.js
import React, { useEffect, useState, useMemo } from "react";
import { db } from "../firebase/firebaseConfig";
import { collection, onSnapshot, query } from "firebase/firestore";
import StrukturCard from "../components/StrukturCard";

const Struktur = () => {
  const [struktur, setStruktur] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedMember, setSelectedMember] = useState(null);

  useEffect(() => {
    const q = query(collection(db, "struktur"));
    const unsub = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      
      const predefinedOrder = [
        "Pengurus Harian", "Inspektorat Jenderal", "Sekretariat Jenderal",
        "Kementerian Keuangan", "Kementerian Dalam Negeri", "Kementerian Luar Negeri",
        "Kementerian Pemuda dan Olahraga (PORA)", "Kementerian PSDM",
        "Kementerian Komunikasi dan Informasi (KOMINFO)", "Kementerian Ekonomi Kreatif"
      ];

      const sortedData = data.sort((a, b) => {
          return predefinedOrder.indexOf(a.divisi) - predefinedOrder.indexOf(b.divisi);
      });

      setStruktur(sortedData);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const stats = useMemo(() => {
    let totalAnggota = 0;
    const prodiCount = { "Teknokimia Nuklir": 0, "Elektronika Instrumentasi": 0, "Elektro Mekanika": 0 };

    struktur.forEach(divisi => {
        const anggotaDivisi = divisi.anggota || [];
        totalAnggota += anggotaDivisi.length;
        
        anggotaDivisi.forEach(anggota => {
            if (prodiCount.hasOwnProperty(anggota.prodi)) {
                prodiCount[anggota.prodi]++;
            }
        });
    });

    return {
        totalDivisi: struktur.length,
        totalAnggota,
        ...prodiCount
    };
  }, [struktur]);

  const jabatanPimpinan = ["Presiden Mahasiswa", "Wakil Presiden Mahasiswa", "Sekretaris Jendral", "Wakil Sekretaris Jendral", "Kepala Menteri", "Wakil Menteri"];

  // --- Styles ---
  const pageStyle = { padding: "40px 20px", maxWidth: "1200px", margin: "0 auto" };
  const gridStyle = { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "24px", padding: "20px 0" };
  const divisiTitleStyle = { textAlign: "center", fontSize: "28px", fontWeight: "bold", color: "#00092f", marginTop: "40px", marginBottom: "20px", borderBottom: "3px solid #ffd700", paddingBottom: "10px", display: "inline-block" };
  const titleContainerStyle = { textAlign: "center" };
  const modalOverlayStyle = { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0,0,0,0.7)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 2000 };
  const modalContentStyle = { backgroundColor: "white", padding: "30px", borderRadius: "10px", width: "90%", maxWidth: "400px", textAlign: 'center', borderTop: '5px solid #00092f' };
  
  const statsContainerStyle = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginTop: '20px' };
  const statCardStyle = { backgroundColor: '#fff', padding: '20px', borderRadius: '12px', textAlign: 'center', boxShadow: '0 4px 12px rgba(0,0,0,0.08)', transition: 'transform 0.3s ease' };
  
  return (
    <div style={pageStyle}>
        <h1 style={{ textAlign: "center", fontSize: "32px", color: "#00092f", marginBottom: "40px" }}>Struktur Organisasi</h1>
        
        {loading ? (
            <p style={{textAlign: 'center'}}>Memuat struktur organisasi...</p>
        ) : (
            struktur.map((divisiData) => {
                if (!divisiData.anggota || divisiData.anggota.length === 0) {
                    return null;
                }

                const pimpinan = divisiData.anggota.filter(p => jabatanPimpinan.includes(p.jabatan));
                const staff = divisiData.anggota.filter(p => !pimpinan.includes(p));

                return (
                    <div key={divisiData.id}>
                        <div style={titleContainerStyle}><h2 style={divisiTitleStyle}>{divisiData.divisi}</h2></div>
                        {pimpinan.length > 0 && (
                            <div style={gridStyle}>
                                {pimpinan.map((item, idx) => <StrukturCard key={idx} anggota={item} onCardClick={() => setSelectedMember(item)} />)}
                            </div>
                        )}
                        {staff.length > 0 && (
                            <div style={gridStyle}>
                                {staff.map((item, idx) => <StrukturCard key={idx} anggota={item} onCardClick={() => setSelectedMember(item)} />)}
                            </div>
                        )}
                    </div>
                );
            })
        )}

        <div style={{marginTop: '60px'}}>
            <h2 style={{...divisiTitleStyle, borderBottom: '3px solid #00092f', color: '#00092f'}}>Statistik Keanggotaan</h2>
            <div style={statsContainerStyle}>
                <div style={statCardStyle} onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.03)'} onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}><h4>Total Divisi</h4><p style={{fontSize: '24px', fontWeight: 'bold'}}>{stats.totalDivisi}</p></div>
                <div style={statCardStyle} onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.03)'} onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}><h4>Total Pengurus</h4><p style={{fontSize: '24px', fontWeight: 'bold'}}>{stats.totalAnggota}</p></div>
                <div style={statCardStyle} onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.03)'} onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}><h4>Teknokimia Nuklir</h4><p style={{fontSize: '24px', fontWeight: 'bold'}}>{stats["Teknokimia Nuklir"]}</p></div>
                <div style={statCardStyle} onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.03)'} onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}><h4>Elektronika Instrumentasi</h4><p style={{fontSize: '24px', fontWeight: 'bold'}}>{stats["Elektronika Instrumentasi"]}</p></div>
                <div style={statCardStyle} onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.03)'} onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}><h4>Elektro Mekanika</h4><p style={{fontSize: '24px', fontWeight: 'bold'}}>{stats["Elektro Mekanika"]}</p></div>
            </div>
        </div>

        {selectedMember && (
            <div style={modalOverlayStyle} onClick={() => setSelectedMember(null)}>
                <div style={modalContentStyle} onClick={(e) => e.stopPropagation()}>
                    <img src={selectedMember.foto} alt={selectedMember.nama} style={{ width: "150px", height: "150px", borderRadius: "50%", objectFit: 'cover', border: '4px solid #00092f', margin: '0 auto 20px' }} />
                    <h2 style={{color: '#00092f', margin: '0 0 5px'}}>{selectedMember.nama}</h2>
                    <p style={{fontWeight: 'bold', margin: '0 0 20px'}}>{selectedMember.jabatan}</p>
                    {selectedMember.nim && <p><strong>NIM:</strong> {selectedMember.nim}</p>}
                    {selectedMember.prodi && <p><strong>Prodi:</strong> {selectedMember.prodi}</p>}
                    {selectedMember.email && <p><strong>Email:</strong> {selectedMember.email}</p>}
                    {selectedMember.instagram && <p><strong>Instagram:</strong> @{selectedMember.instagram}</p>}
                    {selectedMember.nohp && <p><strong>No. HP:</strong> {selectedMember.nohp}</p>}
                    <button onClick={() => setSelectedMember(null)} style={{marginTop: '20px', padding: '10px 20px', backgroundColor: '#6c757d', color: 'white', border: 'none', borderRadius: '6px' }}>Tutup</button>
                </div>
            </div>
        )}
    </div>
  );
};

export default Struktur;
