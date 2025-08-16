// src/pages/DashboardPemilih.js
import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { db, auth } from '../firebase/firebaseConfig';
import { collection, onSnapshot, query, doc, getDoc } from 'firebase/firestore';
import { onAuthStateChanged, signOut } from 'firebase/auth';

const CountdownTimer = ({ targetDate, onEnd }) => {
    const [countdown, setCountdown] = useState('');

    useEffect(() => {
        if (!targetDate) return;
        const interval = setInterval(() => {
            const now = new Date();
            const distance = new Date(targetDate) - now;

            if (distance < 0) {
                setCountdown("Waktu telah berakhir.");
                clearInterval(interval);
                if (onEnd) onEnd();
                return;
            }
            const days = Math.floor(distance / (1000 * 60 * 60 * 24));
            const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
            const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
            const seconds = Math.floor((distance % (1000 * 60)) / 1000);
            setCountdown(`${days}h ${hours}j ${minutes}m ${seconds}d`);
        }, 1000);

        return () => clearInterval(interval);
    }, [targetDate, onEnd]);

    return <strong>{countdown}</strong>;
};

const ElectionProgressBar = ({ startDate, endDate }) => {
    const [progress, setProgress] = useState(0);

    useEffect(() => {
        if (!startDate || !endDate) return;

        const start = new Date(startDate);
        const end = new Date(endDate);
        const now = new Date();
        
        const totalDuration = end - start;
        const elapsedDuration = now - start;

        if (now >= end) {
            setProgress(100);
        } else if (now > start) {
            const progressPercentage = Math.min(100, (elapsedDuration / totalDuration) * 100);
            setProgress(progressPercentage);
        }

    }, [startDate, endDate]);

    return (
        <div style={{width: '100%', backgroundColor: '#e0e0e0', borderRadius: '5px', height: '10px', marginTop: '10px'}}>
            <div style={{width: `${progress}%`, backgroundColor: '#ffd700', height: '100%', borderRadius: '5px', transition: 'width 0.5s ease'}} />
        </div>
    );
};

