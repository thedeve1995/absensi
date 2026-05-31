import React, { useState, useEffect } from "react";
import { doc, getDoc, setDoc, updateDoc, collection, query, where, getDocs, orderBy, limit } from "firebase/firestore";
import { db } from "../firebase/config";
import { useAuth } from "../context/AuthContext";
import RadarIndicator from "../components/RadarIndicator";
import SelfieCamera from "../components/SelfieCamera";
import { LogIn, LogOut, Clock, Calendar, History, Eye, MapPin, AlertCircle, Sparkles, X } from "lucide-react";
import confetti from "canvas-confetti";

export default function EmployeeDashboard({ activeTab }) {
  const { currentUser } = useAuth();
  
  // Clock state
  const [time, setTime] = useState(new Date());
  
  // Geolocation states
  const [coords, setCoords] = useState(null);
  const [distance, setDistance] = useState(null);
  const [inRange, setInRange] = useState(false);
  const [gpsError, setGpsError] = useState("");
  const [gpsLoading, setGpsLoading] = useState(true);

  // Office Geofence configuration
  const [officeConfig, setOfficeConfig] = useState({
    latitude: -6.200000, // Default: Jakarta center
    longitude: 106.816666,
    radius: 100
  });

  // Attendance log states
  const [todayLog, setTodayLog] = useState(null);
  const [personalHistory, setPersonalHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  // Camera states
  const [showCamera, setShowCamera] = useState(false);
  const [cameraMode, setCameraMode] = useState(""); // "in" or "out"
  const [cameraLoading, setCameraLoading] = useState(false);

  // View Photo states
  const [activePhotoModal, setActivePhotoModal] = useState(null);

  // Update clock every second
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // 1. Fetch Office Geofence Configuration from Firestore
  useEffect(() => {
    async function fetchOfficeSettings() {
      try {
        const docRef = doc(db, "settings", "office");
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setOfficeConfig(docSnap.data());
        }
      } catch (error) {
        console.error("Error fetching office config:", error);
      }
    }
    fetchOfficeSettings();
  }, [activeTab]);

  // 2. Continuous high-accuracy GPS tracking
  useEffect(() => {
    if (!navigator.geolocation) {
      setGpsError("Browser Anda tidak mendukung deteksi lokasi (Geolocation).");
      setGpsLoading(false);
      return;
    }

    setGpsLoading(true);

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const currentCoords = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude
        };
        setCoords(currentCoords);
        setGpsError("");
        setGpsLoading(false);
      },
      (error) => {
        console.error("GPS watch error:", error);
        let errorMsg = "Gagal mendapatkan lokasi GPS.";
        if (error.code === error.PERMISSION_DENIED) {
          errorMsg = "Izin lokasi ditolak. Harap izinkan akses lokasi pada browser Anda untuk dapat melakukan absensi.";
        } else if (error.code === error.POSITION_UNAVAILABLE) {
          errorMsg = "Informasi lokasi tidak tersedia saat ini. Periksa koneksi atau GPS Anda.";
        } else if (error.code === error.TIMEOUT) {
          errorMsg = "Koneksi lokasi habis (Timeout). Silakan muat ulang halaman.";
        }
        setGpsError(errorMsg);
        setGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  // 3. Compute distance when coords or office configuration changes
  useEffect(() => {
    if (!coords || !officeConfig) return;

    const dist = getHaversineDistance(coords, officeConfig);
    setDistance(dist);
    setInRange(dist <= officeConfig.radius);
  }, [coords, officeConfig]);

  // 4. Fetch today's attendance status & employee history
  const fetchTodayStatusAndHistory = async () => {
    if (!currentUser) return;
    setHistoryLoading(true);

    const todayDateStr = getFormattedDate(new Date()); // YYYY-MM-DD
    const docId = `${currentUser.uid}_${todayDateStr}`;

    try {
      // Fetch today's attendance log
      const logDocRef = doc(db, "logs", docId);
      const logDoc = await getDoc(logDocRef);
      if (logDoc.exists()) {
        setTodayLog(logDoc.data());
      } else {
        setTodayLog(null);
      }

      // Fetch personal history
      const logsRef = collection(db, "logs");
      const q = query(
        logsRef,
        where("uid", "==", currentUser.uid),
        orderBy("date", "desc"),
        limit(20)
      );
      
      const querySnapshot = await getDocs(q);
      const historyList = [];
      querySnapshot.forEach((doc) => {
        historyList.push(doc.data());
      });
      setPersonalHistory(historyList);
    } catch (err) {
      console.error("Error fetching logs:", err);
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    fetchTodayStatusAndHistory();
  }, [currentUser, activeTab]);

  // Haversine distance algorithm
  function getHaversineDistance(coords1, coords2) {
    const R = 6371000; // Earth radius in meters
    const dLat = ((coords2.latitude - coords1.latitude) * Math.PI) / 180;
    const dLon = ((coords2.longitude - coords1.longitude) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((coords1.latitude * Math.PI) / 180) *
        Math.cos((coords2.latitude * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const d = R * c; // Distance in meters
    return d;
  }

  // Get date key string formatted YYYY-MM-DD
  function getFormattedDate(d) {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  // Triggers camera modal
  const openCameraModal = (mode) => {
    setCameraMode(mode);
    setShowCamera(true);
  };

  // Perform Check In / Check Out with Selfie confirmation
  const handlePhotoCapture = async (photoBase64) => {
    setShowCamera(false);
    setCameraLoading(true);

    const now = new Date();
    const timeStr = now.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    const dateStr = getFormattedDate(now);
    const docId = `${currentUser.uid}_${dateStr}`;

    const logDocRef = doc(db, "logs", docId);

    try {
      if (cameraMode === "in") {
        // Clock In logic
        const clockInData = {
          uid: currentUser.uid,
          employeeName: currentUser.displayName,
          employeeEmail: currentUser.email,
          date: dateStr,
          clockInTime: timeStr,
          clockInPhoto: photoBase64,
          clockInDistance: distance,
          clockInCoords: {
            latitude: coords.latitude,
            longitude: coords.longitude
          },
          status: "Hadir",
          clockOutTime: null,
          clockOutPhoto: null,
          clockOutDistance: null,
          clockOutCoords: null
        };
        
        await setDoc(logDocRef, clockInData);
        
        // Trigger confetti for checking in
        triggerConfettiSuccess();
        
      } else {
        // Clock Out logic
        const clockOutData = {
          clockOutTime: timeStr,
          clockOutPhoto: photoBase64,
          clockOutDistance: distance,
          clockOutCoords: {
            latitude: coords.latitude,
            longitude: coords.longitude
          }
        };

        await updateDoc(logDocRef, clockOutData);
        triggerConfettiSuccess();
      }

      // Re-fetch attendance states
      await fetchTodayStatusAndHistory();

    } catch (error) {
      console.error("Attendance submission failed:", error);
      alert("Gagal mencatat absensi. Pastikan koneksi database Anda aktif.");
    } finally {
      setCameraLoading(false);
    }
  };

  const triggerConfettiSuccess = () => {
    confetti({
      particleCount: 120,
      spread: 70,
      origin: { y: 0.6 },
      colors: ["#8b5cf6", "#ec4899", "#10b981"]
    });
  };

  return (
    <div className="container" style={{ animation: "fadeIn 0.5s ease-out" }}>
      
      {/* Date & Time Header Widget */}
      <div className="glass-card" style={{ 
        padding: "24px 32px", 
        marginBottom: "24px",
        display: "flex", 
        justifyContent: "space-between", 
        alignItems: "center",
        flexWrap: "wrap",
        gap: "16px",
        background: "linear-gradient(135deg, rgba(27, 30, 50, 0.7) 0%, rgba(18, 20, 32, 0.7) 100%)"
      }}>
        <div>
          <span style={{ fontSize: "0.85rem", color: "var(--text-secondary)", display: "flex", alignItems: "center", gap: "6px" }}>
            <Calendar size={14} color="var(--accent-primary)" />
            {time.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
          </span>
          <h2 style={{ fontSize: "1.5rem", marginTop: "4px", color: "white" }}>
            Selamat Datang, {currentUser.displayName}!
          </h2>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div style={{
            background: "rgba(0, 0, 0, 0.4)",
            border: "1px solid var(--border-glass)",
            padding: "8px 20px",
            borderRadius: "var(--radius-sm)",
            display: "flex",
            alignItems: "center",
            gap: "12px"
          }}>
            <Clock size={20} color="var(--accent-primary)" style={{ animation: "pulseActive 3s infinite" }} />
            <span style={{ 
              fontSize: "1.6rem", 
              fontFamily: "monospace", 
              fontWeight: "700",
              color: "white",
              letterSpacing: "1px"
            }}>
              {time.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
            </span>
          </div>
        </div>
      </div>

      {activeTab === "employee-clock" ? (
        /* CLOCK IN/OUT DASHBOARD VIEW */
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
          gap: "24px"
        }}>
          
          {/* Radar Proximity tracker */}
          <div>
            <RadarIndicator 
              distance={distance}
              inRange={inRange}
              loading={gpsLoading}
              coordinates={coords}
              officeLocation={officeConfig}
              allowedRadius={officeConfig.radius}
            />
            {gpsError && (
              <div className="badge badge-error" style={{
                width: "100%",
                padding: "12px",
                borderRadius: "var(--radius-sm)",
                marginTop: "16px",
                justifyContent: "flex-start",
                textTransform: "none",
                fontSize: "0.8rem",
                fontWeight: "500",
                gap: "8px"
              }}>
                <AlertCircle size={18} style={{ flexShrink: 0 }} />
                <span>{gpsError}</span>
              </div>
            )}
          </div>

          {/* Punch Card Controls */}
          <div className="glass-card" style={{ 
            padding: "28px", 
            display: "flex", 
            flexDirection: "column",
            justifyContent: "space-between",
            minHeight: "420px"
          }}>
            <div style={{ width: "100%" }}>
              <h3 style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "1.2rem", color: "white", borderBottom: "1px solid var(--border-glass)", paddingBottom: "12px", marginBottom: "20px" }}>
                <Clock size={20} color="var(--accent-primary)" />
                Kartu Absensi Harian
              </h3>

              {/* Status Log indicators */}
              <div style={{ display: "flex", flexDirection: "column", gap: "16px", marginBottom: "24px" }}>
                {/* Clock In info */}
                <div style={{ 
                  background: "rgba(255,255,255,0.015)",
                  border: "1px solid var(--border-glass)",
                  borderRadius: "var(--radius-md)",
                  padding: "16px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center"
                }}>
                  <div>
                    <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)", display: "block" }}>ABSEN MASUK (CLOCK IN)</span>
                    <span style={{ fontSize: "1.1rem", fontWeight: "700", color: todayLog ? "white" : "var(--text-muted)" }}>
                      {todayLog?.clockInTime || "-- : --"}
                    </span>
                  </div>
                  {todayLog ? (
                    <span className="badge badge-success">Sudah Absen</span>
                  ) : (
                    <span className="badge badge-warning">Belum Absen</span>
                  )}
                </div>

                {/* Clock Out info */}
                <div style={{ 
                  background: "rgba(255,255,255,0.015)",
                  border: "1px solid var(--border-glass)",
                  borderRadius: "var(--radius-md)",
                  padding: "16px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center"
                }}>
                  <div>
                    <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)", display: "block" }}>ABSEN PULANG (CLOCK OUT)</span>
                    <span style={{ fontSize: "1.1rem", fontWeight: "700", color: todayLog?.clockOutTime ? "white" : "var(--text-muted)" }}>
                      {todayLog?.clockOutTime || "-- : --"}
                    </span>
                  </div>
                  {todayLog?.clockOutTime ? (
                    <span className="badge badge-success">Selesai Kerja</span>
                  ) : todayLog ? (
                    <span className="badge badge-info">Aktif Bekerja</span>
                  ) : (
                    <span className="badge badge-warning">Belum Absen</span>
                  )}
                </div>
              </div>
            </div>

            {/* Attendance Buttons */}
            <div style={{ display: "flex", flexDirection: "column", gap: "12px", width: "100%" }}>
              {cameraLoading && (
                <div className="flex-center" style={{ gap: "8px", color: "var(--text-secondary)", fontSize: "0.85rem", margin: "8px 0" }}>
                  <div style={{
                    width: "16px",
                    height: "16px",
                    border: "2px solid rgba(255,255,255,0.3)",
                    borderTopColor: "var(--accent-primary)",
                    borderRadius: "50%",
                    animation: "rotateRadar 0.6s linear infinite"
                  }} />
                  Menyimpan Absensi Anda...
                </div>
              )}

              {/* CLOCK IN ACTION BUTTON */}
              {!todayLog ? (
                <button 
                  onClick={() => openCameraModal("in")}
                  disabled={!inRange || gpsLoading || !!gpsError || cameraLoading}
                  className="btn btn-primary btn-glow-pulse"
                  style={{ padding: "16px", fontSize: "1rem", gap: "10px" }}
                >
                  <LogIn size={20} />
                  PUNCH IN (MASUK KERJA)
                </button>
              ) : (
                <button 
                  disabled
                  className="btn btn-secondary"
                  style={{ padding: "16px", fontSize: "1rem", gap: "10px", borderColor: "rgba(16, 185, 129, 0.3)" }}
                >
                  <Sparkles size={18} color="var(--accent-success)" />
                  PRESENSI MASUK TERCATAT
                </button>
              )}

              {/* CLOCK OUT ACTION BUTTON */}
              {todayLog && !todayLog.clockOutTime ? (
                <button 
                  onClick={() => openCameraModal("out")}
                  disabled={!inRange || gpsLoading || !!gpsError || cameraLoading}
                  className="btn btn-error btn-glow-pulse"
                  style={{ padding: "16px", fontSize: "1rem", gap: "10px" }}
                >
                  <LogOut size={20} />
                  PUNCH OUT (PULANG KERJA)
                </button>
              ) : (
                todayLog && todayLog.clockOutTime && (
                  <button 
                    disabled
                    className="btn btn-secondary"
                    style={{ padding: "16px", fontSize: "1rem", gap: "10px" }}
                  >
                    ABSENSI HARI INI SELESAI
                  </button>
                )
              )}

              {/* GPS restriction instructions */}
              {!inRange && !gpsLoading && !gpsError && (
                <div style={{ display: "flex", gap: "6px", alignItems: "flex-start", padding: "8px", background: "rgba(239, 68, 68, 0.05)", border: "1px solid rgba(239, 68, 68, 0.15)", borderRadius: "var(--radius-sm)", marginTop: "4px" }}>
                  <AlertCircle size={14} color="var(--accent-error)" style={{ flexShrink: 0, marginTop: "2px" }} />
                  <span style={{ fontSize: "0.75rem", color: "var(--accent-error)", textAlign: "left" }}>
                    Tombol dikunci karena Anda berada di luar radius kantor ({officeConfig.radius}m). Silakan dekati area kantor untuk melakukan absensi.
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* PERSONAL ATTENDANCE LOGS HISTORY */
        <div className="glass-card" style={{ padding: "28px", animation: "slideUp 0.4s ease-out" }}>
          <h3 style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "1.2rem", color: "white", marginBottom: "20px" }}>
            <History size={20} color="var(--accent-primary)" />
            Riwayat Presensi Anda (20 Absensi Terakhir)
          </h3>

          {historyLoading ? (
            <div style={{ padding: "40px 0", textAlign: "center", color: "var(--text-secondary)" }}>
              Memuat riwayat log...
            </div>
          ) : personalHistory.length > 0 ? (
            <div className="table-responsive">
              <table className="table">
                <thead>
                  <tr>
                    <th>Tanggal</th>
                    <th>Jam Masuk</th>
                    <th>Foto Masuk</th>
                    <th>Jarak (Masuk)</th>
                    <th>Jam Pulang</th>
                    <th>Foto Pulang</th>
                    <th>Jarak (Pulang)</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {personalHistory.map((log) => (
                    <tr key={log.date}>
                      <td style={{ fontWeight: "600" }}>{log.date}</td>
                      <td style={{ color: "var(--accent-success)", fontWeight: "600" }}>{log.clockInTime}</td>
                      <td>
                        {log.clockInPhoto ? (
                          <button 
                            onClick={() => setActivePhotoModal(log.clockInPhoto)}
                            className="btn btn-secondary" 
                            style={{ padding: "4px 8px", fontSize: "0.75rem", gap: "4px" }}
                          >
                            <Eye size={12} /> Lihat
                          </button>
                        ) : "N/A"}
                      </td>
                      <td>{log.clockInDistance ? `${log.clockInDistance.toFixed(1)} m` : "-"}</td>
                      <td style={{ color: "var(--accent-error)", fontWeight: "600" }}>{log.clockOutTime || "-"}</td>
                      <td>
                        {log.clockOutPhoto ? (
                          <button 
                            onClick={() => setActivePhotoModal(log.clockOutPhoto)}
                            className="btn btn-secondary" 
                            style={{ padding: "4px 8px", fontSize: "0.75rem", gap: "4px" }}
                          >
                            <Eye size={12} /> Lihat
                          </button>
                        ) : "-"}
                      </td>
                      <td>{log.clockOutDistance ? `${log.clockOutDistance.toFixed(1)} m` : "-"}</td>
                      <td>
                        <span className="badge badge-success">{log.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div style={{ padding: "60px 0", textAlign: "center", color: "var(--text-muted)" }}>
              Belum ada riwayat absensi tercatat pada akun ini.
            </div>
          )}
        </div>
      )}

      {/* Selfie Camera Overlay Modal */}
      {showCamera && (
        <SelfieCamera 
          onCapture={handlePhotoCapture} 
          onClose={() => setShowCamera(false)} 
        />
      )}

      {/* Selfie Photo Lightbox Modal */}
      {activePhotoModal && (
        <div className="modal-overlay" onClick={() => setActivePhotoModal(null)}>
          <div className="modal-content glass-card glow" style={{ maxWidth: "440px", overflow: "hidden" }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 style={{ margin: 0, fontSize: "1rem" }}>Pratinjau Foto Absensi</h3>
              <button onClick={() => setActivePhotoModal(null)} className="modal-close">
                <X size={20} />
              </button>
            </div>
            <div style={{ padding: "20px", background: "#06070c" }}>
              <img 
                src={activePhotoModal} 
                alt="Selfie Attendance" 
                style={{ width: "100%", borderRadius: "var(--radius-md)", border: "1px solid var(--border-glass)", display: "block" }}
              />
            </div>
            <div style={{ padding: "12px", display: "flex", justifyContent: "flex-end", background: "rgba(255,255,255,0.02)" }}>
              <button onClick={() => setActivePhotoModal(null)} className="btn btn-secondary" style={{ padding: "6px 16px", fontSize: "0.8rem" }}>
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
