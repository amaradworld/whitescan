import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Camera, Copy, Share2, QrCode, Link, Wifi, Mail, Phone, Check } from 'lucide-react';
import { addToHistory } from '../lib/storage';
import toast from 'react-hot-toast';

export default function QRScannerPage() {
  const nav = useNavigate();
  const [result, setResult] = useState(null);
  const [mode, setMode] = useState('scan');
  const [qrText, setQrText] = useState('');
  const [qrGenerated, setQrGenerated] = useState('');
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [scanning, setScanning] = useState(false);
  const streamRef = useRef(null);

  const startScan = async () => {
    setScanning(true);
    setResult(null);
    try {
      if (window.Capacitor?.isNativePlatform()) {
        const { BarcodeScanner } = await import('@capacitor-mlkit/barcode-scanning');
        const { Browser } = await import('@capacitor/browser');
        const granted = await BarcodeScanner.requestPermissions();
        if (granted.camera !== 'granted') { toast.error('Camera permission required'); setScanning(false); return; }

        const result = await BarcodeScanner.scan({ formats: ['QR_CODE'] });
        if (result.barcodes.length > 0) {
          const barcode = result.barcodes[0];
          setResult({ content: barcode.displayValue, format: barcode.format, type: 'qr' });
          await addToHistory({ type: 'qr', content: barcode.displayValue, format: barcode.format });
          toast.success('QR code scanned!');
        }
      } else {
        // Web fallback
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        streamRef.current = stream;
        videoRef.current.srcObject = stream;
        videoRef.current.play();

        const { BrowserMultiFormatReader } = await import('@zxing/library');
        const reader = new BrowserMultiFormatReader();
        try {
          const text = await reader.decodeFromVideoElement(videoRef.current);
          setResult({ content: text.getText(), format: 'QR_CODE', type: 'qr' });
          await addToHistory({ type: 'qr', content: text.getText(), format: 'QR_CODE' });
          toast.success('QR code scanned!');
          stopStream();
        } catch (e) {
          toast.error('No QR code found. Try again.');
        }
      }
    } catch (err) {
      toast.error(err.message || 'Scan failed');
    }
    setScanning(false);
  };

  const stopStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
  };

  const handleGenerate = () => {
    if (!qrText.trim()) return toast.error('Enter text to generate');
    setQrGenerated(qrText);
    toast.success('QR code generated!');
  };

  const copyResult = () => {
    navigator.clipboard.writeText(result?.content || '');
    toast.success('Copied!');
  };

  const shareResult = async () => {
    if (window.Capacitor?.isNativePlatform()) {
      const { Share } = await import('@capacitor/share');
      await Share.share({ text: result?.content });
    } else {
      navigator.share?.({ text: result?.content });
    }
  };

  const openUrl = () => {
    if (result?.content?.startsWith('http')) {
      window.open(result.content, '_blank');
    }
  };

  const parseQRType = (content) => {
    if (content.startsWith('http')) return { icon: Link, label: 'URL', action: openUrl };
    if (content.startsWith('WIFI:')) return { icon: Wifi, label: 'WiFi' };
    if (content.startsWith('mailto:')) return { icon: Mail, label: 'Email' };
    if (content.startsWith('tel:')) return { icon: Phone, label: 'Phone' };
    return null;
  };

  return (
    <div className="page">
      <div className="page-header">
        <button onClick={() => nav('/')} className="back-btn"><ArrowLeft size={18} /></button>
        <h1>QR Code Scanner</h1>
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <button onClick={() => { setMode('scan'); setResult(null); }} className={`btn ${mode === 'scan' ? 'btn-primary' : 'btn-outline'}`} style={{ flex: 1 }}>
          <Camera size={16} /> Scan
        </button>
        <button onClick={() => setMode('generate')} className={`btn ${mode === 'generate' ? 'btn-primary' : 'btn-outline'}`} style={{ flex: 1 }}>
          <QrCode size={16} /> Generate
        </button>
      </div>

      {mode === 'scan' ? (
        <>
          {!result ? (
            <div className="card" style={{ textAlign: 'center' }}>
              {window.Capacitor?.isNativePlatform() ? (
                <div style={{ padding: '40px 0' }}>
                  <div style={{ width: 200, height: 200, margin: '0 auto', border: '3px solid var(--primary)', borderRadius: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', overflow: 'hidden' }}>
                    <video ref={videoRef} style={{ display: 'none' }} />
                    <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <div style={{ width: '80%', height: 2, background: 'var(--primary)', animation: 'scan 2s ease-in-out infinite', position: 'absolute' }} />
                    </div>
                    <QrCode size={48} color="var(--text-muted)" />
                  </div>
                  <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 16 }}>Point camera at a QR code</p>
                  <button onClick={startScan} className="btn btn-primary btn-full" style={{ marginTop: 16 }} disabled={scanning}>
                    <Camera size={16} /> {scanning ? 'Scanning...' : 'Start Scanner'}
                  </button>
                </div>
              ) : (
                <div style={{ padding: '40px 0' }}>
                  <div style={{ width: 200, height: 200, margin: '0 auto', border: '3px solid var(--primary)', borderRadius: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', overflow: 'hidden' }}>
                    <video ref={videoRef} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 17 }} />
                  </div>
                  <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 16 }}>Point camera at a QR code</p>
                  <button onClick={startScan} className="btn btn-primary btn-full" style={{ marginTop: 16 }} disabled={scanning}>
                    {scanning ? 'Scanning...' : 'Tap to Scan'}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="card">
              {(() => {
                const parsed = parseQRType(result.content);
                return parsed && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                    <div style={{ width: 36, height: 36, borderRadius: 8, background: 'var(--primary)20', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <parsed.icon size={18} color="var(--primary)" />
                    </div>
                    <span style={{ fontSize: 14, fontWeight: 600 }}>{parsed.label}</span>
                  </div>
                );
              })()}
              <label style={{ fontSize: 12, color: 'var(--text-muted)' }}>Scanned Content</label>
              <pre style={{ background: 'var(--bg)', padding: 12, borderRadius: 8, fontSize: 13, marginTop: 4, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
                {result.content}
              </pre>
              <div className="result-actions">
                <button onClick={copyResult} className="btn btn-primary" style={{ flex: 1 }}><Copy size={14} /> Copy</button>
                <button onClick={shareResult} className="btn btn-outline" style={{ flex: 1 }}><Share2 size={14} /> Share</button>
                {result.content.startsWith('http') && (
                  <button onClick={openUrl} className="btn btn-success" style={{ flex: 1 }}>Open</button>
                )}
              </div>
              <button onClick={() => { setResult(null); setScanning(false); }} className="btn btn-outline btn-full" style={{ marginTop: 8 }}>
                Scan Again
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="card">
          <label style={{ fontSize: 13, color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>Enter text or URL</label>
          <textarea value={qrText} onChange={e => setQrText(e.target.value)} placeholder="https://example.com" rows={3}
            style={{ resize: 'none' }} />
          <button onClick={handleGenerate} className="btn btn-primary btn-full" style={{ marginTop: 12 }}>
            <QrCode size={16} /> Generate QR Code
          </button>
          {qrGenerated && (
            <div style={{ textAlign: 'center', marginTop: 16 }}>
              <div style={{ background: 'white', padding: 16, borderRadius: 12, display: 'inline-block' }}>
                <img src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(qrGenerated)}`} alt="QR Code" style={{ width: 200, height: 200 }} />
              </div>
              <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8, wordBreak: 'break-all' }}>{qrGenerated}</p>
              <button onClick={copyResult} className="btn btn-outline btn-full" style={{ marginTop: 12 }}><Copy size={14} /> Copy Text</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
