import React, { useState, useEffect } from "react";
import { doc, getDoc, setDoc, collection, getDocs, query, orderBy, where, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase/config";
import { useAuth } from "../context/AuthContext";
import { Settings, FileText, Users, Eye, Sparkles, MapPin, Search, Calendar, RefreshCw, X, ShieldAlert, UserPlus, Shield, User } from "lucide-react";
import confetti from "canvas-confetti";

export default function AdminDashboard({ activeTab }) {
  const { currentUser } = useAuth();

  // Settings states
  const [officeLat, setOfficeLat] = useState("");
  const [officeLng, setOfficeLng] = useState("");
  const [officeRad, setOfficeRad] = useState("100");
  const [settingsLoading, setSettingsLoading] = useState(false);
  const [settingsMessage, setSettingsMessage] = useState({ text: "", type: "" });

  // Add Employee Form states
  const [newEmpName, setNewEmpName] = useState("");
  const [newEmpEmail, setNewEmpEmail] = useState("");
  const [newEmpPassword, setNewEmpPassword] = useState("");
  const [newEmpRole, setNewEmpRole] = useState("employee"); // employee or admin
  const [empMessage, setEmpMessage] = useState({ text: "", type: "" });
  const [empLoading, setEmpLoading] = useState(false);

  // Monitoring logs & accounts states
  const [logs, setLogs] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [allUsers, setAllUsers] = useState([]); // both admins and employees
  const [logsLoading, setLogsLoading] = useState(false);

  // Filters
  const [searchName, setSearchName] = useState("");
  const [filterDate, setFilterDate] = useState("");
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Statistics
  const [stats, setStats] = useState({
    totalEmployees: 0,
    presentToday: 0,
    avgDistance: 0
  });

  // Modal Photo lightbox
  const [activePhoto, setActivePhoto] = useState(null);

  // 1. Fetch Office Geofence Settings on mount
  useEffect(() => {
    async function loadOfficeSettings() {
      try {
        const docRef = doc(db, "settings", "office");
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          setOfficeLat(data.latitude?.toString() || "");
          setOfficeLng(data.longitude?.toString() || "");
          setOfficeRad(data.radius?.toString() || "100");
        }
      } catch (err) {
        console.error("Failed to load office settings:", err);
      }
    }
    loadOfficeSettings();
  }, []);

  // 2. Fetch Logs & User Accounts & Calculate Statistics
  useEffect(() => {
    async function loadLogsAndUsers() {
      setLogsLoading(true);
      try {
        // Fetch all registered users
        const usersRef = collection(db, "users");
        const usersSnap = await getDocs(usersRef);
        
        const employeeList = [];
        const usersList = [];
        
        usersSnap.forEach(docSnap => {
          const u = docSnap.data();
          usersList.push(u);
          if (u.role === "employee") {
            employeeList.push(u);
          }
        });
        
        setEmployees(employeeList);
        setAllUsers(usersList);

        // Fetch logs (sorted by date desc)
        const logsRef = collection(db, "logs");
        const logsQuery = query(logsRef, orderBy("date", "desc"));
        const logsSnap = await getDocs(logsQuery);
        
        const logsList = [];
        let distanceSum = 0;
        let distanceCount = 0;
        let presentTodayCount = 0;
        
        const todayStr = getFormattedDate(new Date());

        logsSnap.forEach(docSnap => {
          const data = docSnap.data();
          logsList.push(data);

          // Track average check-in distance
          if (data.clockInDistance) {
            distanceSum += data.clockInDistance;
            distanceCount++;
          }
          if (data.clockOutDistance) {
            distanceSum += data.clockOutDistance;
            distanceCount++;
          }

          // Count today's attendees
          if (data.date === todayStr) {
            presentTodayCount++;
          }
        });

        setLogs(logsList);
        
        // Calculate dynamic dashboard statistics
        setStats({
          totalEmployees: employeeList.length,
          presentToday: presentTodayCount,
          avgDistance: distanceCount > 0 ? (distanceSum / distanceCount) : 0
        });

      } catch (err) {
        console.error("Error loading dashboard data:", err);
      } finally {
        setLogsLoading(false);
      }
    }
    loadLogsAndUsers();
  }, [refreshTrigger, activeTab]);

  // Utility to format date YYYY-MM-DD
  function getFormattedDate(d) {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  // Update Settings in Firestore
  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSettingsLoading(true);
    setSettingsMessage({ text: "", type: "" });

    const lat = parseFloat(officeLat);
    const lng = parseFloat(officeLng);
    const rad = parseInt(officeRad, 10);

    if (isNaN(lat) || isNaN(lng) || isNaN(rad)) {
      setSettingsMessage({ text: "Harap masukkan nilai latitude, longitude, dan radius yang valid.", type: "error" });
      setSettingsLoading(false);
      return;
    }

    try {
      const docRef = doc(db, "settings", "office");
      await setDoc(docRef, {
        latitude: lat,
        longitude: lng,
        radius: rad,
        updatedAt: serverTimestamp()
      });

      setSettingsMessage({ text: "Lokasi dan batasan radius kantor berhasil diperbarui!", type: "success" });
      
      confetti({
        particleCount: 80,
        spread: 50,
        colors: ["#8b5cf6", "#10b981"]
      });

    } catch (err) {
      console.error(err);
      setSettingsMessage({ text: "Gagal memperbarui pengaturan kantor.", type: "error" });
    } finally {
      setSettingsLoading(false);
    }
  };

  // Auto-fill coordinates using Admin's current GPS location
  const handleSetCurrentCoordinates = () => {
    if (!navigator.geolocation) {
      setSettingsMessage({ text: "Browser tidak mendukung Geolocation.", type: "error" });
      return;
    }

    setSettingsMessage({ text: "Mendeteksi koordinat lokasi Anda...", type: "info" });

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setOfficeLat(position.coords.latitude.toString());
        setOfficeLng(position.coords.longitude.toString());
        setSettingsMessage({ text: "Koordinat lokasi Anda berhasil dimasukkan. Jangan lupa simpan pengaturan!", type: "success" });
      },
      (error) => {
        console.error(error);
        setSettingsMessage({ text: "Gagal mendapatkan lokasi GPS saat ini.", type: "error" });
      },
      { enableHighAccuracy: true }
    );
  };

  // 3. Register New Employee / Admin (Invite-Only Workaround)
  const handleAddEmployee = async (e) => {
    e.preventDefault();
    setEmpLoading(true);
    setEmpMessage({ text: "", type: "" });

    if (!newEmpName.trim() || !newEmpEmail.trim() || !newEmpPassword.trim()) {
      setEmpMessage({ text: "Wajib mengisi semua kolom form.", type: "error" });
      setEmpLoading(false);
      return;
    }

    try {
      // Config credentials
      const firebaseConfig = {
        apiKey: "AIzaSyBBGzFwfpd5vg50NDqydKmYWj57NNLXDcs",
        authDomain: "gurinvert.firebaseapp.com",
        projectId: "gurinvert",
        storageBucket: "gurinvert.appspot.com",
        messagingSenderId: "839051326604",
        appId: "1:839051326604:web:e2145284a9f4a6b6d937a9",
        measurementId: "G-SYDLHV3L7N"
      };

      const tempAppName = `TempApp_${Date.now()}`;
      
      // Dynamic imports of Firebase standard modular SDKs
      const { initializeApp, deleteApp } = await import("firebase/app");
      const { getAuth, createUserWithEmailAndPassword, updateProfile } = await import("firebase/auth");
      
      // Instantiate a temporary sandboxed app instance to prevent disrupting the Admin's session auth
      const tempApp = initializeApp(firebaseConfig, tempAppName);
      const tempAuth = getAuth(tempApp);

      // Create credential
      const userCredential = await createUserWithEmailAndPassword(tempAuth, newEmpEmail, newEmpPassword);
      const newUser = userCredential.user;

      // Update name profile
      await updateProfile(newUser, { displayName: newEmpName });

      // Save user profile database document in primary Firestore
      const userDocRef = doc(db, "users", newUser.uid);
      await setDoc(userDocRef, {
        uid: newUser.uid,
        displayName: newEmpName,
        email: newEmpEmail,
        role: newEmpRole, // employee or admin
        createdAt: serverTimestamp()
      });

      // Cleanup sandboxed app immediately
      await deleteApp(tempApp);

      setEmpMessage({ 
        text: `Sukses! Akun ${newEmpRole === "admin" ? "Admin" : "Karyawan"} '${newEmpName}' berhasil terdaftar.`, 
        type: "success" 
      });
      
      // Clear forms
      setNewEmpName("");
      setNewEmpEmail("");
      setNewEmpPassword("");
      setNewEmpRole("employee");

      // Reload lists
      setRefreshTrigger(prev => prev + 1);

      confetti({
        particleCount: 120,
        spread: 60,
        colors: ["#10b981", "#8b5cf6"]
      });

    } catch (err) {
      console.error("Account creation error:", err);
      let errMsg = "Gagal membuat akun.";
      if (err.code === "auth/email-already-in-use") {
        errMsg = "Email ini sudah terdaftar.";
      } else if (err.code === "auth/weak-password") {
        errMsg = "Password terlalu lemah (minimal 6 karakter).";
      } else if (err.code === "auth/invalid-email") {
        errMsg = "Format email tidak valid.";
      } else if (err.message) {
        errMsg = err.message;
      }
      setEmpMessage({ text: errMsg, type: "error" });
    } finally {
      setEmpLoading(false);
    }
  };

  // Filter logs based on search criteria
  const filteredLogs = logs.filter(log => {
    const matchesName = log.employeeName?.toLowerCase().includes(searchName.toLowerCase()) || 
                        log.employeeEmail?.toLowerCase().includes(searchName.toLowerCase());
    const matchesDate = filterDate ? log.date === filterDate : true;
    return matchesName && matchesDate;
  });

  return (
    <div className="container" style={{ animation: "fadeIn 0.5s ease-out" }}>
      
      {/* 1. Tab view: OFFICE SETTINGS */}
      {activeTab === "admin-settings" && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "24px", alignItems: "start" }}>
          
          {/* Settings Form */}
          <div className="glass-card" style={{ padding: "32px", animation: "slideUp 0.4s ease-out" }}>
            <h3 style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "1.2rem", color: "white", borderBottom: "1px solid var(--border-glass)", paddingBottom: "12px", marginBottom: "24px" }}>
              <Settings size={20} color="var(--accent-primary)" />
              Konfigurasi Titik Kantor
            </h3>

            {settingsMessage.text && (
              <div className={`badge ${
                settingsMessage.type === "success" 
                  ? "badge-success" 
                  : settingsMessage.type === "error" 
                    ? "badge-error" 
                    : "badge-info"
              }`} style={{ 
                width: "100%", 
                padding: "10px 14px", 
                borderRadius: "var(--radius-sm)", 
                marginBottom: "20px",
                justifyContent: "flex-start",
                textTransform: "none",
                fontSize: "0.8rem",
                fontWeight: "500"
              }}>
                {settingsMessage.text}
              </div>
            )}

            <form onSubmit={handleSaveSettings}>
              <div className="form-group">
                <label className="form-label">Garis Lintang (Latitude Kantor)</label>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="-6.200000" 
                  value={officeLat} 
                  onChange={(e) => setOfficeLat(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Garis Bujur (Longitude Kantor)</label>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="106.816666" 
                  value={officeLng} 
                  onChange={(e) => setOfficeLng(e.target.value)}
                  required
                />
              </div>

              <div className="form-group" style={{ marginBottom: "24px" }}>
                <label className="form-label">Batas Jarak Absensi (Radius dalam Meter)</label>
                <input 
                  type="number" 
                  className="form-input" 
                  placeholder="100" 
                  value={officeRad} 
                  onChange={(e) => setOfficeRad(e.target.value)}
                  required
                />
                <span style={{ display: "block", fontSize: "0.7rem", color: "var(--text-muted)", marginTop: "6px" }}>
                  *Karyawan hanya diperbolehkan melakukan absensi (Punch In/Out) jika berjarak kurang dari radius ini.
                </span>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <button 
                  type="button" 
                  onClick={handleSetCurrentCoordinates}
                  className="btn btn-secondary" 
                  style={{ width: "100%", gap: "8px" }}
                >
                  <MapPin size={16} color="var(--accent-primary)" />
                  Gunakan Lokasi GPS Saya Saat Ini
                </button>

                <button 
                  type="submit" 
                  disabled={settingsLoading}
                  className="btn btn-primary btn-glow-pulse" 
                  style={{ width: "100%", padding: "12px", gap: "8px" }}
                >
                  {settingsLoading ? "Menyimpan..." : "Simpan Lokasi Kantor"}
                </button>
              </div>
            </form>
          </div>

          {/* Guidelines info card */}
          <div className="glass-card" style={{ padding: "32px", background: "rgba(139, 92, 246, 0.02)" }}>
            <h4 style={{ display: "flex", gap: "8px", alignItems: "center", color: "white", marginBottom: "16px" }}>
              <ShieldAlert size={18} color="var(--accent-primary)" />
              Petunjuk Penggunaan Geofence
            </h4>
            <div style={{ fontSize: "0.85rem", color: "var(--text-secondary)", display: "flex", flexDirection: "column", gap: "12px", textAlign: "left" }}>
              <p>
                1. <strong>Tentukan Koordinat Utama</strong>: Buka Google Maps, cari kantor Anda, klik kanan, lalu salin koordinat latitude dan longitude. Masukkan ke dalam input di sebelah kiri.
              </p>
              <p>
                2. <strong>Otomatisasi Lokasi</strong>: Jika Anda saat ini sedang berada langsung di kantor, Anda cukup menekan tombol <strong>"Gunakan Lokasi GPS Saya Saat Ini"</strong> untuk merekam koordinat secara instan.
              </p>
              <p>
                3. <strong>Atur Radius Batas</strong>: Masukkan batas absensi dalam satuan meter. Nilai standar adalah <strong>100 Meter</strong>. Batas ini dihitung secara matematis presisi menggunakan rumus Haversine di sisi klien karyawan.
              </p>
              <p style={{ marginTop: "8px", borderTop: "1px solid var(--border-glass)", paddingTop: "12px", color: "var(--text-muted)", fontSize: "0.75rem" }}>
                *Sistem Geofencing presisi tinggi kami akan mengunci tombol Clock-In karyawan jika jarak terhitung melebihi ambang batas radius yang dikonfigurasikan di atas.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 2. Tab view: MANAGE EMPLOYEES */}
      {activeTab === "admin-employees" && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "24px", alignItems: "start" }}>
          
          {/* Add Employee Form */}
          <div className="glass-card" style={{ padding: "32px", animation: "slideUp 0.4s ease-out" }}>
            <h3 style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "1.2rem", color: "white", borderBottom: "1px solid var(--border-glass)", paddingBottom: "12px", marginBottom: "24px" }}>
              <UserPlus size={20} color="var(--accent-primary)" />
              Daftarkan Karyawan Baru
            </h3>

            {empMessage.text && (
              <div className={`badge ${
                empMessage.type === "success" 
                  ? "badge-success" 
                  : empMessage.type === "error" 
                    ? "badge-error" 
                    : "badge-info"
              }`} style={{ 
                width: "100%", 
                padding: "10px 14px", 
                borderRadius: "var(--radius-sm)", 
                marginBottom: "20px",
                justifyContent: "flex-start",
                textTransform: "none",
                fontSize: "0.8rem",
                fontWeight: "500"
              }}>
                {empMessage.text}
              </div>
            )}

            <form onSubmit={handleAddEmployee}>
              <div className="form-group">
                <label className="form-label">Nama Lengkap Karyawan</label>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="Nama Lengkap" 
                  value={newEmpName} 
                  onChange={(e) => setNewEmpName(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Email Karyawan</label>
                <input 
                  type="email" 
                  className="form-input" 
                  placeholder="karyawan@perusahaan.com" 
                  value={newEmpEmail} 
                  onChange={(e) => setNewEmpEmail(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Password Sementara</label>
                <input 
                  type="password" 
                  className="form-input" 
                  placeholder="Minimal 6 karakter" 
                  value={newEmpPassword} 
                  onChange={(e) => setNewEmpPassword(e.target.value)}
                  required
                />
              </div>

              <div className="form-group" style={{ marginBottom: "28px" }}>
                <label className="form-label">Peran Akun (Role)</label>
                <select 
                  className="form-select" 
                  value={newEmpRole} 
                  onChange={(e) => setNewEmpRole(e.target.value)}
                  style={{ height: "46px" }}
                >
                  <option value="employee">Staff / Karyawan (Punch In/Out)</option>
                  <option value="admin">Administrator (Akses Dashboard Admin)</option>
                </select>
              </div>

              <button 
                type="submit" 
                disabled={empLoading}
                className="btn btn-primary btn-glow-pulse" 
                style={{ width: "100%", padding: "12px", gap: "8px" }}
              >
                {empLoading ? "Mendaftarkan..." : "Daftar Akun Karyawan"}
              </button>
            </form>
          </div>

          {/* Registered Accounts list */}
          <div className="glass-card" style={{ padding: "32px", minHeight: "440px" }}>
            <h3 style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "1.2rem", color: "white", borderBottom: "1px solid var(--border-glass)", paddingBottom: "12px", marginBottom: "24px" }}>
              <Users size={20} color="var(--accent-primary)" />
              Daftar Pengguna Terdaftar ({allUsers.length})
            </h3>

            {logsLoading ? (
              <div style={{ padding: "40px 0", textAlign: "center", color: "var(--text-secondary)" }}>
                Memuat data karyawan...
              </div>
            ) : allUsers.length > 0 ? (
              <div className="table-responsive">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Nama</th>
                      <th>Email</th>
                      <th>Peran</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allUsers.map((u) => (
                      <tr key={u.uid}>
                        <td style={{ fontWeight: "600" }}>{u.displayName}</td>
                        <td>{u.email}</td>
                        <td>
                          {u.role === "admin" ? (
                            <span className="badge badge-info" style={{ fontSize: "0.65rem", padding: "2px 8px" }}>
                              <Shield size={10} style={{ marginRight: "2px" }} />
                              Admin
                            </span>
                          ) : (
                            <span className="badge badge-success" style={{ fontSize: "0.65rem", padding: "2px 8px" }}>
                              <User size={10} style={{ marginRight: "2px" }} />
                              Staff
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div style={{ padding: "40px 0", textAlign: "center", color: "var(--text-muted)" }}>
                Belum ada pengguna terdaftar di database.
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. Tab view: LOGS MONITORING & STATISTICS */}
      {activeTab === "admin-dashboard" && (
        <div>
          {/* Dashboard Quick Stats */}
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: "20px",
            marginBottom: "32px"
          }}>
            {/* Stat 1 */}
            <div className="glass-card" style={{ padding: "20px 24px", display: "flex", alignItems: "center", gap: "16px" }}>
              <div style={{ background: "rgba(139,92,246,0.1)", borderRadius: "10px", padding: "12px", display: "flex" }}>
                <Users size={24} color="var(--accent-primary)" />
              </div>
              <div>
                <span style={{ display: "block", fontSize: "0.75rem", color: "var(--text-secondary)", textTransform: "uppercase" }}>Total Karyawan</span>
                <span style={{ fontSize: "1.6rem", fontWeight: "800", color: "white" }}>{stats.totalEmployees}</span>
              </div>
            </div>

            {/* Stat 2 */}
            <div className="glass-card" style={{ padding: "20px 24px", display: "flex", alignItems: "center", gap: "16px" }}>
              <div style={{ background: "rgba(16,185,129,0.1)", borderRadius: "10px", padding: "12px", display: "flex" }}>
                <Calendar size={24} color="var(--accent-success)" />
              </div>
              <div>
                <span style={{ display: "block", fontSize: "0.75rem", color: "var(--text-secondary)", textTransform: "uppercase" }}>Hadir Hari Ini</span>
                <span style={{ fontSize: "1.6rem", fontWeight: "800", color: "white" }}>{stats.presentToday}</span>
              </div>
            </div>

            {/* Stat 3 */}
            <div className="glass-card" style={{ padding: "20px 24px", display: "flex", alignItems: "center", gap: "16px" }}>
              <div style={{ background: "rgba(245,158,11,0.1)", borderRadius: "10px", padding: "12px", display: "flex" }}>
                <MapPin size={24} color="var(--accent-warning)" />
              </div>
              <div>
                <span style={{ display: "block", fontSize: "0.75rem", color: "var(--text-secondary)", textTransform: "uppercase" }}>Rerata Jarak Absen</span>
                <span style={{ fontSize: "1.6rem", fontWeight: "800", color: "white" }}>
                  {stats.avgDistance > 0 ? `${stats.avgDistance.toFixed(1)}m` : "-"}
                </span>
              </div>
            </div>
          </div>

          {/* Logs List & Filters Panel */}
          <div className="glass-card" style={{ padding: "28px" }}>
            
            {/* Header and Controls */}
            <div style={{ 
              display: "flex", 
              justifyContent: "space-between", 
              alignItems: "center", 
              flexWrap: "wrap", 
              gap: "16px",
              marginBottom: "24px",
              borderBottom: "1px solid var(--border-glass)",
              paddingBottom: "16px"
            }}>
              <h3 style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "1.2rem", color: "white", margin: 0 }}>
                <FileText size={20} color="var(--accent-primary)" />
                Monitor Real-Time Presensi Karyawan
              </h3>

              <button 
                onClick={() => setRefreshTrigger(prev => prev + 1)}
                disabled={logsLoading}
                className="btn btn-secondary"
                style={{ padding: "8px 14px", fontSize: "0.8rem", gap: "6px" }}
              >
                <RefreshCw size={14} style={{ animation: logsLoading ? "rotateRadar 1.5s linear infinite" : "" }} />
                Segarkan Data
              </button>
            </div>

            {/* Filtering Form */}
            <div style={{ 
              display: "flex", 
              gap: "16px", 
              marginBottom: "20px",
              flexWrap: "wrap"
            }}>
              {/* Search input */}
              <div style={{ position: "relative", flex: 2, minWidth: "240px" }}>
                <Search size={18} color="var(--text-muted)" style={{ position: "absolute", left: "14px", top: "14px" }} />
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="Cari berdasarkan nama staff atau email..." 
                  value={searchName} 
                  onChange={(e) => setSearchName(e.target.value)}
                  style={{ paddingLeft: "42px" }}
                />
              </div>

              {/* Date Filter */}
              <div style={{ position: "relative", flex: 1, minWidth: "160px" }}>
                <Calendar size={18} color="var(--text-muted)" style={{ position: "absolute", left: "14px", top: "14px" }} />
                <input 
                  type="date" 
                  className="form-input" 
                  value={filterDate} 
                  onChange={(e) => setFilterDate(e.target.value)}
                  style={{ paddingLeft: "42px", height: "46px" }}
                />
              </div>
            </div>

            {/* Table */}
            {logsLoading ? (
              <div style={{ padding: "60px 0", textAlign: "center", color: "var(--text-secondary)" }}>
                Memuat database logs...
              </div>
            ) : filteredLogs.length > 0 ? (
              <div className="table-responsive">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Karyawan</th>
                      <th>Tanggal</th>
                      <th>Jam Masuk</th>
                      <th>Jarak (Masuk)</th>
                      <th>Foto Masuk</th>
                      <th>Jam Pulang</th>
                      <th>Jarak (Pulang)</th>
                      <th>Foto Pulang</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredLogs.map((log) => {
                      const id = `${log.uid}_${log.date}`;
                      return (
                        <tr key={id}>
                          <td>
                            <div style={{ display: "flex", flexDirection: "column" }}>
                              <span style={{ fontWeight: "600", color: "white" }}>{log.employeeName}</span>
                              <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>{log.employeeEmail}</span>
                            </div>
                          </td>
                          <td style={{ fontWeight: "500" }}>{log.date}</td>
                          <td style={{ color: "var(--accent-success)", fontWeight: "600" }}>{log.clockInTime}</td>
                          <td style={{ fontSize: "0.85rem" }}>
                            {log.clockInDistance ? `${log.clockInDistance.toFixed(1)} m` : "-"}
                          </td>
                          <td>
                            {log.clockInPhoto ? (
                              <button 
                                onClick={() => setActivePhoto(log.clockInPhoto)}
                                className="btn btn-secondary" 
                                style={{ padding: "4px 8px", fontSize: "0.75rem", gap: "4px" }}
                              >
                                <Eye size={12} />
                                Lihat
                              </button>
                            ) : "-"}
                          </td>
                          <td style={{ color: "var(--accent-error)", fontWeight: "600" }}>{log.clockOutTime || "-"}</td>
                          <td style={{ fontSize: "0.85rem" }}>
                            {log.clockOutDistance ? `${log.clockOutDistance.toFixed(1)} m` : "-"}
                          </td>
                          <td>
                            {log.clockOutPhoto ? (
                              <button 
                                onClick={() => setActivePhoto(log.clockOutPhoto)}
                                className="btn btn-secondary" 
                                style={{ padding: "4px 8px", fontSize: "0.75rem", gap: "4px" }}
                              >
                                <Eye size={12} />
                                Lihat
                              </button>
                            ) : "-"}
                          </td>
                          <td>
                            <span className="badge badge-success">{log.status}</span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div style={{ padding: "60px 0", textAlign: "center", color: "var(--text-muted)" }}>
                {searchName || filterDate 
                  ? "Tidak ada logs absensi yang cocok dengan filter pencarian Anda." 
                  : "Belum ada logs absensi yang tercatat hari ini."
                }
              </div>
            )}
          </div>
        </div>
      )}

      {/* Selfie Photo lightbox */}
      {activePhoto && (
        <div className="modal-overlay" onClick={() => setActivePhoto(null)}>
          <div className="modal-content glass-card glow" style={{ maxWidth: "440px", overflow: "hidden" }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 style={{ margin: 0, fontSize: "1rem" }}>Pratinjau Foto Absensi Karyawan</h3>
              <button onClick={() => setActivePhoto(null)} className="modal-close">
                <X size={20} />
              </button>
            </div>
            <div style={{ padding: "20px", background: "#06070c" }}>
              <img 
                src={activePhoto} 
                alt="Selfie Attendance" 
                style={{ width: "100%", borderRadius: "var(--radius-md)", border: "1px solid var(--border-glass)", display: "block" }}
              />
            </div>
            <div style={{ padding: "12px", display: "flex", justifyContent: "flex-end", background: "rgba(255,255,255,0.02)" }}>
              <button onClick={() => setActivePhoto(null)} className="btn btn-secondary" style={{ padding: "6px 16px", fontSize: "0.8rem" }}>
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
