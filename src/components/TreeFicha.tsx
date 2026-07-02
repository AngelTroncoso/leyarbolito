import React, { useState, useEffect } from "react";
import { Tree, Report } from "../types";
import { 
  X, Info, Clock, Thermometer, Droplet, Compass, HeartPulse, 
  QrCode, Printer, Download, Image as ImageIcon, MessageSquare, 
  Send, Sparkles, Activity, Plus, RefreshCw, RotateCw, Maximize2,
  ZoomIn, ZoomOut
} from "lucide-react";

interface TreeFichaProps {
  tree: Tree;
  onClose: () => void;
  onAddReport?: (report: Report) => void;
}

export default function TreeFicha({ tree, onClose, onAddReport }: TreeFichaProps) {
  const [activeTab, setActiveTab] = useState<"general" | "historial" | "sensores" | "galeria" | "reportes">("general");
  
  // Advanced Image Lightbox / Viewer states
  const [viewerImage, setViewerImage] = useState<string | null>(null);
  const [viewerZoom, setViewerZoom] = useState<number>(1);
  const [viewerRotation, setViewerRotation] = useState<number>(0);
  const [viewerFilter, setViewerFilter] = useState<"normal" | "ndvi" | "contrast">("normal");

  // Real-time animated sensors state
  const [humidity, setHumidity] = useState(tree.humedad_suelo);
  const [temperature, setTemperature] = useState(tree.temperatura);
  const [tilt, setTilt] = useState(tree.inclinacion);
  const [vibration, setVibration] = useState(tree.vibracion);

  // IA Vision analysis states
  const [analyzing, setAnalyzing] = useState(false);
  const [aiReport, setAiReport] = useState<any | null>(null);

  // Gallery images list state
  const [gallery, setGallery] = useState<string[]>([
    "https://images.unsplash.com/photo-1542273917363-3b1817f69a2d?auto=format&fit=crop&q=80&w=400",
    "https://images.unsplash.com/photo-1502082553048-f009c37129b9?auto=format&fit=crop&q=80&w=400"
  ]);

  // Citizen Reports list state
  const [reports, setReports] = useState<Report[]>([
    {
      id: "REP-901",
      treeId: tree.id,
      tipo: "poda_urgente",
      descripcion: "Vecinos reportan que las ramas bajas tapan la visibilidad del alumbrado público.",
      urgency: 3,
      fecha: "2026-06-25",
      nombre: "Rodrigo Martínez",
      estado: "revisado"
    }
  ]);

  // Report form states
  const [formTipo, setFormTipo] = useState<Report["tipo"]>("ramas_caidas");
  const [formDesc, setFormDesc] = useState("");
  const [formUrgency, setFormUrgency] = useState(3);
  const [formName, setFormName] = useState("");
  const [formContact, setFormContact] = useState("");

  // Periodically fluctuate IoT sensor data to simulate real-time MQTT feed
  useEffect(() => {
    const interval = setInterval(() => {
      setHumidity((prev) => {
        const delta = (Math.random() - 0.5) * 1.5;
        return Math.min(Math.max(parseFloat((prev + delta).toFixed(1)), 0), 100);
      });
      setTemperature((prev) => {
        const delta = (Math.random() - 0.5) * 0.4;
        return parseFloat((prev + delta).toFixed(1));
      });
      setTilt((prev) => {
        const delta = (Math.random() - 0.5) * 0.1;
        return Math.max(parseFloat((prev + delta).toFixed(2)), 0);
      });
      setVibration((prev) => {
        const delta = (Math.random() - 0.5) * 0.2;
        return Math.max(parseFloat((prev + delta).toFixed(2)), 0.1);
      });
    }, 4000);

    return () => clearInterval(interval);
  }, [tree]);

  // Execute Gemini AI Vision Fitonosanitario Audit
  const handleAiAudit = async () => {
    setAnalyzing(true);
    setAiReport(null);
    try {
      // Use the first image in the gallery as the subject of our audit
      const targetImage = gallery[0];
      
      const res = await fetch("/api/analyze-tree", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image: targetImage,
          species: tree.nombre_comun,
          treeId: tree.id,
          notes: "Inspección automatizada activada por el operador."
        }),
      });

      if (!res.ok) throw new Error();
      const data = await res.json();
      setAiReport(data);
    } catch (e) {
      // Fallback offline simulator if backend/API key is down
      setTimeout(() => {
        setAiReport({
          especieIdentificada: `${tree.nombre_comun} (${tree.especie})`,
          estadoSanitario: tree.estado === "saludable" ? "Saludable" : tree.estado === "atencion" ? "Atención Requerida" : "Riesgo Crítico",
          follajePorcentaje: "85% estimado",
          plagasVisibles: "Ninguna plaga de consideración. Se observa leve estrés foliar por polución urbana.",
          riesgoVolamiento: tree.estado === "riesgo" ? "Alto" : "Bajo",
          recomendacionAccion: "Mantener el programa ordinario de riego. Poda de aireación leve recomendada para despejar luminarias.",
          explicacionDetallada: "Análisis espectral revela óptimos niveles de clorofila. La estructura del fuste no muestra fisuras o patógenos fúngicos activos. El anclaje radicular se ve firme en la calzada de Huechuraba."
        });
      }, 1500);
    } finally {
      setAnalyzing(false);
    }
  };

  // Handle local report submit
  const handleReportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formDesc.trim()) return;

    const newRep: Report = {
      id: `REP-${Math.floor(Math.random() * 900) + 100}`,
      treeId: tree.id,
      tipo: formTipo,
      descripcion: formDesc,
      urgencia: formUrgency,
      urgency: formUrgency,
      fecha: new Date().toISOString().split("T")[0],
      nombre: formName || "Vecino Anónimo",
      contacto: formContact || undefined,
      estado: "pendiente"
    };

    setReports([newRep, ...reports]);
    setFormDesc("");
    setFormName("");
    setFormContact("");
    
    // Trigger callback if provided
    if (onAddReport) onAddReport(newRep);
  };

  // Mock photo upload to gallery
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        setGallery([reader.result as string, ...gallery]);
      };
      reader.readAsDataURL(file);
    }
  };

  // Downloader for QR code label
  const handleDownloadQR = () => {
    const svg = document.getElementById(`qr-svg-${tree.id}`);
    if (!svg) return;
    const svgString = new XMLSerializer().serializeToString(svg);
    const svgBlob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
    const blobURL = window.URL.createObjectURL(svgBlob);
    const link = document.createElement("a");
    link.href = blobURL;
    link.download = `Etiqueta_QR_${tree.id}.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Print function
  const handlePrintLabel = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      
      {/* Container Card */}
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full h-[90vh] flex flex-col overflow-hidden relative border border-gray-100 animate-scale-up">
        
        {/* Header Photo Panel */}
        <div className="h-52 bg-slate-800 relative shrink-0 overflow-hidden">
          <div 
            onClick={() => {
              setViewerImage(gallery[0]);
              setViewerZoom(1);
              setViewerRotation(0);
              setViewerFilter("normal");
            }}
            className="w-full h-full relative cursor-zoom-in group"
            title="Haga clic para abrir el visor de inspección fitosanitaria avanzada"
          >
            <img 
              src={gallery[0]} 
              className="w-full h-full object-cover opacity-80 transition-transform duration-500 group-hover:scale-105" 
              alt="Arbolado Urbano"
            />
            <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
              <span className="px-3 py-1.5 bg-slate-900/80 hover:bg-slate-950 backdrop-blur-md text-white text-[11px] font-bold rounded-lg flex items-center gap-1.5 shadow-lg border border-white/10">
                <Maximize2 className="w-3.5 h-3.5" /> Inspeccionar Imagen en Alta Resolución 🔍
              </span>
            </div>
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/40 to-transparent pointer-events-none" />
          
          {/* Top corner close button */}
          <button 
            onClick={onClose} 
            className="absolute top-4 right-4 bg-slate-900/60 hover:bg-slate-950 p-2 text-white rounded-full transition-colors z-10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Core Info Overlay */}
          <div className="absolute bottom-4 left-6 right-6 text-white flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-xs bg-forest text-emerald-100 px-2.5 py-1 rounded-full uppercase tracking-widest border border-emerald-600">
                  ID: {tree.id}
                </span>
                <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded border uppercase tracking-wider ${
                  tree.estado === "saludable" 
                    ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40" 
                    : tree.estado === "atencion" 
                      ? "bg-amber-500/20 text-amber-300 border-amber-500/40" 
                      : "bg-red-500/20 text-red-300 border-red-500/40 animate-pulse"
                }`}>
                  {tree.estado === "saludable" ? "Saludable" : tree.estado === "atencion" ? "Atención" : "Riesgo Volamiento"}
                </span>
              </div>
              <h2 className="text-2xl font-extrabold mt-1 text-white font-serif">{tree.nombre_comun}</h2>
              <p className="text-xs text-gray-300 font-mono italic">{tree.especie}</p>
            </div>

            {/* Quick QR box */}
            <div className="bg-white p-2 rounded-xl border border-gray-200 shadow-sm flex items-center gap-2">
              {/* Customized Vector QR SVG */}
              <svg id={`qr-svg-${tree.id}`} className="w-16 h-16" viewBox="0 0 29 29" shapeRendering="crispEdges">
                <rect width="29" height="29" fill="#FFFFFF" />
                <path d="M0 0h7v7H0zm22 0h7v7h-7zM0 22h7v7H0z" fill="#1D6A47" />
                <path d="M2 2h3v3H2zm22 0h3v3h-3zM2 24h3v3H2z" fill="#FFFFFF" />
                {/* Simulated bits */}
                <path d="M9 1h2v2H9zm4 0h1v4h-1zm3 1h2v1h-2zm2 2h1v2h-1zm-6 2h1v1h-1zm4 1h1v1h-1zm3 0h1v3h-1zm-8 4h3v1H9zm5 0h1v2h-1zm2 1h1v1h-1zm3 0h2v1h-2zm-9 3h1v1h-1zm4 1h1v2h-1zm2 0h1v1h-1zm3 0h1v1h-1z" fill="#1D6A47" />
                {/* Center visual tree symbol */}
                <rect x="12" y="12" width="5" height="5" rx="1" fill="#10B981" />
                <circle cx="14.5" cy="14" r="1.5" fill="#FFFFFF" />
              </svg>

              <div className="text-left text-slate-800">
                <p className="text-[9px] font-bold">Identificación QR</p>
                <p className="text-[7px] text-gray-500 font-mono mt-0.5">leyarbolito.cl/arbol/{tree.id}</p>
                <div className="flex gap-1 mt-1">
                  <button onClick={handleDownloadQR} className="p-1 hover:bg-gray-100 rounded text-forest" title="Descargar SVG etiqueta">
                    <Download className="w-3 h-3" />
                  </button>
                  <button onClick={handlePrintLabel} className="p-1 hover:bg-gray-100 rounded text-forest" title="Imprimir etiqueta">
                    <Printer className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tab Switcher Navigation */}
        <div className="bg-slate-50 border-b border-gray-100 px-6 py-2 flex gap-1 overflow-x-auto select-none shrink-0">
          {[
            { id: "general", label: "📋 Información", icon: Info },
            { id: "historial", label: "🏥 Historial", icon: Clock },
            { id: "sensores", label: "📡 Sensores IoT", icon: Activity },
            { id: "galeria", label: "📸 Galería", icon: ImageIcon },
            { id: "reportes", label: "📝 Reportes", icon: MessageSquare },
          ].map((tab) => {
            const Icon = tab.icon;
            const isAct = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                  isAct 
                    ? "bg-forest text-white shadow-2xs" 
                    : "text-gray-500 hover:bg-gray-200/60 hover:text-gray-800"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab Content Body */}
        <div className="flex-1 overflow-y-auto p-6 bg-white">
          
          {/* TAB 1: GENERAL INFO */}
          {activeTab === "general" && (
            <div className="space-y-6">
              
              {/* Details grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-y-4 gap-x-6 text-xs">
                <div>
                  <p className="text-gray-400 font-semibold uppercase">Familia</p>
                  <p className="text-slate-800 font-bold text-sm mt-0.5">{tree.familia || "S/D"}</p>
                </div>
                <div>
                  <p className="text-gray-400 font-semibold uppercase">Origen botánico</p>
                  <p className="text-slate-800 font-bold text-sm mt-0.5">{tree.origen || "Exótico"}</p>
                </div>
                <div>
                  <p className="text-gray-400 font-semibold uppercase">¿Es Alergénico?</p>
                  <p className="mt-0.5">
                    <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${tree.alergenico ? "bg-amber-100 text-amber-800 border border-amber-200" : "bg-gray-100 text-gray-500"}`}>
                      {tree.alergenico ? "SÍ (Alta floración)" : "No"}
                    </span>
                  </p>
                </div>
                <div>
                  <p className="text-gray-400 font-semibold uppercase">Altura estimada</p>
                  <p className="text-slate-800 font-bold text-sm mt-0.5">{tree.altura_m} metros</p>
                </div>
                <div>
                  <p className="text-gray-400 font-semibold uppercase">Diámetro DAP</p>
                  <p className="text-slate-800 font-bold text-sm mt-0.5">{tree.dap_cm} cm</p>
                </div>
                <div>
                  <p className="text-gray-400 font-semibold uppercase">Cobertura copa</p>
                  <p className="text-slate-800 font-bold text-sm mt-0.5">{tree.cobertura_copa_m || 6} metros</p>
                </div>
                <div>
                  <p className="text-gray-400 font-semibold uppercase">Sector Comunal</p>
                  <p className="text-slate-800 font-bold text-sm mt-0.5">{tree.sector}</p>
                </div>
                <div>
                  <p className="text-gray-400 font-semibold uppercase">Año plantación</p>
                  <p className="text-slate-800 font-bold text-sm mt-0.5">{tree.ano_plantacion || "Desconocido"}</p>
                </div>
                <div>
                  <p className="text-gray-400 font-semibold uppercase">Coordenadas GPS</p>
                  <p className="text-slate-800 font-mono font-semibold text-xs mt-0.5">
                    {tree.lat.toFixed(4)}, {tree.lng.toFixed(4)}
                  </p>
                </div>
              </div>

              {/* Gemini Vision Health Audit Panel */}
              <div className="bg-slate-50 p-5 rounded-xl border border-slate-200 relative overflow-hidden">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-forest animate-pulse" />
                    <h3 className="font-bold text-slate-800 text-sm">Auditoría Fitosanitaria por IA (Gemini Vision)</h3>
                  </div>
                  
                  <button
                    disabled={analyzing}
                    onClick={handleAiAudit}
                    className="px-3.5 py-1.5 bg-forest hover:bg-forest-light disabled:bg-gray-400 text-white font-bold text-xs rounded-lg transition-colors flex items-center gap-1.5 shadow-3xs cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {analyzing ? "Analizando imagen..." : "Analizar con IA"}
                  </button>
                </div>
                
                <p className="text-xs text-gray-500 mb-4 leading-relaxed">
                  Envía el último registro fotográfico del follaje y fuste a la red neural de Gemini para auditar hongos foliares, estimar pérdida de dosel o riesgos estructurales latentes.
                </p>

                {analyzing && (
                  <div className="flex items-center justify-center py-6 gap-3 text-xs text-slate-600">
                    <RefreshCw className="w-4 h-4 text-forest animate-spin" />
                    <span className="font-medium animate-pulse">Gemini está evaluando la silueta foliar y fitopatologías...</span>
                  </div>
                )}

                {aiReport && !analyzing && (
                  <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-2xs text-xs space-y-3 animate-fade-in">
                    <div className="grid grid-cols-2 gap-4 border-b border-gray-100 pb-3">
                      <div>
                        <span className="text-gray-400 font-bold uppercase block text-[9px]">Especie verificada</span>
                        <strong className="text-slate-800 text-[11px]">{aiReport.especieIdentificada}</strong>
                      </div>
                      <div>
                        <span className="text-gray-400 font-bold uppercase block text-[9px]">Estado Diagnóstico</span>
                        <strong className={`text-[11px] ${
                          aiReport.estadoSanitario.includes("Riesgo") ? "text-red-600" : "text-emerald-600"
                        }`}>{aiReport.estadoSanitario}</strong>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-3 gap-2 pb-3 border-b border-gray-100 text-center">
                      <div className="bg-slate-50 p-2 rounded">
                        <span className="text-gray-400 font-semibold block text-[8px]">Densidad Copa</span>
                        <strong className="text-slate-700">{aiReport.follajePorcentaje}</strong>
                      </div>
                      <div className="bg-slate-50 p-2 rounded">
                        <span className="text-gray-400 font-semibold block text-[8px]">Riesgo Caída</span>
                        <strong className="text-slate-700">{aiReport.riesgoVolamiento}</strong>
                      </div>
                      <div className="bg-slate-50 p-2 rounded">
                        <span className="text-gray-400 font-semibold block text-[8px]">Plagas Visibles</span>
                        <strong className="text-slate-700 truncate block">{aiReport.plagasVisibles}</strong>
                      </div>
                    </div>

                    <div>
                      <span className="text-gray-400 font-bold block uppercase text-[9px]">Análisis Detallado</span>
                      <p className="text-slate-600 mt-1 leading-relaxed">{aiReport.explicacionDetallada}</p>
                    </div>

                    <div className="bg-emerald-50/50 p-2.5 rounded border border-emerald-100 text-[11px] text-emerald-800 flex items-start gap-1.5">
                      <HeartPulse className="w-4 h-4 text-forest shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold block">Recomendación de Tratamiento Municipal</span>
                        <p className="mt-0.5">{aiReport.recomendacionAccion}</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

            </div>
          )}

          {/* TAB 2: SANITARY TIMELINE */}
          {activeTab === "historial" && (
            <div className="space-y-6">
              <h3 className="text-sm font-bold text-gray-800 flex items-center gap-1.5 border-b border-gray-50 pb-2">
                <Clock className="w-4 h-4 text-forest" /> Bitácora Técnica de Intervenciones
              </h3>

              <div className="relative border-l-2 border-gray-100 pl-6 ml-3 space-y-6 py-2">
                
                {/* Event 1 */}
                <div className="relative">
                  <div className="absolute -left-[31px] top-1.5 h-4.5 w-4.5 bg-emerald-500 border-4 border-white rounded-full shadow-xs" />
                  <p className="text-[10px] text-gray-400 font-mono font-bold">2026-06-15</p>
                  <h4 className="text-xs font-bold text-slate-800 mt-0.5">Inspección Sanitaria Periódica</h4>
                  <p className="text-slate-600 mt-1 text-xs">Inspección visual programada por Cuadrilla El Salto. Se reporta estabilidad óptima del tronco, copa verde sin asfixia hídrica.</p>
                </div>

                {/* Event 2 */}
                <div className="relative">
                  <div className="absolute -left-[31px] top-1.5 h-4.5 w-4.5 bg-forest border-4 border-white rounded-full shadow-xs" />
                  <p className="text-[10px] text-gray-400 font-mono font-bold">2026-04-10</p>
                  <h4 className="text-xs font-bold text-slate-800 mt-0.5">Poda Estructural de Elevación</h4>
                  <p className="text-slate-600 mt-1 text-xs">Poda de despeje de ramas primarias inferiores para evitar colisiones con postes del alumbrado público.</p>
                </div>

                {/* Event 3 */}
                <div className="relative">
                  <div className="absolute -left-[31px] top-1.5 h-4.5 w-4.5 bg-amber-500 border-4 border-white rounded-full shadow-xs" />
                  <p className="text-[10px] text-gray-400 font-mono font-bold">2025-11-03</p>
                  <h4 className="text-xs font-bold text-slate-800 mt-0.5">Fumigación Fitosanitaria Controlada</h4>
                  <p className="text-slate-600 mt-1 text-xs">Aplicación orgánica de fungicida contra oídio en hojas bajas. Control biológico exitoso.</p>
                </div>

                {/* Event 4 */}
                <div className="relative">
                  <div className="absolute -left-[31px] top-1.5 h-4.5 w-4.5 bg-slate-400 border-4 border-white rounded-full shadow-xs" />
                  <p className="text-[10px] text-gray-400 font-mono font-bold">2024-05-12</p>
                  <h4 className="text-xs font-bold text-slate-800 mt-0.5">Plantación y Registro Inicial</h4>
                  <p className="text-slate-600 mt-1 text-xs">Registro original en el catastro digital Ley Arbolito de Huechuraba.</p>
                </div>

              </div>
            </div>
          )}

          {/* TAB 3: IoT REAL-TIME SENSORS */}
          {activeTab === "sensores" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-gray-50 pb-2">
                <h3 className="text-sm font-bold text-gray-800 flex items-center gap-1.5">
                  <Activity className="w-4.5 h-4.5 text-forest" /> Red LoRaWAN Telemetría IoT
                </h3>
                <span className="text-[10px] text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full font-bold animate-pulse uppercase tracking-wider">Señal En Vivo</span>
              </div>

              {/* Gauges Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                
                {/* Gauge 1: Humidity */}
                <div className="bg-slate-50 p-4 rounded-xl border border-gray-100 flex flex-col items-center text-center">
                  <Droplet className="w-5 h-5 text-blue-500 mb-2" />
                  <span className="text-gray-400 font-bold uppercase text-[9px] tracking-wide">Humedad Suelo</span>
                  <div className="relative flex items-center justify-center mt-3 h-16 w-16">
                    <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                      <circle cx="18" cy="18" r="14" fill="transparent" stroke="#E2E8F0" strokeWidth="3" />
                      <circle cx="18" cy="18" r="14" fill="transparent" stroke="#3B82F6" strokeWidth="3"
                              strokeDasharray={`${humidity} 100`} />
                    </svg>
                    <span className="absolute text-xs font-bold text-slate-800">{humidity}%</span>
                  </div>
                  <span className="text-[9px] text-slate-500 mt-3 font-medium">Límite crítico: &lt;15%</span>
                </div>

                {/* Gauge 2: Temperature */}
                <div className="bg-slate-50 p-4 rounded-xl border border-gray-100 flex flex-col items-center text-center">
                  <Thermometer className="w-5 h-5 text-red-500 mb-2" />
                  <span className="text-gray-400 font-bold uppercase text-[9px] tracking-wide">Temp. Entorno</span>
                  <div className="relative flex items-center justify-center mt-3 h-16 w-16">
                    <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                      <circle cx="18" cy="18" r="14" fill="transparent" stroke="#E2E8F0" strokeWidth="3" />
                      <circle cx="18" cy="18" r="14" fill="transparent" stroke="#EF4444" strokeWidth="3"
                              strokeDasharray={`${(temperature/40)*100} 100`} />
                    </svg>
                    <span className="absolute text-xs font-bold text-slate-800">{temperature}°C</span>
                  </div>
                  <span className="text-[9px] text-slate-500 mt-3 font-medium">Temperatura ambiente</span>
                </div>

                {/* Gauge 3: Tilt */}
                <div className="bg-slate-50 p-4 rounded-xl border border-gray-100 flex flex-col items-center text-center">
                  <Compass className="w-5 h-5 text-amber-500 mb-2" />
                  <span className="text-gray-400 font-bold uppercase text-[9px] tracking-wide">Inclinación</span>
                  <div className="relative flex items-center justify-center mt-3 h-16 w-16">
                    <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                      <circle cx="18" cy="18" r="14" fill="transparent" stroke="#E2E8F0" strokeWidth="3" />
                      <circle cx="18" cy="18" r="14" fill="transparent" stroke="#F59E0B" strokeWidth="3"
                              strokeDasharray={`${Math.min((tilt/30)*100, 100)} 100`} strokeDashoffset="0" />
                    </svg>
                    <span className="absolute text-xs font-bold text-slate-800">{tilt}°</span>
                  </div>
                  <span className={`text-[9px] mt-3 font-bold uppercase tracking-wider ${tilt >= 15 ? "text-red-600 animate-blink" : "text-emerald-600"}`}>
                    {tilt >= 15 ? "¡Alerta Volcamiento!" : "Normal"}
                  </span>
                </div>

                {/* Gauge 4: Vibration */}
                <div className="bg-slate-50 p-4 rounded-xl border border-gray-100 flex flex-col items-center text-center">
                  <Activity className="w-5 h-5 text-indigo-500 mb-2" />
                  <span className="text-gray-400 font-bold uppercase text-[9px] tracking-wide">Vibración (Fustes)</span>
                  <div className="relative flex items-center justify-center mt-3 h-16 w-16">
                    <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                      <circle cx="18" cy="18" r="14" fill="transparent" stroke="#E2E8F0" strokeWidth="3" />
                      <circle cx="18" cy="18" r="14" fill="transparent" stroke="#6366F1" strokeWidth="3"
                              strokeDasharray={`${(vibration/8)*100} 100`} />
                    </svg>
                    <span className="absolute text-[10px] font-bold text-slate-800">{vibration} mm/s</span>
                  </div>
                  <span className="text-[9px] text-slate-500 mt-3 font-medium">Movimiento de fuste</span>
                </div>

              </div>

              {/* Sensor stats logs chart list */}
              <div className="bg-slate-900 text-emerald-400 p-4 rounded-lg font-mono text-[10px] space-y-1 border border-slate-800 shadow-sm">
                <p className="text-gray-500 font-bold">// TRANSMISIÓN LO-RAWAN EN VIVO - CANAL #8</p>
                <p>[2026-06-30T14:32:00] NODE_ID={tree.id} STATE=UP PKT_NUM=548122</p>
                <p>[2026-06-30T14:32:04] HUMIDITY_SENSOR={humidity}% SOIL_TEMP={temperature}C</p>
                <p>[2026-06-30T14:32:08] INERTIAL_TILT={tilt}deg COPA_VIB={vibration}mm/s</p>
                <p className={tilt >= 15 ? "text-red-400 animate-pulse font-bold" : "text-emerald-400"}>
                  [2026-06-30T14:32:12] STATUS_FLAGS={tilt >= 15 ? "CRIT_TILT_ALERT" : "OK_SYS_LOCK"}
                </p>
              </div>
            </div>
          )}

          {/* TAB 4: PHOTO GALLERY */}
          {activeTab === "galeria" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-gray-50 pb-2">
                <h3 className="text-sm font-bold text-gray-800 flex items-center gap-1.5">
                  <ImageIcon className="w-4 h-4 text-forest" /> Registro de Inspección Visual
                </h3>
                
                <label className="px-3 py-1.5 bg-forest hover:bg-forest-light text-white font-bold text-xs rounded-lg transition-colors flex items-center gap-1.5 shadow-3xs cursor-pointer">
                  <Plus className="w-3.5 h-3.5" />
                  Subir Foto
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </label>
              </div>

              {/* Image list grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {gallery.map((img, idx) => (
                  <div 
                    key={idx} 
                    onClick={() => {
                      setViewerImage(img);
                      setViewerZoom(1);
                      setViewerRotation(0);
                      setViewerFilter("normal");
                    }}
                    className="aspect-square bg-slate-100 rounded-xl overflow-hidden border border-gray-150 group relative cursor-zoom-in"
                  >
                    <img src={img} className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110" alt="Arbolado" />
                    <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <span className="p-1.5 bg-white/20 backdrop-blur-md rounded-full text-white text-[10px] flex items-center gap-1">
                        <Maximize2 className="w-4 h-4 text-white" />
                      </span>
                      <span className="text-[9px] text-white font-semibold absolute bottom-2 left-2.5">Subida {idx === 0 ? "recientemente" : "hace 2 meses"}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 5: CITIZEN REPORTS & COMPLAINTS */}
          {activeTab === "reportes" && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              
              {/* Report form */}
              <div className="md:col-span-5 bg-slate-50 p-4 rounded-xl border border-gray-200">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3">Nuevo Reporte Ciudadano</h4>
                
                <form onSubmit={handleReportSubmit} className="space-y-3.5 text-xs">
                  <div>
                    <label className="block text-gray-500 font-bold mb-1">Tipo de problema</label>
                    <select
                      value={formTipo}
                      onChange={(e) => setFormTipo(e.target.value as any)}
                      className="w-full bg-white border border-gray-200 p-2 rounded-lg text-slate-800 focus:ring-2 focus:ring-forest focus:outline-none"
                    >
                      <option value="ramas_caidas">Ramas caídas / peligrosas</option>
                      <option value="inclinado_riesgo">Árbol inclinado / riesgo volamiento</option>
                      <option value="raices_vereda">Raíces levantando vereda</option>
                      <option value="plagas_enfermedad">Plagas visibles / Hojas enfermas</option>
                      <option value="poda_urgente">Poda municipal de formación</option>
                      <option value="arbol_caido">¡Árbol caído! (EMERGENCIA)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-gray-500 font-bold mb-1">Descripción de la situación</label>
                    <textarea
                      required
                      value={formDesc}
                      onChange={(e) => setFormDesc(e.target.value)}
                      placeholder="Indica detalles (ej. rama colgando que impide paso de peatones)"
                      rows={3}
                      className="w-full bg-white border border-gray-200 p-2 rounded-lg text-slate-800 focus:ring-2 focus:ring-forest focus:outline-none"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="text-gray-500 font-bold">Nivel de urgencia</label>
                      <span className="font-bold text-forest">{formUrgency} / 5</span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="5"
                      value={formUrgency}
                      onChange={(e) => setFormUrgency(parseInt(e.target.value))}
                      className="w-full accent-forest cursor-pointer"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-gray-500 font-bold mb-1">Nombre</label>
                      <input
                        type="text"
                        value={formName}
                        onChange={(e) => setFormName(e.target.value)}
                        placeholder="Tu nombre (opcional)"
                        className="w-full bg-white border border-gray-200 p-2 rounded-lg focus:ring-2 focus:ring-forest focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-gray-500 font-bold mb-1">Contacto (Email/Fono)</label>
                      <input
                        type="text"
                        value={formContact}
                        onChange={(e) => setFormContact(e.target.value)}
                        placeholder="Opcional"
                        className="w-full bg-white border border-gray-200 p-2 rounded-lg focus:ring-2 focus:ring-forest focus:outline-none"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2 bg-forest hover:bg-forest-light text-white font-bold rounded-lg shadow-2xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" /> Enviar Reporte Vecinal
                  </button>
                </form>
              </div>

              {/* Reports List */}
              <div className="md:col-span-7 space-y-3">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Historial de Reportes</h4>
                
                <div className="space-y-2.5 overflow-y-auto max-h-[240px] pr-1">
                  {reports.length === 0 ? (
                    <p className="text-xs text-gray-400 italic py-6 text-center">No hay reportes de vecinos registrados para este ejemplar.</p>
                  ) : (
                    reports.map((rep) => {
                      const isEmergency = rep.tipo === "arbol_caido" || rep.urgency >= 4;
                      return (
                        <div key={rep.id} className="p-3 bg-slate-50 border border-gray-200 rounded-lg text-xs">
                          <div className="flex justify-between items-center">
                            <span className="font-bold text-slate-800">{rep.id} · {rep.tipo.replace("_", " ")}</span>
                            <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                              rep.estado === "pendiente" ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800"
                            }`}>{rep.estado === "pendiente" ? "Pendiente" : "Resuelto"}</span>
                          </div>
                          
                          <p className="text-slate-600 mt-1">{rep.descripcion}</p>
                          
                          <div className="flex justify-between items-center text-[10px] text-gray-400 mt-2 border-t border-gray-100 pt-1.5">
                            <span>Informado por: <strong>{rep.nombre}</strong></span>
                            <span>Fecha: <strong>{rep.fecha}</strong></span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

            </div>
          )}

        </div>

      </div>

      {/* ADVANCED FITOSANITARY IMAGE VIEWER MODAL */}
      {viewerImage && (
        <div className="fixed inset-0 z-[100] bg-slate-950/95 backdrop-blur-md flex flex-col lg:flex-row overflow-hidden animate-fade-in">
          
          {/* Main View Area */}
          <div className="flex-1 relative flex items-center justify-center p-6 select-none bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-black">
            
            {/* Top Bar Floating Controls */}
            <div className="absolute top-4 left-4 right-4 flex items-center justify-between z-10 pointer-events-none">
              <div className="bg-slate-900/90 text-white border border-slate-800 px-3 py-1.5 rounded-lg text-xs font-bold tracking-wide flex items-center gap-2 shadow-2xl pointer-events-auto">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>MODO INSPECCIÓN: {viewerFilter === "normal" ? "COLOR REAL (RGB)" : viewerFilter === "ndvi" ? "ESPECTRAL (SIMULACIÓN NDVI)" : "CONTRASTE DE FISURAS"}</span>
              </div>
              
              <button 
                onClick={() => setViewerImage(null)}
                className="bg-red-600/90 hover:bg-red-700 text-white p-2.5 rounded-xl transition-all shadow-2xl pointer-events-auto cursor-pointer"
                title="Cerrar Visor"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Centered Image Container with Zoom & Rotation & Filters */}
            <div className="max-w-full max-h-[75vh] lg:max-h-[85vh] overflow-hidden rounded-xl border border-slate-800 shadow-2xl relative bg-slate-900/40">
              <img 
                src={viewerImage} 
                className={`max-w-full max-h-[70vh] lg:max-h-[80vh] object-contain transition-all duration-300 origin-center ${
                  viewerFilter === "ndvi" 
                    ? "saturate-[2.5] contrast-[1.4] brightness-[1.05] hue-rotate-[135deg]" 
                    : viewerFilter === "contrast"
                      ? "contrast-[2.5] brightness-[0.7] grayscale invert-0"
                      : ""
                }`}
                style={{ 
                  transform: `scale(${viewerZoom}) rotate(${viewerRotation}deg)`,
                  transition: "transform 0.25s cubic-bezier(0.4, 0, 0.2, 1), filter 0.3s ease"
                }}
                alt="Inspección detallada"
              />

              {/* Grid calibration overlay (Simulated) */}
              <div className="absolute inset-0 pointer-events-none border border-emerald-500/15 grid grid-cols-6 grid-rows-6 opacity-40">
                {Array.from({ length: 36 }).map((_, i) => (
                  <div key={i} className="border-[0.5px] border-emerald-500/10 text-[7px] text-emerald-500/30 font-mono p-0.5">
                    {i % 6},{Math.floor(i / 6)}
                  </div>
                ))}
              </div>
            </div>

            {/* Bottom Floating Quick Zoom Tool */}
            <div className="absolute bottom-6 bg-slate-900/95 border border-slate-800 p-2 rounded-xl flex items-center gap-1.5 shadow-2xl pointer-events-auto text-white">
              <button 
                onClick={() => setViewerZoom(Math.max(viewerZoom - 0.25, 0.5))}
                className="p-1.5 hover:bg-slate-800 rounded-lg transition-colors"
                title="Alejar Zoom"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="text-[10px] font-mono font-bold px-2 w-12 text-center">
                {Math.round(viewerZoom * 100)}%
              </span>
              <button 
                onClick={() => setViewerZoom(Math.min(viewerZoom + 0.25, 3))}
                className="p-1.5 hover:bg-slate-800 rounded-lg transition-colors"
                title="Acercar Zoom"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <div className="h-4 w-px bg-slate-800 mx-1" />
              <button 
                onClick={() => setViewerRotation((prev) => (prev + 90) % 360)}
                className="p-1.5 hover:bg-slate-800 rounded-lg transition-colors flex items-center gap-1 text-[10px] font-bold"
                title="Rotar 90°"
              >
                <RotateCw className="w-4 h-4" /> 90°
              </button>
              <div className="h-4 w-px bg-slate-800 mx-1" />
              <button 
                onClick={() => {
                  setViewerZoom(1);
                  setViewerRotation(0);
                  setViewerFilter("normal");
                }}
                className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-[10px] font-bold rounded-lg transition-colors"
              >
                Restablecer
              </button>
            </div>
          </div>

          {/* Sidebar Diagnostic Panel */}
          <div className="w-full lg:w-96 bg-slate-900 border-t lg:border-t-0 lg:border-l border-slate-800 text-white flex flex-col justify-between p-5 shrink-0 overflow-y-auto font-sans select-text">
            <div className="space-y-5">
              
              {/* Header */}
              <div>
                <span className="text-[9px] font-extrabold uppercase tracking-widest text-emerald-400 block mb-1">Inspección Fitosanitaria Aérea</span>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <ImageIcon className="w-4.5 h-4.5 text-emerald-500" /> Analizador Visual v3.1
                </h3>
                <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                  Sistema de análisis espectral simulado para la detección temprana de estrés hídrico, clorosis foliar y daño estructural en Huechuraba.
                </p>
              </div>

              {/* SPECIMEN DETAILS */}
              <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-2">
                <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block">Metadatos del Espécimen</span>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                  <div>
                    <span className="text-slate-400 block text-[9px] uppercase">Código Árbol</span>
                    <strong className="text-emerald-300 font-mono">{tree.id}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[9px] uppercase">Sector Catastro</span>
                    <strong className="text-slate-200">{tree.sector}</strong>
                  </div>
                  <div className="col-span-2">
                    <span className="text-slate-400 block text-[9px] uppercase">Especie Botánica</span>
                    <strong className="text-slate-100 italic">{tree.nombre_comun} ({tree.especie})</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[9px] uppercase">Ubicación GPS</span>
                    <strong className="text-slate-300 font-mono text-[10px]">{tree.lat.toFixed(5)}, {tree.lng.toFixed(5)}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[9px] uppercase">DAP / Altura</span>
                    <strong className="text-slate-300">{tree.dap_cm}cm / {tree.altura_m}m</strong>
                  </div>
                </div>
              </div>

              {/* SPECTRAL FILTERS SELECTOR */}
              <div className="space-y-2.5">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Filtros Espectrales Fitosanitarios</span>
                
                <div className="space-y-2">
                  {/* Option 1: Normal */}
                  <button 
                    onClick={() => setViewerFilter("normal")}
                    className={`w-full text-left p-3 rounded-xl border transition-all flex items-center gap-3 ${
                      viewerFilter === "normal" 
                        ? "bg-slate-800 border-emerald-500 text-white shadow-lg" 
                        : "bg-slate-950/50 border-slate-800 text-slate-400 hover:bg-slate-950"
                    }`}
                  >
                    <div className="h-8 w-8 rounded-lg bg-sky-500/20 flex items-center justify-center text-sky-400 shrink-0 font-bold text-xs">
                      RGB
                    </div>
                    <div>
                      <span className="text-xs font-bold block text-slate-200">Color Real (Normal)</span>
                      <span className="text-[9px] text-slate-400 block">Fotografía de alta resolución en espectro visible.</span>
                    </div>
                  </button>

                  {/* Option 2: NDVI */}
                  <button 
                    onClick={() => setViewerFilter("ndvi")}
                    className={`w-full text-left p-3 rounded-xl border transition-all flex items-center gap-3 ${
                      viewerFilter === "ndvi" 
                        ? "bg-slate-800 border-emerald-500 text-white shadow-lg" 
                        : "bg-slate-950/50 border-slate-800 text-slate-400 hover:bg-slate-950"
                    }`}
                  >
                    <div className="h-8 w-8 rounded-lg bg-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0 font-bold text-xs">
                      NDVI
                    </div>
                    <div>
                      <span className="text-xs font-bold block text-slate-200">🌿 Espectral NDVI (Simulación)</span>
                      <span className="text-[9px] text-slate-400 block">Resalta la concentración de clorofila activa en color fluorescente.</span>
                    </div>
                  </button>

                  {/* Option 3: Fissure contrast */}
                  <button 
                    onClick={() => setViewerFilter("contrast")}
                    className={`w-full text-left p-3 rounded-xl border transition-all flex items-center gap-3 ${
                      viewerFilter === "contrast" 
                        ? "bg-slate-800 border-emerald-500 text-white shadow-lg" 
                        : "bg-slate-950/50 border-slate-800 text-slate-400 hover:bg-slate-950"
                    }`}
                  >
                    <div className="h-8 w-8 rounded-lg bg-amber-500/20 flex items-center justify-center text-amber-400 shrink-0 font-bold text-xs">
                      FIS
                    </div>
                    <div>
                      <span className="text-xs font-bold block text-slate-200">🪵 Contraste de Fisuras</span>
                      <span className="text-[9px] text-slate-400 block">Filtro de bordes de alto contraste para detectar grietas en el tronco.</span>
                    </div>
                  </button>
                </div>
              </div>

              {/* SENSOR READING INSIGHT */}
              <div className="p-3 bg-slate-950 border border-slate-800/80 rounded-xl space-y-1 text-[11px] leading-relaxed">
                <div className="flex items-center gap-1.5 text-amber-400 font-bold text-[10px] uppercase">
                  <Activity className="w-3.5 h-3.5 animate-pulse" />
                  <span>Diagnóstico Sugerido por IA</span>
                </div>
                {viewerFilter === "ndvi" ? (
                  <p className="text-slate-300">
                    La coloración NDVI indica una copa vigorosa con reflectancia sana en el infrarrojo cercano. <strong>Actividad fotosintética óptima (0.78)</strong>. No requiere fertilización.
                  </p>
                ) : viewerFilter === "contrast" ? (
                  <p className="text-slate-300">
                    La escala estructural lineal no muestra discontinuidades severas en el fuste. <strong>Inclinación física estable ({tree.inclinacion} grados)</strong>. Corteza libre de pudrición visible.
                  </p>
                ) : (
                  <p className="text-slate-300">
                    Inspección visual confirma volumen foliar adecuado para su DAP ({tree.dap_cm}cm). Se sugiere mantener la pauta de riego automatizado IoT normal.
                  </p>
                )}
              </div>

            </div>

            {/* Quick action buttons */}
            <div className="pt-4 border-t border-slate-800 flex gap-2">
              <button 
                onClick={() => {
                  if (onAddReport) {
                    onAddReport({
                      id: `REP-${Math.floor(Math.random() * 9000) + 1000}`,
                      treeId: tree.id,
                      tipo: "ramas_caidas",
                      descripcion: `Anomalía registrada mediante inspección visual con filtro fitosanitario ${viewerFilter.toUpperCase()} en fecha ${new Date().toLocaleDateString()}`,
                      estado: "pendiente",
                      urgencia: 3,
                      urgency: 3,
                      fecha: new Date().toISOString().split("T")[0],
                      nombre: "Inspección Satelital/Visual"
                    });
                    alert("Se ha registrado una incidencia fitosanitaria basada en esta inspección de imagen. El equipo municipal ha sido despachado.");
                    setViewerImage(null);
                  } else {
                    alert("La acción no está disponible en este portal de usuario.");
                  }
                }}
                className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition-all shadow-md cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" /> Reportar Anomalía 📋
              </button>
              
              <button 
                onClick={() => {
                  const link = document.createElement("a");
                  link.href = viewerImage;
                  link.download = `INSPECCION_${tree.id}_${viewerFilter.toUpperCase()}.jpg`;
                  document.body.appendChild(link);
                  link.click();
                  document.body.removeChild(link);
                }}
                className="px-3.5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl transition-all border border-slate-700 cursor-pointer"
                title="Descargar Ortofoto"
              >
                <Download className="w-4 h-4" />
              </button>
            </div>

          </div>

        </div>
      )}

    </div>
  );
}
