import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { db } from '../firebase/firebaseConfig';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';

const DaftarPemilihan = () => {
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [statusFilter, setStatusFilter] = useState('Semua');
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        const q = query(collection(db, 'pemilihan_events'), orderBy('dibuatPada', 'desc'));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            setEvents(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
            setLoading(false);
        });
        return () => unsubscribe();
    }, []);

    const filteredEvents = useMemo(() => {
        return events.filter(event => {
            const matchesFilter = statusFilter === 'Semua' || event.status === statusFilter.toLowerCase();
            const matchesSearch = event.namaEvent.toLowerCase().includes(searchTerm.toLowerCase()) ||
                                  event.ormawa.toLowerCase().includes(searchTerm.toLowerCase());
            return matchesFilter && matchesSearch;
        });
    }, [events, statusFilter, searchTerm]);

    const containerStyle = { maxWidth: '1200px', margin: '40px auto', padding: '20px' };
    const titleStyle = { color: '#00092f', textAlign: 'center', marginBottom: '30px' };
    const buttonStyle = { display: 'inline-block', padding: '12px 24px', color: '#fff', textDecoration: 'none', borderRadius: '8px', fontWeight: 'bold', transition: 'transform 0.2s' };
    const cardStyle = { border: '1px solid #ddd', borderRadius: '12px', backgroundColor: '#fff', boxShadow: '0 4px 8px rgba(0,0,0,0.05)', overflow: 'hidden', display: 'flex', flexDirection: 'column' };
    const cardHeaderStyle = { padding: '15px 20px', borderBottom: '1px solid #eee', display: 'flex', justifyContent: 'space-between', alignItems: 'center' };
    const cardBodyStyle = { padding: '20px', flexGrow: 1 };
    const statusBadgeStyle = { padding: '5px 10px', borderRadius: '12px', color: 'white', fontWeight: 'bold', fontSize: '12px' };
    const filterContainerStyle = { display: 'flex', gap: '15px', marginBottom: '30px', flexWrap: 'wrap', padding: '15px', backgroundColor: '#f9f9f9', borderRadius: '12px' };
    const inputStyle = { padding: '10px', borderRadius: '6px', border: '1px solid #ccc', flexGrow: 1 };

    const getStatusComponent = (status) => {
        switch(status) {
            case 'berlangsung': return <span style={{...statusBadgeStyle, backgroundColor: 'green'}}>Berlangsung</span>;
            case 'selesai': return <span style={{...statusBadgeStyle, backgroundColor: 'red'}}>Selesai</span>;
            default: return <span style={{...statusBadgeStyle, backgroundColor: 'orange'}}>Akan Datang</span>;
        }
    };

    return (
        <div style={containerStyle}>
            <h1 style={titleStyle}>Portal E-Voting KM Poltek Nuklir</h1>
            <div style={{textAlign: 'center', display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '15px', marginBottom: '40px'}}>
                <Link to="/login-pemilih" style={{...buttonStyle, backgroundColor: 'green'}}>Masuk Portal Pemilih</Link>
                <Link to="/register-pemilih" style={{...buttonStyle, backgroundColor: '#00092f'}}>Daftar sebagai Pemilih</Link>
                <Link to="/request-pemilihan" style={{...buttonStyle, backgroundColor: '#1e88e5'}}>Ajukan Permintaan Pemilihan</Link>
            </div>
            
            <h2 style={{...titleStyle, fontSize: '24px'}}>Daftar Event Pemilihan</h2>
            
            <div style={filterContainerStyle}>
                <input style={inputStyle} placeholder="Cari nama event atau ormawa..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
                <select style={inputStyle} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                    <option>Semua</option>
                    <option>Akan Datang</option>
                    <option>Berlangsung</option>
                    <option>Selesai</option>
                </select>
            </div>

            {loading ? <p>Memuat event...</p> : (
                <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px'}}>
                    {filteredEvents.map(event => (
                        <div key={event.id} style={cardStyle}>
                            <div style={cardHeaderStyle}>
                                <h3 style={{margin: 0}}>{event.namaEvent}</h3>
                                {getStatusComponent(event.status)}
                            </div>
                            <div style={cardBodyStyle}>
                                <p><strong>Penyelenggara:</strong> {event.ormawa}</p>
                                <div style={{display: 'flex', justifyContent: 'space-around', padding: '10px', backgroundColor: '#f9f9f9', borderRadius: '8px'}}>
                                    <div><strong>Kandidat:</strong> {event.kandidat?.length || 0}</div>
                                    <div><strong>Pemilih Terdaftar:</strong> {event.pemilih?.length || 0}</div>
                                </div>
                                {event.status === 'selesai' && event.publishResults && (
                                    <Link to={`/hasil/${event.id}`} style={{...buttonStyle, backgroundColor: '#00092f', marginTop: '20px', display: 'block'}}>Lihat Hasil</Link>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default DaftarPemilihan;