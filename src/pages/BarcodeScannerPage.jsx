import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Camera, Copy, Share2, Barcode } from 'lucide-react';
import { addToHistory } from '../lib/storage';
import toast from 'react-hot-toast';

const BARCODE_FORMATS = [
  'EAN_13', 'EAN_8', 'UPC_A', 'UPC_E',
  'CODE_128', 'CODE_39', 'ITF', 'CODABAR', 'QR_CODE',
];

const FORMAT_LABELS = {
  EAN_13: 'EAN-13',
  EAN_8: 'EAN-8',
  UPC_A: 'UPC-A',
  UPC_E: 'UPC-E',
  CODE_128: 'Code 128',
  CODE_39: 'Code 39',
  ITF: 'ITF',
  CODABAR: 'Codabar',
  QR_CODE: 'QR Code',
};

export default function BarcodeScannerPage() {
  const nav = useNavigate();
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState(null);

  const startScan = async () => {
    setScanning(true);
    setResult(null);
    try {
      if (window.Capacitor?.isNativePlatform()) {
        const { BarcodeScanner } = await import('@capacitor-mlkit/barcode-scanning');
        const granted = await BarcodeScanner.requestPermissions();
        if (granted.camera !== 'granted') {
          toast.error('Camera permission required');
          setScanning(false);
          return;
        }
        const scanResult = await BarcodeScanner.scan({ formats: BARCODE_FORMATS });
        if (scanResult.barcodes.length > 0) {
          const barcode = scanResult.barcodes[0];
          const formatLabel = FORMAT_LABELS[barcode.format] || barcode.format;
          setResult({ content: barcode.displayValue, format: barcode.format, formatLabel });
          await addToHistory({ type: 'barcode', content: barcode.displayValue, format: barcode.format, formatLabel });
          toast.success('Barcode scanned!');
        }
      } else {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
        });
        streamRef.current = stream;
        videoRef.current.srcObject = stream;
        videoRef.current.play();

        const { BrowserMultiFormatReader } = await import('@zxing/library');
        const reader = new BrowserMultiFormatReader();
        try {
          const text = await reader.decodeFromVideoElement(videoRef.current);
          const formatLabel = FORMAT_LABELS[text.format?.toString()] || text.format?.toString() || 'Unknown';
          setResult({ content: text.getText(), format: text.format?.toString() || 'UNKNOWN', formatLabel });
          await addToHistory({ type: 'barcode', content: text.getText(), format: text.format?.toString() || 'UNKNOWN', formatLabel });
          toast.success('Barcode scanned!');
          stopStream();
        } catch {
          toast.error('No barcode found. Try again.');
        }
      }
    } catch (err) {
      toast.error(err.message || 'Scan failed');
    }
    setScanning(false);
  };

  const stopStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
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

  return (
    <div className="page">
      <div className="page-header">
        <button onClick={() => nav('/')} className="back-btn">
          <ArrowLeft size={18} />
        </button>
        <h1>Barcode Scanner</h1>
      </div>

      {!result ? (
        <div className="card" style={{ textAlign: 'center' }}>
          {window.Capacitor?.isNativePlatform() ? (
            <div style={{ padding: '40px 0' }}>
              <div
                style={{
                  width: 200,
                  height: 200,
                  margin: '0 auto',
                  border: '3px solid var(--primary)',
                  borderRadius: 20,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  position: 'relative',
                  overflow: 'hidden',
                }}
              >
                <video ref={videoRef} style={{ display: 'none' }} />
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <div
                    style={{
                      width: '80%',
                      height: 2,
                      background: 'var(--primary)',
                      animation: 'scan 2s ease-in-out infinite',
                      position: 'absolute',
                    }}
                  />
                </div>
                <Barcode size={48} color="var(--text-muted)" />
              </div>
              <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 16 }}>
                Point camera at a barcode
              </p>
              <button
                onClick={startScan}
                className="btn btn-primary btn-full"
                style={{ marginTop: 16 }}
                disabled={scanning}
              >
                <Camera size={16} /> {scanning ? 'Scanning...' : 'Start Scanner'}
              </button>
            </div>
          ) : (
            <div style={{ padding: '40px 0' }}>
              <div
                style={{
                  width: 200,
                  height: 200,
                  margin: '0 auto',
                  border: '3px solid var(--primary)',
                  borderRadius: 20,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  position: 'relative',
                  overflow: 'hidden',
                }}
              >
                <video
                  ref={videoRef}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    borderRadius: 17,
                  }}
                />
              </div>
              <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 16 }}>
                Point camera at a barcode
              </p>
              <button
                onClick={startScan}
                className="btn btn-primary btn-full"
                style={{ marginTop: 16 }}
                disabled={scanning}
              >
                {scanning ? 'Scanning...' : 'Tap to Scan'}
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 8,
                background: 'var(--primary)20',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Barcode size={18} color="var(--primary)" />
            </div>
            <div>
              <span style={{ fontSize: 14, fontWeight: 600 }}>{result.formatLabel}</span>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{result.format}</div>
            </div>
          </div>

          <label style={{ fontSize: 12, color: 'var(--text-muted)' }}>Scanned Content</label>
          <pre
            style={{
              background: 'var(--bg)',
              padding: 12,
              borderRadius: 8,
              fontSize: 13,
              marginTop: 4,
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-all',
            }}
          >
            {result.content}
          </pre>

          <div className="result-actions">
            <button onClick={copyResult} className="btn btn-primary" style={{ flex: 1 }}>
              <Copy size={14} /> Copy
            </button>
            <button onClick={shareResult} className="btn btn-outline" style={{ flex: 1 }}>
              <Share2 size={14} /> Share
            </button>
          </div>

          <button
            onClick={() => { setResult(null); setScanning(false); }}
            className="btn btn-outline btn-full"
            style={{ marginTop: 8 }}
          >
            Scan Again
          </button>
        </div>
      )}
    </div>
  );
}
