import React, { useState, useEffect } from "react";
import { db } from "../firebase/firebaseConfig";
import { doc, onSnapshot } from "firebase/firestore";

const SmartContentRenderer = ({ section }) => {
    const linkStyle = { color: "#00092f", fontWeight: "bold", textDecoration: 'underline' };
    const contactItemStyle = { display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' };
    const iconStyle = { width: '24px', height: '24px', stroke: '#00092f' };
    
    // Logika untuk mengubah setiap baris baru di Misi menjadi daftar bernomor
    if (section.judul === 'Misi') {
        const misiItems = section.isi.split('\n').filter(item => item.trim() !== '');
        return (
            <ol style={{ paddingLeft: '20px', lineHeight: '1.8', textAlign: 'justify' }}>
                {misiItems.map((item, index) => (
                    <li key={index} style={{ marginBottom: '10px' }}>{item.replace(/^- /, '')}</li>
                ))}
            </ol>
        );
    }

    if (section.judul === 'Kontak Kami') {
        let href = '';
        let display_text = section.isi;
        let icon;

        switch (section.contactType) {
            case 'Email': 
                href = `mailto:${section.isi}`; 
                icon = <svg style={iconStyle} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg>;
                break;
            case 'WhatsApp': 
                href = `https://wa.me/${section.isi.replace(/\D/g, '')}`; 
                icon = <svg style={iconStyle} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8.4 8.4z"></path></svg>;
                break;
            case 'Instagram': 
                href = `https://instagram.com/${section.isi.replace('@', '')}`; 
                display_text = `@${section.isi.replace('@', '')}`; 
                icon = <svg style={iconStyle} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line></svg>;
                break;
            default: 
                return <span>{section.isi}</span>;
        }
        return (
            <div style={contactItemStyle}>
                {icon}
                <a href={href} target="_blank" rel="noopener noreferrer" style={linkStyle}>{display_text}</a>
            </div>
        );
    }

    return <p style={{ whiteSpace: 'pre-wrap', textAlign: 'justify', lineHeight: '1.8' }}>{section.isi}</p>;
};

const Tentang = () => {
    const [sections, setSections] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const docRef = doc(db, 'halaman', 'tentang');
        
        const unsubscribe = onSnapshot(docRef, 
            (docSnap) => {
                if (docSnap.exists() && docSnap.data().sections) {
                    const sortedSections = docSnap.data().sections.sort((a, b) => (a.urutan || 0) - (b.urutan || 0));
                    setSections(sortedSections);
                } else {
                    setSections([]);
                }
                setLoading(false);
            }
        );
        return () => unsubscribe();
    }, []);

    const pageStyle = { padding: "0", backgroundColor: '#f9f9f9' };
    const heroStyle = {
        height: '40vh',
        backgroundImage: `linear-gradient(rgba(0, 9, 47, 0.6), rgba(0, 9, 47, 0.6)), url('https://images.unsplash.com/photo-1523050854058-8df90110c9f1?q=80&w=2070&auto=format&fit=crop')`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'white',
        textShadow: '0 2px 4px rgba(0,0,0,0.5)'
    };
    const containerStyle = { maxWidth: "900px", margin: "-80px auto 40px auto", padding: "30px", backgroundColor: '#fff', borderRadius: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', position: 'relative' };
    const headingStyle = { color: "#00092f", fontSize: "28px", borderBottom: "3px solid #ffd700", paddingBottom: "10px", marginTop: "40px", display: 'inline-block' };
    const gridTwoColumns = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '30px', marginTop: '20px' };
    const visionMissionCardStyle = { backgroundColor: '#f9f9f9', padding: '25px', borderRadius: '8px' };

    if (loading) {
        return <p style={{ textAlign: 'center', marginTop: '40px' }}>Memuat halaman...</p>;
    }

    const visi = sections.find(s => s.judul === 'Visi');
    const misi = sections.find(s => s.judul === 'Misi');
    const contactSections = sections.filter(s => s.judul === 'Kontak Kami');
    const otherSections = sections.filter(s => s.judul !== 'Visi' && s.judul !== 'Misi' && s.judul !== 'Kontak Kami');

    return (
        <div style={pageStyle}>
            <div style={heroStyle}>
                <h1 style={{ fontSize: "48px", fontWeight: "bold" }}>Tentang BEM</h1>
            </div>
            <div style={containerStyle}>
                {sections.length === 0 && !loading ? (
                    <p style={{textAlign: 'center', color: '#666', marginTop: '50px'}}>
                        Konten untuk halaman ini sedang disiapkan oleh admin.
                    </p>
                ) : (
                    <>
                        {otherSections.map((section, index) => (
                            <div key={index}>
                                <h2 style={headingStyle}>{section.judul}</h2>
                                <SmartContentRenderer section={section} />
                            </div>
                        ))}

                        {(visi || misi) && (
                            <div style={gridTwoColumns}>
                                {visi && <div style={visionMissionCardStyle}><h2 style={headingStyle}>Visi</h2><SmartContentRenderer section={visi} /></div>}
                                {misi && <div style={visionMissionCardStyle}><h2 style={headingStyle}>Misi</h2><SmartContentRenderer section={misi} /></div>}
                            </div>
                        )}

                        {contactSections.length > 0 && (
                            <div>
                                <h2 style={headingStyle}>Kontak Kami</h2>
                                {contactSections.map((section, index) => (
                                    <SmartContentRenderer key={index} section={section} />
                                ))}
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
};

export default Tentang;
