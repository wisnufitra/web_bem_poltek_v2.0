// src/pages/AdminMasterVoting.js
import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { db, auth } from '../firebase/firebaseConfig';
import { collection, onSnapshot, query, orderBy, doc, addDoc, serverTimestamp, deleteDoc, where, updateDoc } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { logActivity } from '../utils/logActivity';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import logoPoltek from '../assets/logo-poltek.png';

const AdminMasterVoting = () => {
    const navigate = useNavigate();
    const [requests, setRequests] = useState([]);
    const [events, setEvents] = useState([]);
    const [pendingPanitia, setPendingPanitia] = useState([]);
    const [loading, setLoading] = useState(true);
    
    const [showApproveModal, setShowApproveModal] = useState(false);
    const [requestToApprove, setRequestToApprove] = useState(null);
    const [selectedPanitiaId, setSelectedPanitiaId] = useState('');
    const [isMobile, setIsMobile] = useState(window.innerWidth < 900);

    useEffect(() => {
        const handleResize = () => setIsMobile(window.innerWidth < 900);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    useEffect(() => {
        const unsubscribeAuth = onAuthStateChanged(auth, user => {
            if (!user) navigate('/login');
        });

        const qRequests = query(collection(db, 'pemilihan_requests'), orderBy('diajukanPada', 'desc'));
        const unsubRequests = onSnapshot(qRequests, (snapshot) => {
            setRequests(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
            setLoading(false);
        });

        const qEvents = query(collection(db, 'pemilihan_events'), orderBy('dibuatPada', 'desc'));
        const unsubEvents = onSnapshot(qEvents, (snapshot) => {
            setEvents(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        });

        const qPanitia = query(collection(db, 'users'), where('role', '==', 'pending_panitia'));
        const unsubPanitia = onSnapshot(qPanitia, (snapshot) => {
            const panitiaList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setPendingPanitia(panitiaList);
            if (panitiaList.length > 0 && !selectedPanitiaId) {
                setSelectedPanitiaId(panitiaList[0].id);
            }
        });

        return () => {
            unsubscribeAuth();
            unsubRequests();
            unsubEvents();
            unsubPanitia();
        };
    }, [navigate]);

    const globalStats = useMemo(() => {
        const totalEvents = events.length;
        const totalPemilih = events.reduce((acc, event) => acc + (event.pemilih?.length || 0), 0);
        const totalSuara = events.reduce((acc, event) => acc + (event.kandidat?.reduce((subAcc, kand) => subAcc + (kand.suara || 0), 0) || 0), 0);
        return { totalEvents, totalPemilih, totalSuara };
    }, [events]);

    const openApproveModal = (request) => {
        setRequestToApprove(request);
        setShowApproveModal(true);
    };

    const handleConfirmApprove = async () => {
        if (!requestToApprove || !selectedPanitiaId) {
            return alert("Silakan pilih panitia yang akan ditugaskan.");
        }
        
        try {
            const newEventRef = await addDoc(collection(db, 'pemilihan_events'), {
                namaEvent: requestToApprove.namaEvent,
                deskripsi: requestToApprove.deskripsi || "",
                ormawa: requestToApprove.ormawa,
                status: 'setup',
                dibuatPada: serverTimestamp(),
                kandidat: [], pemilih: [], publishResults: false, allowAbstain: true,
            });

            const panitiaDocRef = doc(db, 'users', selectedPanitiaId);
            await updateDoc(panitiaDocRef, {
                role: 'panitia',
                eventId: newEventRef.id
            });

            await deleteDoc(doc(db, 'pemilihan_requests', requestToApprove.id));
            await logActivity(`Menyetujui & menugaskan panitia ke event "${requestToApprove.namaEvent}"`);
            alert(`Event "${requestToApprove.namaEvent}" berhasil dibuat dan panitia telah ditugaskan.`);
            setShowApproveModal(false);
        } catch (error) {
            console.error("Gagal menyetujui:", error);
            alert("Terjadi kesalahan.");
        }
    };
    
    const handleRejectRequest = async (id, ormawaName) => {
        if (window.confirm(`Tolak permintaan pemilihan dari "${ormawaName}"?`)) {
            await deleteDoc(doc(db, 'pemilihan_requests', id));
            await logActivity(`Menolak permintaan pemilihan dari "${ormawaName}"`);
        }
    };

    const handleHapusEvent = async (eventId, eventName) => {
        const confirmation = prompt(`PERINGATAN: Hapus event "${eventName}"? Ketik "HAPUS" untuk konfirmasi.`);
        if (confirmation === "HAPUS") {
            await deleteDoc(doc(db, "pemilihan_events", eventId));
            await logActivity(`Menghapus event pemilihan: "${eventName}"`);
            alert('Event berhasil dihapus.');
        } else {
            alert('Penghapusan dibatalkan.');
        }
    };

    // --- FUNGSI EKSPOR PDF YANG DIPERBAIKI ---
    const handleExportPDF = (event) => {
        if (!event) return;

        const doc = new jsPDF();
        const sortedKandidat = [...(event.kandidat || [])].sort((a, b) => b.suara - a.suara);
        
        const totalPemilihTerdaftar = event.pemilih?.length || 0;
        const sudahMemilih = event.pemilih?.filter(p => p.sudahMemilih).length || 0;
        const partisipasi = totalPemilihTerdaftar > 0 ? ((sudahMemilih / totalPemilihTerdaftar) * 100).toFixed(1) : 0;

        doc.setFont('times', 'bold');
        doc.setFontSize(16);
        doc.text(`BERITA ACARA REKAPITULASI HASIL PENGHITUNGAN SUARA`, doc.internal.pageSize.getWidth() / 2, 22, { align: 'center' });
        doc.setFontSize(14);
        doc.text(event.namaEvent.toUpperCase(), doc.internal.pageSize.getWidth() / 2, 30, { align: 'center' });

        doc.setFont('times', 'normal');
        doc.setFontSize(11);
        doc.setTextColor(100);
        doc.text(`Diselenggarakan oleh: ${event.ormawa}`, 14, 45);
        doc.text(`Waktu Cetak: ${new Date().toLocaleString('id-ID')}`, 14, 51);
        
        doc.setFontSize(12);
        doc.setTextColor(0);
        doc.setFont('times', 'bold');
        doc.text("A. Ringkasan Partisipasi", 14, 65);
        autoTable(doc, {
            body: [
                ['Total Pemilih Terdaftar', totalPemilihTerdaftar],
                ['Total Suara Masuk', sudahMemilih],
                ['Tingkat Partisipasi', `${partisipasi}%`],
            ],
            startY: 70,
            theme: 'grid',
            styles: { font: 'times' }
        });

        doc.text("B. Rincian Perolehan Suara Kandidat", 14, doc.lastAutoTable.finalY + 15);
        const kandidatTableColumn = ["Peringkat", "Nama Kandidat", "Jumlah Suara"];
        const kandidatTableRows = sortedKandidat.map((kandidat, index) => [
            index + 1,
            kandidat.nama,
            kandidat.suara || 0,
        ]);
        autoTable(doc, {
            head: [kandidatTableColumn],
            body: kandidatTableRows,
            startY: doc.lastAutoTable.finalY + 20,
            theme: 'striped',
            headStyles: { fillColor: [0, 9, 47], font: 'times', fontStyle: 'bold' },
            styles: { font: 'times' }
        });
        
        let finalY = doc.lastAutoTable.finalY;
        doc.setFont('times', 'normal');
        doc.setFontSize(12);
        const statement = `Demikian Berita Acara ini dibuat dengan sebenar-benarnya untuk dapat dipergunakan sebagaimana mestinya. Hasil yang tercantum dalam dokumen ini adalah sah dan mengikat.`;
        const splitStatement = doc.splitTextToSize(statement, 180);
        doc.text(splitStatement, 14, finalY + 15);
        
        finalY = finalY + 35;
        
        doc.text(`Yogyakarta, ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}`, doc.internal.pageSize.getWidth() - 70, finalY + 10);
        doc.text("Disahkan oleh:", doc.internal.pageSize.getWidth() - 70, finalY + 20);
        
        doc.text("   Ketua Pemilihan   ", 14, finalY + 50);
        doc.text("(___________________)", 14, finalY + 51);
        
        doc.text("   Perwakilan Saksi  ", doc.internal.pageSize.getWidth() - 70, finalY + 50);
        doc.text("(___________________)", doc.internal.pageSize.getWidth() - 70, finalY + 51);
        
        const pageCount = doc.internal.getNumberOfPages();
        for (let i = 1; i <= pageCount; i++) {
            doc.setPage(i);
            doc.setFont('times', 'italic');
            doc.text(`Halaman ${i} dari ${pageCount}`, doc.internal.pageSize.getWidth() - 20, doc.internal.pageSize.getHeight() - 10, { align: 'right' });
        }

        doc.save(`Berita_Acara_Hasil_${event.namaEvent.replace(/ /g, "_")}.pdf`);
    };

    const containerStyle = { maxWidth: '1200px', margin: '40px auto', padding: '20px' };
    const gridStyle = { display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '2fr 1fr', gap: '30px' };
    const sectionStyle = { backgroundColor: '#fff', padding: '24px', borderRadius: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.08)'};
    const cardStyle = { border: '1px solid #ddd', borderRadius: '8px', padding: '15px', marginBottom: '15px' };
    const buttonStyle = { border: 'none', padding: '8px 12px', borderRadius: '6px', cursor: 'pointer', color: 'white', marginLeft: '10px', fontWeight: 'bold' };
    const modalOverlayStyle = { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0,0,0,0.7)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 2000 };
    const modalContentStyle = { backgroundColor: "white", padding: "30px", borderRadius: "10px", width: "90%", maxWidth: "500px" };
    const inputStyle = { width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #ccc', boxSizing: 'border-box' };

    return (
        <div style={containerStyle}>
            <h1 style={{ color: '#00092f', textAlign: 'center' }}>Manajemen E-Voting</h1>
            
            <div style={gridStyle}>
                {/* Kolom Kiri */}
                <div style={{display: 'flex', flexDirection: 'column', gap: '30px'}}>
                    <div style={sectionStyle}>
                        <h2 style={{color: '#00092f'}}>Permintaan Masuk ({requests.length})</h2>
                        {loading ? <p>Memuat...</p> : requests.length > 0 ? requests.map(req => (
                            <div key={req.id} style={{...cardStyle, borderLeft: '5px solid orange'}}>
                                <h3>{req.namaEvent}</h3>
                                <p><strong>Ormawa:</strong> {req.ormawa}</p>
                                <a href={req.fileSuratUrl} target="_blank" rel="noopener noreferrer">Lihat Dokumen</a>
                                <div style={{marginTop: '15px', paddingTop: '15px', borderTop: '1px solid #eee'}}>
                                    <button onClick={() => openApproveModal(req)} style={{...buttonStyle, backgroundColor: 'green'}}>Setujui & Tugaskan Panitia</button>
                                    <button onClick={() => handleRejectRequest(req.id, req.ormawa)} style={{...buttonStyle, backgroundColor: 'red'}}>Tolak</button>
                                </div>
                            </div>
                        )) : <p>Tidak ada permintaan baru.</p>}
                    </div>
                    <div style={sectionStyle}>
                        <h2 style={{color: '#00092f'}}>Manajemen Event</h2>
                        {events.length > 0 ? events.map(event => (
                            <div key={event.id} style={cardStyle}>
                                <h3>{event.namaEvent}</h3>
                                <p><strong>Status:</strong> {event.status}</p>
                                <div style={{marginTop: '15px', paddingTop: '15px', borderTop: '1px solid #eee'}}>
                                    <button onClick={() => navigate(`/panitia/${event.id}`)} style={{...buttonStyle, backgroundColor: '#1e88e5'}}>Dashboard Panitia</button>
                                    <button onClick={() => handleHapusEvent(event.id, event.namaEvent)} style={{...buttonStyle, backgroundColor: '#c62828'}}>Hapus Event</button>
                                </div>
                            </div>
                        )) : <p>Belum ada event yang dibuat.</p>}
                    </div>
                </div>

                {/* Kolom Kanan */}
                <div style={{display: 'flex', flexDirection: 'column', gap: '30px'}}>
                    <div style={sectionStyle}>
                        <h2 style={{color: '#00092f'}}>Statistik Global</h2>
                        <p><strong>Total Event:</strong> {globalStats.totalEvents}</p>
                        <p><strong>Total Pemilih:</strong> {globalStats.totalPemilih}</p>
                        <p><strong>Total Suara Masuk:</strong> {globalStats.totalSuara}</p>
                    </div>
                    <div style={sectionStyle}>
                        <h2 style={{color: '#00092f'}}>Arsip Berita Acara</h2>
                        {events.filter(e => e.status === 'selesai').length > 0 ? events.filter(e => e.status === 'selesai').map(event => (
                            <div key={event.id} style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #eee', padding: '10px 0'}}>
                                <span>{event.namaEvent}</span>
                                <button onClick={() => handleExportPDF(event)} style={{...buttonStyle, padding: '5px 10px', fontSize: '12px', backgroundColor: '#ffd700', color: '#00092f'}}>Unduh PDF</button>
                            </div>
                        )) : <p>Belum ada event yang selesai.</p>}
                    </div>
                </div>
            </div>

            {showApproveModal && (
                <div style={modalOverlayStyle}>
                    <div style={modalContentStyle}>
                        <h2 style={{color: '#00092f'}}>Setujui & Tugaskan Panitia</h2>
                        <p>Pilih pendaftar panitia yang akan bertanggung jawab untuk event <strong>{requestToApprove?.namaEvent}</strong>.</p>
                        <select style={inputStyle} value={selectedPanitiaId} onChange={(e) => setSelectedPanitiaId(e.target.value)}>
                            {pendingPanitia.length > 0 ? pendingPanitia.map(p => <option key={p.id} value={p.id}>{p.namaTampilan} ({p.email})</option>) : <option disabled>Tidak ada panitia yang menunggu persetujuan</option>}
                        </select>
                        <div style={{display: 'flex', gap: '10px', marginTop: '20px'}}>
                            <button onClick={handleConfirmApprove} style={buttonStyle} disabled={pendingPanitia.length === 0}>Konfirmasi</button>
                            <button onClick={() => setShowApproveModal(false)} style={{...buttonStyle, backgroundColor: '#6c757d'}}>Batal</button>
                        </div>
                    </div>
                </div>
            )}
             <button onClick={() => navigate("/admin")} style={{ ...buttonStyle, marginTop: "30px", backgroundColor: "#6c757d" }}>Kembali ke Dashboard</button>
        </div>
    );
};

export default AdminMasterVoting;
