import { useState, useRef, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Camera, Copy, Palette, RotateCcw } from 'lucide-react';
import { addToHistory } from '../lib/storage';
import toast from 'react-hot-toast';

const rgbToHex = (r, g, b) => '#' + [r, g, b].map(x => x.toString(16).padStart(2, '0')).join('');
const rgbToHsl = (r, g, b) => {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h, s, l = (max + min) / 2;
  if (max === min) { h = s = 0; } else {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
};

const getColorName = (r, g, b) => {
  const hsl = rgbToHsl(r, g, b);
  const { h, s, l } = hsl;
  if (l < 10) return 'Black';
  if (l > 90) return 'White';
  if (s < 10) return l < 50 ? 'Dark Gray' : 'Light Gray';
  if (h < 15 || h >= 345) return l < 40 ? 'Dark Red' : 'Red';
  if (h < 35) return 'Orange';
  if (h < 65) return 'Yellow';
  if (h < 165) return 'Green';
  if (h < 195) return 'Cyan';
  if (h < 255) return 'Blue';
  if (h < 285) return 'Purple';
  return 'Pink';
};

export default function ColorScannerPage() {
  const nav = useNavigate();
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [scanning, setScanning] = useState(false);
  const [color, setColor] = useState(null);
  const [history, setHistory] = useState([]);
  const [crosshair, setCrosshair] = useState({ x: 0.5, y: 0.5 });
  const streamRef = useRef(null);
  const animRef = useRef(null);

  const startCamera = async () => {
    try {
      let stream;
      if (window.Capacitor?.isNativePlatform()) {
        const { Camera, CameraResultType, CameraSource } = await import('@capacitor/camera');
        const photo = await Camera.getPhoto({ resultType: CameraResultType.DataUrl, source: CameraSource.Camera, quality: 90 });
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = img.width; canvas.height = img.height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0);
          pickColor(ctx, img.width, img.height, 0.5, 0.5);
        };
        img.src = photo.dataUrl;
        return;
      } else {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        streamRef.current = stream;
        videoRef.current.srcObject = stream;
        videoRef.current.play();
        setScanning(true);
        requestColorPick();
      }
    } catch (err) {
      toast.error('Camera access required');
    }
  };

  const requestColorPick = () => {
    const pick = () => {
      if (!videoRef.current || !canvasRef.current) { animRef.current = requestAnimationFrame(pick); return; }
      const ctx = canvasRef.current.getContext('2d');
      const w = videoRef.current.videoWidth;
      const h = videoRef.current.videoHeight;
      if (w && h) {
        canvasRef.current.width = w; canvasRef.current.height = h;
        ctx.drawImage(videoRef.current, 0, 0, w, h);
        pickColor(ctx, w, h, crosshair.x, crosshair.y);
      }
      animRef.current = requestAnimationFrame(pick);
    };
    animRef.current = requestAnimationFrame(pick);
  };

  const pickColor = (ctx, w, h, px, py) => {
    const x = Math.floor(px * w);
    const y = Math.floor(py * h);
    const pixel = ctx.getImageData(x, y, 1, 1).data;
    const [r, g, b] = pixel;
    const hex = rgbToHex(r, g, b);
    const hsl = rgbToHsl(r, g, b);
    const name = getColorName(r, g, b);
    setColor({ r, g, b, hex, hsl, name });
  };

  const handleCanvasClick = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setCrosshair({ x, y });
  };

  const stopCamera = () => {
    if (animRef.current) cancelAnimationFrame(animRef.current);
    if (streamRef.current) { streamRef.current.getTracks().forEach(t => t.stop()); streamRef.current = null; }
    setScanning(false);
  };

  const saveColor = async () => {
    if (!color) return;
    setHistory(prev => [color, ...prev].slice(0, 20));
    await addToHistory({ type: 'color', content: color.hex, format: `${color.name} (${color.hex})` });
    toast.success(`${color.name} saved!`);
  };

  const copyColor = (val) => { navigator.clipboard.writeText(val); toast.success(`Copied ${val}`); };

  useEffect(() => { return () => { stopCamera(); }; }, []);

  return (
    <div className="page">
      <div className="page-header">
        <button onClick={() => nav('/')} className="back-btn"><ArrowLeft size={18} /></button>
        <h1>Color Scanner</h1>
      </div>

      {!scanning && !color && (
        <div className="card" style={{ textAlign: 'center', padding: '40px 20px' }}>
          <Palette size={48} color="var(--text-muted)" style={{ marginBottom: 16 }} />
          <p style={{ color: 'var(--text-muted)', marginBottom: 16 }}>Identify any color from your camera</p>
          <button onClick={startCamera} className="btn btn-primary btn-full"><Camera size={16} /> Open Camera</button>
        </div>
      )}

      {scanning && (
        <div className="card" style={{ position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'relative', borderRadius: 12, overflow: 'hidden', cursor: 'crosshair' }} onClick={handleCanvasClick}>
            <video ref={videoRef} style={{ width: '100%', display: 'block' }} autoPlay playsInline muted />
            <canvas ref={canvasRef} style={{ display: 'none' }} />
            <div style={{ position: 'absolute', left: `${crosshair.x*100}%`, top: `${crosshair.y*100}%`, transform: 'translate(-50%,-50%)', width: 40, height: 40, border: '3px solid white', borderRadius: '50%', boxShadow: '0 0 0 2px rgba(0,0,0,0.3)', pointerEvents: 'none' }}>
              <div style={{ position: 'absolute', inset: 4, borderRadius: '50%', border: '1px solid rgba(0,0,0,0.3)' }} />
            </div>
          </div>
          {color && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0' }}>
              <div style={{ width: 48, height: 48, borderRadius: 12, background: color.hex, border: '2px solid var(--border)' }} />
              <div>
                <div style={{ fontWeight: 700 }}>{color.name}</div>
                <div style={{ fontSize: 13, color: 'var(--text-muted)', fontFamily: 'monospace' }}>{color.hex}</div>
              </div>
              <button onClick={saveColor} className="btn btn-primary" style={{ marginLeft: 'auto' }}>Save</button>
            </div>
          )}
          <button onClick={stopCamera} className="btn btn-outline btn-full" style={{ marginTop: 4 }}><RotateCcw size={14} /> Close Camera</button>
        </div>
      )}

      {color && !scanning && (
        <div className="card">
          <div style={{ width: '100%', height: 120, borderRadius: 12, background: color.hex, marginBottom: 16 }} />
          <h3 style={{ fontSize: 18, marginBottom: 12 }}>{color.name}</h3>
          {[
            { label: 'HEX', value: color.hex },
            { label: 'RGB', value: `rgb(${color.r}, ${color.g}, ${color.b})` },
            { label: 'HSL', value: `hsl(${color.hsl.h}, ${color.hsl.s}%, ${color.hsl.l}%)` },
          ].map(f => (
            <div key={f.label} onClick={() => copyColor(f.value)}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--border)', cursor: 'pointer' }}>
              <span style={{ fontSize: 12, color: 'var(--text-muted)', fontFamily: 'monospace' }}>{f.label}</span>
              <span style={{ fontFamily: 'monospace', fontSize: 14 }}>{f.value}</span>
              <Copy size={14} color="var(--text-muted)" />
            </div>
          ))}
          <button onClick={() => { setColor(null); startCamera(); }} className="btn btn-outline btn-full" style={{ marginTop: 12 }}><Camera size={14} /> Scan Again</button>
        </div>
      )}

      {history.length > 0 && (
        <div style={{ marginTop: 16 }}>
          <h3 style={{ fontSize: 14, color: 'var(--text-muted)', marginBottom: 8 }}>Recent Colors</h3>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {history.map((c, i) => (
              <div key={i} onClick={() => { setColor(c); setScanning(false); }}
                style={{ width: 44, height: 44, borderRadius: 10, background: c.hex, border: '2px solid var(--border)', cursor: 'pointer' }}
                title={`${c.name} ${c.hex}`} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
