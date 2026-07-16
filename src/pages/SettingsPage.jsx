import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Info, Shield, Star } from 'lucide-react';

export default function SettingsPage() {
  const nav = useNavigate();

  return (
    <div className="page">
      <div className="page-header">
        <button onClick={() => nav('/')} className="back-btn"><ArrowLeft size={18} /></button>
        <h1>Settings</h1>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
            <div style={{ width: 48, height: 48, borderRadius: 12, background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <span style={{ fontSize: 24 }}>🔍</span>
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 18 }}>Whitescan</div>
              <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>v1.0.0</div>
            </div>
          </div>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.5 }}>
            Universal scanner app for all your scanning needs. QR codes, barcodes, documents, text recognition, business cards, and color identification.
          </p>
        </div>

        <div className="card">
          <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 12 }}>Supported Formats</h3>
          {[
            { label: 'QR Codes', desc: 'URLs, WiFi, contacts, text, vCards' },
            { label: 'Barcodes', desc: 'EAN-13, EAN-8, UPC-A, UPC-E, Code 128, Code 39, ITF, Codabar' },
            { label: 'Documents', desc: 'Auto edge detection, perspective correction, PDF export' },
            { label: 'OCR', desc: 'Text recognition from images and camera' },
            { label: 'Business Cards', desc: 'Auto-extract name, phone, email, company' },
            { label: 'Colors', desc: 'HEX, RGB, HSL values with color names' },
          ].map(f => (
            <div key={f.label} style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
              <div style={{ fontSize: 13, fontWeight: 600 }}>{f.label}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{f.desc}</div>
            </div>
          ))}
        </div>

        <div className="card">
          <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 12 }}>Privacy</h3>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.5 }}>
            All scanning is done locally on your device. No data is sent to any server. Your scan history is stored only on your device.
          </p>
        </div>

        <div className="card" style={{ textAlign: 'center', padding: 24 }}>
          <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>Made with ❤️ for everyone</p>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>Whitescan v1.0.0</p>
        </div>
      </div>
    </div>
  );
}
