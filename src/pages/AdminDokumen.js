import React, { useState, useEffect, useRef, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { db, auth } from "../firebase/firebaseConfig";
import { collection, addDoc, deleteDoc, onSnapshot, doc, query, orderBy, updateDoc, writeBatch } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import { logActivity } from "../utils/logActivity";

const AdminDokumen = () => {
  const [dokumen, setDokumen] = useState([]);
  const [kategoriList, setKategoriList] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  
  const [isFormVisible, setIsFormVisible] = useState(false);
  const [judul, setJudul] = useState("");
  const [link, setLink] = useState("");
  const [kategori, setKategori] = useState("");

  const [showEditModal, setShowEditModal] = useState(false);
  const [editData, setEditData] = useState(null);
  
  const [kategoriBaru, setKategoriBaru] = useState("");
  const [editingKategori, setEditingKategori] = useState(null);

  const draggedItem = useRef(null);
  const draggedOverItem = useRef(null);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (!user) navigate("/login");
    });

    const qDokumen = query(collection(db, "dokumen"), orderBy("urutan", "asc"));
    const unsubDokumen = onSnapshot(qDokumen, (snapshot) => {
      setDokumen(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    });

    const qKategori = query(collection(db, "dokumen_kategori"), orderBy("nama", "asc"));
    const unsubKategori = onSnapshot(qKategori, (snapshot) => {
      const data = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      setKategoriList(data);
      if (data.length > 0 && !kategori) {
        setKategori(data[0].nama);
      }
    });

    return () => {
      unsubscribeAuth();
      unsubDokumen();
      unsubKategori();
    };
  }, [navigate, kategori]);

  const handleTambahKategori = async (e) => {
    e.preventDefault();
    if (!kategoriBaru.trim()) return;
    await addDoc(collection(db, "dokumen_kategori"), { nama: kategoriBaru });
    await logActivity(`Menambahkan kategori dokumen: "${kategoriBaru}"`);
    setKategoriBaru("");
  };

  const handleUpdateKategori = async () => {
    if (!editingKategori || !editingKategori.nama.trim()) return;
    const docRef = doc(db, "dokumen_kategori", editingKategori.id);
    await updateDoc(docRef, { nama: editingKategori.nama });
    await logActivity(`Mengedit kategori dokumen menjadi: "${editingKategori.nama}"`);
    setEditingKategori(null);
  };

  const handleHapusKategori = async (id, nama) => {
    if (window.confirm(`Yakin ingin menghapus kategori "${nama}"? Ini tidak akan menghapus dokumen yang sudah ada di dalamnya.`)) {
        await deleteDoc(doc(db, "dokumen_kategori", id));
        await logActivity(`Menghapus kategori dokumen: "${nama}"`);
    }
  };

  const handleTambah = async (e) => {
    e.preventDefault();
    if (!judul || !link || !kategori) return alert("Judul, Link, dan Kategori wajib diisi.");
    const urutanBaru = dokumen.length > 0 ? Math.max(...dokumen.map(d => d.urutan || 0)) + 1 : 1;
    await addDoc(collection(db, "dokumen"), { judul, link, kategori, urutan: urutanBaru });
    await logActivity(`Menambahkan dokumen: "${judul}"`);
    setJudul(""); setLink("");
    setIsFormVisible(false);
  };

  const handleHapus = async (id, judulDokumen) => {
    if (window.confirm(`Yakin ingin menghapus dokumen "${judulDokumen}"?`)) {
        await deleteDoc(doc(db, "dokumen", id));
        await logActivity(`Menghapus dokumen: "${judulDokumen}"`);
    }
  };

  const openEditModal = (item) => {
    setEditData(item);
    setShowEditModal(true);
  };

  const handleUpdate = async () => {
    if (!editData || !editData.id) return;
    const { id, ...dataToUpdate } = editData;
    const docRef = doc(db, "dokumen", id);
    await updateDoc(docRef, dataToUpdate);
    await logActivity(`Mengedit dokumen: "${editData.judul}"`);
    setShowEditModal(false);
  };

  const handleSort = async () => {
    const dokumenClone = [...dokumen];
    const temp = dokumenClone[draggedItem.current];
    dokumenClone.splice(draggedItem.current, 1);
    dokumenClone.splice(draggedOverItem.current, 0, temp);

    const batch = writeBatch(db);
    dokumenClone.forEach((item, index) => {
        const docRef = doc(db, "dokumen", item.id);
        batch.update(docRef, { urutan: index });
    });
    await batch.commit();
    
    draggedItem.current = null;
    draggedOverItem.current = null;
    setDragging(false);
  };

  const containerStyle = { maxWidth: "1000px", margin: "40px auto", padding: "20px" };
  const inputStyle = { padding: "10px", border: "1px solid #ccc", borderRadius: "6px", width: "100%", boxSizing: "border-box" };
  const buttonStyle = { padding: "10px 20px", backgroundColor: "#00092f", color: "#fff", border: "none", borderRadius: "6px", cursor: "pointer", fontWeight: 'bold' };
  const sectionStyle = { backgroundColor: "#f9f9f9", padding: "20px", borderRadius: "8px", marginBottom: "30px" };
  const cardStyle = { backgroundColor: 'white', padding: '15px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)', display: 'flex', alignItems: 'center', marginBottom: '10px' };
  const modalOverlayStyle = { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0,0,0,0.7)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 2000 };
  const modalContentStyle = { backgroundColor: "white", padding: "30px", borderRadius: "10px", width: "90%", maxWidth: "500px" };

  return (
    <div style={containerStyle}>
      <h1 style={{ color: "#00092f", textAlign: "center", marginBottom: "30px" }}>Kelola Dokumen</h1>
      
      <div style={sectionStyle}>
        <h2>Kelola Kategori Dokumen</h2>
        <form onSubmit={handleTambahKategori} style={{display: 'flex', gap: '10px', marginBottom: '15px'}}>
            <input style={inputStyle} value={kategoriBaru} onChange={(e) => setKategoriBaru(e.target.value)} placeholder="Nama Kategori Baru" />
            <button type="submit" style={buttonStyle}>Tambah</button>
        </form>
        <div>
            {kategoriList.map(kat => (
                <div key={kat.id} style={{display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '5px'}}>
                    {editingKategori?.id === kat.id ? (
                        <input style={inputStyle} value={editingKategori.nama} onChange={(e) => setEditingKategori({...editingKategori, nama: e.target.value})} onBlur={handleUpdateKategori} autoFocus />
                    ) : (
                        <p style={{flexGrow: 1, margin: 0}}>{kat.nama}</p>
                    )}
                    <button onClick={() => setEditingKategori(kat)} style={{background: 'none', border: 'none', cursor: 'pointer'}}>✏️</button>
                    <button onClick={() => handleHapusKategori(kat.id, kat.nama)} style={{background: 'none', border: 'none', cursor: 'pointer'}}>🗑️</button>
                </div>
            ))}
        </div>
      </div>

      <div style={sectionStyle}>
        <button onClick={() => setIsFormVisible(!isFormVisible)} style={{...buttonStyle, width: '100%', marginBottom: isFormVisible ? '20px' : '0'}}>
          {isFormVisible ? 'Tutup Form Tambah' : '+ Tambah Dokumen Baru'}
        </button>
        {isFormVisible && (
          <form onSubmit={handleTambah} style={{ display: "grid", gap: "15px", marginTop: '20px' }}>
            <input type="text" placeholder="Judul dokumen" value={judul} onChange={(e) => setJudul(e.target.value)} style={inputStyle} />
            <select style={inputStyle} value={kategori} onChange={(e) => setKategori(e.target.value)}>
                {kategoriList.map(kat => <option key={kat.id} value={kat.nama}>{kat.nama}</option>)}
            </select>
            <input type="text" placeholder="Link Google Drive" value={link} onChange={(e) => setLink(e.target.value)} style={inputStyle} />
            <button type="submit" style={buttonStyle}>Tambah Dokumen</button>
          </form>
        )}
      </div>

      <div>
        <h2>Daftar Dokumen</h2>
        {loading ? <p>Memuat...</p> : dokumen.map((item, index) => (
          <div 
            key={item.id} 
            style={{...cardStyle, opacity: dragging && draggedItem.current === index ? 0.5 : 1}}
            draggable
            onDragStart={() => { draggedItem.current = index; setDragging(true); }}
            onDragEnter={() => (draggedOverItem.current = index)}
            onDragEnd={handleSort}
            onDragOver={(e) => e.preventDefault()}
          >
            <span style={{cursor: 'grab', paddingRight: '15px'}}>&#x2630;</span>
            <div style={{flexGrow: 1}}>
                <strong>{item.judul}</strong>
                <small style={{display: 'block', color: '#666'}}>Kategori: {item.kategori}</small>
            </div>
            <div style={{display: 'flex', alignItems: 'center', gap: '15px'}}>
                <button onClick={() => openEditModal(item)} style={{background: 'none', border: 'none', cursor: 'pointer', fontSize: '20px'}}>✏️</button>
                <button onClick={() => handleHapus(item.id, item.judul)} style={{background: 'none', border: 'none', cursor: 'pointer', fontSize: '20px'}}>🗑️</button>
            </div>
          </div>
        ))}
      </div>
      
      {showEditModal && editData && (
        <div style={modalOverlayStyle}>
            <div style={modalContentStyle}>
                <h2 style={{ color: "#00092f" }}>Edit Dokumen</h2>
                <div style={{ display: "grid", gap: "15px" }}>
                    <div><label>Judul:</label><input style={inputStyle} value={editData.judul} onChange={(e) => setEditData(prev => ({ ...prev, judul: e.target.value }))} /></div>
                    <div><label>Kategori:</label>
                        <select style={inputStyle} value={editData.kategori} onChange={(e) => setEditData(prev => ({ ...prev, kategori: e.target.value }))}>
                            {kategoriList.map(kat => <option key={kat.id} value={kat.nama}>{kat.nama}</option>)}
                        </select>
                    </div>
                    <div><label>Link Google Drive:</label><input style={inputStyle} value={editData.link} onChange={(e) => setEditData(prev => ({ ...prev, link: e.target.value }))} /></div>
                    <div style={{ display: "flex", gap: "10px", marginTop: "20px" }}>
                        <button onClick={handleUpdate} style={buttonStyle}>Simpan Perubahan</button>
                        <button onClick={() => setShowEditModal(false)} style={{ ...buttonStyle, backgroundColor: "#6c757d" }}>Batal</button>
                    </div>
                </div>
            </div>
        </div>
      )}
      <button onClick={() => navigate("/admin")} style={{ ...buttonStyle, backgroundColor: "#6c757d", marginTop: "30px" }}>Kembali ke Dashboard</button>
    </div>
  );
};

export default AdminDokumen;