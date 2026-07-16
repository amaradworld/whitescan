import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Camera, Copy, Share2, Type, Languages, FileText } from 'lucide-react';
import { addToHistory } from '../lib/storage';
import toast from 'react-hot-toast';

export default function OCRScannerPage() {
  const nav = useNavigate();
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef(null);
  const videoRef = useRef(null);
  const [scanning, setScanning] = useState(false);
  const streamRef = useRef(null);

  const recognizeFromImage = async (dataUrl) => {
    setLoading(true);
    try {
      if (window.Capacitor?.isNativePlatform()) {
        const { TextRecognition } = await import('@capacitor-mlkit/text-recognition');
        const result = await TextRecognition.recognize({ text: dataUrl });
        setResult(result.text);
        await addToHistory({ type: 'ocr', content: result.text, format: 'Text' });
        toast.success('Text recognized!');
      } else {
        // Web fallback using Tesseract.js
        const { default: Tesseract } = await import('tesseract.js');
        const { data } = await Tesseract.recognize(dataUrl, 'eng');
        setResult(data.text);
        await addToHistory({ type: 'ocr', content: data.text, format: 'Text' });
        toast.success('Text recognized!');
      }
    } catch (err) {
      toast.error(err.message || 'Recognition failed');
    }
    setLoading(false);
  };

  const takePhoto = async () => {
    try {
      if (window.Capacitor?.isNativePlatform()) {
        const { Camera, CameraResultType, CameraSource } = await import('@capacitor/camera');
        const photo = await Camera.getPhoto({ resultType: CameraResultType.DataUrl, source: CameraSource.Camera, quality: 90 });
        recognizeFromImage(photo.dataUrl);
      } else {
        fileInputRef.current?.click();
      }
    } catch (err) {
      toast.error('Camera failed');
    }
  };

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => recognizeFromImage(reader.result);
    reader.readAsDataURL(file);
  };

  const startLiveOCR = async () => {
    setScanning(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = stream;
      videoRef.current.srcObject = stream;
      videoRef.current.play();
    } catch (err) {
      toast.error('Camera access required');
      setScanning(false);
    }
  };

  const captureAndRecognize = async () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    canvas.getContext('2d').drawImage(videoRef.current, 0, 0);
    const dataUrl = canvas.toDataURL('image/png');
    if (streamRef.current) { streamRef.current.getTracks().forEach(t => t.stop()); streamRef.current = null; }
    setScanning(false);
    recognizeFromImage(dataUrl);
  };

  const copyResult = () => { navigator.clipboard.writeText(result); toast.success('Copied!'); };
  const shareResult = async () => {
    if (window.Capacitor?.isNativePlatform()) {
      const { Share } = await import('@capacitor/share');
      await Share.share({ text: result });
    } else { navigator.share?.({ text: result }); }
  };

  return (
    <div className="page">
      <div className="page-header">
        <button onClick={() => nav('/')} className="back-btn"><ArrowLeft size={18} /></button>
        <h1>Text Scanner (OCR)</h1>
      </div>
      <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFile} style={{ display: 'none' }} />

      {!result && !scanning && (
        <div className="card" style={{ textAlign: 'center', padding: '40px 20px' }}>
          <Type size={48} color="var(--text-muted)" style={{ marginBottom: 16 }} />
          <p style={{ color: 'var(--text-muted)', marginBottom: 16 }}>Extract text from any image or document</p>
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={takePhoto} className="btn btn-primary" style={{ flex: 1 }}><Camera size={16} /> Take Photo</button>
            <button onClick={startLiveOCR} className="btn btn-outline" style={{ flex: 1 }}><Type size={16} /> Live OCR</button>
          </div>
        </div>
      )}

      {scanning && (
        <div className="card">
          <div style={{ borderRadius: 12, overflow: 'hidden', background: '#000' }}>
            <video ref={videoRef} style={{ width: '100%', display: 'block' }} autoPlay playsInline />
          </div>
          <button onClick={captureAndRecognize} className="btn btn-primary btn-full" style={{ marginTop: 12 }}>Capture & Recognize</button>
          <button onClick={() => { if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop()); setScanning(false); }} className="btn btn-outline btn-full" style={{ marginTop: 8 }}>Cancel</button>
        </div>
      )}

      {loading && (
        <div className="card" style={{ textAlign: 'center', padding: 40 }}>
          <div className="animate-spin" style={{ width: 40, height: 40, border: '3px solid var(--border)', borderTopColor: 'var(--primary)', borderRadius: '50%', margin: '0 auto 12px' }} />
          <p style={{ color: 'var(--text-muted)' }}>Recognizing text...</p>
        </div>
      )}

      {result && !loading && (
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <Type size={18} color="var(--primary)" />
            <span style={{ fontWeight: 700 }}>Recognized Text</span>
            <span style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--text-muted)' }}>{result.split(/\s+/).length} words</span>
          </div>
          <textarea readOnly value={result} style={{ background: 'var(--bg)', padding: 12, borderRadius: 8, fontSize: 13, height: 200, resize: 'vertical', fontFamily: 'monospace', lineHeight: 1.5 }} />
          <div className="result-actions">
            <button onClick={copyResult} className="btn btn-primary" style={{ flex: 1 }}><Copy size={14} /> Copy All</button>
            <button onClick={shareResult} className="btn btn-outline" style={{ flex: 1 }}><Share2 size={14} /> Share</button>
          </div>
          <button onClick={() => setResult(null)} className="btn btn-outline btn-full" style={{ marginTop: 8 }}>Scan Another</button>
        </div>
      )}
    </div>
  );
}
