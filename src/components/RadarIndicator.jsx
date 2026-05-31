import React from "react";
import { Radar, Navigation, ShieldCheck, ShieldAlert, MapPin } from "lucide-react";

export default function RadarIndicator({ distance, inRange, loading, coordinates, officeLocation, allowedRadius = 100 }) {
  // Safe default coordinates
  const lat = coordinates?.latitude?.toFixed(6) || "Mencari...";
  const lng = coordinates?.longitude?.toFixed(6) || "Mencari...";
  const officeLat = officeLocation?.latitude?.toFixed(6) || "Belum diatur";
  const officeLng = officeLocation?.longitude?.toFixed(6) || "Belum diatur";

  // Calculate user dot coordinate for radar SVG
  // office is at center (100, 100). The circle radius is 70px.
  // Circle represents 'allowedRadius' (100m).
  // Distance maps linearly: 100m = 70px.
  // We can render a animated dot offset from center. Let's make it drift slightly or represent actual range.
  let dotX = 100;
  let dotY = 100;

  if (distance !== null && distance !== undefined) {
    const scale = 70 / allowedRadius; // pixels per meter
    const displayDist = Math.min(distance, allowedRadius * 1.5); // cap at 1.5x of radius
    const angle = 45; // arbitrary angle for plotting the dot
    const r = displayDist * scale;
    
    // Calculate polar coordinates relative to (100, 100)
    dotX = 100 + r * Math.cos((angle * Math.PI) / 180);
    dotY = 100 - r * Math.sin((angle * Math.PI) / 180);
  }

  return (
    <div className={`glass-card ${inRange ? "glow" : ""}`} style={{ 
      padding: "24px",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      textAlign: "center",
      minHeight: "420px",
      justifyContent: "space-between",
      borderWidth: inRange ? "1.5px" : "1px",
      borderColor: inRange ? "rgba(16, 185, 129, 0.4)" : "rgba(239, 68, 68, 0.3)"
    }}>
      
      {/* Title */}
      <div style={{ width: "100%", borderBottom: "1px solid var(--border-glass)", paddingBottom: "12px", marginBottom: "12px" }}>
        <h4 style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", margin: 0, textTransform: "uppercase", fontSize: "0.85rem", letterSpacing: "1px", color: "var(--text-secondary)" }}>
          <Radar size={16} style={{ animation: "pulseActive 2s infinite" }} />
          Status Geofence Radar
        </h4>
      </div>

      {/* Animated Radar Screen */}
      <div style={{ position: "relative", width: "200px", height: "200px", margin: "10px 0" }}>
        
        {/* SVG Radar */}
        <svg width="200" height="200" style={{ 
          background: "radial-gradient(circle, #101222 0%, #06070c 100%)",
          borderRadius: "50%",
          boxShadow: inRange 
            ? "0 0 30px rgba(16, 185, 129, 0.15), inset 0 0 20px rgba(0, 0, 0, 0.9)" 
            : "0 0 30px rgba(239, 68, 68, 0.1), inset 0 0 20px rgba(0, 0, 0, 0.9)",
          border: `2px solid ${inRange ? "rgba(16, 185, 129, 0.3)" : "rgba(239, 68, 68, 0.25)"}`,
          overflow: "visible"
        }}>
          {/* Grid circles */}
          <circle cx="100" cy="100" r="35" fill="none" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
          <circle cx="100" cy="100" r="70" fill="none" stroke={inRange ? "rgba(16, 185, 129, 0.2)" : "rgba(239, 68, 68, 0.15)"} strokeWidth="1.5" strokeDasharray="3, 3" />
          <circle cx="100" cy="100" r="100" fill="none" stroke="rgba(255,255,255,0.02)" strokeWidth="1" />

          {/* Radar Axis */}
          <line x1="0" y1="100" x2="200" y2="100" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
          <line x1="100" y1="0" x2="100" y2="200" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />

          {/* geofence 100m boundary circle */}
          <circle cx="100" cy="100" r="70" fill={inRange ? "rgba(16, 185, 129, 0.03)" : "rgba(239, 68, 68, 0.015)"} />

          {/* Rotating sweep line */}
          {!loading && (
            <line 
              x1="100" 
              y1="100" 
              x2="100" 
              y2="0" 
              stroke={inRange ? "rgba(16, 185, 129, 0.6)" : "rgba(239, 68, 68, 0.4)"} 
              strokeWidth="2" 
              style={{
                transformOrigin: "100px 100px",
                animation: "rotateRadar 4s linear infinite"
              }} 
            />
          )}

          {/* Sweep glow overlay */}
          {!loading && (
            <path 
              d="M 100 100 L 100 0 A 100 100 0 0 1 170 30 Z" 
              fill={inRange ? "url(#radar-sweep-green)" : "url(#radar-sweep-red)"} 
              style={{
                transformOrigin: "100px 100px",
                animation: "rotateRadar 4s linear infinite"
              }} 
            />
          )}

          {/* Definitions for Gradients */}
          <defs>
            <radialGradient id="office-glow">
              <stop offset="0%" stopColor="#fff" />
              <stop offset="30%" stopColor="var(--accent-primary)" />
              <stop offset="100%" stopColor="transparent" />
            </radialGradient>
            <linearGradient id="radar-sweep-green" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="rgba(16, 185, 129, 0.25)" />
              <stop offset="100%" stopColor="transparent" />
            </linearGradient>
            <linearGradient id="radar-sweep-red" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="rgba(239, 68, 68, 0.2)" />
              <stop offset="100%" stopColor="transparent" />
            </linearGradient>
          </defs>

          {/* Office Icon (Center point) */}
          <circle cx="100" cy="100" r="10" fill="url(#office-glow)" style={{ animation: "pulseActive 3s infinite" }} />
          <circle cx="100" cy="100" r="3" fill="#fff" />

          {/* Employee Dot (Calculated offset) */}
          {distance !== null && !loading && (
            <g>
              {/* Pulsing glow under dot */}
              <circle cx={dotX} cy={dotY} r="12" fill={inRange ? "rgba(16, 185, 129, 0.25)" : "rgba(239, 68, 68, 0.25)"} style={{ animation: "pulseActive 1.5s infinite" }} />
              {/* Actual core dot */}
              <circle cx={dotX} cy={dotY} r="5" fill={inRange ? "var(--accent-success)" : "var(--accent-error)"} />
            </g>
          )}
        </svg>

        {/* 100m Border Ring label */}
        <div style={{
          position: "absolute",
          top: "135px",
          left: "50%",
          transform: "translateX(-50%)",
          background: "#0d0f1a",
          border: "1px solid var(--border-glass)",
          fontSize: "0.6rem",
          color: "var(--text-muted)",
          padding: "1px 6px",
          borderRadius: "10px",
          pointerEvents: "none",
          letterSpacing: "0.5px"
        }}>
          GEOFENCE: {allowedRadius}M
        </div>
      </div>

      {/* Distance Display & Badge */}
      <div style={{ width: "100%", margin: "12px 0" }}>
        {loading ? (
          <div style={{ color: "var(--text-secondary)", fontSize: "0.9rem" }}>
            Mendeteksi sinyal GPS...
          </div>
        ) : distance !== null ? (
          <div>
            <div style={{ display: "flex", justifyContent: "center", marginBottom: "8px" }}>
              {inRange ? (
                <span className="badge badge-success" style={{ padding: "6px 14px", fontSize: "0.8rem", animation: "pulseGlow 2.5s infinite" }}>
                  <ShieldCheck size={14} />
                  Di Dalam Radius ({distance.toFixed(1)}m)
                </span>
              ) : (
                <span className="badge badge-error" style={{ padding: "6px 14px", fontSize: "0.8rem" }}>
                  <ShieldAlert size={14} />
                  Di Luar Radius ({distance.toFixed(1)}m)
                </span>
              )}
            </div>
            <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
              Batas Absensi Maksimum adalah {allowedRadius} Meter
            </span>
          </div>
        ) : (
          <span className="badge badge-warning">
            GPS Tidak Aktif
          </span>
        )}
      </div>

      {/* GPS Specifications Grid */}
      <div style={{
        width: "100%",
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gap: "10px",
        background: "rgba(0,0,0,0.2)",
        borderRadius: "var(--radius-sm)",
        padding: "10px",
        border: "1px solid var(--border-glass)",
        textAlign: "left"
      }}>
        <div>
          <span style={{ display: "block", fontSize: "0.65rem", color: "var(--text-muted)", textTransform: "uppercase" }}>
            Latitude Anda
          </span>
          <span style={{ fontSize: "0.8rem", color: "var(--text-primary)", fontFamily: "monospace", fontWeight: "600" }}>
            {lat}
          </span>
        </div>
        <div>
          <span style={{ display: "block", fontSize: "0.65rem", color: "var(--text-muted)", textTransform: "uppercase" }}>
            Longitude Anda
          </span>
          <span style={{ fontSize: "0.8rem", color: "var(--text-primary)", fontFamily: "monospace", fontWeight: "600" }}>
            {lng}
          </span>
        </div>
        <div style={{ gridColumn: "span 2", borderTop: "1px solid var(--border-glass)", paddingTop: "8px", marginTop: "4px", display: "flex", gap: "6px", alignItems: "center" }}>
          <MapPin size={12} color="var(--accent-primary)" />
          <div style={{ width: "100%" }}>
            <span style={{ display: "block", fontSize: "0.6rem", color: "var(--text-muted)", textTransform: "uppercase" }}>
              Target Pusat Kantor
            </span>
            <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)", fontFamily: "monospace" }}>
              {officeLat}, {officeLng}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
