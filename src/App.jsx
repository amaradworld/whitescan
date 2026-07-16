import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import HomePage from './pages/HomePage';
import QRScannerPage from './pages/QRScannerPage';
import BarcodeScannerPage from './pages/BarcodeScannerPage';
import DocumentScannerPage from './pages/DocumentScannerPage';
import OCRScannerPage from './pages/OCRScannerPage';
import BusinessCardPage from './pages/BusinessCardPage';
import ColorScannerPage from './pages/ColorScannerPage';
import HistoryPage from './pages/HistoryPage';
import SettingsPage from './pages/SettingsPage';
import './index.css';

export default function App() {
  return (
    <BrowserRouter>
      <Toaster position="top-center" toastOptions={{ duration: 2000, style: { borderRadius: '12px', fontSize: '14px' } }} />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/scan/qr" element={<QRScannerPage />} />
        <Route path="/scan/barcode" element={<BarcodeScannerPage />} />
        <Route path="/scan/document" element={<DocumentScannerPage />} />
        <Route path="/scan/ocr" element={<OCRScannerPage />} />
        <Route path="/scan/business-card" element={<BusinessCardPage />} />
        <Route path="/scan/color" element={<ColorScannerPage />} />
        <Route path="/history" element={<HistoryPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Routes>
    </BrowserRouter>
  );
}
