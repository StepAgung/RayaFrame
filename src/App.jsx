import React, { useState, useRef, useEffect } from 'react';
import { 
  Camera, Upload, Download, Sparkles, Check, RefreshCw, Smartphone, Square, Maximize2,
  Wand2, Moon, Trash2, Star, Palette, Move, ZoomIn, RotateCcw, Crop, Layers, Save
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// FIXED: LoadScript Efisien & Cerdas
const loadScript = (src) => {
  return new Promise((resolve) => {
    if (document.querySelector(`script[src="${src}"]`)) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.onload = () => resolve();
    document.head.appendChild(script);
  });
};

const App = () => {
  // --- STATE UTAMA ---
  const [photo, setPhoto] = useState(null);
  const [step, setStep] = useState(1);
  const [selectedTemplate, setSelectedTemplate] = useState(2); 
  const [sender, setSender] = useState('');
  const [activeStyle, setActiveStyle] = useState('Islami');
  const [customTitle, setCustomTitle] = useState('');
  const [customSubTitle, setCustomSubTitle] = useState('');
  const [aspectRatio, setAspectRatio] = useState('9:16');
  const [exportFormat, setExportFormat] = useState('PNG'); 
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [downloadUrl, setDownloadUrl] = useState(null);

  const [editMode, setEditMode] = useState('none'); 
  const [imageScale, setImageScale] = useState(1);
  const [imagePos, setImagePos] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });
  
  const cardRef = useRef(null);
  const isAdjustingStatus = editMode !== 'none';

  const [decorPositions, setDecorPositions] = useState({
    mosque: { x: 0, y: 0 }, ketupat: { x: 0, y: 0 }, lantern: { x: 0, y: 0 }, moon: { x: 0, y: 0 }
  });
  const [activeElement, setActiveElement] = useState(null);
  const fileInputRef = useRef(null);

  // --- KONFIGURASI PESAN ---
  const messageTemplates = {
    'Islami': { title: "TAQABBALALLAHU MINNA WA MINKUM", sub: "Semoga Allah Menerima Ibadah Puasa Kita" },
    'Hangat': { title: "Mohon Maaf Lahir & Batin", sub: "Selamat berkumpul bersama keluarga tercinta." },
    'Formal': { title: "Selamat Hari Raya Idul Fitri", sub: "Mengucapkan permohonan maaf atas segala khilaf." },
    'Singkat': { title: "Eid Mubarak 1446H", sub: "Suci hati, murni kembali." }
  };

  useEffect(() => {
    if (!customTitle) setCustomTitle(messageTemplates[activeStyle].title);
    if (!customSubTitle) setCustomSubTitle(messageTemplates[activeStyle].sub);
  }, [activeStyle]);

  const themeBases = [
    { name: 'Emerald', color: 'emerald', accent: 'text-amber-400', filter: 'sepia(0.1) saturate(1.1)' },
    { name: 'Midnight', color: 'slate', accent: 'text-amber-300', filter: 'brightness(0.9) contrast(1.1)' },
    { name: 'Ruby', color: 'red', accent: 'text-amber-200', filter: 'saturate(1.2) sepia(0.1)' },
    { name: 'Sapphire', color: 'blue', accent: 'text-blue-100', filter: 'brightness(0.95) contrast(1.1)' },
    { name: 'Teal', color: 'teal', accent: 'text-teal-200', filter: 'hue-rotate(10deg)' },
    { name: 'Amethyst', color: 'indigo', accent: 'text-purple-200', filter: 'contrast(1.1)' },
    { name: 'Sandstone', color: 'amber', accent: 'text-amber-900', filter: 'brightness(1.02)', darkText: true },
    { name: 'Sage', color: 'green', accent: 'text-green-900', filter: 'saturate(0.8)', darkText: true },
    { name: 'Rose', color: 'rose', accent: 'text-rose-900', filter: 'brightness(1.05)', darkText: true },
    { name: 'Onyx', color: 'zinc', accent: 'text-amber-500', filter: 'contrast(1.2)' }
  ];

  const templates = Array.from({ length: 50 }).map((_, i) => {
    const theme = themeBases[i % 10];
    const shadeValues = [950, 800, 600, 400, 200];
    const shade = shadeValues[Math.floor(i / 10)];
    return {
      id: i, name: `${theme.name} ${Math.floor(i / 10) + 1}`, bg: `bg-${theme.color}-${shade}`,
      textColor: (theme.darkText || shade <= 400) ? 'text-slate-950' : 'text-white',
      accent: (theme.darkText || shade <= 400) ? `text-${theme.color}-800` : theme.accent,
      filter: theme.filter, layout: i % 4, animated: i % 2 === 0
    };
  });

  // ATURAN KERAS: 16:9 Text perkecil dan lebih proper
  const ratios = [
    { id: '9:16', label: 'Story', icon: <Smartphone className="w-4 h-4" />, class: 'aspect-[9/16]', textSize: 'text-3xl md:text-4xl', subSize: 'text-[11px]', leading: 'leading-tight', w: 1080, h: 1920 },
    { id: '1:1', label: 'Feed', icon: <Square className="w-4 h-4" />, class: 'aspect-square', textSize: 'text-2xl md:text-3xl', subSize: 'text-[10px]', leading: 'leading-tight', w: 1080, h: 1080 },
    { id: '16:9', label: 'Wide', icon: <Maximize2 className="w-4 h-4" />, class: 'aspect-[16/9]', textSize: 'text-lg md:text-xl', subSize: 'text-[9px]', leading: 'leading-relaxed', w: 1920, h: 1080 },
  ];

  const currentRatio = ratios.find(r => r.id === aspectRatio) || ratios[0];
  const currentTemplate = templates[selectedTemplate] || templates[0];

  // --- RENDERING ENGINE (STRICT RULES) ---

  const getGifWorkerBlobUrl = async () => {
    const response = await fetch('https://cdn.jsdelivr.net/npm/gif.js@0.2.0/dist/gif.worker.js');
    const scriptText = await response.text();
    const blob = new Blob([scriptText], { type: 'application/javascript' });
    return URL.createObjectURL(blob);
  };

  const exportPNG = async () => {
    if (!photo || !cardRef.current) return;
    setDownloadUrl(null);
    setIsExporting(true);
    setExportProgress(10);
    try {
      await loadScript('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js');
      const rect = cardRef.current.getBoundingClientRect();
      const canvas = await window.html2canvas(cardRef.current, {
        useCORS: true,
        scale: 3,
        backgroundColor: null,
        logging: false,
        width: rect.width,
        height: rect.height,
        onclone: (clonedDoc) => {
          const imgs = clonedDoc.querySelectorAll("img");
          imgs.forEach((img) => {
            img.style.setProperty('object-fit', 'contain', 'important'); // NO STRETCH
            img.style.width = "100%";
            img.style.height = "100%";
            img.style.maxWidth = "none";
          });
          // Fix Shimmer Static for PNG
          const shimmer = clonedDoc.querySelector(".signature-glow-text");
          if (shimmer) {
             shimmer.style.webkitBackgroundClip = "text";
             shimmer.style.color = "transparent";
          }
        }
      });

      canvas.toBlob((blob) => {
        if (!blob) return;
        setDownloadUrl(URL.createObjectURL(blob));
        setExportProgress(100);
      }, "image/png", 1.0);

    } catch (err) {
      console.error(err);
      setIsExporting(false);
    }
  };

  const exportGIF = async () => {
    if (!photo || !cardRef.current) return;
    setDownloadUrl(null);
    setIsExporting(true);
    setExportProgress(5);
    try {
      await loadScript('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js');
      await loadScript('https://cdn.jsdelivr.net/npm/gif.js@0.2.0/dist/gif.js');

      const workerUrl = await getGifWorkerBlobUrl();
      const rect = cardRef.current.getBoundingClientRect();
      const gifWidth = 720;
      const gifHeight = (rect.height / rect.width) * gifWidth;

      const gif = new window.GIF({
        workers: 2,
        quality: 10,
        workerScript: workerUrl,
        width: gifWidth,
        height: gifHeight,
      });

      const totalFrames = 15;
      for (let i = 0; i < totalFrames; i++) {
        const canvas = await window.html2canvas(cardRef.current, {
          useCORS: true,
          scale: gifWidth / rect.width,
          logging: false,
          width: rect.width,
          height: rect.height,
          onclone: (clonedDoc) => {
            // 1. NO STRETCH RULE
            const imgs = clonedDoc.querySelectorAll("img");
            imgs.forEach((img) => {
              img.style.setProperty('object-fit', 'contain', 'important');
              img.style.width = "100%";
              img.style.height = "100%";
              img.style.maxWidth = "none";
            });
            
            // 2. ANIMATED SHIMMER FIX
            const shimmerText = clonedDoc.querySelector(".signature-glow-text");
            if (shimmerText) {
                shimmerText.style.webkitBackgroundClip = "text";
                shimmerText.style.color = "transparent";
                shimmerText.style.backgroundPosition = `${(i * 15)}% 0`;
            }

            // 3. SLOWER LANTERN MOTION
            const lantern = clonedDoc.querySelector(".lantern-motion-target");
            if (lantern) {
                const yOffset = Math.sin((i / totalFrames) * Math.PI * 2) * 5;
                lantern.style.transform = `translateY(${yOffset}px)`;
            }
          }
        });
        gif.addFrame(canvas, { delay: 120, copy: true });
        setExportProgress(Math.floor(((i + 1) / totalFrames) * 85));
        await new Promise((r) => setTimeout(r, 100));
      }

      gif.on("finished", (blob) => {
        setDownloadUrl(URL.createObjectURL(blob));
        URL.revokeObjectURL(workerUrl);
        setExportProgress(100);
      });
      gif.render();

    } catch (err) {
      console.error(err);
      setIsExporting(false);
    }
  };

  const handleFinalSave = () => {
    if (!downloadUrl) return;
    const a = document.createElement('a');
    a.href = downloadUrl;
    a.download = `RayaFrame_${sender || 'Fitri'}_${new Date().getTime()}.${exportFormat === 'PNG' ? 'png' : 'gif'}`;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      setIsExporting(false);
      setExportProgress(0);
      setDownloadUrl(null);
    }, 2000);
  };

  // --- HANDLERS ---
  const handleUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (x) => { setPhoto(x.target.result); setStep(2); resetAll(); };
      reader.readAsDataURL(file);
    }
  };

  const handleStart = (e, elementId = null) => {
    if (editMode === 'none') return;
    setIsDragging(true);
    if (elementId) setActiveElement(elementId);
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    if (elementId) {
      dragStart.current = { x: clientX - decorPositions[elementId].x, y: clientY - decorPositions[elementId].y };
    } else if (editMode === 'photo') {
      dragStart.current = { x: clientX - imagePos.x, y: clientY - imagePos.y };
    }
  };

  const handleMove = (e) => {
    if (!isDragging) return;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    if (activeElement && editMode === 'elements') {
      setDecorPositions(prev => ({ ...prev, [activeElement]: { x: clientX - dragStart.current.x, y: clientY - dragStart.current.y } }));
    } else if (editMode === 'photo') {
      setImagePos({ x: clientX - dragStart.current.x, y: clientY - dragStart.current.y });
    }
  };

  const handleEnd = () => { setIsDragging(false); setActiveElement(null); };
  const resetAll = () => {
    setImagePos({ x: 0, y: 0 }); setImageScale(1);
    setDecorPositions({ mosque: { x: 0, y: 0 }, ketupat: { x: 0, y: 0 }, lantern: { x: 0, y: 0 }, moon: { x: 0, y: 0 } });
  };

  // --- ASSET VISUAL: GOLDEN COMPACT MOSQUE ---
  const GoldenMosque = ({ color = "currentColor", className = "" }) => (
    <svg viewBox="0 0 400 150" className={className} style={{ overflow: 'visible' }}>
      <g fill={color} fillOpacity="0.3" stroke="none">
        <path d="M80,150 C80,90 130,60 200,60 C270,60 320,90 320,150 L80,150 Z" />
        <path d="M50,150 C50,110 85,90 120,90 C155,90 190,110 190,150 Z" />
        <path d="M210,150 C210,110 245,90 280,90 C315,90 350,110 350,150 Z" />
        <rect x="25" y="80" width="8" height="70" />
        <rect x="369" y="80" width="8" height="100" />
        <rect x="105" y="40" width="5" height="110" />
        <rect x="290" y="40" width="5" height="110" />
      </g>
      <g fill={color} fillOpacity="0.8" stroke="none">
        <g transform="translate(34, 75) scale(2.8) rotate(-15)"><path d="M-1,-3 A3,3 0 1,1 -1,3 A2.2,2.2 0 1,0 -1,-3" /></g>
        <g transform="translate(123, 45) scale(3.0) rotate(-15)"><path d="M-1,-3 A3,3 0 1,1 -1,3 A2.2,2.2 0 1,0 -1,-3" /></g>
        <g transform="translate(200, 75) scale(3.5) rotate(-15)"><path d="M-1,-3 A3,3 0 1,1 -1,3 A2.2,2.2 0 1,0 -1,-3" /></g>
        <g transform="translate(277, 45) scale(3.0) rotate(-15)"><path d="M-1,-3 A3,3 0 1,1 -1,3 A2.2,2.2 0 1,0 -1,-3" /></g>
        <g transform="translate(366, 75) scale(2.8) rotate(-15)"><path d="M-1,-3 A3,3 0 1,1 -1,3 A2.2,2.2 0 1,0 -1,-3" /></g>
      </g>
    </svg>
  );

  const GoldenLantern = ({ className = "" }) => (
    <svg viewBox="0 0 40 100" className={className}>
      <defs><radialGradient id="sGlow" cx="50%" cy="50%" r="50%"><stop offset="0%" stopColor="#fff" stopOpacity="0.8" /><stop offset="100%" stopColor="#fbbf24" stopOpacity="0" /></radialGradient></defs>
      <line x1="20" y1="0" x2="20" y2="35" stroke="#fbbf24" strokeWidth="1" opacity="0.6" />
      <path d="M12,35 L28,35 L32,48 L20,72 L8,48 Z" fill="#fbbf24" stroke="#d97706" strokeWidth="0.5" />
      <circle cx="20" cy="48" r="12" fill="url(#sGlow)" className="animate-pulse" style={{ animationDuration: '4s' }} />
    </svg>
  );

  const KetupatIcon = ({ className = "" }) => (
    <svg viewBox="0 0 100 100" className={className}>
      <filter id="kGlow"><feGaussianBlur stdDeviation="2" result="b" /><feComposite in="SourceGraphic" in2="b" operator="over" /></filter>
      <g transform="rotate(45, 50, 50)" filter="url(#kGlow)">
        <rect x="32" y="32" width="36" height="36" fill="#fbbf24" fillOpacity="0.6" stroke="#f59e0b" strokeWidth="4" />
        <path d="M32,44 H68 M32,56 H68 M44,32 V68 M56,32 V68" stroke="#f59e0b" strokeWidth="1.5" />
      </g>
      <path d="M50,80 L46,95 M50,80 L54,95" stroke="#f59e0b" strokeWidth="6" fill="none" />
    </svg>
  );

  const MoonStarIcon = ({ className = "" }) => (
    <div className={`relative ${className}`}><Moon className="w-8 h-8 fill-current" /><Star className="w-4 h-4 fill-current absolute -right-1 -top-1 animate-pulse" /></div>
  );

  return (
    <div className="min-h-screen bg-[#FDFCFB] text-slate-900 font-sans pb-40 overflow-x-hidden text-left">
      <nav className="sticky top-0 z-50 bg-white/60 backdrop-blur-3xl border-b border-slate-100 px-6 py-4 flex justify-between items-center text-left">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-emerald-950 rounded-xl flex items-center justify-center text-amber-400 shadow-lg"><Sparkles className="w-6 h-6" /></div>
          <div className="flex flex-col text-left"><h1 className="text-lg font-black tracking-tighter text-emerald-950 leading-none">RayaFrame</h1><span className="text-[8px] uppercase tracking-[0.3em] text-amber-600 mt-1 font-bold text-left">Professional Engine</span></div>
        </div>
        <div className="flex items-center gap-2">{step === 2 && (<button onClick={() => setStep(1)} className="p-2.5 bg-white border border-slate-100 rounded-full text-slate-400 active:scale-95 shadow-sm"><RefreshCw className="w-4 h-4" /></button>)}</div>
      </nav>

      <main className="max-w-2xl mx-auto p-4 md:p-6 space-y-10 text-center">
        {step === 1 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="pt-12 space-y-12">
            <div className="space-y-4 px-4">
              <h2 className="text-4xl md:text-6xl font-serif font-bold text-slate-950 leading-tight tracking-tight text-center text-balance">Abadikan Momen Fitri</h2>
              <p className="text-slate-500 text-sm md:text-base max-w-md mx-auto font-medium">Buat kartu ucapan kustom dengan kualitas studio profesional tanpa watermark.</p>
            </div>
            <div onClick={() => fileInputRef.current.click()} className="group relative cursor-pointer aspect-square max-w-sm mx-auto bg-white rounded-[4rem] border-2 border-dashed border-emerald-100 shadow-[0_40px_80px_-20px_rgba(6,44,29,0.1)] flex flex-col items-center justify-center p-12 hover:border-emerald-500 transition-all duration-700 overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-emerald-50/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
              <div className="w-28 h-28 bg-emerald-950 rounded-[2.5rem] shadow-2xl flex items-center justify-center mb-8 group-hover:scale-110 group-hover:rotate-6 transition-transform duration-700 relative z-10"><Upload className="w-10 h-10 text-white" /></div>
              <p className="font-black text-xl text-slate-900 relative z-10 tracking-tight">Klik Untuk Pilih Foto</p>
              <input type="file" ref={fileInputRef} onChange={handleUpload} accept="image/*" className="hidden" />
            </div>
          </motion.div>
        )}

        {step === 2 && (
          <div className="space-y-8 animate-in fade-in duration-700 pb-20">
            <div className="flex flex-col md:flex-row items-center justify-between px-2 gap-4">
              <div className="flex bg-white/80 backdrop-blur shadow-sm border border-slate-100 p-1.5 rounded-2xl">
                {ratios.map(r => (<button key={r.id} onClick={() => setAspectRatio(r.id)} className={`p-2.5 rounded-xl transition-all duration-300 ${aspectRatio === r.id ? 'bg-emerald-950 text-white shadow-lg' : 'text-slate-400'}`}>{r.icon}</button>))}
              </div>
              <div className="flex bg-white/80 backdrop-blur shadow-sm border border-slate-100 p-1.5 rounded-2xl w-full md:w-auto font-bold">
                <button onClick={() => setEditMode(editMode === 'photo' ? 'none' : 'photo')} className={`flex-1 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 ${editMode === 'photo' ? 'bg-amber-500 text-amber-950 shadow-md' : 'text-slate-500 hover:bg-slate-50'}`}><Crop className="w-3 h-3" /> Foto</button>
                <button onClick={() => setEditMode(editMode === 'elements' ? 'none' : 'elements')} className={`flex-1 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 ${editMode === 'elements' ? 'bg-emerald-900 text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'}`}><Layers className="w-3 h-3" /> Elemen</button>
              </div>
            </div>

            <div className="relative" onMouseMove={handleMove} onMouseUp={handleEnd} onMouseLeave={handleEnd} onTouchMove={handleMove} onTouchEnd={handleEnd}>
              <motion.div ref={cardRef} layout className={`relative w-full mx-auto overflow-hidden rounded-[3rem] shadow-[0_60px_120px_-30px_rgba(0,0,0,0.45)] transition-all duration-1000 bg-black ${currentRatio.class}`}>
                <div className={`absolute inset-0 transition-colors duration-1000 ${currentTemplate.bg}`} />
                <div className="absolute top-0 left-0 right-0 h-1/2 bg-gradient-to-b from-amber-400/10 to-transparent opacity-60 z-10 pointer-events-none" />

                <div className={`absolute inset-6 md:inset-8 overflow-hidden rounded-[2.5rem] border border-white/10 bg-black/5 ${editMode === 'photo' ? 'cursor-move z-20' : 'pointer-events-none z-10'}`} onMouseDown={(e) => editMode === 'photo' && handleStart(e)} onTouchStart={(e) => editMode === 'photo' && handleStart(e)}>
                  <motion.div className="w-full h-full flex items-center justify-center relative">
                    {/* NO AUTO CROP: object-contain */}
                    <img
                      src={photo}
                      crossOrigin="anonymous"
                      draggable={false}
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "contain",
                        transform: `translate(${imagePos.x}px, ${imagePos.y}px) scale(${imageScale})`
                      }}
                    />
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.15)_0%,transparent_70%)] mix-blend-screen pointer-events-none" />
                  </motion.div>
                </div>

                <motion.div className={`absolute inset-x-0 bottom-0 z-30 ${editMode === 'elements' ? 'cursor-move ring-2 ring-emerald-500 rounded-lg pointer-events-auto shadow-2xl' : 'pointer-events-none'}`} animate={{ x: decorPositions.mosque.x, y: decorPositions.mosque.y }} onMouseDown={(e) => editMode === 'elements' && handleStart(e, 'mosque')} onTouchStart={(e) => editMode === 'elements' && handleStart(e, 'mosque')}>
                  <GoldenMosque color={currentTemplate.textColor === 'text-white' ? '#fff' : '#000'} className="w-full h-auto translate-y-8 scale-[0.65]" />
                </motion.div>

                <div className="absolute inset-0 pointer-events-none z-40">
                  <motion.div className={`absolute top-0 w-14 h-52 z-50 lantern-motion-target ${editMode === 'elements' ? 'pointer-events-auto cursor-move ring-2 ring-amber-500' : 'pointer-events-none'}`} style={{ left: decorPositions.lantern.x + (currentTemplate.layout === 1 ? 'auto' : '40px'), right: currentTemplate.layout === 1 ? '40px' : 'auto' }} animate={{ x: decorPositions.lantern.x, y: (currentTemplate.animated && editMode === 'none') ? [decorPositions.lantern.y, decorPositions.lantern.y + 5, decorPositions.lantern.y] : decorPositions.lantern.y }} transition={currentTemplate.animated && editMode === 'none' ? { duration: 4, repeat: Infinity, ease: "easeInOut" } : {}} onMouseDown={(e) => editMode === 'elements' && handleStart(e, 'lantern')} onTouchStart={(e) => editMode === 'elements' && handleStart(e, 'lantern')}><GoldenLantern className="w-full h-full" /></motion.div>
                  <motion.div className={`absolute top-1/2 -translate-y-1/2 w-16 h-16 z-50 ${editMode === 'elements' ? 'pointer-events-auto cursor-move ring-2 ring-amber-500' : 'pointer-events-none'}`} style={{ left: currentTemplate.layout === 1 ? '24px' : 'auto', right: currentTemplate.layout === 1 ? 'auto' : '24px' }} animate={{ x: decorPositions.ketupat.x, y: decorPositions.ketupat.y }} onMouseDown={(e) => editMode === 'elements' && handleStart(e, 'ketupat')} onTouchStart={(e) => editMode === 'elements' && handleStart(e, 'ketupat')}><KetupatIcon className={`w-full h-full ${currentTemplate.accent}`} /></motion.div>
                  <motion.div className={`absolute top-10 w-8 h-8 z-50 ${editMode === 'elements' ? 'pointer-events-auto cursor-move ring-2 ring-amber-500' : 'pointer-events-none'}`} style={{ left: currentTemplate.layout === 2 ? '50%' : 'auto', right: currentTemplate.layout === 2 ? 'auto' : '30px', transform: currentTemplate.layout === 2 ? 'translateX(-50%)' : 'none' }} animate={{ x: decorPositions.moon.x, y: decorPositions.moon.y }} onMouseDown={(e) => editMode === 'elements' && handleStart(e, 'moon')} onTouchStart={(e) => editMode === 'elements' && handleStart(e, 'moon')}><MoonStarIcon className={currentTemplate.accent} /></motion.div>
                  <div className={`absolute bottom-0 left-0 right-0 h-[65%] bg-gradient-to-t ${currentTemplate.textColor === 'text-white' ? 'from-black via-black/40' : 'from-white via-white/30'} to-transparent`} />
                </div>

                {!isAdjustingStatus && (
                  <div className={`absolute inset-0 p-10 md:p-14 flex flex-col justify-end text-center pointer-events-none z-50 ${aspectRatio === '16:9' ? 'pb-4' : 'pb-16'}`}>
                    <motion.div key={`${selectedTemplate}-${activeStyle}-${aspectRatio}`} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1 }} className={currentTemplate.textColor}>
                      <p className={`${currentRatio.subSize} tracking-[0.5em] uppercase font-black mb-2 ${currentTemplate.accent} opacity-80 text-center`}>{customSubTitle}</p>
                      <div className="relative inline-block px-4">
                          <h3 className={`${currentRatio.textSize} ${currentRatio.leading} font-serif font-bold italic signature-glow-text drop-shadow-2xl text-center`}>{customTitle}</h3>
                      </div>
                      <div className={`h-[1px] w-12 mx-auto mt-4 mb-3 rounded-full opacity-20 ${currentTemplate.textColor === 'text-white' ? 'bg-amber-400' : 'bg-slate-800'}`} />
                      <p className={`${aspectRatio === '16:9' ? 'text-lg' : 'text-2xl md:text-3xl'} font-serif italic tracking-wide lowercase-first-letter brightness-110 text-center`}>{sender ? `dari: ${sender}` : 'keluarga besar kami'}</p>
                    </motion.div>
                  </div>
                )}
              </motion.div>
            </div>
            
            {editMode === 'none' && (
              <div className="animate-in fade-in slide-in-from-bottom-8 duration-1000 space-y-12 pb-40">
                <section className="space-y-5">
                  <div className="flex items-center justify-between px-3 text-left"><h4 className="text-[10px] font-black uppercase text-slate-400 tracking-[0.4em]">Koleksi RayaFrame (50 Desain)</h4><div className="flex items-center gap-1.5 bg-amber-50 px-3 py-1.5 rounded-full border border-amber-100 font-bold"><Sparkles className="w-3.5 h-3.5 text-amber-600" /><span className="text-[10px] text-amber-700">PREMIUM</span></div></div>
                  <div className="flex gap-4 overflow-x-auto no-scrollbar pb-6 px-3 -mx-3">
                    {templates.map((t, idx) => (
                      <button key={idx} onClick={() => {setSelectedTemplate(idx); setDownloadUrl(null);}} className={`relative min-w-[100px] aspect-[4/5] rounded-[2.25rem] overflow-hidden border-2 transition-all duration-500 flex-shrink-0 active:scale-95 ${selectedTemplate === idx ? 'border-emerald-800 scale-105 shadow-xl z-10' : 'border-white opacity-40 hover:opacity-100'}`}>
                        <div className={`absolute inset-0 ${t.bg}`} /><div className="absolute inset-0 flex flex-col items-center justify-center p-3 text-center z-10">{t.animated ? <Sparkles className={`w-4 h-4 mb-2 ${t.textColor}`} /> : <Palette className={`w-4 h-4 mb-2 ${t.textColor}`} />}<span className={`text-[7px] font-black uppercase leading-tight tracking-[0.1em] ${t.textColor}`}>{t.name}</span></div>
                      </button>
                    ))}
                  </div>
                </section>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-left">
                   <section className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-sm space-y-8">
                      <div className="flex items-center gap-4 text-left"><div className="w-11 h-11 bg-emerald-50 rounded-[1.25rem] flex items-center justify-center text-emerald-950 shadow-inner"><Wand2 className="w-5 h-5" /></div><h4 className="font-black text-xs uppercase tracking-[0.25em] text-slate-800">Personalisasi Teks</h4></div>
                      <div className="space-y-4">
                        <div className="space-y-1.5 text-left"><label className="text-[9px] font-black text-slate-400 uppercase ml-2 tracking-widest">Sub-Judul (Atas)</label><input type="text" value={customSubTitle} onChange={(e) => {setCustomSubTitle(e.target.value); setDownloadUrl(null);}} className="w-full bg-slate-50 border-none rounded-2xl px-6 py-4 text-xs font-bold focus:ring-2 focus:ring-emerald-600 outline-none" /></div>
                        <div className="space-y-1.5 text-left"><label className="text-[9px] font-black text-slate-400 uppercase ml-2 tracking-widest">Judul Utama (Tengah)</label><textarea rows="2" value={customTitle} onChange={(e) => {setCustomTitle(e.target.value); setDownloadUrl(null);}} className="w-full bg-slate-50 border-none rounded-2xl px-6 py-4 text-xs font-bold focus:ring-2 focus:ring-emerald-600 outline-none resize-none" /></div>
                        <div className="space-y-1.5 pt-2 text-left"><label className="text-[9px] font-black text-slate-400 uppercase ml-2 tracking-widest">Nama Pengirim</label><input type="text" placeholder="Nama Keluarga..." value={sender} onChange={(e) => {setSender(e.target.value); setDownloadUrl(null);}} className="w-full bg-slate-50 border-none rounded-[1.75rem] px-6 py-5 text-sm font-bold focus:ring-2 focus:ring-emerald-600 outline-none shadow-inner" /></div>
                      </div>
                   </section>

                   <section className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-sm space-y-8 flex flex-col justify-center text-center">
                      <div className="flex flex-col items-center gap-4">
                        <div className="w-16 h-16 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-950 shadow-inner"><Sparkles className="w-8 h-8" /></div>
                        <h4 className="font-black text-sm uppercase tracking-[0.25em] text-slate-800">Siap Bagikan</h4>
                        <p className="text-xs text-slate-400 font-medium leading-relaxed px-4">Pilih format download di bawah untuk menyimpan momen Anda.</p>
                      </div>
                   </section>
                </div>
              </div>
            )}

            <AnimatePresence>
              {editMode !== 'none' && (
                <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 30 }} className="bg-white p-10 rounded-[3.5rem] border border-amber-200 shadow-2xl space-y-8">
                  {editMode === 'photo' && (<div className="flex items-center gap-8"><ZoomIn className="w-7 h-7 text-slate-300" /><input type="range" min="0.1" max="4" step="0.01" value={imageScale} onChange={(e) => {setImageScale(parseFloat(e.target.value)); setDownloadUrl(null);}} className="flex-1 accent-amber-500 h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer" /><span className="text-sm font-black text-slate-900 w-14 text-right tabular-nums">{Math.round(imageScale * 100)}%</span></div>)}
                  {editMode === 'elements' && (<p className="text-xs text-slate-500 font-bold uppercase tracking-widest text-center leading-relaxed">Ketuk dan geser elemen di preview untuk menyesuaikan posisi.</p>)}
                  <div className="flex justify-center pt-2 gap-4"><button onClick={resetAll} className="flex items-center gap-3 text-[11px] font-black text-red-800 uppercase tracking-[0.25em] bg-red-50 px-8 py-4 rounded-[2rem] active:scale-95 shadow-sm"><RotateCcw className="w-4 h-4" /> Reset</button><button onClick={() => setEditMode('none')} className="flex items-center gap-3 text-[11px] font-black text-emerald-950 uppercase tracking-[0.25em] bg-emerald-50 px-12 py-4 rounded-[2rem] active:scale-95 border border-emerald-100 shadow-sm"><Check className="w-4 h-4" /> Selesai</button></div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </main>

      <footer className="fixed bottom-0 left-0 right-0 px-4 pb-4 pt-2 z-50 pointer-events-none">
        <div className="max-w-xl mx-auto pointer-events-auto">
          {step === 2 && editMode === 'none' && (
            <div className="bg-white/95 backdrop-blur-3xl border border-white p-3 rounded-[2.5rem] shadow-[0_30px_70px_-10px_rgba(0,0,0,0.6)] flex flex-col gap-2">
              <div className="flex items-center justify-between px-4">
                <div className="flex items-center gap-2 text-left">
                   <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                   <div className="flex flex-col">
                      <span className="text-[9px] font-black uppercase text-slate-800 leading-none tracking-widest">
                        PREMIUM DOWNLOAD
                      </span>
                   </div>
                </div>
                <div className="flex bg-slate-100 p-1 rounded-full scale-90 origin-right font-bold">
                  <button onClick={() => {setExportFormat('PNG'); setDownloadUrl(null);}} className={`px-4 py-1.5 rounded-full transition-all text-[9px] ${exportFormat === 'PNG' ? 'bg-emerald-950 text-white shadow-md' : 'text-slate-400'}`}>PNG HD</button>
                  <button onClick={() => {setExportFormat('GIF'); setDownloadUrl(null);}} className={`px-4 py-1.5 rounded-full transition-all text-[9px] ${exportFormat === 'GIF' ? 'bg-emerald-950 text-white shadow-md' : 'text-slate-400'}`}>GIF</button>
                </div>
              </div>

              {!downloadUrl ? (
                <button onClick={exportFormat === 'PNG' ? exportPNG : exportGIF} disabled={isExporting || !photo} className="w-full bg-emerald-900 text-white py-4 rounded-full font-black text-xs tracking-[0.2em] flex items-center justify-center gap-3 active:scale-95 disabled:opacity-70 transition-all uppercase shadow-lg shadow-emerald-900/40 relative overflow-hidden">
                  {isExporting ? (
                    <div className="flex items-center gap-3 relative z-10">
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Rendering HD {exportProgress}%</span>
                    </div>
                  ) : (
                    <><Download className="w-5 h-5" /> Render {exportFormat} Hasil</>
                  )}
                  {isExporting && <motion.div className="absolute left-0 top-0 bottom-0 bg-emerald-700/50 -z-10" initial={{ width: 0 }} animate={{ width: `${exportProgress}%` }} />}
                </button>
              ) : (
                <button onClick={handleFinalSave} className="w-full bg-amber-500 text-amber-900 py-4 rounded-full font-black text-xs tracking-[0.2em] flex items-center justify-center gap-3 active:scale-105 transition-all uppercase shadow-lg shadow-amber-500/40 animate-bounce">
                  <Save className="w-5 h-5" /> KLIK UNTUK SIMPAN KE GALERI
                </button>
              )}
            </div>
          )}
        </div>
      </footer>

      <style dangerouslySetInnerHTML={{ __html: `
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        .signature-glow-text {
          background: linear-gradient(to right, rgba(251, 191, 36, 0.4) 0%, rgba(255, 255, 255, 1) 50%, rgba(251, 191, 36, 0.4) 100%);
          background-size: 200% 100%;
          animation: signatureShimmer 6s infinite linear;
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
          -webkit-text-fill-color: transparent;
          text-shadow: 0 0 30px rgba(251, 191, 36, 0.15);
        }
        @keyframes signatureShimmer { 0% { background-position: -200% 0; } 100% { background-position: 200% 0; } }
        @font-face { font-family: 'Serif'; src: url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@1,700&display=swap'); }
      `}} />
    </div>
  );
};

export default App;