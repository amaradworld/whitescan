import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Camera, Contact, Phone, Mail, Building, User, Copy, Share2 } from 'lucide-react';
import { addToHistory } from '../lib/storage';
import toast from 'react-hot-toast';

const parseCard = (text) => {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  const email = text.match(/[\w.-]+@[\w.-]+\.\w+/)?.[0] || '';
  const phone = text.match(/[\+]?[\d\s\-()]{7,15}/)?.[0]?.trim() || '';
  const website = text.match(/https?:\/\/[\w.-]+/)?.[0] || text.match(/www\.[\w.-]+/)?.[0] || '';

  let name = '', company = '', title = '';
  for (const line of lines) {
    if (line.match(/\b(LLP|PVT|LTD|INC|CORP|LLC|CO\.|COMPANY|ENTERPRISES|SERVICES|SOLUTIONS|TECHNOLOGIES|GROUP)\b/i)) company = line;
    else if (line.match(/\b(MD|CEO|CTO|CFO|DIRECTOR|MANAGER|ENGINEER|DEVELOPER|DESIGNER|CONSULTANT|ANALYST|OFFICER|HEAD|LEAD|VP|PRESIDENT)\b/i)) title = line;
    else if (!name && !line.match(/@|phone|email|www|http|\d{5}/i) && line.length > 2 && line.length < 50) name = line;
  }

  return { name, company, title, phone, email, website, raw: text };
};

export default function BusinessCardPage() {
  const nav = useNavigate();
  const [contact, setContact] = useState(null);
  const [rawText, setRawText] = useState('');
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef(null);

  const processImage = async (dataUrl) => {
    setLoading(true);
    try {
      let text = '';
      if (window.Capacitor?.isNativePlatform()) {
        const { TextRecognition } = await import('@capacitor-mlkit/text-recognition');
        const result = await TextRecognition.recognize({ text: dataUrl });
        text = result.text;
      } else {
        const { default: Tesseract } = await import('tesseract.js');
        const { data } = await Tesseract.recognize(dataUrl, 'eng');
        text = data.text;
      }
      setRawText(text);
      const parsed = parseCard(text);
      setContact(parsed);
      await addToHistory({ type: 'business-card', content: JSON.stringify(parsed), format: 'Contact' });
      toast.success('Business card parsed!');
    } catch (err) {
      toast.error('Failed to process card');
    }
    setLoading(false);
  };

  const takePhoto = async () => {
    try {
      if (window.Capacitor?.isNativePlatform()) {
        const { Camera, CameraResultType, CameraSource } = await import('@capacitor/camera');
        const photo = await Camera.getPhoto({ resultType: CameraResultType.DataUrl, source: CameraSource.Camera, quality: 90 });
        processImage(photo.dataUrl);
      } else {
        fileInputRef.current?.click();
      }
    } catch (err) { toast.error('Camera failed'); }
  };

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => processImage(reader.result);
    reader.readAsDataURL(file);
  };

  const copyField = (val) => { navigator.clipboard.writeText(val); toast.success('Copied!'); };

  const shareContact = async () => {
    const text = `Name: ${contact.name}\nCompany: ${contact.company}\nTitle: ${contact.title}\nPhone: ${contact.phone}\nEmail: ${contact.email}\nWebsite: ${contact.website}`;
    if (window.Capacitor?.isNativePlatform()) {
      const { Share } = await import('@capacitor/share');
      await Share.share({ text });
    } else { navigator.share?.({ text }); }
  };

  return (
    <div className="page">
      <div className="page-header">
        <button onClick={() => nav('/')} className="back-btn"><ArrowLeft size={18} /></button>
        <h1>Business Card Scanner</h1>
      </div>
      <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFile} style={{ display: 'none' }} />

      {!contact && !loading && (
        <div className="card" style={{ textAlign: 'center', padding: '40px 20px' }}>
          <Contact size={48} color="var(--text-muted)" style={{ marginBottom: 16 }} />
          <p style={{ color: 'var(--text-muted)', marginBottom: 16 }}>Scan a business card to extract contact info</p>
          <button onClick={takePhoto} className="btn btn-primary btn-full"><Camera size={16} /> Take Photo</button>
        </div>
      )}

      {loading && (
        <div className="card" style={{ textAlign: 'center', padding: 40 }}>
          <div className="animate-spin" style={{ width: 40, height: 40, border: '3px solid var(--border)', borderTopColor: 'var(--primary)', borderRadius: '50%', margin: '0 auto 12px' }} />
          <p style={{ color: 'var(--text-muted)' }}>Processing business card...</p>
        </div>
      )}

      {contact && (
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
            <div style={{ width: 48, height: 48, borderRadius: 12, background: 'var(--primary)20', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <User size={24} color="var(--primary)" />
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 16 }}>{contact.name || 'Unknown'}</div>
              {contact.title && <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>{contact.title}</div>}
              {contact.company && <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>{contact.company}</div>}
            </div>
          </div>

          {[
            { icon: Phone, label: 'Phone', value: contact.phone },
            { icon: Mail, label: 'Email', value: contact.email },
            { icon: Building, label: 'Company', value: contact.company },
          ].filter(f => f.value).map(f => (
            <div key={f.label} onClick={() => copyField(f.value)}
              style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0', borderBottom: '1px solid var(--border)', cursor: 'pointer' }}>
              <f.icon size={16} color="var(--text-muted)" />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{f.label}</div>
                <div style={{ fontSize: 14 }}>{f.value}</div>
              </div>
              <Copy size={14} color="var(--text-muted)" />
            </div>
          ))}

          <div className="result-actions" style={{ marginTop: 16 }}>
            <button onClick={shareContact} className="btn btn-primary" style={{ flex: 1 }}><Share2 size={14} /> Share</button>
            <button onClick={() => { setContact(null); setRawText(''); }} className="btn btn-outline" style={{ flex: 1 }}>Scan Another</button>
          </div>

          <details style={{ marginTop: 12 }}>
            <summary style={{ fontSize: 12, color: 'var(--text-muted)', cursor: 'pointer' }}>Raw OCR text</summary>
            <pre style={{ background: 'var(--bg)', padding: 8, borderRadius: 6, fontSize: 11, marginTop: 6, whiteSpace: 'pre-wrap' }}>{rawText}</pre>
          </details>
        </div>
      )}
    </div>
  );
}
