// src/pages/Admin.js
import React, { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { signOut, onAuthStateChanged } from "firebase/auth";
import { auth, db } from "../firebase/firebaseConfig";
import { collection, getDocs, doc, onSnapshot, query, orderBy, limit, where } from "firebase/firestore";

const Admin = () => {
  const navigate = useNavigate();
  const [profil, setProfil] = useState(null);
  const [stats, setStats] = useState({ anggota: 0, dokumen: 0, layanan: 0, berita: 0 });
  const [histori, setHistori] = useState([]);
  const [pendingItems, setPendingItems] = useState({ users: 0, requests: 0 });
  const [isMobile, setIsMobile] = useState(window.innerWidth < 900);
  const [latestNews, setLatestNews] = useState([]);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 900);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    let unsubscribers = [];
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (user) {
        const userDocRef = doc(db, 'users', user.uid);
        const unsubProfile = onSnapshot(userDocRef, (docSnap) => {
          if (docSnap.exists()) {
            const userData = docSnap.data();
            setProfil(userData);
            if (userData.role === 'master') {
              fetchPendingItems();
            }
          }
        });
        unsubscribers.push(unsubProfile);

        const fetchStats = async () => {
          try {
            const [strukturSnap, dokumenSnap, layananSnap, beritaSnap] = await Promise.all([
              getDocs(collection(db, 'struktur')), getDocs(collection(db, 'dokumen')),
              getDocs(collection(db, 'layanan')), getDocs(collection(db, 'berita'))
            ]);
            const totalAnggota = strukturSnap.docs.reduce((acc, doc) => acc + (doc.data().anggota?.length || 0), 0);
            setStats({
              anggota: totalAnggota, dokumen: dokumenSnap.size,
              layanan: layananSnap.size, berita: beritaSnap.size,
            });
          } catch (error) {
            console.error("Gagal memuat statistik:", error);
          }
        };
        fetchStats();

        const historiQuery = query(collection(db, 'histori'), orderBy('timestamp', 'desc'), limit(5));
        const unsubscribeHistori = onSnapshot(historiQuery, (snapshot) => {
          setHistori(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        });
        unsubscribers.push(unsubscribeHistori);

        const newsQuery = query(collection(db, 'berita'), orderBy('dibuatPada', 'desc'), limit(3));
        const unsubscribeNews = onSnapshot(newsQuery, (snapshot) => {
            setLatestNews(snapshot.docs.map(doc => ({id: doc.id, ...doc.data()})));
        });
        unsubscribers.push(unsubscribeNews);
        
      } else {
        navigate("/login");
      }
    });

    const fetchPendingItems = () => {
        const pendingUsersQuery = query(collection(db, "users"), where("role", "in", ["pending", "pending_panitia"]));
        const requestsQuery = query(collection(db, "pemilihan_requests"));

        const unsubUsers = onSnapshot(pendingUsersQuery, (snapshot) => setPendingItems(prev => ({ ...prev, users: snapshot.size })));
        const unsubRequests = onSnapshot(requestsQuery, (snapshot) => setPendingItems(prev => ({ ...prev, requests: snapshot.size })));
        unsubscribers.push(unsubUsers, unsubRequests);
    };

    return () => {
        unsubscribeAuth();
        unsubscribers.forEach(unsub => unsub());
    };
  }, [navigate]);

  const handleLogout = () => {
    signOut(auth).then(() => navigate("/login"));
  };

  const formatTimestamp = (timestamp) => {
    if (!timestamp) return '';
    return new Date(timestamp.seconds * 1000).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  const managementButtonStyle = { display: "flex", flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '10px', width: "100%", padding: "20px", backgroundColor: "#00092f", color: "white", border: "none", borderRadius: "8px", textAlign: "center", textDecoration: "none", cursor: "pointer", fontSize: '16px', transition: 'background-color 0.3s' };
  const gridContainerStyle = { display: "grid", gridTemplateColumns: "1fr", gap: "24px" };
  if (!isMobile) {
    gridContainerStyle.gridTemplateColumns = "2fr 1fr";
  }
  const cardStyle = { backgroundColor: "#ffffff", padding: "24px", borderRadius: "12px", boxShadow: "0 4px 12px rgba(0,0,0,0.08)" };
  const cardTitleStyle = { fontSize: "20px", fontWeight: "bold", color: "#00092f", marginBottom: "16px", borderBottom: "2px solid #f0f0f0", paddingBottom: "8px" };
  const smallButtonStyle = { padding: '8px 12px', fontSize: '14px', backgroundColor: '#00092f', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px' };
  const statCardGridStyle = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '15px' };

  return (
    <div style={{ backgroundColor: "#f4f7f6", minHeight: "calc(100vh - 60px)", padding: isMobile ? "20px" : "40px" }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        <header style={{ display: "flex", flexDirection: isMobile ? "column" : "row", justifyContent: "space-between", alignItems: "center", marginBottom: "40px", gap: isMobile ? '20px' : '0' }}>
          <h1 style={{ color: "#00092f", fontSize: isMobile ? "28px" : "32px", fontWeight: "bold", margin: 0, textAlign: 'center' }}>Dashboard Admin</h1>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button onClick={() => navigate('/admin/profil')} style={{ padding: "10px 20px", backgroundColor: "#1e88e5", color: "#fff", border: "none", borderRadius: "8px", cursor: "pointer", fontWeight: "bold" }}>Profil</button>
            <button onClick={handleLogout} style={{ padding: "10px 20px", backgroundColor: "#d32f2f", color: "#fff", border: "none", borderRadius: "8px", cursor: "pointer", fontWeight: "bold" }}>Logout</button>
          </div>
        </header>
        
        <div style={gridContainerStyle}>
            {/* Kolom Kiri */}
            <div style={{display: 'flex', flexDirection: 'column', gap: '24px'}}>
                <div style={{...cardStyle, backgroundColor: '#e3f2fd' }}>
                    <h2 style={cardTitleStyle}>Selamat Datang, {profil ? `${profil.namaTampilan} (${profil.role})` : 'Admin'}!</h2>
                    <p>Gunakan panel ini untuk mengelola konten website BEM Poltek Nuklir.</p>
                </div>

                <div style={cardStyle}>
                    <h2 style={cardTitleStyle}>Manajemen Konten</h2>
                    <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '15px'}}>
                        <button style={managementButtonStyle} onClick={() => navigate('/admin/struktur')}>Kelola Struktur</button>
                        <button style={managementButtonStyle} onClick={() => navigate("/admin/dokumen")}>Kelola Dokumen</button>
                        <button style={managementButtonStyle} onClick={() => navigate("/admin/layanan")}>Kelola Layanan</button>
                        <button style={managementButtonStyle} onClick={() => navigate("/admin/kelola-berita")}>Kelola Berita</button>
                        <button style={{...managementButtonStyle, backgroundColor: '#673ab7'}} onClick={() => navigate('/admin/kelola-tentang')}>Kelola Halaman Tentang</button>
                        
                        {profil && profil.role === 'master' && (
                            <button 
                            style={{...managementButtonStyle, backgroundColor: '#ffd700', color: '#00092f'}} 
                            onClick={() => navigate("/admin-master/voting")}>
                            Manajemen E-Voting
                            </button>
                        )}
                    </div>
                </div>

                {profil && profil.role === 'master' && (
                    <div style={{...cardStyle, backgroundColor: '#fff9c4' }}>
                        <h2 style={cardTitleStyle}>Perlu Tindakan Cepat</h2>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '10px' }}>
                            <span>{pendingItems.users} Pendaftar Baru menunggu persetujuan.</span>
                            <button onClick={() => navigate('/admin/kelola-admin')} style={smallButtonStyle}>Kelola</button>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                            <span>{pendingItems.requests} Permintaan E-Voting masuk.</span>
                            <button onClick={() => navigate('/admin-master/voting')} style={smallButtonStyle}>Tinjau</button>
                        </div>
                    </div>
                )}
            </div>

            {/* Kolom Kanan */}
            <div style={{display: 'flex', flexDirection: 'column', gap: '24px'}}>
                <div style={cardStyle}>
                    <h2 style={cardTitleStyle}>Statistik Konten</h2>
                    <div style={statCardGridStyle}>
                        <div style={{textAlign: 'center'}}><h4>Anggota</h4><p style={{fontSize: '22px', fontWeight: 'bold'}}>{stats.anggota}</p></div>
                        <div style={{textAlign: 'center'}}><h4>Dokumen</h4><p style={{fontSize: '22px', fontWeight: 'bold'}}>{stats.dokumen}</p></div>
                        <div style={{textAlign: 'center'}}><h4>Layanan</h4><p style={{fontSize: '22px', fontWeight: 'bold'}}>{stats.layanan}</p></div>
                        <div style={{textAlign: 'center'}}><h4>Berita</h4><p style={{fontSize: '22px', fontWeight: 'bold'}}>{stats.berita}</p></div>
                    </div>
                </div>

                <div style={cardStyle}>
                    <h2 style={cardTitleStyle}>Berita Terkini</h2>
                    {latestNews.length > 0 ? (
                        latestNews.map(item => (
                        <div key={item.id} style={{ borderBottom: '1px solid #f0f0f0', padding: '8px 0' }}>
                            <p style={{ margin: 0, fontSize: '14px', fontWeight: 'bold' }}>{item.judul}</p>
                            <small style={{ color: '#666' }}>{formatTimestamp(item.dibuatPada)}</small>
                        </div>
                        ))
                    ) : <p>Belum ada berita.</p>}
                </div>

                <div style={cardStyle}>
                    <h2 style={cardTitleStyle}>Aktivitas Terbaru</h2>
                    {histori.length > 0 ? (
                        histori.map(item => (
                        <div key={item.id} style={{ borderBottom: '1px solid #f0f0f0', padding: '8px 0' }}>
                            <p style={{ margin: 0, fontSize: '14px' }}><strong>{item.action}</strong></p>
                            <small style={{ color: '#666' }}>Oleh: {item.oleh} - {formatTimestamp(item.timestamp)}</small>
                        </div>
                        ))
                    ) : <p>Belum ada aktivitas.</p>}
                </div>
            </div>
        </div>
      </div>
    </div>
  );
};

export default Admin;
