import React, { useEffect, useRef, Suspense, lazy } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate } from "react-router-dom";
import { auth } from "./firebase/firebaseConfig";
import { onAuthStateChanged, signOut } from "firebase/auth";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import ScrollToTop from "./components/ScrollToTop";
import LoadingSpinner from "./components/LoadingSpinner"; // Import komponen baru
import ProfilPemilih from './pages/ProfilPemilih'; // Import baru

// --- SEMUA IMPORT HALAMAN DIUBAH MENJADI LAZY LOADING ---
const Beranda = lazy(() => import('./pages/Beranda'));
const Layanan = lazy(() => import('./pages/Layanan'));
const Struktur = lazy(() => import('./pages/Struktur'));
const Dokumen = lazy(() => import('./pages/Dokumen'));
const Tentang = lazy(() => import('./pages/Tentang'));
const Berita = lazy(() => import('./pages/Berita'));
const Login = lazy(() => import('./pages/Login'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const Register = lazy(() => import('./pages/Register'));
const RegisterPanitia = lazy(() => import('./pages/RegisterPanitia'));
const RegisterPemilih = lazy(() => import('./pages/RegisterPemilih'));
const Admin = lazy(() => import('./pages/Admin'));
const AdminProfil = lazy(() => import('./pages/AdminProfil'));
const AdminHistori = lazy(() => import('./pages/AdminHistori'));
const KelolaAdmin = lazy(() => import('./pages/KelolaAdmin'));
const AdminStruktur = lazy(() => import('./pages/AdminStruktur'));
const AdminDokumen = lazy(() => import('./pages/AdminDokumen'));
const AdminLayanan = lazy(() => import('./pages/AdminLayanan'));
const KelolaBerita = lazy(() => import('./pages/KelolaBerita'));
const KelolaTentang = lazy(() => import('./pages/KelolaTentang'));
const DaftarPemilihan = lazy(() => import('./pages/DaftarPemilihan'));
const RequestPemilihan = lazy(() => import('./pages/RequestPemilihan'));
const AdminMasterVoting = lazy(() => import('./pages/AdminMasterVoting'));
const LoginPemilih = lazy(() => import('./pages/LoginPemilih'));
const DashboardPemilih = lazy(() => import('./pages/DashboardPemilih'));
const BilikSuara = lazy(() => import('./pages/BilikSuara'));
const HasilPemilihan = lazy(() => import('./pages/HasilPemilihan'));
const PanitiaLayout = lazy(() => import('./layouts/PanitiaLayout'));
const PanitiaRingkasan = lazy(() => import('./pages/panitia/PanitiaRingkasan'));
const PanitiaPengaturan = lazy(() => import('./pages/panitia/PanitiaPengaturan'));
const PanitiaKelolaKandidat = lazy(() => import('./pages/panitia/PanitiaKelolaKandidat'));
const PanitiaKelolaPemilih = lazy(() => import('./pages/panitia/PanitiaKelolaPemilih'));
const KelolaPemilihTerdaftar = lazy(() => import('./pages/KelolaPemilihTerdaftar'));

const AppContent = () => {
  const navigate = useNavigate();
  const idleTimer = useRef(null);
  const IDLE_TIMEOUT = 15 * 60 * 1000;

  const resetIdleTimer = () => {
    if (idleTimer.current) clearTimeout(idleTimer.current);
    idleTimer.current = setTimeout(() => {
      if (auth.currentUser) {
        signOut(auth).then(() => {
          alert("Anda telah logout secara otomatis karena tidak ada aktivitas.");
          navigate('/login');
        });
      }
    }, IDLE_TIMEOUT);
  };

  useEffect(() => {
    const events = ['mousemove', 'mousedown', 'keydown'];
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        resetIdleTimer();
        events.forEach(event => window.addEventListener(event, resetIdleTimer));
      } else {
        if (idleTimer.current) clearTimeout(idleTimer.current);
        events.forEach(event => window.removeEventListener(event, resetIdleTimer));
      }
    });
    return () => {
      unsubscribe();
      if (idleTimer.current) clearTimeout(idleTimer.current);
      events.forEach(event => window.removeEventListener(event, resetIdleTimer));
    };
  }, [navigate]);

  return (
    <main style={{ flex: 1, paddingTop: "70px" }}>
      <Suspense fallback={<LoadingSpinner />}>
        <Routes>
          {/* Rute Publik */}
          <Route path="/" element={<Beranda />} />
          <Route path="/struktur" element={<Struktur />} />
          <Route path="/layanan" element={<Layanan />} />
          <Route path="/berita" element={<Berita />} />
          <Route path="/dokumen" element={<Dokumen />} />
          <Route path="/tentang" element={<Tentang />} />
          
          <Route path="/profil-pemilih" element={<ProfilPemilih />} /> {/* <-- RUTE BARU */}
          {/* Rute Autentikasi */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/register-panitia" element={<RegisterPanitia />} />
          <Route path="/register-pemilih" element={<RegisterPemilih />} />
          <Route path="/lupa-sandi" element={<ForgotPassword />} />

          {/* Rute Admin Utama */}
          <Route path="/admin" element={<Admin />} />
          <Route path="/admin/profil" element={<AdminProfil />} />
          <Route path="/admin/histori" element={<AdminHistori />} />
          <Route path="/admin/kelola-admin" element={<KelolaAdmin />} />
          <Route path="/admin/struktur" element={<AdminStruktur />} />
          <Route path="/admin/dokumen" element={<AdminDokumen />} />
          <Route path="/admin/layanan" element={<AdminLayanan />} />
          <Route path="/admin/kelola-berita" element={<KelolaBerita />} />
          <Route path="/admin/kelola-tentang" element={<KelolaTentang />} />

          {/* Rute E-Voting */}
          <Route path="/pemilihan" element={<DaftarPemilihan />} />
          <Route path="/request-pemilihan" element={<RequestPemilihan />} />
          <Route path="/admin-master/voting" element={<AdminMasterVoting />} />
          <Route path="/login-pemilih" element={<LoginPemilih />} />
          <Route path="/dashboard-pemilih" element={<DashboardPemilih />} />
          <Route path="/voting/:eventId" element={<BilikSuara />} />
          <Route path="/admin/kelola-pemilih-terdaftar" element={<KelolaPemilihTerdaftar />} />
          <Route path="/hasil/:eventId" element={<HasilPemilihan />} />
          
          <Route path="/panitia/:eventId" element={<PanitiaLayout />}>
            <Route index element={<Navigate to="ringkasan" replace />} />
            <Route path="ringkasan" element={<PanitiaRingkasan />} />
            <Route path="pengaturan" element={<PanitiaPengaturan />} />
            <Route path="kandidat" element={<PanitiaKelolaKandidat />} />
            <Route path="pemilih" element={<PanitiaKelolaPemilih />} />
          </Route>
        </Routes>
      </Suspense>
    </main>
  );
}

function App() {
  return (
    <Router>
      <div style={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
        <Navbar />
        <ScrollToTop /> 
        <AppContent />
        <Footer />
      </div>
    </Router>
  );
}

export default App;