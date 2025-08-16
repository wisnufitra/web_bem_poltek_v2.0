// src/pages/KelolaAdmin.js
import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { db, auth } from '../firebase/firebaseConfig';
import { collection, onSnapshot, doc, updateDoc, deleteDoc, query } from 'firebase/firestore';
import { onAuthStateChanged, sendPasswordResetEmail } from 'firebase/auth';
import { logActivity } from '../utils/logActivity';

const KelolaAdmin = () => {
    const navigate = useNavigate();
    const [users, setUsers] = useState([]);
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    
    const [activeTab, setActiveTab] = useState('Semua'); // State baru untuk tab
    const [searchTerm, setSearchTerm] = useState('');

    const [showEditModal, setShowEditModal] = useState(false);
    const [editData, setEditData] = useState(null);
    const [showApproveModal, setShowApproveModal] = useState(false);
    const [panitiaToApprove, setPanitiaToApprove] = useState(null);
    const [selectedEventId, setSelectedEventId] = useState('');

    useEffect(() => {
        const unsubscribeAuth = onAuthStateChanged(auth, user => {
            if (!user) navigate('/login');
            // Idealnya, cek juga apakah user adalah master admin
        });

        const qUsers = query(collection(db, 'users'));
        const unsubscribeUsers = onSnapshot(qUsers, (snapshot) => {
            setUsers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
            setLoading(false);
        });

        const qEvents = query(collection(db, 'pemilihan_events'));
        const unsubscribeEvents = onSnapshot(qEvents, (snapshot) => {
            const eventList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setEvents(eventList);
            if (eventList.length > 0 && !selectedEventId) {
                setSelectedEventId(eventList[0].id);
            }
        });

        return () => {
            unsubscribeAuth();
            unsubscribeUsers();
            unsubscribeEvents();
        };
    }, [navigate]);

    const filteredUsers = useMemo(() => {
        return users.filter(user => {
            if (user.role === 'master') return false;
            
            const matchesSearch = user.namaTampilan.toLowerCase().includes(searchTerm.toLowerCase()) ||
                                  user.email.toLowerCase().includes(searchTerm.toLowerCase());

            if (!matchesSearch) return false;

            switch(activeTab) {
                case 'Admin Aktif': return user.role === 'admin';
                case 'Panitia Aktif': return user.role === 'panitia';
                case 'Menunggu Persetujuan': return user.role === 'pending' || user.role === 'pending_panitia';
                default: return true; // Tab 'Semua'
            }
        });
    }, [users, activeTab, searchTerm]);
    
    const stats = useMemo(() => ({
        total: users.filter(u => u.role !== 'master').length,
        admin: users.filter(u => u.role === 'admin').length,
        panitia: users.filter(u => u.role === 'panitia').length,
        pending: users.filter(u => u.role === 'pending' || u.role === 'pending_panitia').length,
    }), [users]);

    const handleUpdateRole = async (userId, userName, newRole) => {
        const userDocRef = doc(db, 'users', userId);
        const updateData = { role: newRole };
        if (newRole !== 'panitia') {
            updateData.eventId = null;
        }
        await updateDoc(userDocRef, updateData);
        await logActivity(`Mengubah peran untuk "${userName}" menjadi ${newRole}`);
    };

    const openApproveModal = (user) => {
        setPanitiaToApprove(user);
        setShowApproveModal(true);
    };

    const handleConfirmApprovePanitia = async () => {
        if (!selectedEventId || !panitiaToApprove) return alert("Silakan pilih event terlebih dahulu.");
        const { id, namaTampilan } = panitiaToApprove;
        const userDocRef = doc(db, 'users', id);
        await updateDoc(userDocRef, { 
            role: 'panitia',
            eventId: selectedEventId
        });
        await logActivity(`Menyetujui panitia "${namaTampilan}" untuk event ID ${selectedEventId}`);
        alert(`Panitia "${namaTampilan}" berhasil disetujui.`);
        setShowApproveModal(false);
        setPanitiaToApprove(null);
    };

    const handleDelete = async (userId, userName) => {
        if(window.confirm(`Anda yakin ingin menghapus data untuk ${userName}?`)) {
            const userDocRef = doc(db, 'users', userId);
            await deleteDoc(userDocRef);
            await logActivity(`Menghapus akun: "${userName}"`);
        }
    };

    const openEditModal = (user) => {
        setEditData(user);
        setShowEditModal(true);
    };

    const handleUpdate = async () => {
        if (!editData) return;
        const { id, ...dataToUpdate } = editData;
        const userDocRef = doc(db, 'users', id);
        await updateDoc(userDocRef, dataToUpdate);
        await logActivity(`Mengedit profil untuk: "${editData.namaTampilan}"`);
        setShowEditModal(false);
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

    const handleSendResetPassword = async (email) => {
        if(window.confirm(`Kirim email reset password ke ${email}?`)) {
            try {
                await sendPasswordResetEmail(auth, email);
                alert(`Email reset password berhasil dikirim ke ${email}.`);
                await logActivity(`Mengirim reset password ke: "${email}"`);
            } catch (error) {
                alert("Gagal mengirim email reset.");
            }
        }
    };

    const containerStyle = { maxWidth: '1200px', margin: '40px auto', padding: '20px' };
    const cardStyle = { backgroundColor: '#fff', padding: '24px', borderRadius: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' };
    const inputStyle = { width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #ccc', boxSizing: 'border-box' };
    const buttonStyle = { padding: '10px 20px', backgroundColor: '#00092f', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' };
    const statCardGridStyle = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '15px', marginBottom: '30px' };
    const modalOverlayStyle = { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0,0,0,0.7)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 2000 };
    const modalContentStyle = { backgroundColor: "white", padding: "30px", borderRadius: "10px", width: "90%", maxWidth: "500px", maxHeight: '90vh', overflowY: 'auto' };
    const tabContainerStyle = { display: 'flex', borderBottom: '1px solid #ddd', marginBottom: '20px' };
    const tabButtonStyle = { padding: '10px 15px', border: 'none', background: 'none', cursor: 'pointer', fontSize: '16px', fontWeight: 'bold', color: '#666' };
    const activeTabButtonStyle = { ...tabButtonStyle, color: '#00092f', borderBottom: '3px solid #00092f' };

    return (
        <div style={containerStyle}>
            <h1 style={{ color: '#00092f', textAlign: 'center' }}>Kelola Admin & Panitia</h1>
            
            <div style={statCardGridStyle}>
                <div style={{...cardStyle, padding: '15px'}}><h4>Total Akun</h4><p style={{fontSize: '22px', fontWeight: 'bold'}}>{stats.total}</p></div>
                <div style={{...cardStyle, padding: '15px'}}><h4>Admin BEM</h4><p style={{fontSize: '22px', fontWeight: 'bold'}}>{stats.admin}</p></div>
                <div style={{...cardStyle, padding: '15px'}}><h4>Panitia</h4><p style={{fontSize: '22px', fontWeight: 'bold'}}>{stats.panitia}</p></div>
                <div style={{...cardStyle, padding: '15px', backgroundColor: '#fff9c4'}}><h4>Menunggu</h4><p style={{fontSize: '22px', fontWeight: 'bold'}}>{stats.pending}</p></div>
            </div>

            <div style={{display: 'flex', gap: '15px', marginBottom: '20px'}}>
                <input style={{...inputStyle, flexGrow: 1}} placeholder="Cari nama atau email..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
            </div>

            <div style={tabContainerStyle}>
                <button onClick={() => setActiveTab('Semua')} style={activeTab === 'Semua' ? activeTabButtonStyle : tabButtonStyle}>Semua</button>
                <button onClick={() => setActiveTab('Admin Aktif')} style={activeTab === 'Admin Aktif' ? activeTabButtonStyle : tabButtonStyle}>Admin Aktif</button>
                <button onClick={() => setActiveTab('Panitia Aktif')} style={activeTab === 'Panitia Aktif' ? activeTabButtonStyle : tabButtonStyle}>Panitia Aktif</button>
                <button onClick={() => setActiveTab('Menunggu Persetujuan')} style={activeTab === 'Menunggu Persetujuan' ? activeTabButtonStyle : tabButtonStyle}>Menunggu Persetujuan ({stats.pending})</button>
            </div>

            {loading ? <p>Memuat...</p> : filteredUsers.map(user => (
                <div key={user.id} style={{...cardStyle, display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px'}}>
                    <div style={{display: 'flex', alignItems: 'center', gap: '15px'}}>
                        <img src={user.foto || `https://placehold.co/60x60/00092f/FFFFFF?text=${user.namaTampilan.charAt(0)}`} alt={user.namaTampilan} style={{width: '60px', height: '60px', borderRadius: '50%', objectFit: 'cover'}} />
                        <div>
                            <p style={{ margin: 0, fontWeight: 'bold' }}>{user.namaTampilan} <span style={{fontWeight: 'normal'}}>({user.kementerian})</span></p>
                            <small style={{ color: '#666' }}>{user.email} - Status: <strong>{user.role}</strong></small>
                            {user.eventId && <small style={{display: 'block', color: 'blue'}}>Event ID: {user.eventId}</small>}
                        </div>
                    </div>
                    <div style={{display: 'flex', gap: '10px'}}>
                        {user.role === 'pending' && <button onClick={() => handleUpdateRole(user.id, user.namaTampilan, 'admin')} style={{...buttonStyle, backgroundColor: '#4CAF50'}}>Setujui</button>}
                        {user.role === 'pending_panitia' && <button onClick={() => openApproveModal(user)} style={{...buttonStyle, backgroundColor: '#2196F3'}}>Setujui</button>}
                        {user.role === 'admin' && <button onClick={() => handleUpdateRole(user.id, user.namaTampilan, 'pending')} style={{...buttonStyle, backgroundColor: '#ff9800'}}>Jadikan Pending</button>}
                        {user.role === 'panitia' && <button onClick={() => handleUpdateRole(user.id, user.namaTampilan, 'pending_panitia')} style={{...buttonStyle, backgroundColor: '#ff9800'}}>Jadikan Pending</button>}
                        <button onClick={() => openEditModal(user)} style={{...buttonStyle, backgroundColor: '#1e88e5'}}>Edit</button>
                        <button onClick={() => handleDelete(user.id, user.namaTampilan)} style={{...buttonStyle, backgroundColor: '#f44336'}}>Hapus</button>
                    </div>
                </div>
            ))}

            {showApproveModal && (
                <div style={modalOverlayStyle}>
                    <div style={modalContentStyle}>
                        <h2 style={{color: '#00092f'}}>Setujui Panitia</h2>
                        <p>Pilih event yang akan dikelola oleh <strong>{panitiaToApprove?.namaTampilan}</strong>.</p>
                        <select style={inputStyle} value={selectedEventId} onChange={(e) => setSelectedEventId(e.target.value)}>
                            {events.map(event => <option key={event.id} value={event.id}>{event.namaEvent}</option>)}
                        </select>
                        <div style={{display: 'flex', gap: '10px', marginTop: '20px'}}>
                            <button onClick={handleConfirmApprovePanitia} style={buttonStyle}>Konfirmasi & Setujui</button>
                            <button onClick={() => setShowApproveModal(false)} style={{...buttonStyle, backgroundColor: '#6c757d'}}>Batal</button>
                        </div>
                    </div>
                </div>
            )}

            {showEditModal && editData && (
                <div style={modalOverlayStyle}>
                    <div style={modalContentStyle}>
                        <h2 style={{color: '#00092f'}}>Edit Profil Admin</h2>
                        <div style={{ display: "grid", gap: "15px" }}>
                            <div><label>Nama Tampilan:</label><input style={inputStyle} value={editData.namaTampilan} onChange={(e) => setEditData(prev => ({ ...prev, namaTampilan: e.target.value }))} /></div>
                            <div><label>Kementerian/Ormawa:</label><input style={inputStyle} value={editData.kementerian} onChange={(e) => setEditData(prev => ({ ...prev, kementerian: e.target.value }))} /></div>
                            <div>
                                <label>Foto Profil:</label>
                                <input type="file" accept="image/*" onChange={handleFotoChange} style={{display: 'block', margin: '5px 0'}} />
                                {editData.foto && <img src={editData.foto} alt="Preview" style={{ width: "100px", height: "100px", borderRadius: "50%", objectFit: 'cover' }} />}
                            </div>
                            <hr />
                            <div>
                                <label>Tindakan Akun:</label>
                                <button onClick={() => handleSendResetPassword(editData.email)} style={{...buttonStyle, backgroundColor: '#ff9800', width: '100%', marginTop: '5px'}}>Kirim Link Reset Password</button>
                            </div>
                            <div style={{ display: "flex", gap: "10px", marginTop: "20px" }}>
                                <button onClick={handleUpdate} style={buttonStyle}>Simpan Perubahan</button>
                                <button onClick={() => setShowEditModal(false)} style={{ ...buttonStyle, backgroundColor: "#6c757d" }}>Batal</button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
             <button onClick={() => navigate("/admin")} style={{ ...buttonStyle, marginTop: "30px", backgroundColor: "#6c757d" }}>Kembali ke Dashboard</button>
        </div>
    );
};

export default KelolaAdmin;
