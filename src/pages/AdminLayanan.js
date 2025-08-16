// src/pages/AdminLayanan.js
import React, { useState, useEffect, useRef, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { db, auth } from "../firebase/firebaseConfig";
import { collection, addDoc, deleteDoc, onSnapshot, doc, query, orderBy, updateDoc, writeBatch } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import { logActivity } from "../utils/logActivity";

const kategoriOptions = ["Akademik", "Kemahasiswaan", "Fasilitas", "Lainnya"];

// --- DATA BARU UNTUK EMOJI PICKER ---
const emojiCategories = {
    'Dokumen & Surat': ["📮", "📋", "📄", "📝", "✍️"],
    'Jadwal & Waktu': ["📅", "🗓️", "🕓", "⏰", "⏳"],
    'Tempat & Fasilitas': ["🏢", "📍", "🏫", "🏠", "🔑"],
    'Umum & Lainnya': ["✨", "🎉", "📢", "💡", "🔗", "⭐", "ℹ️"]
};

const ConfirmationModal = ({ message, onConfirm, onCancel }) => {
    const modalOverlayStyle = { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0,0,0,0.7)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 3000 };
    const modalContentStyle = { backgroundColor: "white", padding: "30px", borderRadius: "10px", width: "90%", maxWidth: "400px", textAlign: 'center' };
    const buttonStyle = { padding: "10px 20px", border: "none", borderRadius: "6px", cursor: "pointer", fontWeight: 'bold', margin: '0 10px' };
    return (
        <div style={modalOverlayStyle}>
            <div style={modalContentStyle}>
                <p style={{marginBottom: '30px'}}>{message}</p>
                <div>
                    <button onClick={onConfirm} style={{...buttonStyle, backgroundColor: '#d32f2f', color: 'white'}}>Ya, Lanjutkan</button>
                    <button onClick={onCancel} style={{...buttonStyle, backgroundColor: '#ccc'}}>Batal</button>
                </div>
            </div>
        </div>
    );
};

