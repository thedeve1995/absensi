import React, { useState, useEffect } from "react";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Navbar from "./components/Navbar";
import Login from "./pages/Login";
import EmployeeDashboard from "./pages/EmployeeDashboard";
import AdminDashboard from "./pages/AdminDashboard";

function AppContent() {
  const { currentUser, loading } = useAuth();
  const [activeTab, setActiveTab] = useState("employee-clock");

  // Synchronize default tabs on login/role change
  useEffect(() => {
    if (currentUser) {
      if (currentUser.role === "admin") {
        setActiveTab("admin-dashboard");
      } else {
        setActiveTab("employee-clock");
      }
    }
  }, [currentUser]);

  if (loading) {
    return (
      <div className="flex-center" style={{ 
        height: "100vh", 
        flexDirection: "column",
        gap: "12px",
        background: "var(--bg-primary)"
      }}>
        <div style={{
          width: "40px",
          height: "40px",
          border: "3px solid var(--border-glass)",
          borderTopColor: "var(--accent-primary)",
          borderRadius: "50%",
          animation: "rotateRadar 1s linear infinite"
        }} />
        <span style={{ fontSize: "0.9rem", color: "var(--text-secondary)", letterSpacing: "0.5px" }}>
          Memuat Sistem Portal...
        </span>
      </div>
    );
  }

  // Not logged in -> Render login/register page
  if (!currentUser) {
    return <Login />;
  }

  // Logged in -> Render Navbar and the active page depending on role
  const isAdmin = currentUser.role === "admin";

  return (
    <>
      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} />
      
      <main style={{ flex: 1, display: "flex", flexDirection: "column", paddingBottom: "40px" }}>
        {isAdmin ? (
          <AdminDashboard activeTab={activeTab} />
        ) : (
          <EmployeeDashboard activeTab={activeTab} />
        )}
      </main>

      {/* Footer */}
      <footer style={{
        padding: "24px",
        textAlign: "center",
        fontSize: "0.8rem",
        color: "var(--text-muted)",
        borderTop: "1px solid var(--border-glass)",
        background: "rgba(0,0,0,0.2)",
        marginTop: "auto"
      }}>
        <div>&copy; {new Date().getFullYear()} ABSENSI GPS - Geofencing Attendance Portal. All rights reserved.</div>
        <div style={{ fontSize: "0.7rem", marginTop: "4px" }}>Powered by React & Firebase Firestore</div>
      </footer>
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
