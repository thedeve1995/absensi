import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { KeyRound, Mail, AlertCircle, ArrowRight, User } from "lucide-react";
import { collection, getDocs, limit, query } from "firebase/firestore";
import { db } from "../firebase/config";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [isSystemEmpty, setIsSystemEmpty] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const { login, register } = useAuth();

  useEffect(() => {
    async function checkSystemEmpty() {
      try {
        const q = query(collection(db, "users"), limit(1));
        const snap = await getDocs(q);
        if (snap.empty) {
          setIsSystemEmpty(true);
        } else {
          setIsSystemEmpty(false);
        }
      } catch (err) {
        console.error("Gagal memeriksa status pengguna:", err);
      }
    }
    checkSystemEmpty();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (isSystemEmpty) {
        if (!name.trim()) {
          throw new Error("Nama lengkap wajib diisi.");
        }
        await register(email, password, name, "admin");
      } else {
        await login(email, password);
      }
    } catch (err) {
      console.error(err);
      let errMsg = "Terjadi kesalahan. Silakan coba lagi.";
      if (err.code === "auth/user-not-found" || err.code === "auth/wrong-password") {
        errMsg = "Email atau password salah.";
      } else if (err.code === "auth/email-already-in-use") {
        errMsg = "Email sudah terdaftar.";
      } else if (err.code === "auth/weak-password") {
        errMsg = "Password terlalu lemah (minimal 6 karakter).";
      } else if (err.code === "auth/invalid-email") {
        errMsg = "Format email tidak valid.";
      } else if (err.message) {
        errMsg = err.message;
      }
      setError(errMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-center" style={{ 
      flex: 1, 
      padding: "40px 20px", 
      background: "radial-gradient(circle at center, #111324 0%, #06070c 100%)",
      minHeight: "100vh"
    }}>
      <div className="glass-card glow" style={{ 
        width: "100%", 
        maxWidth: "440px",
        padding: "40px",
        borderRadius: "var(--radius-lg)",
        animation: "slideUp 0.6s cubic-bezier(0.16, 1, 0.3, 1)"
      }}>
        {/* Brand */}
        <div style={{ textAlign: "center", marginBottom: "32px" }}>
          <div style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            background: "linear-gradient(135deg, var(--accent-primary) 0%, #7c3aed 100%)",
            width: "56px",
            height: "56px",
            borderRadius: "16px",
            boxShadow: "0 8px 24px -4px rgba(139, 92, 246, 0.5)",
            marginBottom: "16px"
          }}>
            {isSystemEmpty ? (
              <User size={26} color="white" />
            ) : (
              <KeyRound size={26} color="white" />
            )}
          </div>
          <h2 style={{ fontSize: "1.8rem", fontWeight: "800", color: "#fff", marginBottom: "4px" }}>
            Aplikasi ABSENSI<span style={{ color: "var(--accent-primary)" }}>GPS</span>
          </h2>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem" }}>
            {isSystemEmpty ? "Inisialisasi Akun Administrator Pertama" : "Portal Presensi Karyawan & Dashboard Monitor"}
          </p>
        </div>

        {/* Info Banner */}
        <div style={{
          background: isSystemEmpty ? "rgba(16, 185, 129, 0.05)" : "rgba(139, 92, 246, 0.05)",
          border: isSystemEmpty ? "1px solid rgba(16, 185, 129, 0.2)" : "1px solid rgba(139, 92, 246, 0.15)",
          borderRadius: "var(--radius-sm)",
          padding: "12px 16px",
          marginBottom: "24px",
          fontSize: "0.78rem",
          color: "var(--text-secondary)",
          textAlign: "left"
        }}>
          {isSystemEmpty ? (
            <span><strong>Selamat Datang!</strong> Belum ada akun terdaftar di sistem. Silakan buat akun <strong>Administrator Utama</strong> pertama Anda di bawah ini.</span>
          ) : (
            <span><strong>Sistem Invite-Only</strong>: Pendaftaran akun karyawan hanya dapat didaftarkan langsung oleh Administrator melalui dashboard admin.</span>
          )}
        </div>

        {/* Errors display */}
        {error && (
          <div className="badge badge-error" style={{ 
            width: "100%", 
            padding: "12px", 
            borderRadius: "var(--radius-sm)",
            marginBottom: "20px",
            justifyContent: "flex-start",
            textTransform: "none",
            fontSize: "0.8rem",
            fontWeight: "500",
            gap: "8px"
          }}>
            <AlertCircle size={16} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        {/* Auth Form */}
        <form onSubmit={handleSubmit}>
          {isSystemEmpty && (
            <div className="form-group">
              <label className="form-label">Nama Lengkap Administrator</label>
              <div style={{ position: "relative" }}>
                <User size={18} color="var(--text-muted)" style={{ position: "absolute", left: "14px", top: "14px" }} />
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="Nama Lengkap" 
                  value={name} 
                  onChange={(e) => setName(e.target.value)}
                  style={{ paddingLeft: "42px" }}
                  required
                />
              </div>
            </div>
          )}

          <div className="form-group">
            <label className="form-label">{isSystemEmpty ? "Email Administrator" : "Alamat Email"}</label>
            <div style={{ position: "relative" }}>
              <Mail size={18} color="var(--text-muted)" style={{ position: "absolute", left: "14px", top: "14px" }} />
              <input 
                type="email" 
                className="form-input" 
                placeholder="nama@perusahaan.com" 
                value={email} 
                onChange={(e) => setEmail(e.target.value)}
                style={{ paddingLeft: "42px" }}
                required
              />
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: "28px" }}>
            <label className="form-label">{isSystemEmpty ? "Password Administrator" : "Password"}</label>
            <div style={{ position: "relative" }}>
              <KeyRound size={18} color="var(--text-muted)" style={{ position: "absolute", left: "14px", top: "14px" }} />
              <input 
                type="password" 
                className="form-input" 
                placeholder="••••••••" 
                value={password} 
                onChange={(e) => setPassword(e.target.value)}
                style={{ paddingLeft: "42px" }}
                required
              />
            </div>
          </div>

          <button 
            type="submit" 
            className="btn btn-primary btn-glow-pulse" 
            disabled={loading}
            style={{ width: "100%", padding: "14px", gap: "10px", fontSize: "1rem" }}
          >
            {loading ? (
              <div style={{
                width: "20px",
                height: "20px",
                border: "2px solid rgba(255,255,255,0.3)",
                borderTopColor: "#fff",
                borderRadius: "50%",
                animation: "rotateRadar 0.6s linear infinite"
              }} />
            ) : (
              <>
                {isSystemEmpty ? "Daftar Administrator" : "Masuk ke Akun"}
                <ArrowRight size={18} />
              </>
            )}
          </button>
        </form>

        {/* Demo Hint */}
        <div style={{ 
          marginTop: "28px", 
          paddingTop: "16px", 
          borderTop: "1px solid var(--border-glass)", 
          textAlign: "center",
          fontSize: "0.75rem",
          color: "var(--text-muted)",
          display: "flex",
          flexDirection: "column",
          gap: "4px"
        }}>
          <span>Aplikasi diuji di radius 100m dari koordinat kantor.</span>
        </div>
      </div>
    </div>
  );
}
