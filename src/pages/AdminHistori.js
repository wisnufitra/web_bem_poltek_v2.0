// src/pages/AdminHistori.js
import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { db, auth } from '../firebase/firebaseConfig';
import { collection, onSnapshot, query, orderBy, doc, deleteDoc, getDocs, writeBatch } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { logActivity } from '../utils/logActivity';

const AdminHistori = () => {
    const navigate = useNavigate();
    const [histori, setHistori] = useState([]);
    const [loading, setLoading] = useState(true);
    const [currentPage, setCurrentPage] = useState(1);
    const [userRole, setUserRole] = useState(null);
    const [selectedItems, setSelectedItems] = useState([]);
    const itemsPerPage = 10;

    const [searchTerm, setSearchTerm] = useState('');
    const [userFilter, setUserFilter] = useState('Semua');
    const [actionFilter, setActionFilter] = useState('Semua');
    const [dateFilter, setDateFilter] = useState({ start: '', end: '' });
    const [uniqueUsers, setUniqueUsers] = useState([]);

    useEffect(() => {
        const unsubscribeAuth = onAuthStateChanged(auth, user => {
            if (user) {
                const userDocRef = doc(db, 'users', user.uid);
                onSnapshot(userDocRef, (docSnap) => {
                    if (docSnap.exists()) {
                        setUserRole(docSnap.data().role);
                    }
                });
            } else {
                navigate('/login');
            }
        });

        const q = query(collection(db, 'histori'), orderBy('timestamp', 'desc'));
        const unsubscribeFirestore = onSnapshot(q, (snapshot) => {
            const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setHistori(list);
            const users = [...new Set(list.map(item => item.oleh))];
            setUniqueUsers(users);
            setLoading(false);
        });

        return () => {
            unsubscribeAuth();
            unsubscribeFirestore();
        };
    }, [navigate]);

    const filteredHistori = useMemo(() => {
        return histori.filter(item => {
            const matchesSearch = item.action.toLowerCase().includes(searchTerm.toLowerCase());
            const matchesUser = userFilter === 'Semua' || item.oleh === userFilter;
            const matchesAction = actionFilter === 'Semua' || item.action.toLowerCase().startsWith(actionFilter.toLowerCase());
            
            let matchesDate = true;
            if (dateFilter.start && item.timestamp) {
                matchesDate = item.timestamp.toDate() >= new Date(dateFilter.start);
            }
            if (dateFilter.end && item.timestamp) {
                const endDate = new Date(dateFilter.end);
                endDate.setDate(endDate.getDate() + 1);
                matchesDate = matchesDate && item.timestamp.toDate() < endDate;
            }

            return matchesSearch && matchesUser && matchesAction && matchesDate;
        });
    }, [histori, searchTerm, userFilter, actionFilter, dateFilter]);

    const formatTimestamp = (timestamp) => {
        if (!timestamp) return 'Waktu tidak tersedia';
        return new Date(timestamp.seconds * 1000).toLocaleString('id-ID', {
            dateStyle: 'full',
            timeStyle: 'short'
        });
    };

    const handleSelectAllOnPage = () => {
        const allItemIdsOnPage = currentItems.map(item => item.id);
        const allSelected = allItemIdsOnPage.every(id => selectedItems.includes(id));
        
        if (allSelected) {
            setSelectedItems(prev => prev.filter(id => !allItemIdsOnPage.includes(id)));
        } else {
            setSelectedItems(prev => [...new Set([...prev, ...allItemIdsOnPage])]);
        }
    };
    
    const handleSelectItem = (id) => {
        setSelectedItems(prev => 
            prev.includes(id) ? prev.filter(itemId => itemId !== id) : [...prev, id]
        );
    };

    const handleDeleteSelected = async () => {
        if (selectedItems.length === 0) return;
        if (window.confirm(`Anda yakin ingin menghapus ${selectedItems.length} log aktivitas yang dipilih?`)) {
            setLoading(true);
            const batch = writeBatch(db);
            selectedItems.forEach(id => {
                const docRef = doc(db, 'histori', id);
                batch.delete(docRef);
            });
            await batch.commit();
            await logActivity(`Menghapus ${selectedItems.length} log aktivitas`);
            setSelectedItems([]);
            setLoading(false);
        }
    };

    const handleClearAll = async () => {
        if (window.confirm("ANDA YAKIN ingin menghapus SEMUA histori aktivitas? Tindakan ini tidak dapat diurungkan.")) {
            setLoading(true);
            const historiCollectionRef = collection(db, 'histori');
            const snapshot = await getDocs(historiCollectionRef);
            const batch = writeBatch(db);
            snapshot.docs.forEach(d => batch.delete(d.ref));
            await batch.commit();
            await logActivity("Menghapus semua histori aktivitas");
            setLoading(false);
        }
    };

    const handleExportCSV = () => {
        if (filteredHistori.length === 0) return alert("Tidak ada data untuk diekspor.");
        const headers = ["Waktu", "Aksi", "Oleh"];
        const rows = filteredHistori.map(item => [
            `"${formatTimestamp(item.timestamp)}"`,
            `"${item.action.replace(/"/g, '""')}"`,
            `"${item.oleh}"`
        ]);
        
        let csvContent = "data:text/csv;charset=utf-8," 
            + headers.join(",") + "\n" 
            + rows.join("\n");
        
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", "histori_aktivitas.csv");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentItems = filteredHistori.slice(indexOfFirstItem, indexOfLastItem);
    const totalPages = Math.ceil(filteredHistori.length / itemsPerPage);

    const paginate = (pageNumber) => {
        if (typeof pageNumber === 'number' && pageNumber > 0 && pageNumber <= totalPages) {
            setCurrentPage(pageNumber);
        }
    };
    
    const renderPageNumbers = () => {
        const pageNumbers = [];
        const maxPagesToShow = 5;
        if (totalPages <= maxPagesToShow) {
            for (let i = 1; i <= totalPages; i++) pageNumbers.push(i);
        } else {
            pageNumbers.push(1);
            if (currentPage > 3) pageNumbers.push('...');
            let startPage = Math.max(2, currentPage - 1);
            let endPage = Math.min(totalPages - 1, currentPage + 1);
            for (let i = startPage; i <= endPage; i++) pageNumbers.push(i);
            if (currentPage < totalPages - 2) pageNumbers.push('...');
            pageNumbers.push(totalPages);
        }
        return pageNumbers;
    };

    const containerStyle = { maxWidth: '1000px', margin: '40px auto', padding: '30px', backgroundColor: '#fff', borderRadius: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' };
    const itemStyle = { borderBottom: '1px solid #eee', padding: '15px', display: 'flex', alignItems: 'center', gap: '15px' };
    const paginationContainerStyle = { display: 'flex', justifyContent: 'center', alignItems: 'center', marginTop: '30px', flexWrap: 'wrap' };
    const pageButtonStyle = { margin: '0 5px', padding: '8px 12px', border: '1px solid #ddd', background: 'white', cursor: 'pointer', borderRadius: '4px' };
    const activePageButtonStyle = { ...pageButtonStyle, backgroundColor: '#00092f', color: 'white', borderColor: '#00092f' };
    const controlsContainerStyle = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', marginBottom: '20px', paddingBottom: '10px', borderBottom: '1px solid #ddd' };
    const filterPanelStyle = { backgroundColor: '#f9f9f9', padding: '20px', borderRadius: '8px', marginBottom: '30px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px' };
    const ellipsisStyle = { ...pageButtonStyle, border: 'none', cursor: 'default' };
    const arrowButtonStyle = { ...pageButtonStyle, fontWeight: 'bold' };

    return (
        <div style={{padding: '20px'}}>
            <div style={containerStyle}>
                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap'}}>
                    <h1 style={{ color: '#00092f' }}>Histori Aktivitas Admin</h1>
                    {userRole === 'master' && (
                        <div style={{display: 'flex', gap: '10px'}}>
                            <button onClick={handleExportCSV} style={{padding: '8px 12px', backgroundColor: '#1e88e5', color: 'white', border: 'none', borderRadius: '6px'}}>Ekspor CSV</button>
                            <button onClick={handleClearAll} style={{padding: '8px 12px', backgroundColor: '#f44336', color: 'white', border: 'none', borderRadius: '6px'}}>Bersihkan Semua</button>
                        </div>
                    )}
                </div>

                <div style={filterPanelStyle}>
                    <input type="text" placeholder="Cari aktivitas..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} style={{padding: '8px'}}/>
                    <select value={userFilter} onChange={(e) => setUserFilter(e.target.value)} style={{padding: '8px'}}>
                        <option value="Semua">Semua Pengguna</option>
                        {uniqueUsers.map(user => <option key={user} value={user}>{user}</option>)}
                    </select>
                    <select value={actionFilter} onChange={(e) => setActionFilter(e.target.value)} style={{padding: '8px'}}>
                        <option value="Semua">Semua Aksi</option>
                        <option value="Menambah">Menambah</option>
                        <option value="Mengedit">Mengedit</option>
                        <option value="Menghapus">Menghapus</option>
                    </select>
                    <div style={{display: 'flex', gap: '5px'}}>
                        <input type="date" value={dateFilter.start} onChange={e => setDateFilter({...dateFilter, start: e.target.value})} style={{padding: '8px', width: '100%'}}/>
                        <input type="date" value={dateFilter.end} onChange={e => setDateFilter({...dateFilter, end: e.target.value})} style={{padding: '8px', width: '100%'}}/>
                    </div>
                </div>

                {loading ? <p style={{textAlign: 'center'}}>Memuat histori...</p> : (
                    <div>
                        <div style={controlsContainerStyle}>
                            <div>
                                <input 
                                    type="checkbox" 
                                    onChange={handleSelectAllOnPage}
                                    checked={currentItems.length > 0 && currentItems.every(item => selectedItems.includes(item.id))}
                                    style={{marginRight: '10px'}}
                                />
                                <label>Pilih Semua di Halaman Ini</label>
                            </div>
                            {selectedItems.length > 0 && (
                                <button onClick={handleDeleteSelected} style={{padding: '6px 10px', backgroundColor: '#f44336', color: 'white', border: 'none', borderRadius: '4px'}}>
                                    Hapus ({selectedItems.length}) yang Dipilih
                                </button>
                            )}
                        </div>
                        {currentItems.map(item => (
                            <div key={item.id} style={itemStyle}>
                                <input 
                                    type="checkbox" 
                                    checked={selectedItems.includes(item.id)}
                                    onChange={() => handleSelectItem(item.id)}
                                />
                                <div>
                                    <p style={{ margin: 0, fontWeight: 'bold' }}>{item.action}</p>
                                    <small style={{ color: '#666' }}>Oleh: {item.oleh} - {formatTimestamp(item.timestamp)}</small>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {totalPages > 1 && (
                    <div style={paginationContainerStyle}>
                        <button onClick={() => paginate(currentPage - 1)} disabled={currentPage === 1} style={arrowButtonStyle}>&lt;</button>
                        {renderPageNumbers().map((number, index) => (
                            number === '...' ? 
                            <span key={index} style={ellipsisStyle}>...</span> :
                            <button key={index} onClick={() => paginate(number)} style={currentPage === number ? activePageButtonStyle : pageButtonStyle}>
                                {number}
                            </button>
                        ))}
                        <button onClick={() => paginate(currentPage + 1)} disabled={currentPage === totalPages} style={arrowButtonStyle}>&gt;</button>
                    </div>
                )}

                <button onClick={() => navigate("/admin")} style={{ marginTop: "30px", padding: '10px 20px', backgroundColor: '#6c757d', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>
                    Kembali ke Dashboard
                </button>
            </div>
        </div>
    );
};

export default AdminHistori;
