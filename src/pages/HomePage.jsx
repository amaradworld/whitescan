import { useNavigate } from 'react-router-dom';
import { QrCode, Barcode, FileText, Type, Contact, Palette, Clock, Settings } from 'lucide-react';

const scanners = [
  { id: 'qr', label: 'QR Code', desc: 'Scan & generate QR codes', icon: QrCode, color: '#6366f1', path: '/scan/qr' },
  { id: 'barcode', label: 'Barcode', desc: 'EAN, UPC, Code 128 & more', icon: Barcode, color: '#8b5cf6', path: '/scan/barcode' },
  { id: 'document', label: 'Document', desc: 'Scan docs to PDF', icon: FileText, color: '#06b6d4', path: '/scan/document' },
  { id: 'ocr', label: 'Text (OCR)', desc: 'Extract text from images', icon: Type, color: '#22c55e', path: '/scan/ocr' },
  { id: 'business-card', label: 'Business Card', desc: 'Scan cards to contacts', icon: Contact, color: '#f59e0b', path: '/scan/business-card' },
  { id: 'color', label: 'Color Scanner', desc: 'Identify colors from camera', icon: Palette, color: '#ef4444', path: '/scan/color' },
];

export default function HomePage() {
  const nav = useNavigate();

  return (
    <div className="page">
      <div style={{ textAlign: 'center', padding: '20px 0 24px' }}>
        <div style={{ width: 56, height: 56, borderRadius: 16, background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px' }}>
          <span style={{ fontSize: 28 }}>🔍</span>
        </div>
        <h1 style={{ fontSize: 26, fontWeight: 800 }}>Whitescan</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 14, marginTop: 4 }}>Universal Scanner App</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        {scanners.map(s => (
          <button key={s.id} onClick={() => nav(s.path)}
            style={{
              background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 16,
              padding: '20px 16px', cursor: 'pointer', textAlign: 'left', transition: 'all 0.15s',
            }}
            onMouseDown={e => e.currentTarget.style.transform = 'scale(0.96)'}
            onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}
            onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
          >
            <div style={{ width: 44, height: 44, borderRadius: 12, background: s.color + '20', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 10 }}>
              <s.icon size={22} color={s.color} />
            </div>
            <div style={{ fontSize: 15, fontWeight: 700 }}>{s.label}</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{s.desc}</div>
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
        <button onClick={() => nav('/history')} className="btn btn-outline" style={{ flex: 1 }}>
          <Clock size={16} /> History
        </button>
        <button onClick={() => nav('/settings')} className="btn btn-outline" style={{ flex: 1 }}>
          <Settings size={16} /> Settings
        </button>
      </div>
    </div>
  );
}
