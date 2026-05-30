/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  QrCode, 
  Link as LinkIcon, 
  Download, 
  Copy, 
  Upload, 
  Trash2, 
  Check, 
  RefreshCw, 
  Sparkles, 
  Settings, 
  ExternalLink, 
  Image as ImageIcon,
  CheckCircle,
  AlertTriangle,
  History,
  X,
  ChevronDown
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { QRCodeConfig, HistoryItem } from './types';
import { drawQRCodeOnCanvas, downloadCanvasAsPNG, getQRCodeAsSVG, downloadSVG } from './utils/qrHelper';
import { COLOR_PRESETS, TEMPLATE_LINKS } from './constants/presets';

const STORAGE_KEY = 'qr_generator_history_v1';

export default function App() {
  // --- STATE ---
  const [text, setText] = useState<string>('https://linear.app/matrix-design-system/v2/docs');
  const [fgColor, setFgColor] = useState<string>('#1E293B');
  const [bgColor, setBgColor] = useState<string>('#FFFFFF');
  const [errorCorrectionLevel, setErrorCorrectionLevel] = useState<'L' | 'M' | 'Q' | 'H'>('Q');
  const [margin, setMargin] = useState<number>(4);
  const [size, setSize] = useState<number>(512); // resolution width for high-quality export
  const [logoDataUrl, setLogoDataUrl] = useState<string | undefined>(undefined);
  const [logoSize, setLogoSize] = useState<number>(18); // percent (10% to 30%)
  const [logoMargin, setLogoMargin] = useState<number>(6); // px padding around logo
  const [moduleShape, setModuleShape] = useState<'square' | 'rounded' | 'dot'>('square');

  const [dragActive, setDragActive] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'success' | 'info' | 'error'>('success');
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [showAdvanced, setShowAdvanced] = useState<boolean>(true);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // --- DERIVED / COMPUTED ---
  const isUrlValid = (input: string) => {
    try {
      new URL(input);
      return true;
    } catch (_) {
      return false;
    }
  };

  const currentConfig: QRCodeConfig = {
    text,
    fgColor,
    bgColor,
    errorCorrectionLevel,
    margin,
    size,
    logoDataUrl,
    logoSize,
    logoMargin,
    moduleShape,
  };

  // --- EFFECTS ---
  // Load History from Local Storage
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        setHistory(JSON.parse(saved));
      } catch (e) {
        console.error('Failed to parse history localStorage', e);
      }
    }
  }, []);

  // Sync canvas redraw with config dependencies
  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      drawQRCodeOnCanvas(canvas, currentConfig).catch((err) => {
        showToast('Failed to redraw QR code preview.', 'error');
      });
    }
  }, [text, fgColor, bgColor, errorCorrectionLevel, margin, size, logoDataUrl, logoSize, logoMargin, moduleShape]);

  // --- ACTIONS ---
  const showToast = (message: string, type: 'success' | 'info' | 'error' = 'success') => {
    setToastMessage(message);
    setToastType(type);
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  const saveToHistory = () => {
    if (!text.trim()) {
      showToast('Please enter a valid URL or text first.', 'error');
      return;
    }

    const newItem: HistoryItem = {
      id: Date.now().toString(),
      text,
      timestamp: Date.now(),
      config: { ...currentConfig }
    };

    const updatedHistory = [newItem, ...history.filter(h => h.text !== text)].slice(0, 8);
    setHistory(updatedHistory);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedHistory));
    showToast('Saved to scan history.', 'success');
  };

  const deleteHistoryItem = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = history.filter(item => item.id !== id);
    setHistory(updated);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    showToast('Deleted from history.', 'info');
  };

  const loadHistoryItem = (item: HistoryItem) => {
    setText(item.config.text);
    setFgColor(item.config.fgColor);
    setBgColor(item.config.bgColor);
    setErrorCorrectionLevel(item.config.errorCorrectionLevel);
    setMargin(item.config.margin);
    setSize(item.config.size);
    setLogoDataUrl(item.config.logoDataUrl);
    setLogoSize(item.config.logoSize);
    setLogoMargin(item.config.logoMargin);
    setModuleShape(item.config.moduleShape || 'square');
    showToast('Applied config from history.', 'success');
  };

  const handleDownloadPNG = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const sanitizedName = text.replace(/[^a-z0-9]/gi, '_').toLowerCase().slice(0, 30) || 'qrcode';
      downloadCanvasAsPNG(canvas, `qr_${sanitizedName}.png`);
      showToast('Successfully downloaded QR as PNG!', 'success');
    }
  };

  const handleDownloadSVG = async () => {
    try {
      const svgString = await getQRCodeAsSVG(currentConfig);
      const sanitizedName = text.replace(/[^a-z0-9]/gi, '_').toLowerCase().slice(0, 30) || 'qrcode';
      downloadSVG(svgString, `qr_${sanitizedName}.svg`);
      showToast('Successfully downloaded QR as SVG!', 'success');
    } catch (err) {
      showToast('SVG download fail.', 'error');
    }
  };

  const handleCopyToClipboard = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    try {
      canvas.toBlob((blob) => {
        if (!blob) {
          showToast('Failed to copy. Try downloading.', 'error');
          return;
        }
        navigator.clipboard.write([
          new ClipboardItem({
            'image/png': blob
          })
        ]).then(() => {
          showToast('QR Code image copied to clipboard!', 'success');
        }).catch((err) => {
          console.error(err);
          showToast('Clipboard block: Please right click to copy or download.', 'info');
        });
      }, 'image/png');
    } catch (e) {
      showToast('Copy not supported on this browser context. Please download.', 'error');
    }
  };

  // --- FILE UPLOADER (DRAG / CHOOSE) ---
  const processImageFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      showToast('Please upload a valid image file (PNG/JPG).', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      setLogoDataUrl(dataUrl);
      showToast('Logo uploaded. QR auto-enhanced to High damage correction level!', 'success');
    };
    reader.onerror = () => {
      showToast('Failed to read image file.', 'error');
    };
    reader.readAsDataURL(file);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processImageFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processImageFile(e.target.files[0]);
    }
  };

  const clearLogo = () => {
    setLogoDataUrl(undefined);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    showToast('Logo removed.', 'info');
  };

  const handleReset = () => {
    setText('https://linear.app/matrix-design-system/v2/docs');
    setFgColor('#1E293B');
    setBgColor('#FFFFFF');
    setErrorCorrectionLevel('Q');
    setMargin(4);
    setSize(512);
    setLogoDataUrl(undefined);
    setModuleShape('square');
    showToast('Reset modifications back to standard.', 'info');
  };

  return (
    <div id="app-root" className="min-h-screen bg-slate-50 flex flex-col justify-between font-sans antialiased text-slate-900">
      
      {/* Toast Notification - Retained for smooth feedback */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            id="notification-toast"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-5 py-3 border-2 border-slate-900 bg-white font-mono text-xs uppercase tracking-wider shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]`}
          >
            {toastType === 'success' && <CheckCircle className="h-4 w-4 text-indigo-600 flex-shrink-0" />}
            {toastType === 'error' && <AlertTriangle className="h-4 w-4 text-rose-600 flex-shrink-0" />}
            {toastType === 'info' && <RefreshCw className="h-4 w-4 text-indigo-600 animate-spin flex-shrink-0" />}
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header: Geometric Precision */}
      <header className="h-16 border-b-2 border-slate-900 bg-white flex items-center justify-between px-6 sm:px-12 flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-indigo-600 flex items-center justify-center">
            <div className="w-4 h-4 bg-white"></div>
          </div>
          <span className="font-bold tracking-tight text-lg uppercase font-sans">Orion.QR</span>
        </div>
        <nav className="hidden md:flex gap-8 text-xs font-bold uppercase tracking-widest text-slate-500">
          <span className="text-indigo-600 border-b-2 border-indigo-600 pb-1 cursor-default">Generator</span>
          <span className="hover:text-slate-900 cursor-default transition-colors">API Console</span>
          <span className="hover:text-slate-900 cursor-default transition-colors">Enterprise</span>
        </nav>
        <button 
          onClick={handleReset}
          className="px-4 py-1.5 border-2 border-slate-900 text-xs font-bold uppercase tracking-tighter hover:bg-slate-900 hover:text-white transition-colors"
        >
          Reset Orion
        </button>
      </header>

      {/* Main Symmetrical Grid Layout */}
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-0 border-b-2 border-slate-900">
        
        {/* LEFT SECTION (lg:col-span-7): Controls, Customization with stark sharp grids */}
        <div className="lg:col-span-7 flex flex-col justify-center py-10 px-6 sm:px-12 lg:px-16 border-b-2 lg:border-b-0 lg:border-r-2 border-slate-900 bg-white space-y-8">
          
          {/* Typographic Introduction */}
          <div>
            <span className="text-xs font-bold text-indigo-600 uppercase tracking-[0.2em] mb-3 block">
              Fast Convert Engine
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 leading-tight tracking-tight mb-4">
              Transform URLs into<br/>
              <span className="text-indigo-600">Structured Data.</span>
            </h1>
            <p className="text-slate-500 max-w-lg text-sm sm:text-base leading-relaxed">
              Generate pixel-perfect geometric QR codes for marketing assets, physical design, and instant user navigation.
            </p>
          </div>

          {/* Form & Tuning Grid */}
          <div className="space-y-6">
            
            {/* Source Link / QR text Input with custom absolute floating badge */}
            <div className="relative pt-2">
              <label htmlFor="url-input-field" className="text-[10px] font-bold text-slate-900 uppercase absolute -top-1 left-4 bg-white px-2 tracking-widest z-15 border border-slate-900/60 flex items-center gap-1">
                <LinkIcon className="h-3 w-3" />
                Target Input Payload
              </label>
              
              <div className="flex">
                <input
                  id="url-input-field"
                  type="text"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Insert links or plain text..."
                  className="w-full p-4 sm:p-5 border-2 border-slate-900 text-slate-900 font-mono text-xs sm:text-sm focus:outline-none placeholder-slate-400 bg-white"
                />
                {text && (
                  <button
                    onClick={() => setText('')}
                    className="p-4 border-2 border-l-0 border-slate-900 bg-slate-50 hover:bg-rose-50 text-slate-500 hover:text-rose-600 transition-colors"
                    title="Clear content"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
              
              {/* Context validity indicator */}
              <div className="flex justify-between items-center mt-1.5 px-1">
                <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400">
                  Matrix Payload Type
                </span>
                <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 border ${
                  text.trim() === '' ? 'border-slate-300 text-slate-400 bg-slate-50' :
                  isUrlValid(text) ? 'border-indigo-600 text-indigo-700 bg-indigo-50/50' : 'border-amber-500 text-amber-700 bg-amber-50'
                }`}>
                  {text.trim() === '' ? 'Empty' : isUrlValid(text) ? 'Standard URL Path' : 'Literal String'}
                </span>
              </div>
            </div>

            {/* Quick Testing Link Triggers */}
            <div className="p-4 border border-slate-200 bg-slate-50/50">
              <span className="text-[9px] font-bold uppercase text-slate-400 tracking-wider mb-2.5 block">
                Source Presets for Testing
              </span>
              <div className="flex flex-wrap gap-2">
                {TEMPLATE_LINKS.map((link) => (
                  <button
                    key={link.label}
                    onClick={() => setText(link.url)}
                    className={`text-[11px] font-bold uppercase tracking-wider px-3 py-1.5 border transition-all ${
                      text === link.url
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-300 bg-white hover:border-slate-900 text-slate-700'
                    }`}
                  >
                    {link.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Geometry / Design Tuning parameters */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              
              {/* Color Presets Picker styled as modular elements */}
              <div className="p-4 border-2 border-slate-900 bg-white">
                <span className="text-[9px] font-bold uppercase tracking-widest text-indigo-600 mb-3 block">
                  Color Scheme Preset
                </span>
                
                <div className="grid grid-cols-3 gap-1.5">
                  {COLOR_PRESETS.map((preset) => {
                    const isSelected = fgColor.toLowerCase() === preset.fgColor.toLowerCase() && bgColor.toLowerCase() === preset.bgColor.toLowerCase();
                    return (
                      <button
                        key={preset.name}
                        onClick={() => {
                          setFgColor(preset.fgColor);
                          setBgColor(preset.bgColor);
                        }}
                        className={`group relative h-9 w-full border ${
                          isSelected ? 'border-slate-900 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]' : 'border-slate-200 hover:border-slate-400'
                        } transition-all overflow-hidden`}
                        title={`${preset.name} (${preset.description})`}
                      >
                        <div className="absolute inset-0 flex">
                          <div className="w-1/2 h-full" style={{ backgroundColor: preset.fgColor }} />
                          <div className="w-1/2 h-full" style={{ backgroundColor: preset.bgColor }} />
                        </div>
                        {isSelected && (
                          <div className="absolute inset-0 flex items-center justify-center bg-slate-900/10">
                            <Check className="h-3.5 w-3.5 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]" />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Exact Colors in inputs */}
              <div className="p-4 border border-slate-200 bg-slate-50 flex flex-col justify-between gap-3">
                <span className="text-[9px] font-bold uppercase tracking-widest text-slate-400 block">
                  Exact Hex Palettes
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <div className="relative">
                    <span className="text-[8px] font-bold text-slate-400 absolute -top-1.5 left-2 bg-slate-50 px-1">FG</span>
                    <input
                      type="text"
                      value={fgColor}
                      onChange={(e) => setFgColor(e.target.value)}
                      className="w-full text-center py-1.5 border border-slate-300 rounded-none bg-white font-mono text-[11px] focus:outline-none focus:border-slate-900"
                    />
                  </div>
                  <div className="relative">
                    <span className="text-[8px] font-bold text-slate-400 absolute -top-1.5 left-2 bg-slate-50 px-1">BG</span>
                    <input
                      type="text"
                      value={bgColor}
                      onChange={(e) => setBgColor(e.target.value)}
                      className="w-full text-center py-1.5 border border-slate-300 rounded-none bg-white font-mono text-[11px] focus:outline-none focus:border-slate-900"
                    />
                  </div>
                </div>
              </div>

            </div>

            {/* QR Code Module Custom Shape Selection */}
            <div className="p-4 border-2 border-slate-900 bg-white">
              <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-600 mb-3 block">
                QR Code Module Shape
              </span>
              <div className="grid grid-cols-3 gap-3">
                {(['square', 'rounded', 'dot'] as const).map((shape) => {
                  const isSelected = moduleShape === shape;
                  return (
                    <button
                      key={shape}
                      onClick={() => setModuleShape(shape)}
                      className={`flex flex-col items-center justify-center p-3 border-2 transition-all cursor-pointer ${
                        isSelected
                          ? 'border-slate-900 bg-slate-900 text-white shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]'
                          : 'border-slate-200 bg-white hover:border-slate-400 text-slate-700'
                      }`}
                    >
                      {/* Visual Grid Segment Preview */}
                      <div className="flex gap-1.5 mb-2">
                        {Array.from({ length: 3 }).map((_, idx) => (
                          <div
                            key={idx}
                            className={`w-3.5 h-3.5 transition-all ${
                              shape === 'square' ? 'rounded-none' :
                              shape === 'rounded' ? 'rounded-[4px]' : 'rounded-full'
                            } ${
                              isSelected ? 'bg-white' : 'bg-slate-900'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-xs font-bold uppercase tracking-widest">
                        {shape}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Optional Logo Upload & Control with geometric precision framing */}
            <div className="border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 flex items-center gap-1">
                  <ImageIcon className="h-3.5 w-3.5 text-indigo-600" />
                  Logo Placement (Center Shield)
                </span>
                {logoDataUrl && (
                  <button
                    onClick={clearLogo}
                    className="text-[9px] font-bold uppercase tracking-wider text-rose-600 hover:text-rose-800 transition-colors"
                  >
                    Clear Placement
                  </button>
                )}
              </div>

              {/* Drag/drop border framing */}
              <div
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`relative border-2 border-dashed p-4 text-center cursor-pointer transition-all ${
                  dragActive 
                    ? 'border-indigo-600 bg-indigo-50/30' 
                    : 'border-slate-200 hover:border-slate-400 bg-slate-50/20'
                        }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />

                {logoDataUrl ? (
                  <div className="flex items-center justify-center gap-4">
                    <div className="h-10 w-10 flex-shrink-0 bg-white p-1 border-2 border-slate-900 flex items-center justify-center overflow-hidden">
                      <img src={logoDataUrl} alt="Logo thumbnail" className="max-h-full max-w-full object-contain" />
                    </div>
                    <div className="text-left">
                      <p className="text-xs font-bold text-slate-900">Custom Brand Shield Active</p>
                      <p className="text-[9px] text-slate-400 uppercase tracking-widest mt-0.5">Click area to change asset</p>
                    </div>
                  </div>
                ) : (
                  <div className="py-2 space-y-1">
                    <div className="text-xs">
                      <span className="font-bold text-indigo-600 hover:underline">Select logo file</span> or drop here
                    </div>
                    <p className="text-[10px] text-slate-400 tracking-wider uppercase">PNG &bull; JPG (Centrally balanced)</p>
                  </div>
                )}
              </div>

              {/* Logo customizer metrics with modular range adjustments */}
              {logoDataUrl && (
                <div className="grid grid-cols-2 gap-4 mt-4 pt-4 border-t border-slate-100">
                  <div className="space-y-1">
                    <div className="flex justify-between items-center text-[10px] uppercase font-bold text-slate-600">
                      <span>Shield Scale</span>
                      <span className="font-mono text-indigo-600">{logoSize}%</span>
                    </div>
                    <input
                      type="range"
                      min="10"
                      max="30"
                      value={logoSize}
                      onChange={(e) => setLogoSize(Number(e.target.value))}
                      className="w-full accent-slate-900 cursor-pointer h-1 bg-slate-100"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between items-center text-[10px] uppercase font-bold text-slate-600">
                      <span>Isolation padding</span>
                      <span className="font-mono text-indigo-600">{logoMargin}px</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="16"
                      value={logoMargin}
                      onChange={(e) => setLogoMargin(Number(e.target.value))}
                      className="w-full accent-slate-900 cursor-pointer h-1 bg-slate-100"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Advanced configurations inside precision border section */}
            <div className="border border-slate-200 bg-slate-50">
              <button
                onClick={() => setShowAdvanced(!showAdvanced)}
                className="w-full flex items-center justify-between p-3.5 text-left text-xs font-bold uppercase tracking-wider text-slate-700 hover:bg-slate-100 transition-colors"
              >
                <span className="flex items-center gap-1.5">
                  <Settings className="h-3.5 w-3.5 text-slate-400" />
                  Geometric Output Variables
                </span>
                <ChevronDown className={`h-4 w-4 text-slate-400 transition-transform ${showAdvanced ? 'rotate-180' : ''}`} />
              </button>

              <AnimatePresence initial={false}>
                {showAdvanced && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.15 }}
                  >
                    <div className="p-4 border-t border-slate-200 bg-white grid grid-cols-1 sm:grid-cols-3 gap-4">
                      
                      <div className="space-y-1">
                        <label className="text-[9px] font-bold uppercase text-slate-400 block">Quiet Zone Frame</label>
                        <select
                          value={margin}
                          onChange={(e) => setMargin(Number(e.target.value))}
                          className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-none text-slate-800 bg-white focus:outline-none focus:border-slate-900"
                        >
                          <option value="0">0 Modules (Tight)</option>
                          <option value="1">1 Module (Minimal)</option>
                          <option value="2">2 Modules (Cohesive)</option>
                          <option value="4">4 Modules (Standard)</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[9px] font-bold uppercase text-slate-400 block">Self-Healing Ratio</label>
                        <select
                          value={errorCorrectionLevel}
                          disabled={!!logoDataUrl}
                          onChange={(e) => setErrorCorrectionLevel(e.target.value as 'L' | 'M' | 'Q' | 'H')}
                          className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-none text-slate-800 bg-white focus:outline-none focus:border-slate-900 disabled:bg-slate-100"
                        >
                          <option value="L">7% (Minimal)</option>
                          <option value="M">15% (Medium)</option>
                          <option value="Q">25% (Quartile)</option>
                          <option value="H">30% (High - Strict)</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between text-[9px] font-bold uppercase text-slate-400">
                          <span>Width</span>
                          <span className="font-mono text-slate-900">{size}px</span>
                        </div>
                        <input
                          type="range"
                          min="200"
                          max="1024"
                          step="64"
                          value={size}
                          onChange={(e) => setSize(Number(e.target.value))}
                          className="w-full accent-slate-950 cursor-pointer h-1.5 bg-slate-100 mt-2"
                        />
                      </div>

                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

          </div>

        </div>

        {/* RIGHT SECTION (lg:col-span-5): Symmetrical results panel with crosshair markers */}
        <div className="lg:col-span-5 bg-[#FAF9F6] flex flex-col items-center justify-center p-8 sm:p-12 relative overflow-hidden">
          
          {/* Subtle architectural tech alignment background hashes */}
          <div className="absolute inset-0 bg-[radial-gradient(#000000_1px,transparent_1px)] [background-size:16px_16px] opacity-15"></div>

          {/* Interactive URL indicator display in real-time layout */}
          {text.trim() && (
            <div className="z-10 mb-6 bg-white border border-slate-200 p-2.5 w-full max-w-sm flex items-center justify-between text-xs transition-shadow shadow-[2px_2px_0px_0px_rgba(0,0,0,0.06)]">
              <span className="text-[10px] font-mono text-slate-400 uppercase truncate pr-3">{text}</span>
              {isUrlValid(text) && (
                <a 
                  id="test-external-intent-link"
                  href={text} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="p-1 hover:bg-slate-50 text-indigo-600 hover:text-indigo-800 transition-colors flex items-center gap-0.5 font-bold uppercase tracking-tight text-[10px]"
                >
                  Visit Link
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          )}

          {/* The Geometric Frame Container with decorative corners */}
          <div className="w-80 h-80 bg-white p-7 border border-slate-200 shadow-2xl relative flex items-center justify-center transition-all">
            
            {/* Real Canvas Rendering Element */}
            <div className="relative flex items-center justify-center max-w-full" style={{ backgroundColor: bgColor }}>
              <canvas 
                ref={canvasRef} 
                id="final-qr-rendering-canvas"
                className="max-w-full h-auto aspect-square"
                style={{ width: '220px', height: '220px' }}
              />

              {!text.trim() && (
                <div className="absolute inset-0 bg-slate-950/95 flex flex-col items-center justify-center p-4 text-center">
                  <AlertTriangle className="h-8 w-8 text-indigo-400 mb-2 animate-bounce" />
                  <span className="text-xs uppercase font-mono tracking-widest text-white">No Link Specified</span>
                  <span className="text-[10px] text-slate-400 mt-1 uppercase">Generating dormant Orion QR skeleton.</span>
                </div>
              )}
            </div>

            {/* Decorative Precision Crosshairs / Anchor Labels exactly as Design specifies */}
            <div className="absolute -top-4 -left-4 w-8 h-8 border-t-2 border-l-2 border-slate-900 pointer-events-none"></div>
            <div className="absolute -bottom-4 -right-4 w-8 h-8 border-b-2 border-r-2 border-slate-900 pointer-events-none"></div>
          </div>

          {/* Export Action Block - stark buttons alignment */}
          <div className="mt-12 w-full max-w-sm flex flex-col gap-3 z-10">
            
            {/* Split primary buttons with solid heavy styling */}
            <div className="grid grid-cols-2 gap-3">
              <button
                id="download-as-png-btn"
                onClick={handleDownloadPNG}
                disabled={!text.trim()}
                className="w-full py-4 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed text-white text-xs font-bold uppercase tracking-[0.2em] transition-all flex items-center justify-center gap-2 border-2 border-slate-900"
              >
                <Download className="h-3.5 w-3.5" />
                PNG Raster
              </button>

              <button
                id="download-as-svg-btn"
                onClick={handleDownloadSVG}
                disabled={!text.trim()}
                className="w-full py-4 bg-white hover:bg-slate-50 disabled:bg-slate-100 disabled:text-slate-300 border-2 border-slate-900 text-slate-900 text-xs font-bold uppercase tracking-[0.2em] transition-all flex items-center justify-center gap-2"
              >
                <Download className="h-3.5 w-3.5" />
                SVG Vector
              </button>
            </div>

            {/* Unified support row */}
            <div className="flex gap-2">
              <button
                id="copy-to-clipboard-btn"
                onClick={handleCopyToClipboard}
                disabled={!text.trim()}
                className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-900 hover:text-slate-950 font-mono text-[10px] uppercase font-bold tracking-wider transition-colors flex items-center justify-center gap-1.5 border border-slate-300"
              >
                <Copy className="h-3 w-3" />
                Copy Image to Clipboard
              </button>

              <button
                id="log-save-history-action"
                onClick={saveToHistory}
                disabled={!text.trim()}
                className="py-2.5 px-4 bg-indigo-50 hover:bg-indigo-100 disabled:bg-slate-100 disabled:text-slate-400 text-indigo-700 font-mono text-[10px] uppercase font-bold tracking-wider transition-colors flex items-center justify-center gap-1.5 border border-indigo-200"
                title="Store Setup in workspace history"
              >
                <History className="h-3 w-3" />
                Save Blueprint
              </button>
            </div>
            
          </div>

        </div>

      </main>

      {/* Symmetrical Bottom Bar: Recent History Directory */}
      <footer className="h-auto md:h-40 border-t-2 border-slate-900 bg-white grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-0 divide-y sm:divide-y-0 sm:divide-x divide-slate-900 flex-shrink-0">
        
        {/* Orion Slot 01: Maker Info */}
        <div 
          key="orion-maker-slot"
          className="p-6 flex flex-col justify-center bg-indigo-50/10 relative"
        >
          <span className="text-[9px] font-bold text-indigo-600 uppercase tracking-widest mb-1.5 block">
            Orion Slot 01
          </span>
          <div className="space-y-1">
            <p className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              Made by Ritam Nath
            </p>
            <a 
              href="mailto:riyan265@proton.me" 
              className="text-[11px] font-mono text-indigo-600 hover:text-indigo-800 hover:underline block"
            >
              Contact: riyan265@proton.me
            </a>
          </div>
        </div>

        {/* Dynamic Scan History Cards: only render active items, no empty placeholders */}
        {history.slice(0, 2).map((item, idx) => (
          <div 
            key={item.id}
            onClick={() => loadHistoryItem(item)}
            className="p-6 relative group cursor-pointer hover:bg-indigo-50/30 transition-colors flex flex-col justify-between"
          >
            <div>
              <span className="text-[9px] font-bold text-indigo-600 uppercase tracking-widest mb-1 shadow-[2px_2px_0px_0px_rgba(99,102,241,0.1)] block">
                Orion Recent 0{idx + 1}
              </span>
              <p className="text-xs font-bold text-slate-900 truncate mb-1">
                {item.text}
              </p>
            </div>
            <div className="flex items-center justify-between mt-2">
              <p className="text-[9px] font-mono text-slate-400 italic">
                Saved {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </p>
              <button
                onClick={(e) => deleteHistoryItem(item.id, e)}
                className="p-1 rounded-none text-slate-400 hover:text-rose-600 hover:bg-slate-100 transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}

        {/* Clean spacers to maintain design grid-columns layout without empty dormant text */}
        {history.length < 1 && <div className="hidden sm:block bg-white" />}
        {history.length < 2 && <div className="hidden md:block bg-white" />}

        {/* Action Button: Clear or status box */}
        <div 
          onClick={() => {
            if (history.length > 0) {
              setHistory([]);
              localStorage.removeItem(STORAGE_KEY);
              showToast('Cleared whole history catalog.', 'info');
            } else {
              showToast('No saved items in storage frame.', 'info');
            }
          }}
          className="p-6 flex flex-col justify-center items-center gap-2 group cursor-pointer bg-slate-50 hover:bg-slate-900 transition-colors"
        >
          <div className="w-6 h-6 border-2 border-slate-900 group-hover:border-white rounded-full flex items-center justify-center">
            <div className="w-2 h-2 bg-slate-900 group-hover:bg-white transition-colors"></div>
          </div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-slate-900 group-hover:text-white transition-colors">
            {history.length > 0 ? 'Wipe Saved Inventory' : 'Inventory Clear'}
          </span>
        </div>

      </footer>
      
    </div>
  );
}
