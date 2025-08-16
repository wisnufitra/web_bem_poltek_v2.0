import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { db, auth } from '../firebase/firebaseConfig';
import { doc, getDoc, setDoc, updateDoc, writeBatch } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { logActivity } from '../utils/logActivity';

const KelolaTentang = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState('');
    const [sections, setSections] = useState([]);
    const [isFormVisible, setIsFormVisible] = useState(false);

    const draggedItem = useRef(null);
    const draggedOverItem = useRef(null);
    const [dragging, setDragging] = useState(false);

    const docRef = doc(db, 'halaman', 'tentang');

    const titleOptions = [
        'Deskripsi Awal', 'Visi', 'Misi', 'Tujuan', 'Fungsi dan Tugas', 
        'Sejarah Singkat', 'Kontak Kami', 'Struktur Pimpinan', 'Lainnya'
    ];
    
    const contactOptions = [
        'Email', 'WhatsApp', 'Telepon', 'Instagram', 'X (Twitter)', 'Facebook', 'Website', 'Lainnya'
    ];

    const placeholderMap = {
        'Deskripsi Awal': 'Tuliskan paragraf pengenalan singkat tentang BEM...',
        'Visi': 'Tuliskan visi organisasi...',
        'Misi': '- Misi pertama...\n- Misi kedua...',
        'Tujuan': 'Jelaskan tujuan utama BEM...',
        'Fungsi dan Tugas': '- Fungsi pertama...\n- Tugas utama...',
        'Kontak Kami': 'Masukkan username, nomor, atau alamat email...',
        'default': 'Tuliskan konten untuk bagian ini...'
    };

    useEffect(() => {
        const unsubscribeAuth = onAuthStateChanged(auth, user => {
            if (!user) navigate('/login');
        });

        const fetchData = async () => {
            const docSnap = await getDoc(docRef);
            if (docSnap.exists() && docSnap.data().sections) {
                const sortedSections = docSnap.data().sections.sort((a, b) => (a.urutan || 0) - (b.urutan || 0));
                setSections(sortedSections);
            } else {
                setSections([{ id: Date.now(), judul: 'Deskripsi Awal', isi: '', contactType: 'Email', urutan: 0 }]);
            }
            setLoading(false);
        };

        fetchData();
        return () => unsubscribeAuth();
    }, [navigate]);

    const handleInputChange = (id, field, value) => {
        setSections(prevSections => 
            prevSections.map(section => 
                section.id === id ? { ...section, [field]: value } : section
            )
        );
    };

    const handleTambahBagian = () => {
        const urutanBaru = sections.length > 0 ? Math.max(...sections.map(s => s.urutan || 0)) + 1 : 0;
        setSections(prev => [...prev, { id: Date.now(), judul: 'Lainnya', isi: '', contactType: 'Email', urutan: urutanBaru }]);
        setIsFormVisible(false);
    };

    const handleHapusBagian = (id) => {
        if (window.confirm("Yakin ingin menghapus bagian ini?")) {
            setSections(prev => prev.filter(section => section.id !== id));
        }
    };

    const handleSimpan = async (e) => {
        e.preventDefault();
        setMessage('Menyimpan...');
        try {
            const sectionsToSave = sections.map((section, index) => ({ ...section, urutan: index }));
            await setDoc(docRef, { sections: sectionsToSave });
            await logActivity('Memperbarui halaman "Tentang BEM"');
            setMessage('Halaman "Tentang" berhasil diperbarui!');
        } catch (error) {
            console.error("Error updating page:", error);
            setMessage('Gagal memperbarui halaman.');
        }
    };

    const handleSort = () => {
        const sectionsClone = [...sections];
        const temp = sectionsClone[draggedItem.current];
        sectionsClone.splice(draggedItem.current, 1);
        sectionsClone.splice(draggedOverItem.current, 0, temp);
        setSections(sectionsClone);
        setDragging(false);
    };

    if (loading) {
        return <p style={{ textAlign: 'center', marginTop: '40px' }}>Memuat editor...</p>;
    }

    const containerStyle = { maxWidth: '900px', margin: '40px auto', padding: '30px', backgroundColor: '#fff', borderRadius: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' };
    const inputStyle = { width: '100%', padding: '10px', marginBottom: '5px', borderRadius: '6px', border: '1px solid #ccc', boxSizing: 'border-box', fontSize: '16px' };
    const textareaStyle = { ...inputStyle, minHeight: '100px', fontFamily: 'inherit' };
    const buttonStyle = { padding: '12px 24px', backgroundColor: '#00092f', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' };
    const cardStyle = { backgroundColor: 'white', padding: '15px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)', display: 'flex', alignItems: 'center', marginBottom: '10px' };

    return (
        <div style={containerStyle}>
            <h1 style={{ color: '#00092f', textAlign: 'center' }}>Kelola Halaman "Tentang BEM"</h1>
            <p style={{textAlign: 'center', color: '#666'}}>Anda bisa menambah, mengedit, dan mengurutkan setiap bagian konten di halaman "Tentang".</p>
            
            <form onSubmit={handleSimpan} style={{ display: 'grid', gap: '20px', marginTop: '30px' }}>
                {sections.map((section, index) => (
                    <div 
                        key={section.id} 
                        style={{...cardStyle, opacity: dragging && draggedItem.current === index ? 0.5 : 1}}
                        draggable
                        onDragStart={() => { draggedItem.current = index; setDragging(true); }}
                        onDragEnter={() => (draggedOverItem.current = index)}
                        onDragEnd={handleSort}
                        onDragOver={(e) => e.preventDefault()}
                    >
                        <span style={{cursor: 'grab', paddingRight: '15px'}}>&#x2630;</span>
                        <div style={{flexGrow: 1}}>
                            <select 
                                value={section.judul} 
                                onChange={(e) => handleInputChange(section.id, 'judul', e.target.value)} 
                                style={{...inputStyle, fontWeight: 'bold', marginBottom: '10px'}}
                            >
                                {titleOptions.map(option => <option key={option} value={option}>{option}</option>)}
                            </select>
                            
                            {section.judul === 'Kontak Kami' ? (
                                <div style={{display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '10px'}}>
                                    <select 
                                        value={section.contactType} 
                                        onChange={(e) => handleInputChange(section.id, 'contactType', e.target.value)} 
                                        style={inputStyle}
                                    >
                                        {contactOptions.map(option => <option key={option} value={option}>{option}</option>)}
                                    </select>
                                    <input 
                                        value={section.isi} 
                                        onChange={(e) => handleInputChange(section.id, 'isi', e.target.value)} 
                                        style={inputStyle} 
                                        placeholder={placeholderMap[section.judul] || placeholderMap.default}
                                    />
                                </div>
                            ) : (
                                <textarea 
                                    value={section.isi} 
                                    onChange={(e) => handleInputChange(section.id, 'isi', e.target.value)} 
                                    style={textareaStyle} 
                                    placeholder={placeholderMap[section.judul] || placeholderMap.default}
                                ></textarea>
                            )}
                        </div>
                        <button type="button" onClick={() => handleHapusBagian(section.id)} style={{background: 'none', border: 'none', cursor: 'pointer', fontSize: '20px', marginLeft: '10px'}}>🗑️</button>
                    </div>
                ))}
                
                <button type="button" onClick={handleTambahBagian} style={{...buttonStyle, backgroundColor: '#1e88e5'}}>+ Tambah Bagian Baru</button>
                <hr />
                <button type="submit" style={buttonStyle}>Simpan Semua Perubahan</button>
                {message && <p style={{ textAlign: 'center', marginTop: '15px' }}>{message}</p>}
            </form>
            <button onClick={() => navigate("/admin")} style={{ ...buttonStyle, marginTop: "30px", backgroundColor: "#6c757d" }}>Kembali ke Dashboard</button>
        </div>
    );
};

export default KelolaTentang;