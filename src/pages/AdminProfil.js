// src/pages/AdminProfil.js
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { db, auth } from '../firebase/firebaseConfig';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { onAuthStateChanged, updatePassword, EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth';
import { logActivity } from '../utils/logActivity';

const AdminProfil = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  
  const [profilData, setProfilData] = useState({
      namaTampilan: '',
      kementerian: '',
      foto: '',
      instagram: '',
      linkedin: ''
  });

  const [passwordData, setPasswordData] = useState({
      oldPassword: '',
      newPassword: '',
      confirmNewPassword: ''
  });

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        const fetchProfil = async () => {
          const docRef = doc(db, 'users', currentUser.uid);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            setProfilData(docSnap.data());
          }
          setLoading(false);
        };
        fetchProfil();
      } else {
        navigate('/login');
      }
    });
    return () => unsubscribe();
  }, [navigate]);

  const handleProfilChange = (field, value) => {
    setProfilData(prev => ({ ...prev, [field]: value }));
  };
  
  const handlePasswordChange = (field, value) => {
    setPasswordData(prev => ({ ...prev, [field]: value }));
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
        setProfilData(prev => ({ ...prev, foto: compressedBase64 }));
      };
    };
  };

  const handleHapusFoto = () => {
    setProfilData(prev => ({ ...prev, foto: '' }));
  };

  const handleSimpanProfil = async (e) => {
    e.preventDefault();
    if (!user) return;
    setMessage('Menyimpan profil...');
    const docRef = doc(db, 'users', user.uid);
    try {
      await setDoc(docRef, { ...profilData, email: user.email }, { merge: true });
      await logActivity('Memperbarui profil pribadi');
      setMessage('Profil berhasil diperbarui!');
    } catch (error) {
      setMessage('Gagal memperbarui profil.');
    }
  };

  const handleSimpanPassword = async (e) => {
    e.preventDefault();
    if (passwordData.newPassword !== passwordData.confirmNewPassword) {
        return setMessage('Password baru tidak cocok.');
    }
    if (passwordData.newPassword.length < 6) {
        return setMessage('Password baru minimal 6 karakter.');
    }

    setMessage('Mengubah password...');
    try {
        const credential = EmailAuthProvider.credential(user.email, passwordData.oldPassword);
        await reauthenticateWithCredential(user, credential);
        await updatePassword(user, passwordData.newPassword);
        await logActivity('Mengubah password pribadi');
        setMessage('Password berhasil diubah!');
        setPasswordData({ oldPassword: '', newPassword: '', confirmNewPassword: '' });
    } catch (error) {
        setMessage('Gagal mengubah password. Pastikan password lama Anda benar.');
    }
  };

  if (loading) {
    return <p style={{textAlign: 'center', marginTop: '40px'}}>Memuat profil...</p>;
  }

  const containerStyle = { maxWidth: '1000px', margin: '40px auto', padding: '20px' };
  const gridStyle = { display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 2fr', gap: '30px' };
  const cardStyle = { backgroundColor: '#fff', padding: '24px', borderRadius: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' };
  const inputStyle = { width: '100%', padding: '10px', marginBottom: '15px', borderRadius: '6px', border: '1px solid #ccc', boxSizing: 'border-box' };
  const buttonStyle = { padding: '10px 20px', backgroundColor: '#00092f', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', transition: 'background-color 0.2s' };

  return (
    <div style={containerStyle}>
      <h1 style={{ color: '#00092f', textAlign: 'center', marginBottom: '40px' }}>Edit Profil</h1>
      {message && <p style={{ textAlign: 'center', fontWeight: 'bold', color: message.startsWith('Gagal') ? 'red' : 'green' }}>{message}</p>}
      
      <div style={gridStyle}>
        {/* Kolom Kiri */}
        <div style={{...cardStyle, textAlign: 'center'}}>
            <img src={profilData.foto || 'https://placehold.co/150x150/00092f/FFFFFF?text=Foto'} alt="Profil" style={{width: '150px', height: '150px', borderRadius: '50%', objectFit: 'cover', border: '4px solid #00092f'}} />
            <h2 style={{marginTop: '15px', color: '#00092f'}}>{profilData.namaTampilan || 'Nama Tampilan'}</h2>
            <p style={{color: '#666', marginTop: '-10px'}}>{profilData.kementerian || 'Kementerian/Divisi'}</p>
            <input type="file" id="foto-upload" accept="image/*" onChange={handleFotoChange} style={{display: 'none'}}/>
            <label htmlFor="foto-upload" style={{...buttonStyle, backgroundColor: '#1e88e5', display: 'block', marginBottom: '10px'}}>Ganti Foto</label>
            <button type="button" onClick={handleHapusFoto} style={{...buttonStyle, backgroundColor: '#f44336', fontSize: '12px', padding: '5px 10px'}}>Hapus Foto</button>
        </div>

        {/* Kolom Kanan */}
        <div style={{display: 'flex', flexDirection: 'column', gap: '30px'}}>
            <div style={cardStyle}>
                <h3 style={{color: '#00092f'}}>Informasi Dasar</h3>
                <form onSubmit={handleSimpanProfil}>
                    <div><label>Email (tidak bisa diubah):</label><input style={inputStyle} type="email" value={user?.email || ''} disabled /></div>
                    <div><label>Nama Tampilan:</label><input style={inputStyle} type="text" value={profilData.namaTampilan} onChange={(e) => handleProfilChange('namaTampilan', e.target.value)} /></div>
                    <div><label>Kementerian/Divisi:</label><input style={inputStyle} type="text" value={profilData.kementerian} onChange={(e) => handleProfilChange('kementerian', e.target.value)} /></div>
                    <div><label>Instagram (opsional):</label><input style={inputStyle} type="text" value={profilData.instagram || ''} onChange={(e) => handleProfilChange('instagram', e.target.value)} placeholder="Username tanpa @" /></div>
                    <div><label>LinkedIn (opsional):</label><input style={inputStyle} type="text" value={profilData.linkedin || ''} onChange={(e) => handleProfilChange('linkedin', e.target.value)} placeholder="Username LinkedIn" /></div>
                    <button type="submit" style={buttonStyle}>Simpan Profil</button>
                </form>
            </div>
            <div style={cardStyle}>
                <h3 style={{color: '#00092f'}}>Keamanan Akun</h3>
                <form onSubmit={handleSimpanPassword}>
                    <div><label>Password Lama:</label><input style={inputStyle} type="password" value={passwordData.oldPassword} onChange={(e) => handlePasswordChange('oldPassword', e.target.value)} required /></div>
                    <div><label>Password Baru:</label><input style={inputStyle} type="password" value={passwordData.newPassword} onChange={(e) => handlePasswordChange('newPassword', e.target.value)} required /></div>
                    <div><label>Konfirmasi Password Baru:</label><input style={inputStyle} type="password" value={passwordData.confirmNewPassword} onChange={(e) => handlePasswordChange('confirmNewPassword', e.target.value)} required /></div>
                    <button type="submit" style={{...buttonStyle, backgroundColor: '#ffd700', color: '#00092f'}}>Ganti Password</button>
                </form>
            </div>
        </div>
      </div>
      <button onClick={() => navigate("/admin")} style={{ ...buttonStyle, marginTop: "30px", backgroundColor: "#6c757d" }}>Kembali ke Dashboard</button>
    </div>
  );
};

export default AdminProfil;
