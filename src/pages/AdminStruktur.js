// src/pages/AdminStruktur.js
import React, { useState, useEffect, useRef, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { db, auth } from "../firebase/firebaseConfig";
// 'addDoc' has been removed from this import line
import { collection, onSnapshot, deleteDoc, updateDoc, doc, query } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import { logActivity } from "../utils/logActivity";

const jabatanMap = {
    "Pengurus Harian": ["Presiden Mahasiswa", "Wakil Presiden Mahasiswa"],
    "Inspektorat Jenderal": ["Anggota"],
    "Sekretariat Jenderal": ["Sekretaris Jendral", "Wakil Sekretaris Jendral", "Staff Sekretaris Jendral"],
    "Kementerian Keuangan": ["Kepala Menteri", "Wakil Menteri", "Staff Menteri"],
    "Kementerian Dalam Negeri": ["Kepala Menteri", "Wakil Menteri", "Staff Menteri"],
    "Kementerian Luar Negeri": ["Kepala Menteri", "Wakil Menteri", "Staff Menteri"],
    "Kementerian Pemuda dan Olahraga (PORA)": ["Kepala Menteri", "Wakil Menteri", "Staff Menteri"],
    "Kementerian PSDM": ["Kepala Menteri", "Wakil Menteri", "Staff Menteri"],
    "Kementerian Komunikasi dan Informasi (KOMINFO)": ["Kepala Menteri", "Wakil Menteri", "Staff Menteri"],
    "Kementerian Ekonomi Kreatif": ["Kepala Menteri", "Wakil Menteri", "Staff Menteri"],
};

const prodiOptions = ["Teknokimia Nuklir", "Elektronika Instrumentasi", "Elektro Mekanika"];

// --- (Your sub-components like TambahAnggotaForm, AnggotaCard, EditModal are correct and don't need changes) ---

const TambahAnggotaForm = ({ divisi, onTambah }) => {
    const [nama, setNama] = useState("");
    const [jabatan, setJabatan] = useState("");

    useEffect(() => {
        setJabatan("");
    }, [divisi]);

    const handleSubmit = (e) => {
        e.preventDefault();
        onTambah({
            nama, jabatan, nim: "", prodi: "", email: "", instagram: "", nohp: "",
            foto: `https://placehold.co/150x150/00092f/FFFFFF?text=${nama.charAt(0)}`,
        });
        setNama("");
        setJabatan("");
    };

    const inputStyle = { padding: '10px', borderRadius: '6px', border: '1px solid #ccc', width: '100%', boxSizing: 'border-box' };
    const buttonStyle = { padding: '10px', backgroundColor: '#00092f', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' };

    return (
        <form onSubmit={handleSubmit} style={{display: 'grid', gap: '10px'}}>
            <input placeholder="Nama Lengkap" value={nama} onChange={(e) => setNama(e.target.value)} style={inputStyle} required/>
            <select value={jabatan} onChange={(e) => setJabatan(e.target.value)} style={inputStyle} required>
                <option value="" disabled>-- Pilih Jabatan --</option>
                {(jabatanMap[divisi] || []).map(j => <option key={j} value={j}>{j}</option>)}
            </select>
            <button type="submit" style={buttonStyle}>Tambah</button>
        </form>
    );
};

const AnggotaCard = ({ anggota, onEdit, onHapus }) => {
    const cardStyle = { textAlign: 'center', padding: '10px', backgroundColor: '#f9f9f9', borderRadius: '8px' };
    const buttonStyle = { background: 'none', border: 'none', cursor: 'pointer', fontSize: '16px', padding: '5px' };
    return (
        <div style={cardStyle}>
            <img src={anggota.foto} alt={anggota.nama} style={{width: '80px', height: '80px', borderRadius: '50%', objectFit: 'cover'}}/>
            <h4 style={{margin: '10px 0 5px', fontSize: '14px'}}>{anggota.nama}</h4>
            <p style={{fontSize: '12px', color: '#666', margin: 0}}>{anggota.jabatan}</p>
            <div style={{marginTop: '10px'}}>
                <button onClick={onEdit} style={buttonStyle}>✏️</button>
                <button onClick={onHapus} style={buttonStyle}>🗑️</button>
            </div>
        </div>
    );
};

const EditModal = ({ data, setData, onClose, onSave, onFotoChange, divisiNama }) => {
    const modalOverlayStyle = { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0,0,0,0.7)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 2000 };
    const modalContentStyle = { backgroundColor: "white", padding: "30px", borderRadius: "10px", width: "90%", maxWidth: "500px", maxHeight: '90vh', overflowY: 'auto' };
    const inputStyle = { padding: "10px", border: "1px solid #ccc", borderRadius: "6px", width: "100%", boxSizing: "border-box" };
    const buttonStyle = { padding: "10px 20px", backgroundColor: "#00092f", color: "#fff", border: "none", borderRadius: "6px", cursor: "pointer" };
    return (
        <div style={modalOverlayStyle}>
          <div style={modalContentStyle}>
            <h2>Edit Anggota</h2>
            <div style={{ display: "grid", gap: "15px" }}>
              <input style={inputStyle} placeholder="Nama" value={data.nama} onChange={(e) => setData(prev => ({ ...prev, nama: e.target.value }))} />
              <div>
                <label>Jabatan:</label>
                <select style={inputStyle} value={data.jabatan} onChange={(e) => setData(prev => ({ ...prev, jabatan: e.target.value }))}>
                    {(jabatanMap[divisiNama] || []).map(jabatan => (
                        <option key={jabatan} value={jabatan}>{jabatan}</option>
                    ))}
                </select>
              </div>
              <input style={inputStyle} placeholder="NIM" value={data.nim || ''} onChange={(e) => setData(prev => ({ ...prev, nim: e.target.value }))} />
              <div>
                <label>Program Studi:</label>
                <select style={inputStyle} value={data.prodi || ''} onChange={(e) => setData(prev => ({ ...prev, prodi: e.target.value }))}>
                    <option value="">-- Pilih Prodi --</option>
                    {prodiOptions.map(prodi => <option key={prodi} value={prodi}>{prodi}</option>)}
                </select>
              </div>
              <input style={inputStyle} placeholder="Email" value={data.email || ''} onChange={(e) => setData(prev => ({ ...prev, email: e.target.value }))} />
              <input style={inputStyle} placeholder="Instagram (tanpa @)" value={data.instagram || ''} onChange={(e) => setData(prev => ({ ...prev, instagram: e.target.value }))} />
              <input style={inputStyle} placeholder="No. HP" value={data.nohp || ''} onChange={(e) => setData(prev => ({ ...prev, nohp: e.target.value }))} />
              <label>Ganti Foto:</label>
              <input type="file" accept="image/*" onChange={onFotoChange} />
              {data.foto && <img src={data.foto} alt="Preview" style={{ width: "100px", height: "100px", borderRadius: "50%", objectFit: 'cover' }} />}
              <div style={{ display: "flex", gap: "10px", marginTop: "20px" }}>
                <button onClick={onSave} style={buttonStyle}>Simpan Perubahan</button>
                <button onClick={onClose} style={{ ...buttonStyle, backgroundColor: "#6c757d" }}>Batal</button>
              </div>
            </div>
          </div>
        </div>
    );
};

const AdminStruktur = () => {
  const navigate = useNavigate();
  const [struktur, setStruktur] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDivisi, setSelectedDivisi] = useState(null);
  
  const [showModal, setShowModal] = useState(false);
  const [editData, setEditData] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  const draggedItem = useRef(null);
  const draggedOverItem = useRef(null);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (!user) navigate("/login");
    });

    const q = query(collection(db, "struktur"));
    const unsubscribeFirestore = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      
      const predefinedOrder = Object.keys(jabatanMap);
      const sortedData = data.sort((a, b) => predefinedOrder.indexOf(a.divisi) - predefinedOrder.indexOf(b.divisi));

      setStruktur(sortedData);
      
      if (!selectedDivisi && sortedData.length > 0) {
          setSelectedDivisi(sortedData[0]);
      } else if (selectedDivisi) {
          const updatedSelected = sortedData.find(d => d.id === selectedDivisi.id);
          setSelectedDivisi(updatedSelected || (sortedData.length > 0 ? sortedData[0] : null));
      }
      setLoading(false);
    });

    return () => {
      unsubscribeAuth();
      unsubscribeFirestore();
    };
  }, [navigate, selectedDivisi]); // Dependency 'selectedDivisi' ditambahkan

  const { filteredAnggota, stats } = useMemo(() => {
      let totalAnggota = 0;
      struktur.forEach(divisi => {
          totalAnggota += divisi.anggota?.length || 0;
      });

      const stats = {
          totalDivisi: struktur.length,
          totalAnggota
      };
      
      if (!selectedDivisi) return { filteredAnggota: [], stats };

      const filtered = (selectedDivisi.anggota || []).filter(anggota => 
          anggota.nama.toLowerCase().includes(searchTerm.toLowerCase())
      );

      return { filteredAnggota: filtered, stats };
  }, [struktur, selectedDivisi, searchTerm]);

  const handleTambahAnggota = async (anggotaBaru) => {
    if (!selectedDivisi) return;
    const updatedAnggota = [...(selectedDivisi.anggota || []), anggotaBaru];
    await updateDoc(doc(db, "struktur", selectedDivisi.id), { anggota: updatedAnggota });
    await logActivity(`Menambahkan anggota "${anggotaBaru.nama}" ke divisi "${selectedDivisi.divisi}"`);
  };

  const hapusAnggota = async (anggotaIndex) => {
    const anggotaDihapus = selectedDivisi.anggota[anggotaIndex];
    if (window.confirm(`Yakin ingin menghapus anggota "${anggotaDihapus.nama}"?`)) {
        const anggotaBaru = selectedDivisi.anggota.filter((_, idx) => idx !== anggotaIndex);
        if (anggotaBaru.length === 0) {
            await deleteDoc(doc(db, "struktur", selectedDivisi.id));
            await logActivity(`Menghapus anggota terakhir dan divisi "${selectedDivisi.divisi}"`);
            const remainingStruktur = struktur.filter(d => d.id !== selectedDivisi.id);
            setSelectedDivisi(remainingStruktur.length > 0 ? remainingStruktur[0] : null);
        } else {
            await updateDoc(doc(db, "struktur", selectedDivisi.id), { anggota: anggotaBaru });
            await logActivity(`Menghapus anggota "${anggotaDihapus.nama}" dari divisi "${selectedDivisi.divisi}"`);
        }
    }
  };

  const openEditModal = (anggotaIndex, anggota) => {
    setEditData({ ...anggota, anggotaIndex });
    setShowModal(true);
  };
  
  const handleUpdate = async () => {
    if (!editData) return;
    const { anggotaIndex, ...anggotaData } = editData;
    const updatedAnggota = [...selectedDivisi.anggota];
    updatedAnggota[anggotaIndex] = anggotaData;
    await updateDoc(doc(db, "struktur", selectedDivisi.id), { anggota: updatedAnggota });
    await logActivity(`Mengedit data anggota "${anggotaData.nama}"`);
    setShowModal(false);
  };
  
  const handleFotoChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target.result;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 300;
        const scaleSize = MAX_WIDTH / img.width;
        canvas.width = MAX_WIDTH;
        canvas.height = img.height * scaleSize;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressedBase64 = canvas.toDataURL('image/jpeg', 0.8);
        setEditData(prev => ({ ...prev, foto: compressedBase64 }));
      };
    };
  };

  const handleSort = async () => {
    const anggotaClone = [...selectedDivisi.anggota];
    const temp = anggotaClone[draggedItem.current];
    anggotaClone.splice(draggedItem.current, 1);
    anggotaClone.splice(draggedOverItem.current, 0, temp);

    await updateDoc(doc(db, "struktur", selectedDivisi.id), { anggota: anggotaClone });
    setDragging(false);
  };

  const containerStyle = { maxWidth: "1200px", margin: "40px auto", padding: "20px" };
  const gridStyle = { display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '280px 1fr', gap: '30px' };
  const cardStyle = { backgroundColor: '#fff', padding: '24px', borderRadius: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' };
  const buttonStyle = { padding: "10px 20px", backgroundColor: "#00092f", color: "#fff", border: "none", borderRadius: "6px", cursor: "pointer", fontWeight: 'bold' };
  const statCardGridStyle = { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '40px' };
  
  return (
    <div style={containerStyle}>
      <h1 style={{ color: "#00092f", textAlign: "center" }}>Kelola Struktur Organisasi</h1>
      
      <div style={statCardGridStyle}>
          <div style={{...cardStyle, textAlign: 'center'}}><h4>Total Divisi</h4><p style={{fontSize: '24px', fontWeight: 'bold'}}>{stats.totalDivisi}</p></div>
          <div style={{...cardStyle, textAlign: 'center'}}><h4>Total Pengurus</h4><p style={{fontSize: '24px', fontWeight: 'bold'}}>{stats.totalAnggota}</p></div>
      </div>

      <div style={gridStyle}>
        {/* Sidebar Divisi */}
        <div style={{...cardStyle, padding: '15px'}}>
            <h3 style={{color: '#00092f'}}>Daftar Divisi</h3>
            {struktur.map(divisi => (
                <button key={divisi.id} onClick={() => setSelectedDivisi(divisi)} style={{...buttonStyle, width: '100%', marginBottom: '10px', backgroundColor: selectedDivisi?.id === divisi.id ? '#ffd700' : '#f0f0f0', color: selectedDivisi?.id === divisi.id ? '#00092f' : '#333'}}>
                    {divisi.divisi}
                </button>
            ))}
        </div>

        {/* Workspace Anggota */}
        <div>
            {loading ? <p>Memuat...</p> : selectedDivisi ? (
                <>
                    <div style={{...cardStyle, marginBottom: '30px'}}>
                        <h2 style={{color: '#00092f'}}>Tambah Anggota ke {selectedDivisi.divisi}</h2>
                        <TambahAnggotaForm divisi={selectedDivisi.divisi} onTambah={handleTambahAnggota} />
                    </div>
                    <div style={cardStyle}>
                        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px'}}>
                            <h2 style={{color: '#00092f', margin: 0}}>Anggota {selectedDivisi.divisi}</h2>
                            <input type="text" placeholder="Cari anggota..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} style={{padding: '8px', borderRadius: '6px', border: '1px solid #ccc'}}/>
                        </div>
                        <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '15px'}}>
                            {filteredAnggota.map((anggota, index) => (
                                <div key={index} draggable onDragStart={() => {draggedItem.current = index; setDragging(true)}} onDragEnter={() => draggedOverItem.current = index} onDragEnd={handleSort} onDragOver={e => e.preventDefault()} style={{opacity: dragging && draggedItem.current === index ? 0.5 : 1, cursor: 'move'}}>
                                    <AnggotaCard anggota={anggota} onEdit={() => openEditModal(index, anggota)} onHapus={() => hapusAnggota(index)} />
                                </div>
                            ))}
                        </div>
                    </div>
                </>
            ) : <p>Silakan pilih divisi untuk dikelola.</p>}
        </div>
      </div>

      {showModal && editData && (
        <EditModal 
            data={editData} 
            setData={setEditData} 
            onClose={() => setShowModal(false)} 
            onSave={handleUpdate} 
            onFotoChange={handleFotoChange}
            divisiNama={selectedDivisi.divisi}
        />
      )}
      <button onClick={() => navigate("/admin")} style={{ ...buttonStyle, backgroundColor: "#6c757d", marginTop: "30px" }}>Kembali ke Dashboard</button>
    </div>
  );
};

export default AdminStruktur;