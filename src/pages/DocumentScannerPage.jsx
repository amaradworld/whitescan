import { useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Camera, FileText, Plus, Trash2, Download } from 'lucide-react';
import { addToHistory } from '../lib/storage';
import toast from 'react-hot-toast';

export default function DocumentScannerPage() {
  const nav = useNavigate();
  const [pages, setPages] = useState([]);
  const [activePage, setActivePage] = useState(0);
  const [phase, setPhase] = useState('capture');
  const [corners, setCorners] = useState([
    { x: 0.1, y: 0.1 }, { x: 0.9, y: 0.1 },
    { x: 0.9, y: 0.9 }, { x: 0.1, y: 0.9 },
  ]);
  const [dragging, setDragging] = useState(null);
  const [imageSize, setImageSize] = useState({ w: 0, h: 0 });
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const fileInputRef = useRef(null);

  const captureImage = async () => {
    try {
      if (window.Capacitor?.isNativePlatform()) {
        const { Camera, CameraResultType, CameraSource } = await import('@capacitor/camera');
        const photo = await Camera.getPhoto({ resultType: CameraResultType.DataUrl, source: CameraSource.Camera, quality: 90 });
        loadImage(photo.dataUrl);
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
    reader.onload = () => loadImage(reader.result);
    reader.readAsDataURL(file);
  };

  const loadImage = (dataUrl) => {
    const img = new Image();
    img.onload = () => {
      setImageSize({ w: img.width, h: img.height });
      const newPage = { id: Date.now(), original: dataUrl, corrected: null };
      setPages(prev => [...prev, newPage]);
      setActivePage(pages.length);
      setPhase('corners');
    };
    img.src = dataUrl;
  };

  const handlePointerDown = (idx, e) => { e.preventDefault(); setDragging(idx); };
  const handlePointerMove = (e) => {
    if (dragging === null || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    setCorners(prev => { const c = [...prev]; c[dragging] = { x, y }; return c; });
  };
  const handlePointerUp = () => setDragging(null);

  const solveHomography = (src, dst) => {
    const A = [], b = [];
    for (let i = 0; i < 4; i++) {
      A.push([src[i].x, src[i].y, 1, 0, 0, 0, -dst[i].x * src[i].x, -dst[i].x * src[i].y]);
      b.push(dst[i].x);
      A.push([0, 0, 0, src[i].x, src[i].y, 1, -dst[i].y * src[i].x, -dst[i].y * src[i].y]);
      b.push(dst[i].y);
    }
    // Gaussian elimination
    const n = 8;
    const M = A.map((row, i) => [...row, b[i]]);
    for (let col = 0; col < n; col++) {
      let maxRow = col;
      for (let row = col + 1; row < n; row++) if (Math.abs(M[row][col]) > Math.abs(M[maxRow][col])) maxRow = row;
      [M[col], M[maxRow]] = [M[maxRow], M[col]];
      if (Math.abs(M[col][col]) < 1e-10) return null;
      for (let row = col + 1; row < n; row++) {
        const f = M[row][col] / M[col][col];
        for (let j = col; j <= n; j++) M[row][j] -= f * M[col][j];
      }
    }
    const h = new Array(n);
    for (let i = n - 1; i >= 0; i--) {
      h[i] = M[i][n];
      for (let j = i + 1; j < n; j++) h[i] -= M[i][j] * h[j];
      h[i] /= M[i][i];
    }
    return [[h[0], h[1], h[2]], [h[3], h[4], h[5]], [h[6], h[7], 1]];
  };

  const invertMatrix = (m) => {
    const det = m[0][0]*(m[1][1]*m[2][2]-m[1][2]*m[2][1]) - m[0][1]*(m[1][0]*m[2][2]-m[1][2]*m[2][0]) + m[0][2]*(m[1][0]*m[2][1]-m[1][1]*m[2][0]);
    if (Math.abs(det) < 1e-10) return null;
    const inv = Array.from({length:3}, () => new Array(3));
    inv[0][0] = (m[1][1]*m[2][2]-m[1][2]*m[2][1])/det;
    inv[0][1] = (m[0][2]*m[2][1]-m[0][1]*m[2][2])/det;
    inv[0][2] = (m[0][1]*m[1][2]-m[0][2]*m[1][1])/det;
    inv[1][0] = (m[1][2]*m[2][0]-m[1][0]*m[2][2])/det;
    inv[1][1] = (m[0][0]*m[2][2]-m[0][2]*m[2][0])/det;
    inv[1][2] = (m[0][2]*m[1][0]-m[0][0]*m[1][2])/det;
    inv[2][0] = (m[1][0]*m[2][1]-m[1][1]*m[2][0])/det;
    inv[2][1] = (m[0][1]*m[2][0]-m[0][0]*m[2][1])/det;
    inv[2][2] = (m[0][0]*m[1][1]-m[0][1]*m[1][0])/det;
    return inv;
  };

  const applyPerspective = (dataUrl, srcCorners) => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const srcW = img.width, srcH = img.height;
        const dstW = Math.round(Math.max(
          Math.hypot(srcCorners[1].x - srcCorners[0].x, srcCorners[1].y - srcCorners[0].y) * srcW,
          Math.hypot(srcCorners[2].x - srcCorners[3].x, srcCorners[2].y - srcCorners[3].y) * srcW
        ));
        const dstH = Math.round(Math.max(
          Math.hypot(srcCorners[3].x - srcCorners[0].x, srcCorners[3].y - srcCorners[0].y) * srcH,
          Math.hypot(srcCorners[2].x - srcCorners[1].x, srcCorners[2].y - srcCorners[1].y) * srcH
        ));
        const src = srcCorners.map(c => ({ x: c.x * srcW, y: c.y * srcH }));
        const dst = [{ x: 0, y: 0 }, { x: dstW, y: 0 }, { x: dstW, y: dstH }, { x: 0, y: dstH }];
        const H = solveHomography(src, dst);
        if (!H) { resolve(dataUrl); return; }
        const Hinv = invertMatrix(H);
        if (!Hinv) { resolve(dataUrl); return; }

        const srcCanvas = document.createElement('canvas');
        srcCanvas.width = srcW; srcCanvas.height = srcH;
        const srcCtx = srcCanvas.getContext('2d');
        srcCtx.drawImage(img, 0, 0);
        const srcData = srcCtx.getImageData(0, 0, srcW, srcH);

        const dstCanvas = document.createElement('canvas');
        dstCanvas.width = dstW; dstCanvas.height = dstH;
        const dstCtx = dstCanvas.getContext('2d');
        const dstData = dstCtx.createImageData(dstW, dstH);

        for (let y = 0; y < dstH; y++) {
          for (let x = 0; x < dstW; x++) {
            const w = Hinv[2][0]*x + Hinv[2][1]*y + Hinv[2][2];
            const sx = (Hinv[0][0]*x + Hinv[0][1]*y + Hinv[0][2]) / w;
            const sy = (Hinv[1][0]*x + Hinv[1][1]*y + Hinv[1][2]) / w;
            if (sx >= 0 && sx < srcW - 1 && sy >= 0 && sy < srcH - 1) {
              const ix = Math.floor(sx), iy = Math.floor(sy);
              const dx = sx - ix, dy = sy - iy;
              const idx = (y * dstW + x) * 4;
              const i00 = (iy * srcW + ix) * 4;
              const i10 = (iy * srcW + ix + 1) * 4;
              const i01 = ((iy + 1) * srcW + ix) * 4;
              const i11 = ((iy + 1) * srcW + ix + 1) * 4;
              for (let c = 0; c < 4; c++) {
                dstData.data[idx + c] = Math.round(
                  srcData.data[i00+c]*(1-dx)*(1-dy) + srcData.data[i10+c]*dx*(1-dy) +
                  srcData.data[i01+c]*(1-dx)*dy + srcData.data[i11+c]*dx*dy
                );
              }
            }
          }
        }
        dstCtx.putImageData(dstData, 0, 0);
        resolve(dstCanvas.toDataURL('image/png'));
      };
      img.src = dataUrl;
    });
  };

  const confirmCorners = async () => {
    const page = pages[activePage];
    if (!page) return;
    toast.loading('Processing...');
    const corrected = await applyPerspective(page.original, corners);
    setPages(prev => prev.map((p, i) => i === activePage ? { ...p, corrected } : p));
    toast.dismiss();
    toast.success('Document corrected!');
    setPhase('result');
  };

  const addPage = () => {
    setPhase('capture');
  };

  const deletePage = (idx) => {
    setPages(prev => prev.filter((_, i) => i !== idx));
    setActivePage(Math.min(activePage, pages.length - 2));
    if (pages.length <= 1) setPhase('capture');
  };

  const savePNG = () => {
    const page = pages[activePage];
    if (!page?.corrected) return;
    const a = document.createElement('a');
    a.href = page.corrected;
    a.download = `document-page-${activePage + 1}.png`;
    a.click();
    toast.success('Saved!');
  };

  const savePDF = async () => {
    const { jsPDF } = await import('jspdf');
    const doc = new jsPDF();
    const correctedPages = pages.filter(p => p.corrected);
    if (correctedPages.length === 0) { toast.error('No pages to export'); return; }
    correctedPages.forEach((page, i) => {
      if (i > 0) doc.addPage();
      const img = new Image();
      img.src = page.corrected;
      const ratio = img.width / img.height;
      const w = 210; const h = w / ratio;
      doc.addImage(page.corrected, 'PNG', 0, 0, w, h);
    });
    doc.save('whitescan-document.pdf');
    toast.success('PDF saved!');
    await addToHistory({ type: 'document', content: `${correctedPages.length} page(s)`, format: 'PDF' });
  };

  return (
    <div className="page">
      <div className="page-header">
        <button onClick={() => nav('/')} className="back-btn"><ArrowLeft size={18} /></button>
        <h1>Document Scanner</h1>
      </div>

      <input ref={fileInputRef} type="file" accept="image/*" capture="environment" onChange={handleFile} style={{ display: 'none' }} />

      {phase === 'capture' && (
        <div className="card" style={{ textAlign: 'center', padding: '48px 20px' }}>
          <FileText size={48} color="var(--text-muted)" style={{ marginBottom: 16 }} />
          <p style={{ color: 'var(--text-muted)', marginBottom: 16 }}>Capture a document to scan</p>
          <button onClick={captureImage} className="btn btn-primary btn-full"><Camera size={16} /> Take Photo</button>
        </div>
      )}

      {phase === 'corners' && pages[activePage] && (
        <div className="card">
          <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 12 }}>Drag corners to adjust crop area</p>
          <div ref={containerRef} style={{ position: 'relative', width: '100%', aspectRatio: '3/4', borderRadius: 12, overflow: 'hidden', background: '#000' }}
            onPointerMove={handlePointerMove} onPointerUp={handlePointerUp} onPointerLeave={handlePointerUp}>
            <img src={pages[activePage].original} style={{ width: '100%', height: '100%', objectFit: 'contain' }} draggable={false} />
            <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
              <polygon points={corners.map(c => `${c.x*100}%,${c.y*100}%`).join(' ')} fill="rgba(99,102,241,0.15)" stroke="var(--primary)" strokeWidth="2" />
            </svg>
            {corners.map((c, i) => (
              <div key={i} onPointerDown={(e) => handlePointerDown(i, e)}
                style={{ position: 'absolute', left: `${c.x*100}%`, top: `${c.y*100}%`, transform: 'translate(-50%,-50%)', width: 32, height: 32, borderRadius: '50%', background: 'var(--primary)', border: '3px solid white', cursor: 'grab', zIndex: 10, touchAction: 'none' }} />
            ))}
          </div>
          <button onClick={confirmCorners} className="btn btn-primary btn-full" style={{ marginTop: 12 }}>Apply Crop</button>
        </div>
      )}

      {phase === 'result' && (
        <div className="card">
          {pages[activePage]?.corrected && (
            <img src={pages[activePage].corrected} style={{ width: '100%', borderRadius: 12, marginBottom: 12 }} />
          )}
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={savePNG} className="btn btn-outline" style={{ flex: 1 }}><Download size={14} /> PNG</button>
            <button onClick={savePDF} className="btn btn-outline" style={{ flex: 1 }}><Download size={14} /> PDF</button>
            <button onClick={addPage} className="btn btn-primary" style={{ flex: 1 }}><Plus size={14} /> Add Page</button>
          </div>
        </div>
      )}

      {pages.length > 0 && (
        <div style={{ display: 'flex', gap: 8, marginTop: 16, overflowX: 'auto', padding: '4px 0' }}>
          {pages.map((page, i) => (
            <div key={page.id} onClick={() => { setActivePage(i); setPhase(page.corrected ? 'result' : 'corners'); }}
              style={{ minWidth: 64, height: 80, borderRadius: 8, overflow: 'hidden', border: i === activePage ? '2px solid var(--primary)' : '2px solid var(--border)', position: 'relative', cursor: 'pointer' }}>
              <img src={page.corrected || page.original} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              <button onClick={(e) => { e.stopPropagation(); deletePage(i); }}
                style={{ position: 'absolute', top: 2, right: 2, width: 20, height: 20, borderRadius: '50%', background: 'rgba(0,0,0,0.7)', color: 'white', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
                <Trash2 size={10} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
