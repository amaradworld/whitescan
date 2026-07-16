import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Trash2, Clock, QrCode, Barcode, FileText, Type, Contact, Palette, Search } from 'lucide-react';
import { getHistory, clearHistory, deleteHistoryItem } from '../lib/storage';
import toast from 'react-hot-toast';

const typeIcons = { qr: QrCode, barcode: Barcode, document: FileText, ocr: Type, 'business-card': Contact, color: Palette };
const typeColors = { qr: '#6366f1', barcode: '#8b5cf6', document: '#06b6d4', ocr: '#22c55e', 'business-card': '#f59e0b', color: '#ef4444' };

const formatTime = (ts) => {
  const d = new Date(ts);
  const now = new Date();
  const diff = now - d;
  if (diff < 60000) return 'Just now';
  if (diff < 3600000) return `${Math.floor(diff/60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff/3600000)}h ago`;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
};

export default function HistoryPage() {
  const nav = useNavigate();
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => { getHistory().then(setItems); }, []);

  const handleClear = async () => {
    if (!confirm('Clear all history?')) return;
    await clearHistory();
    setItems([]);
    toast.success('History cleared');
  };

  const handleDelete = async (id) => {
    await deleteHistoryItem(id);
    setItems(prev => prev.filter(h => h.id !== id));
    toast.success('Deleted');
  };

  const filtered = items.filter(h => {
    if (filter && h.type !== filter) return false;
    if (search && !h.content?.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const types = [...new Set(items.map(h => h.type))];

  return (
    <div className="page">
      <div className="page-header">
        <button onClick={() => nav('/')} className="back-btn"><ArrowLeft size={18} /></button>
        <h1>Scan History</h1>
        {items.length > 0 && (
          <button onClick={handleClear} style={{ marginLeft: 'auto', background: 'none', border: 'none', color: 'var(--danger)', cursor: 'pointer', fontSize: 13 }}>Clear All</button>
        )}
      </div>

      {items.length > 0 && (
        <div style={{ position: 'relative', marginBottom: 12 }}>
          <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search history..."
            style={{ paddingLeft: 36 }} />
        </div>
      )}

      {types.length > 1 && (
        <div style={{ display: 'flex', gap: 6, marginBottom: 16, overflowX: 'auto', paddingBottom: 4 }}>
          <button onClick={() => setFilter('')} className={`btn ${!filter ? 'btn-primary' : 'btn-outline'}`} style={{ fontSize: 12, padding: '6px 12px', whiteSpace: 'nowrap' }}>All ({items.length})</button>
          {types.map(t => {
            const Icon = typeIcons[t] || Clock;
            return (
              <button key={t} onClick={() => setFilter(t)} className={`btn ${filter === t ? 'btn-primary' : 'btn-outline'}`}
                style={{ fontSize: 12, padding: '6px 12px', whiteSpace: 'nowrap' }}>
                <Icon size={12} /> {t.replace('-', ' ')} ({items.filter(h => h.type === t).length})
              </button>
            );
          })}
        </div>
      )}

      {items.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '48px 20px' }}>
          <Clock size={48} color="var(--text-muted)" style={{ marginBottom: 12 }} />
          <p style={{ color: 'var(--text-muted)' }}>No scan history yet</p>
          <button onClick={() => nav('/')} className="btn btn-primary" style={{ marginTop: 16 }}>Start Scanning</button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 32 }}>
          <p style={{ color: 'var(--text-muted)' }}>No matches found</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {filtered.map(h => {
            const Icon = typeIcons[h.type] || Clock;
            const color = typeColors[h.type] || 'var(--text-muted)';
            return (
              <div key={h.id} className="card" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 12 }}>
                <div style={{ width: 40, height: 40, borderRadius: 10, background: color + '20', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Icon size={18} color={color} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {h.content?.substring(0, 60)}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                    {h.type.replace('-', ' ')} · {formatTime(h.timestamp)}
                  </div>
                </div>
                <button onClick={() => { navigator.clipboard.writeText(h.content); toast.success('Copied!'); }}
                  style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 4 }}>
                  📋
                </button>
                <button onClick={() => handleDelete(h.id)}
                  style={{ background: 'none', border: 'none', color: 'var(--danger)', cursor: 'pointer', padding: 4 }}>
                  <Trash2 size={14} />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
