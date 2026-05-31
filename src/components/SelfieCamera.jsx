import React, { useRef, useState, useEffect } from "react";
import { Camera, RefreshCw, Check, X, AlertTriangle } from "lucide-react";

export default function SelfieCamera({ onCapture, onClose }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  
  const [stream, setStream] = useState(null);
  const [photo, setPhoto] = useState(null); // base64 string
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  // Initialize camera stream
  useEffect(() => {
    async function startCamera() {
      try {
        setLoading(true);
        setError(null);
        
        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: { 
            facingMode: "user",
            width: { ideal: 640 },
            height: { ideal: 480 }
          },
          audio: false
        });
        
        setStream(mediaStream);
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
        }
        setLoading(false);
      } catch (err) {
        console.error("Camera access error:", err);
        setError("Gagal mengakses kamera. Pastikan Anda mengizinkan hak akses kamera pada browser Anda.");
        setLoading(false);
      }
    }

    startCamera();

    // Clean up tracks when modal unmounts
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  // Update video srcObject if stream changes
  useEffect(() => {
    if (stream && videoRef.current && !videoRef.current.srcObject) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  // Capture photo from video to canvas
  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const context = canvas.getContext("2d");

      // Set canvas dimensions equal to the video source
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;

      // Draw mirrored frame for natural selfie feel
      context.translate(canvas.width, 0);
      context.scale(-1, 1);
      
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      
      // Reset transform
      context.setTransform(1, 0, 0, 1, 0, 0);

      // Get JPEG data URL
      const dataUrl = canvas.toDataURL("image/jpeg", 0.8);
      setPhoto(dataUrl);

      // Stop camera stream to save battery
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
        setStream(null);
      }
    }
  };

  // Retake photo: restart stream
  const retakePhoto = async () => {
    setPhoto(null);
    setLoading(true);
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
      setLoading(false);
    } catch (err) {
      console.error("Camera restart error:", err);
      setError("Gagal merestart kamera.");
      setLoading(false);
    }
  };

  // Confirm and submit photo
  const handleConfirm = () => {
    if (photo) {
      onCapture(photo);
    }
  };

  // Handle modal closing: stop track
  const handleClose = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
    }
    onClose();
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content glass-card glow" style={{ maxWidth: "500px" }}>
        
        {/* Header */}
        <div className="modal-header">
          <h3 style={{ display: "flex", alignItems: "center", gap: "8px", margin: 0 }}>
            <Camera size={20} color="var(--accent-primary)" />
            Verifikasi Wajah (Selfie)
          </h3>
          <button onClick={handleClose} className="modal-close">
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="modal-body" style={{ textAlign: "center", padding: "20px" }}>
          
          {/* Main Display Frame */}
          <div style={{
            position: "relative",
            width: "100%",
            aspectRatio: "4/3",
            background: "#050508",
            borderRadius: "var(--radius-md)",
            border: "1px solid var(--border-glass)",
            overflow: "hidden",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "inset 0 0 20px rgba(0,0,0,0.8)"
          }}>
            {/* Guide overlay */}
            {!photo && !error && !loading && (
              <div style={{
                position: "absolute",
                top: "50%",
                left: "50%",
                transform: "translate(-50%, -50%)",
                width: "60%",
                height: "75%",
                border: "2px dashed rgba(139, 92, 246, 0.4)",
                borderRadius: "50% 50% 45% 45%",
                pointerEvents: "none",
                zIndex: 2,
                boxShadow: "0 0 0 9999px rgba(0, 0, 0, 0.25)"
              }} />
            )}

            {/* Video stream */}
            {!photo && !error && (
              <video 
                ref={videoRef}
                autoPlay 
                playsInline
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  transform: "scaleX(-1)" // mirror video
                }}
              />
            )}

            {/* Captured preview */}
            {photo && (
              <img 
                src={photo} 
                alt="Selfie captured" 
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover"
                }}
              />
            )}

            {/* Loading Spinner */}
            {loading && !error && (
              <div style={{ display: "flex", flexDirection: "column", gap: "10px", alignItems: "center" }}>
                <div style={{
                  width: "40px",
                  height: "40px",
                  border: "3px solid var(--border-glass)",
                  borderTopColor: "var(--accent-primary)",
                  borderRadius: "50%",
                  animation: "rotateRadar 1s linear infinite"
                }} />
                <span style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                  Menginisialisasi Kamera...
                </span>
              </div>
            )}

            {/* Error Message */}
            {error && (
              <div style={{ padding: "20px", display: "flex", flexDirection: "column", alignItems: "center", gap: "12px" }}>
                <AlertTriangle size={40} color="var(--accent-error)" />
                <span style={{ fontSize: "0.85rem", color: "var(--accent-error)", fontWeight: "500" }}>
                  {error}
                </span>
                <button onClick={retakePhoto} className="btn btn-secondary" style={{ fontSize: "0.8rem", padding: "6px 12px" }}>
                  Coba Lagi
                </button>
              </div>
            )}
          </div>

          <p style={{ fontSize: "0.8rem", color: "var(--text-secondary)", marginTop: "12px" }}>
            {photo 
              ? "Periksa kembali hasil foto Anda, pastikan wajah terlihat dengan jelas dan terang." 
              : "Posisikan wajah Anda tepat di dalam area panduan, lalu tekan tombol tangkap."
            }
          </p>

          {/* Hidden Canvas for capture rendering */}
          <canvas ref={canvasRef} style={{ display: "none" }} />
        </div>

        {/* Footer Actions */}
        <div style={{
          display: "flex",
          justifyContent: "flex-end",
          alignItems: "center",
          gap: "12px",
          padding: "16px 20px",
          borderTop: "1px solid var(--border-glass)",
          background: "rgba(255, 255, 255, 0.01)"
        }}>
          {!photo ? (
            <>
              <button 
                onClick={handleClose} 
                className="btn btn-secondary" 
                style={{ fontSize: "0.85rem" }}
              >
                Batal
              </button>
              <button 
                onClick={capturePhoto} 
                disabled={loading || error} 
                className="btn btn-primary"
                style={{ fontSize: "0.85rem" }}
              >
                <Camera size={16} />
                Ambil Foto
              </button>
            </>
          ) : (
            <>
              <button 
                onClick={retakePhoto} 
                className="btn btn-secondary"
                style={{ fontSize: "0.85rem" }}
              >
                <RefreshCw size={16} />
                Foto Ulang
              </button>
              <button 
                onClick={handleConfirm} 
                className="btn btn-success"
                style={{ fontSize: "0.85rem" }}
              >
                <Check size={16} />
                Gunakan Foto Ini
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
