import React from "react";
import { LogOut, MapPin, Shield, User, Clock, Settings, FileText, Users } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Navbar({ activeTab, setActiveTab }) {
  const { currentUser, logout } = useAuth();

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error("Failed to log out", error);
    }
  };

  if (!currentUser) return null;

  const isAdmin = currentUser.role === "admin";

  return (
    <nav className="glass-card" style={{
      margin: "16px 24px",
      borderRadius: "var(--radius-md)",
      padding: "12px 24px",
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      zIndex: 100,
      border: "1px solid var(--border-glass)",
      background: "rgba(18, 20, 32, 0.8)",
      backdropFilter: "blur(16px)"
    }}>
      {/* Brand logo */}
      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
        <div style={{
          background: "linear-gradient(135deg, var(--accent-primary) 0%, #7c3aed 100%)",
          borderRadius: "10px",
          padding: "8px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          boxShadow: "0 0 15px -3px rgba(139, 92, 246, 0.5)"
        }}>
          <MapPin size={20} color="white" style={{ animation: "pulseActive 2s infinite" }} />
        </div>
        <div>
          <span style={{ 
            fontFamily: "var(--font-display)", 
            fontWeight: "700", 
            fontSize: "1.2rem", 
            letterSpacing: "-0.5px",
            background: "linear-gradient(135deg, #fff 40%, var(--accent-primary) 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent"
          }}>
            ABSENSI<span style={{ color: "var(--accent-primary)", WebkitTextFillColor: "initial" }}>GPS</span>
          </span>
          <span style={{ 
            display: "block", 
            fontSize: "0.65rem", 
            color: "var(--text-muted)", 
            textTransform: "uppercase", 
            letterSpacing: "1px",
            marginTop: "-2px"
          }}>
            Internal Portal
          </span>
        </div>
      </div>

      {/* Tabs / Navigation */}
      <div style={{ display: "flex", gap: "8px" }}>
        {isAdmin ? (
          <>
            <button 
              onClick={() => setActiveTab("admin-dashboard")}
              className={`btn ${activeTab === "admin-dashboard" ? "btn-primary" : "btn-secondary"}`}
              style={{ padding: "8px 16px", fontSize: "0.85rem" }}
            >
              <FileText size={16} />
              Logs Absensi
            </button>
            <button 
              onClick={() => setActiveTab("admin-employees")}
              className={`btn ${activeTab === "admin-employees" ? "btn-primary" : "btn-secondary"}`}
              style={{ padding: "8px 16px", fontSize: "0.85rem" }}
            >
              <Users size={16} />
              Kelola Karyawan
            </button>
            <button 
              onClick={() => setActiveTab("admin-settings")}
              className={`btn ${activeTab === "admin-settings" ? "btn-primary" : "btn-secondary"}`}
              style={{ padding: "8px 16px", fontSize: "0.85rem" }}
            >
              <Settings size={16} />
              Lokasi Kantor
            </button>
          </>
        ) : (
          <>
            <button 
              onClick={() => setActiveTab("employee-clock")}
              className={`btn ${activeTab === "employee-clock" ? "btn-primary" : "btn-secondary"}`}
              style={{ padding: "8px 16px", fontSize: "0.85rem" }}
            >
              <Clock size={16} />
              Clock In/Out
            </button>
            <button 
              onClick={() => setActiveTab("employee-history")}
              className={`btn ${activeTab === "employee-history" ? "btn-primary" : "btn-secondary"}`}
              style={{ padding: "8px 16px", fontSize: "0.85rem" }}
            >
              <FileText size={16} />
              Riwayat Saya
            </button>
          </>
        )}
      </div>

      {/* User profile & Log out */}
      <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <span style={{ fontWeight: "600", fontSize: "0.9rem", color: "var(--text-primary)" }}>
              {currentUser.displayName}
            </span>
            {isAdmin ? (
              <span className="badge badge-info" style={{ padding: "2px 6px", fontSize: "0.6rem" }}>
                <Shield size={10} style={{ marginRight: "2px" }} />
                Admin
              </span>
            ) : (
              <span className="badge badge-success" style={{ padding: "2px 6px", fontSize: "0.6rem" }}>
                <User size={10} style={{ marginRight: "2px" }} />
                Staff
              </span>
            )}
          </div>
          <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
            {currentUser.email}
          </span>
        </div>

        <button 
          onClick={handleLogout} 
          className="btn btn-secondary" 
          title="Keluar Aplikasi"
          style={{ 
            padding: "8px", 
            borderRadius: "var(--radius-sm)", 
            borderColor: "rgba(239, 68, 68, 0.2)",
            color: "var(--accent-error)"
          }}
        >
          <LogOut size={16} />
        </button>
      </div>
    </nav>
  );
}