const DashboardPemilih = () => {
    const navigate = useNavigate();
    const [user, setUser] = useState(null);
    const [voterProfile, setVoterProfile] = useState(null);
    const [elections, setElections] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('aktif');
    const [showCandidatesModal, setShowCandidatesModal] = useState(false);
    const [selectedEventForModal, setSelectedEventForModal] = useState(null);
    const [isMobile, setIsMobile] = useState(window.innerWidth < 900);

    useEffect(() => {
        const handleResize = () => setIsMobile(window.innerWidth < 900);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    useEffect(() => {
        const unsubscribeAuth = onAuthStateChanged(auth, async (currentUser) => {
            if (currentUser) {
                setUser(currentUser);
                const voterDocRef = doc(db, "voters", currentUser.uid);
                const docSnap = await getDoc(voterDocRef);
                if (docSnap.exists()) {
                    setVoterProfile(docSnap.data());
                }
                
                const q = query(collection(db, 'pemilihan_events'));
                const unsubscribeFirestore = onSnapshot(q, (snapshot) => {
                    const eventList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                    const eligibleElections = eventList.filter(event => 
                        event.pemilih && event.pemilih.some(p => 
                            p.email === currentUser.email && p.statusVerifikasi === 'terverifikasi'
                        )
                    );
                    setElections(eligibleElections);
                    setLoading(false);
                });
                return () => unsubscribeFirestore();
            } else {
                navigate('/login-pemilih');
            }
        });
        return () => unsubscribeAuth();
    }, [navigate]);

    const { activeElections, pastElections } = useMemo(() => {
        const active = elections.filter(e => e.status === 'setup' || e.status === 'berlangsung');
        const past = elections.filter(e => e.status === 'selesai');
        return { activeElections: active, pastElections: past };
    }, [elections]);

    const handleLogout = () => {
        signOut(auth).then(() => navigate('/login-pemilih'));
    };

    const openCandidatesModal = (event) => {
        setSelectedEventForModal(event);
        setShowCandidatesModal(true);
    };
    
    const containerStyle = { maxWidth: '1200px', margin: '40px auto', padding: '20px' };
    const gridStyle = { display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '2fr 1fr', gap: '30px' };
    const cardStyle = { border: '1px solid #ddd', borderRadius: '12px', backgroundColor: '#fff', boxShadow: '0 4px 8px rgba(0,0,0,0.05)', overflow: 'hidden' };
    const cardHeaderStyle = { padding: '15px 20px', borderBottom: '1px solid #eee', display: 'flex', justifyContent: 'space-between', alignItems: 'center' };
    const cardBodyStyle = { padding: '20px' };
    const cardFooterStyle = { padding: '15px 20px', backgroundColor: '#f9f9f9', borderTop: '1px solid #eee', display: 'flex', justifyContent: 'space-between', alignItems: 'center' };
    const statusBadgeStyle = { padding: '5px 10px', borderRadius: '12px', color: 'white', fontWeight: 'bold', fontSize: '12px' };
    const tabContainerStyle = { display: 'flex', borderBottom: '1px solid #ddd', marginBottom: '20px' };
    const tabButtonStyle = { padding: '10px 15px', border: 'none', background: 'none', cursor: 'pointer', fontSize: '16px', fontWeight: 'bold', color: '#666' };
    const activeTabButtonStyle = { ...tabButtonStyle, color: '#00092f', borderBottom: '3px solid #00092f' };
    const modalOverlayStyle = { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0,0,0,0.7)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 2000 };
    const modalContentStyle = { backgroundColor: "white", padding: "30px", borderRadius: "10px", width: "90%", maxWidth: "500px", maxHeight: '90vh', overflowY: 'auto' };
    const buttonStyle = { padding: '10px 20px', backgroundColor: '#00092f', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' };

    const getStatusComponent = (status) => {
        switch(status) {
            case 'berlangsung': return <span style={{...statusBadgeStyle, backgroundColor: 'green'}}>Berlangsung</span>;
            case 'selesai': return <span style={{...statusBadgeStyle, backgroundColor: 'red'}}>Selesai</span>;
            default: return <span style={{...statusBadgeStyle, backgroundColor: 'orange'}}>Akan Datang</span>;
        }
    };

    const renderActionButton = (event, hasVoted) => {
        if (hasVoted) {
            return <p style={{color: 'green', fontWeight: 'bold', margin: 0}}>Anda sudah memberikan suara.</p>;
        }
        if (event.status === 'berlangsung') {
            return <Link to={`/voting/${event.id}`} style={{textDecoration: 'none', padding: '10px 20px', backgroundColor: 'green', color: 'white', borderRadius: '6px'}}>Mulai Memilih</Link>;
        }
        if (event.status === 'selesai' && event.publishResults) {
            return <Link to={`/hasil/${event.id}`} style={{textDecoration: 'none', padding: '10px 20px', backgroundColor: '#1e88e5', color: 'white', borderRadius: '6px'}}>Lihat Hasil</Link>;
        }
        return <p style={{color: '#666', margin: 0}}>{event.status === 'setup' ? 'Pemilihan akan segera dimulai.' : 'Pemilihan telah selesai.'}</p>;
    };

    const electionsToDisplay = activeTab === 'aktif' ? activeElections : pastElections;

    return (
        <div style={containerStyle}>
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '10px'}}>
                <h1 style={{ color: '#00092f', margin: 0 }}>Dashboard Pemilih</h1>
                {/* Tombol Logout sekarang ada di Navbar */}
            </div>
            <p>Selamat datang, <strong>{voterProfile?.namaLengkap || user?.email}</strong>.</p>

            <div style={gridStyle}>
                {/* Kolom Kiri */}
                <div>
                    <div style={tabContainerStyle}>
                        <button onClick={() => setActiveTab('aktif')} style={activeTab === 'aktif' ? activeTabButtonStyle : tabButtonStyle}>Pemilihan Aktif ({activeElections.length})</button>
                        <button onClick={() => setActiveTab('riwayat')} style={activeTab === 'riwayat' ? activeTabButtonStyle : tabButtonStyle}>Riwayat Pemilihan ({pastElections.length})</button>
                    </div>

                    {loading ? <p>Mencari pemilihan...</p> : electionsToDisplay.map(event => {
                        const voterInfo = event.pemilih.find(p => p.email === user.email);
                        const hasVoted = voterInfo && voterInfo.sudahMemilih;

                        return (
                            <div key={event.id} style={{...cardStyle, marginBottom: '20px'}}>
                                <div style={cardHeaderStyle}>
                                    <h2 style={{margin: 0, fontSize: '20px'}}>{event.namaEvent}</h2>
                                    {getStatusComponent(event.status)}
                                </div>
                                <div style={cardBodyStyle}>
                                    {event.pengumuman && (
                                        <div style={{ backgroundColor: '#e3f2fd', border: '1px solid #90caf9', borderRadius: '6px', padding: '15px', marginBottom: '20px' }}>
                                            <strong>📢 Pengumuman Panitia:</strong>
                                            <p style={{margin: '5px 0 0'}}>{event.pengumuman.teks}</p>
                                        </div>
                                    )}
                                    <p>{event.deskripsi}</p>
                                    <div style={{display: 'flex', justifyContent: 'space-around', padding: '10px', backgroundColor: '#f9f9f9', borderRadius: '8px'}}>
                                        <div><strong>Kandidat:</strong> {event.kandidat?.length || 0}</div>
                                        <div><strong>Pemilih:</strong> {event.pemilih?.length || 0}</div>
                                    </div>
                                    {event.status === 'berlangsung' && <ElectionProgressBar startDate={event.jadwalMulai} endDate={event.jadwalSelesai} />}
                                </div>
                                <div style={cardFooterStyle}>
                                    {event.status === 'berlangsung' && !hasVoted ? <CountdownTimer targetDate={event.jadwalSelesai} /> : <div />}
                                    <div style={{display: 'flex', gap: '10px'}}>
                                        <button onClick={() => openCandidatesModal(event)} style={{padding: '10px 15px', border: '1px solid #ddd', background: 'white', borderRadius: '6px'}}>Lihat Kandidat</button>
                                        {renderActionButton(event, hasVoted)}
                                    </div>
                                </div>
                            </div>
                        )
                    })}
                    {electionsToDisplay.length === 0 && !loading && <p>Tidak ada data untuk ditampilkan di tab ini.</p>}
                </div>

                {/* Kolom Kanan */}
                <div style={{display: 'flex', flexDirection: 'column', gap: '30px'}}>
                    <div style={cardStyle}>
                        <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', borderBottom: '1px solid #eee', paddingBottom: '15px', marginBottom: '15px'}}>
                            <div style={{width: '80px', height: '80px', borderRadius: '50%', backgroundColor: '#00092f', display: 'flex', justifyContent: 'center', alignItems: 'center', color: 'white', fontSize: '32px', fontWeight: 'bold'}}>
                                {voterProfile?.namaLengkap ? voterProfile.namaLengkap.charAt(0) : '?'}
                            </div>
                            <div style={{textAlign: 'center'}}>
                                <h3 style={{color: '#00092f', margin: 0}}>{voterProfile?.namaLengkap}</h3>
                                <p style={{margin: 0, color: '#666'}}>{voterProfile?.nim}</p>
                            </div>
                        </div>
                        <p style={{textAlign: 'center', margin: 10}}><strong>Prodi:</strong> {voterProfile?.prodi}</p>
                    </div>
                    <div style={cardStyle}>
                        <h3 style={{textAlign: 'center',color: '#00092f'}}>Aktivitas Terakhir</h3>
                        {pastElections.length > 0 ? (
                            pastElections.slice(0, 5).map(event => (
                                <div key={event.id} style={{display: 'flex', alignItems: 'center', gap: '10px', fontSize: '14px', borderBottom: '1px solid #eee', paddingBottom: '8px', marginBottom: '8px'}}>
                                    <span>✔️</span>
                                    <p style={{marginLeft: 10}}>Anda telah memilih di <strong>{event.namaEvent}</strong>.</p>
                                </div>
                            ))
                        ) : (
                            <p style={{marginLeft: 10}}>Belum ada riwayat pemilihan.</p>
                        )}
                    </div>
                </div>
            </div>

            {showCandidatesModal && selectedEventForModal && (
                <div style={modalOverlayStyle}>
                    <div style={modalContentStyle}>
                        <h2 style={{color: '#00092f'}}>Kandidat {selectedEventForModal.namaEvent}</h2>
                        {selectedEventForModal.kandidat?.map(k => (
                            <div key={k.id} style={{display: 'flex', alignItems: 'center', gap: '15px', borderBottom: '1px solid #eee', padding: '10px 0'}}>
                                <img src={k.fotoUrl} alt={k.nama} style={{width: '60px', height: '60px', borderRadius: '50%', objectFit: 'cover'}}/>
                                <div>
                                    <h4 style={{margin: 0}}>{k.nama}</h4>
                                    <p style={{margin: 0, fontSize: '14px', color: '#666'}}>{k.visiMisi.substring(0, 100)}...</p>
                                </div>
                            </div>
                        ))}
                        <button onClick={() => setShowCandidatesModal(false)} style={{...buttonStyle, backgroundColor: '#6c757d', marginTop: '20px'}}>Tutup</button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default DashboardPemilih;