const AdminLayanan = () => {
  const [layanan, setLayanan] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  
  const [isFormVisible, setIsFormVisible] = useState(false);
  const [judul, setJudul] = useState("");
  const [link, setLink] = useState("");
  const [emoji, setEmoji] = useState("✨");
  const [deskripsi, setDeskripsi] = useState("");
  const [kategori, setKategori] = useState("Akademik");

  const [showEditModal, setShowEditModal] = useState(false);
  const [editData, setEditData] = useState(null);
  const [confirmProps, setConfirmProps] = useState({ show: false });
  const [kategoriFilter, setKategoriFilter] = useState("Semua");
  
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showEmojiPickerInModal, setShowEmojiPickerInModal] = useState(false);

  const draggedItem = useRef(null);
  const draggedOverItem = useRef(null);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (!user) navigate("/login");
    });
    const q = query(collection(db, "layanan"), orderBy("urutan", "asc"));
    const unsubFirestore = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      setLayanan(data);
      setLoading(false);
    });
    return () => {
      unsubscribeAuth();
      unsubFirestore();
    };
  }, [navigate]);

  const filteredLayanan = useMemo(() => {
      if (kategoriFilter === 'Semua') return layanan;
      return layanan.filter(item => item.kategori === kategoriFilter);
  }, [layanan, kategoriFilter]);

  const handleTambah = async (e) => {
    e.preventDefault();
    if (!judul || !link) return alert("Judul dan Link tidak boleh kosong.");
    const urutanBaru = layanan.length > 0 ? Math.max(...layanan.map(l => l.urutan || 0)) + 1 : 1;
    await addDoc(collection(db, "layanan"), { judul, link, emoji, deskripsi, urutan: urutanBaru, isPublished: true, kategori });
    await logActivity(`Menambahkan layanan: "${judul}"`);
    setJudul(""); setLink(""); setEmoji("✨"); setDeskripsi(""); setKategori("Akademik");
    setIsFormVisible(false);
  };

  const handleHapus = (id, judulLayanan) => {
    setConfirmProps({
        show: true,
        message: `Apakah Anda yakin ingin menghapus layanan "${judulLayanan}"?`,
        onConfirm: async () => {
            await deleteDoc(doc(db, "layanan", id));
            await logActivity(`Menghapus layanan: "${judulLayanan}"`);
            setConfirmProps({ show: false });
        }
    });
  };

  const openEditModal = (item) => {
    setEditData(item);
    setShowEditModal(true);
  };

  const handleUpdate = async () => {
    if (!editData || !editData.id) return;
    const { id, ...dataToUpdate } = editData;
    const docRef = doc(db, "layanan", id);
    await updateDoc(docRef, dataToUpdate);
    await logActivity(`Mengedit layanan: "${editData.judul}"`);
    setShowEditModal(false);
  };
  
  const handleTogglePublished = async (item) => {
    const docRef = doc(db, "layanan", item.id);
    await updateDoc(docRef, { isPublished: !item.isPublished });
    await logActivity(`Mengubah status publikasi layanan "${item.judul}"`);
  };

  const handleSort = async () => {
    const layananClone = [...layanan];
    const temp = layananClone[draggedItem.current];
    layananClone.splice(draggedItem.current, 1);
    layananClone.splice(draggedOverItem.current, 0, temp);

    const batch = writeBatch(db);
    layananClone.forEach((item, index) => {
        const docRef = doc(db, "layanan", item.id);
        batch.update(docRef, { urutan: index });
    });
    await batch.commit();
    
    draggedItem.current = null;
    draggedOverItem.current = null;
    setDragging(false);
  };

  const selectEmoji = (selectedEmoji, isEditing = false) => {
    if (isEditing) {
      setEditData(prev => ({ ...prev, emoji: selectedEmoji }));
      setShowEmojiPickerInModal(false);
    } else {
      setEmoji(selectedEmoji);
      setShowEmojiPicker(false);
    }
  };

  const containerStyle = { maxWidth: "1000px", margin: "40px auto", padding: "20px" };
  const inputStyle = { padding: "10px", border: "1px solid #ccc", borderRadius: "6px", width: "100%", boxSizing: "border-box" };
  const buttonStyle = { padding: "10px 20px", backgroundColor: "#00092f", color: "#fff", border: "none", borderRadius: "6px", cursor: "pointer", fontWeight: 'bold' };
  const modalOverlayStyle = { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0,0,0,0.7)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 2000 };
  const modalContentStyle = { backgroundColor: "white", padding: "30px", borderRadius: "10px", width: "90%", maxWidth: "500px" };
  const sectionStyle = { backgroundColor: "#f9f9f9", padding: "20px", borderRadius: "8px", marginBottom: "30px" };
  const cardStyle = { backgroundColor: 'white', padding: '15px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)', display: 'flex', alignItems: 'center', marginBottom: '10px' };
  const emojiPickerStyle = { position: 'absolute', backgroundColor: 'white', border: '1px solid #ddd', borderRadius: '8px', padding: '10px', boxShadow: '0 5px 15px rgba(0,0,0,0.15)', zIndex: 10, width: '240px' };
  const emojiButtonStyle = { border: 'none', background: '#f0f0f0', cursor: 'pointer', fontSize: '24px', padding: '5px', borderRadius: '6px', width: '40px', height: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'background-color 0.2s' };

  return (
    <div style={containerStyle}>
      {confirmProps.show && <ConfirmationModal {...confirmProps} onCancel={() => setConfirmProps({ show: false })} />}
      <h1 style={{ color: "#00092f", textAlign: "center", marginBottom: "30px" }}>Kelola Layanan</h1>
      
      <div style={sectionStyle}>
        <button onClick={() => setIsFormVisible(!isFormVisible)} style={{...buttonStyle, width: '100%', marginBottom: isFormVisible ? '20px' : '0'}}>
          {isFormVisible ? 'Tutup Form Tambah' : '+ Tambah Layanan Baru'}
        </button>
        {isFormVisible && (
          <form onSubmit={handleTambah} style={{ display: "grid", gap: "15px", marginTop: '20px' }}>
            <div style={{display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '10px', alignItems: 'center'}}>
                <div style={{ position: 'relative' }}>
                    <button type="button" onClick={() => setShowEmojiPicker(!showEmojiPicker)} style={{ padding: "10px", borderRadius: "6px", border: "1px solid #ccc", fontSize: '24px', width: '60px', height: '60px' }}>{emoji}</button>
                    {showEmojiPicker && (
                        <div style={emojiPickerStyle}>
                            {Object.keys(emojiCategories).map(category => (
                                <div key={category}>
                                    <h5 style={{ color: '#666', margin: '10px 0 5px', fontSize: '12px' }}>{category}</h5>
                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                                        {emojiCategories[category].map(em => (
                                            <button key={em} type="button" onClick={() => selectEmoji(em)} style={emojiButtonStyle} onMouseOver={(e) => e.target.style.backgroundColor='#e0e0e0'} onMouseOut={(e) => e.target.style.backgroundColor='#f0f0f0'}>{em}</button>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
                <input type="text" placeholder="Judul layanan" value={judul} onChange={(e) => setJudul(e.target.value)} style={inputStyle} />
            </div>
            <textarea style={{...inputStyle, minHeight: '80px'}} value={deskripsi} onChange={(e) => setDeskripsi(e.target.value)} placeholder="Deskripsi singkat layanan..." />
            <select style={inputStyle} value={kategori} onChange={(e) => setKategori(e.target.value)}>
                {kategoriOptions.map(kat => <option key={kat} value={kat}>{kat}</option>)}
            </select>
            <input type="text" placeholder="Link Embed Google Forms" value={link} onChange={(e) => setLink(e.target.value)} style={inputStyle} />
            <button type="submit" style={buttonStyle}>Tambah Layanan</button>
          </form>
        )}
      </div>

      <div>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px'}}>
            <h2>Daftar Layanan</h2>
            <select value={kategoriFilter} onChange={(e) => setKategoriFilter(e.target.value)} style={{...inputStyle, width: 'auto'}}>
                <option value="Semua">Filter: Semua Kategori</option>
                {kategoriOptions.map(kat => <option key={kat} value={kat}>{kat}</option>)}
            </select>
        </div>
        {loading ? <p>Memuat...</p> : filteredLayanan.length === 0 ? (
            <div style={{textAlign: 'center', padding: '20px', backgroundColor: '#f9f9f9', borderRadius: '8px'}}>
                <p>Tidak ada layanan yang sesuai dengan filter.</p>
            </div>
        ) : (
            filteredLayanan.map((item, index) => (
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
                    <span>{item.emoji} <strong>{item.judul}</strong></span>
                </div>
                <div style={{display: 'flex', alignItems: 'center', gap: '15px'}}>
                    <label style={{display: 'flex', alignItems: 'center', gap: '5px', cursor: 'pointer'}}>
                        <input type="checkbox" checked={item.isPublished || false} onChange={() => handleTogglePublished(item)} />
                        {item.isPublished ? 'Aktif' : 'Nonaktif'}
                    </label>
                    <button onClick={() => openEditModal(item)} style={{background: 'none', border: 'none', cursor: 'pointer', fontSize: '20px'}}>✏️</button>
                    <button onClick={() => handleHapus(item.id, item.judul)} style={{background: 'none', border: 'none', cursor: 'pointer', fontSize: '20px'}}>🗑️</button>
                </div>
              </div>
            ))
        )}
      </div>
      
      {showEditModal && editData && (
        <div style={modalOverlayStyle}>
          <div style={modalContentStyle}>
            <h2 style={{ color: "#00092f" }}>Edit Layanan</h2>
            <div style={{ display: "grid", gap: "15px" }}>
              <div style={{display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '10px', alignItems: 'center'}}>
                <div style={{ position: 'relative' }}>
                    <label>Emoji:</label>
                    <button type="button" onClick={() => setShowEmojiPickerInModal(!showEmojiPickerInModal)} style={{ padding: "10px", borderRadius: "6px", border: "1px solid #ccc", fontSize: '24px', width: '60px', height: '60px', marginLeft: '10px' }}>{editData.emoji}</button>
                    {showEmojiPickerInModal && (
                        <div style={emojiPickerStyle}>
                            {Object.keys(emojiCategories).map(category => (
                                <div key={category}>
                                    <h5 style={{ color: '#666', margin: '10px 0 5px', fontSize: '12px' }}>{category}</h5>
                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                                        {emojiCategories[category].map(em => (
                                            <button key={em} type="button" onClick={() => selectEmoji(em, true)} style={emojiButtonStyle} onMouseOver={(e) => e.target.style.backgroundColor='#e0e0e0'} onMouseOut={(e) => e.target.style.backgroundColor='#f0f0f0'}>{em}</button>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
                <div><label>Judul:</label><input style={inputStyle} value={editData.judul} onChange={(e) => setEditData(prev => ({ ...prev, judul: e.target.value }))} /></div>
              </div>
              <div><label>Deskripsi:</label><textarea style={{...inputStyle, minHeight: '80px'}} value={editData.deskripsi} onChange={(e) => setEditData(prev => ({ ...prev, deskripsi: e.target.value }))} /></div>
              <div><label>Kategori:</label>
                <select style={inputStyle} value={editData.kategori} onChange={(e) => setEditData(prev => ({ ...prev, kategori: e.target.value }))}>
                    {kategoriOptions.map(kat => <option key={kat} value={kat}>{kat}</option>)}
                </select>
              </div>
              <div><label>Link Embed:</label><input style={inputStyle} value={editData.link} onChange={(e) => setEditData(prev => ({ ...prev, link: e.target.value }))} /></div>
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

export default AdminLayanan;