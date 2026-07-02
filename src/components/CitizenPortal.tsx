import React, { useState, useEffect } from "react";
import { Tree, Report } from "../types";
import { 
  Camera, MapPin, AlertTriangle, QrCode, Search, Award, Sparkles, 
  ChevronRight, CheckCircle2, Share2, Star, Mail, Info, Wind, X, RefreshCw 
} from "lucide-react";

interface CitizenPortalProps {
  trees: Tree[];
  onSelectTree: (tree: Tree) => void;
  onAddReportGlobal: (report: Report) => void;
}

export default function CitizenPortal({
  trees,
  onSelectTree,
  onAddReportGlobal
}: CitizenPortalProps) {
  // Navigation State inside Portal
  const [citizenMode, setCitizenMode] = useState<"home" | "report_flow" | "pollen_panel" | "rank_panel">("home");

  // Step state for Reporting Flow
  const [reportStep, setReportStep] = useState(1);
  const [photo, setPhoto] = useState<string | null>(null);
  const [photoMime, setPhotoMime] = useState<string | null>(null);
  const [selectedTreeId, setSelectedTreeId] = useState("");
  const [probType, setProbType] = useState("ramas_caidas");
  const [desc, setDesc] = useState("");
  const [urgency, setUrgency] = useState(3);
  const [notifEmail, setNotifEmail] = useState("");
  const [notifOptIn, setNotifOptIn] = useState(false);
  const [createdReportCode, setCreatedReportCode] = useState("");
  
  // Simulated AI Pre-check on uploaded photo
  const [preChecking, setPreChecking] = useState(false);
  const [aiPreCheckResult, setAiPreCheckResult] = useState<string | null>(null);

  // Pollen data state (Grounding!)
  const [pollenData, setPollenData] = useState<string | null>(null);
  const [pollenSources, setPollenSources] = useState<any[]>([]);
  const [loadingPollen, setLoadingPollen] = useState(false);

  // Gamification states
  const [citizenReportsCount, setCitizenReportsCount] = useState(() => {
    return parseInt(localStorage.getItem("citizen_rep_count") || "3");
  });

  // Fetch Pollen data from our Google Search grounded endpoint
  useEffect(() => {
    if (citizenMode === "pollen_panel" && !pollenData) {
      setLoadingPollen(true);
      fetch("/api/pollen-alerts", {
        method: "POST"
      })
        .then((res) => res.json())
        .then((data) => {
          setPollenData(data.text);
          setPollenSources(data.sources || []);
        })
        .catch(() => {
          setPollenData(null);
        })
        .finally(() => {
          setLoadingPollen(false);
        });
    }
  }, [citizenMode, pollenData]);

  // Handle Photo input select in report flow
  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        setPhoto(reader.result as string);
        setPhotoMime(file.type);
        
        // Trigger simulated AI pre-check on tree health risk
        setPreChecking(true);
        setAiPreCheckResult(null);
        
        setTimeout(() => {
          setPreChecking(false);
          // AI says:
          setAiPreCheckResult("Detectamos un posible riesgo estructural en la rama principal. Te recomendamos encarecidamente continuar el reporte para que un inspector municipal revise el ejemplar.");
        }, 2000);
      };
      reader.readAsDataURL(file);
    }
  };

  // Submit report flow
  const handleCreateReport = () => {
    const trackingCode = `REP-2026-${Math.floor(Math.random() * 90000) + 10000}`;
    
    const newRep: Report = {
      id: trackingCode,
      treeId: selectedTreeId || undefined,
      tipo: probType as any,
      descripcion: desc,
      urgencia: urgency,
      urgency: urgency,
      foto: photo || undefined,
      fecha: new Date().toISOString().split("T")[0],
      nombre: "Vecino Huechuraba",
      estado: "pendiente",
      ubicacion: { lat: -33.3667, lng: -70.6500 }
    };

    onAddReportGlobal(newRep);
    setCreatedReportCode(trackingCode);
    
    // Increment gamification
    const newCount = citizenReportsCount + 1;
    setCitizenReportsCount(newCount);
    localStorage.setItem("citizen_rep_count", newCount.toString());

    setReportStep(4);
  };

  const resetReportFlow = () => {
    setReportStep(1);
    setPhoto(null);
    setPhotoMime(null);
    setSelectedTreeId("");
    setProbType("ramas_caidas");
    setDesc("");
    setUrgency(3);
    setNotifEmail("");
    setNotifOptIn(false);
    setCreatedReportCode("");
    setAiPreCheckResult(null);
  };

  return (
    <div className="max-w-md mx-auto h-[78vh] bg-[#F8F9FA] rounded-2xl border border-gray-200 overflow-hidden shadow-md flex flex-col relative font-sans">
      
      {/* Mobile Header */}
      <div className="bg-forest px-4 py-3 text-white flex items-center justify-between shadow-xs shrink-0 select-none">
        <div className="flex items-center gap-2">
          <span className="text-lg">🏡</span>
          <div>
            <h3 className="font-bold text-xs">Portal Vecino · Huechuraba</h3>
            <p className="text-[10px] text-emerald-200 font-medium">Cuidando nuestra infraestructura verde</p>
          </div>
        </div>
        
        {citizenMode !== "home" && (
          <button 
            onClick={() => { setCitizenMode("home"); resetReportFlow(); }}
            className="text-[11px] font-bold bg-white/10 hover:bg-white/20 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
          >
            Atrás
          </button>
        )}
      </div>

      {/* Main Screen Container */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">

        {/* --- HOME VIEW --- */}
        {citizenMode === "home" && (
          <>
            {/* Banner Saludo */}
            <div className="bg-gradient-to-r from-forest to-emerald-800 text-white p-4 rounded-xl shadow-xs">
              <h2 className="text-sm font-bold">¡Hola, vecino/a de Huechuraba! 👋</h2>
              <p className="text-[11px] text-emerald-100 mt-1">Colabora con el catastro municipal y reporta incidentes en terreno para proteger nuestros árboles.</p>
            </div>

            {/* Warning Banner Alergias */}
            <div 
              onClick={() => setCitizenMode("pollen_panel")}
              className="bg-amber-50 border border-amber-200 p-3.5 rounded-xl flex items-center gap-3 cursor-pointer hover:bg-amber-100/50 transition-colors"
            >
              <div className="bg-amber-500/10 p-2 rounded-lg text-amber-600">
                <Wind className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-extrabold text-amber-800 uppercase tracking-wider">Alerta de Polen Activa</span>
                  <ChevronRight className="w-4 h-4 text-amber-600" />
                </div>
                <p className="text-[11px] text-amber-700 leading-snug mt-0.5">La floración de Plátano Oriental se encuentra en niveles ALTO. Conoce recomendaciones y zonas críticas.</p>
              </div>
            </div>

            {/* Quick Actions Grid */}
            <div className="grid grid-cols-2 gap-3.5 mt-2">
              {/* Action 1: Report Tree */}
              <button
                onClick={() => setCitizenMode("report_flow")}
                className="bg-white p-4 rounded-xl border border-gray-150 hover:border-forest hover:shadow-2xs transition-all flex flex-col items-center text-center cursor-pointer select-none"
              >
                <div className="bg-red-50 p-2.5 rounded-full text-danger mb-2.5">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <span className="text-xs font-bold text-slate-800">Reportar Árbol</span>
                <span className="text-[9px] text-gray-400 mt-0.5 leading-tight">Ramas caídas o en riesgo de colapso</span>
              </button>

              {/* Action 2: Scan QR */}
              <button
                onClick={() => {
                  // Simulate scanning by opening random tree (HCH-003 is Populus nigra)
                  const mockScannedTree = trees.find(t => t.id === "HCH-003");
                  if (mockScannedTree) onSelectTree(mockScannedTree);
                }}
                className="bg-white p-4 rounded-xl border border-gray-150 hover:border-forest hover:shadow-2xs transition-all flex flex-col items-center text-center cursor-pointer select-none"
              >
                <div className="bg-emerald-50 p-2.5 rounded-full text-forest mb-2.5">
                  <QrCode className="w-5 h-5" />
                </div>
                <span className="text-xs font-bold text-slate-800">Escanear QR</span>
                <span className="text-[9px] text-gray-400 mt-0.5 leading-tight">Escanea la etiqueta en el tronco del árbol</span>
              </button>

              {/* Action 3: Search Tree */}
              <button
                onClick={() => {
                  const mockFindTree = trees.find(t => t.id === "HCH-015");
                  if (mockFindTree) onSelectTree(mockFindTree);
                }}
                className="bg-white p-4 rounded-xl border border-gray-150 hover:border-forest hover:shadow-2xs transition-all flex flex-col items-center text-center cursor-pointer select-none"
              >
                <div className="bg-blue-50 p-2.5 rounded-full text-blue-600 mb-2.5">
                  <Search className="w-5 h-5" />
                </div>
                <span className="text-xs font-bold text-slate-800">Buscar Árbol</span>
                <span className="text-[9px] text-gray-400 mt-0.5 leading-tight">Consulta fichas por geolocalización</span>
              </button>

              {/* Action 4: Gamification Badge */}
              <button
                onClick={() => setCitizenMode("rank_panel")}
                className="bg-white p-4 rounded-xl border border-gray-150 hover:border-forest hover:shadow-2xs transition-all flex flex-col items-center text-center cursor-pointer select-none"
              >
                <div className="bg-amber-50 p-2.5 rounded-full text-amber-500 mb-2.5">
                  <Award className="w-5 h-5" />
                </div>
                <span className="text-xs font-bold text-slate-800">Mis Logros</span>
                <span className="text-[9px] text-gray-400 mt-0.5 leading-tight">Tu puntaje y medallas de guardián</span>
              </button>
            </div>

            {/* Gamification Quick summary */}
            <div className="bg-white p-4 rounded-xl border border-gray-150 flex items-center gap-4 mt-2">
              <div className="relative shrink-0">
                <div className="h-12 w-12 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-xl">
                  🛡️
                </div>
                <div className="absolute -bottom-1 -right-1 bg-amber-400 text-slate-900 font-extrabold text-[8px] h-4 w-4 rounded-full flex items-center justify-center border border-white">
                  {citizenReportsCount >= 5 ? "G" : "P"}
                </div>
              </div>
              
              <div className="flex-1 text-xs">
                <h4 className="font-bold text-slate-800">Rango: Guardián del Arbolado</h4>
                <p className="text-[10px] text-gray-500 mt-0.5">Has colaborado con <strong>{citizenReportsCount} reportes</strong> activos para tu comuna.</p>
                <div className="w-full h-1.5 bg-gray-100 rounded-full mt-2 overflow-hidden">
                  <div className="h-full bg-forest rounded-full" style={{ width: `${Math.min((citizenReportsCount / 5) * 100, 100)}%` }} />
                </div>
                <span className="text-[8px] text-gray-400 mt-1 block font-medium">Medalla de oro al completar 5 reportes (Falta {Math.max(5 - citizenReportsCount, 0)})</span>
              </div>
            </div>
          </>
        )}

        {/* --- INCIDENT REPORTING STEP-BY-STEP FLOW --- */}
        {citizenMode === "report_flow" && (
          <div className="bg-white p-4 rounded-xl border border-gray-150 space-y-4">
            
            {/* Steps indicator */}
            <div className="flex justify-between items-center border-b border-gray-100 pb-3">
              <h3 className="font-bold text-xs text-slate-800">Registrar Alerta Ciudadana</h3>
              <span className="text-[10px] font-bold text-forest bg-emerald-50 px-2 py-0.5 rounded-full">
                Paso {reportStep} de 4
              </span>
            </div>

            {/* STEP 1: UPLOAD PHOTO */}
            {reportStep === 1 && (
              <div className="space-y-4 text-xs">
                <p className="text-gray-500">Paso 1: Captura o adjunta una fotografía del árbol o de la rama que representa el problema.</p>
                
                <div className="h-44 border-2 border-dashed border-gray-250 rounded-xl flex flex-col items-center justify-center bg-slate-50 relative overflow-hidden group">
                  {photo ? (
                    <>
                      <img src={photo} className="w-full h-full object-cover" alt="Captured block" />
                      <button 
                        onClick={() => setPhoto(null)} 
                        className="absolute top-2 right-2 bg-slate-900/60 hover:bg-slate-950 p-1.5 text-white rounded-full"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </>
                  ) : (
                    <label className="flex flex-col items-center justify-center p-4 cursor-pointer select-none">
                      <Camera className="w-10 h-10 text-gray-400 group-hover:text-forest transition-colors mb-2" />
                      <span className="font-bold text-slate-700">Tomar Foto con Cámara</span>
                      <span className="text-[9px] text-gray-400 mt-1">O sube un archivo desde tu celular (accept="image/*")</span>
                      <input 
                        type="file" 
                        accept="image/*" 
                        onChange={handlePhotoSelect} 
                        className="hidden" 
                      />
                    </label>
                  )}
                </div>

                {/* Simulated AI Pre-check indicator */}
                {preChecking && (
                  <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-lg text-[10px] flex items-center gap-2 text-emerald-800">
                    <Sparkles className="w-4 h-4 text-forest animate-pulse shrink-0" />
                    <span className="animate-pulse">Gemini está analizando la foto para detectar riesgos de caída inminentes...</span>
                  </div>
                )}

                {aiPreCheckResult && (
                  <div className="p-3.5 bg-emerald-50 border border-emerald-100 rounded-lg text-[10px] text-emerald-800 space-y-1">
                    <span className="font-extrabold flex items-center gap-1">
                      <Sparkles className="w-4 h-4 text-forest" /> Diagnóstico Predictivo IA:
                    </span>
                    <p className="leading-relaxed">{aiPreCheckResult}</p>
                  </div>
                )}

                <div className="pt-2">
                  <button
                    disabled={!photo || preChecking}
                    onClick={() => setReportStep(2)}
                    className="w-full py-2 bg-forest text-white font-bold rounded-lg disabled:opacity-40 shadow-xs cursor-pointer text-center select-none"
                  >
                    Confirmar y Continuar
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: CHOOSE LOCATION */}
            {reportStep === 2 && (
              <div className="space-y-4 text-xs">
                <p className="text-gray-500">Paso 2: Confirma el sector aproximado arrastrando el marcador al lugar del incidente.</p>
                
                {/* Simulated map viewport */}
                <div className="h-40 bg-slate-200 rounded-xl relative overflow-hidden border border-gray-200">
                  <div className="absolute inset-0 bg-gradient-to-tr from-slate-200 to-slate-100 flex items-center justify-center">
                    <span className="text-[10px] text-gray-400 italic">Mapa de ubicación satelital activa</span>
                  </div>
                  {/* Central pins */}
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
                    <MapPin className="w-7 h-7 text-danger fill-red-200 animate-bounce" />
                    <span className="bg-slate-900 text-white text-[8px] font-bold px-1.5 py-0.5 rounded-md shadow-sm -mt-1 font-mono">UBICACIÓN VECINO</span>
                  </div>
                </div>

                <div>
                  <label className="block text-gray-500 font-semibold mb-1">Árbol específico del catastro (opcional)</label>
                  <select
                    value={selectedTreeId}
                    onChange={(e) => setSelectedTreeId(e.target.value)}
                    className="w-full bg-white border border-gray-200 p-2 rounded-lg focus:ring-1 focus:ring-forest focus:outline-none"
                  >
                    <option value="">¿No estás seguro de cuál es el ID?</option>
                    {trees.map(t => (
                      <option key={t.id} value={t.id}>{t.id} - {t.nombre_comun} ({t.sector})</option>
                    ))}
                  </select>
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    onClick={() => setReportStep(1)}
                    className="flex-1 py-2 border border-gray-200 hover:bg-gray-100 text-slate-700 font-bold rounded-lg transition-colors cursor-pointer"
                  >
                    Volver
                  </button>
                  <button
                    onClick={() => setReportStep(3)}
                    className="flex-1 py-2 bg-forest text-white font-bold rounded-lg shadow-xs cursor-pointer"
                  >
                    Siguiente
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3: DESCRIBE PROBLEM */}
            {reportStep === 3 && (
              <div className="space-y-4 text-xs">
                <p className="text-gray-500">Paso 3: Indícanos el tipo de problema, urgencia y tu contacto para enviarte actualizaciones de estado.</p>
                
                <div className="space-y-3">
                  <div>
                    <label className="block text-gray-500 font-bold mb-1">Tipo de problema</label>
                    <select
                      value={probType}
                      onChange={(e) => setProbType(e.target.value)}
                      className="w-full bg-white border border-gray-200 p-2 rounded-lg text-slate-800 focus:ring-1 focus:ring-forest focus:outline-none"
                    >
                      <option value="ramas_caidas">Ramas caídas o peligrosas</option>
                      <option value="inclinado_riesgo">Árbol inclinado / riesgo de caída</option>
                      <option value="raices_vereda">Raíces dañando calzada/vereda</option>
                      <option value="plagas_enfermedad">Plaga u hongo visible en hojas</option>
                      <option value="poda_urgente">Poda de formación necesaria</option>
                      <option value="arbol_caido">¡Árbol colapsado en vía pública! (EMERGENCIA)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-gray-500 font-bold mb-1">Descripción breve del incidente</label>
                    <textarea
                      required
                      value={desc}
                      onChange={(e) => setDesc(e.target.value)}
                      placeholder="Indica calle, cruce, altura o alguna referencia para la cuadrilla"
                      rows={3}
                      className="w-full bg-white border border-gray-200 p-2 rounded-lg text-slate-800 focus:ring-1 focus:ring-forest focus:outline-none"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="text-gray-500 font-bold">Gravedad percibida</label>
                      <span className="font-bold text-danger">{urgency} / 5</span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="5"
                      value={urgency}
                      onChange={(e) => setUrgency(parseInt(e.target.value))}
                      className="w-full accent-danger cursor-pointer"
                    />
                  </div>

                  <div className="border-t border-gray-100 pt-3">
                    <label className="flex items-center gap-2 cursor-pointer text-[11px] text-gray-600">
                      <input
                        type="checkbox"
                        checked={notifOptIn}
                        onChange={() => setNotifOptIn(!notifOptIn)}
                        className="rounded border-gray-300 text-forest focus:ring-forest w-3.5 h-3.5"
                      />
                      <span>Deseo recibir correo de notificación municipal</span>
                    </label>
                    
                    {notifOptIn && (
                      <div className="mt-2">
                        <input
                          type="email"
                          required={notifOptIn}
                          value={notifEmail}
                          onChange={(e) => setNotifEmail(e.target.value)}
                          placeholder="Ingresa tu correo electrónico"
                          className="w-full bg-white border border-gray-200 p-2 rounded-lg text-slate-800 focus:ring-1 focus:ring-forest focus:outline-none"
                        />
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    onClick={() => setReportStep(2)}
                    className="flex-1 py-2 border border-gray-200 hover:bg-gray-100 text-slate-700 font-bold rounded-lg transition-colors cursor-pointer"
                  >
                    Volver
                  </button>
                  <button
                    disabled={!desc.trim() || (notifOptIn && !notifEmail.trim())}
                    onClick={handleCreateReport}
                    className="flex-1 py-2 bg-forest hover:bg-forest-light text-white font-bold rounded-lg shadow-xs cursor-pointer disabled:opacity-40"
                  >
                    Enviar Reporte
                  </button>
                </div>
              </div>
            )}

            {/* STEP 4: CONFIRMATION & TRACKING */}
            {reportStep === 4 && (
              <div className="space-y-4 text-xs text-center py-4">
                <div className="mx-auto h-12 w-12 rounded-full bg-emerald-50 text-emerald-500 border border-emerald-200 flex items-center justify-center text-xl animate-scale-up">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                
                <div>
                  <h3 className="font-extrabold text-sm text-slate-800">¡Reporte Enviado Exitosamente!</h3>
                  <p className="text-gray-500 mt-1">La Municipalidad de Huechuraba ya registró tu alerta.</p>
                </div>

                <div className="p-3 bg-slate-50 border border-gray-200 rounded-xl font-mono text-center">
                  <span className="text-[10px] text-gray-400 block font-semibold uppercase tracking-wider">Código de Seguimiento</span>
                  <strong className="text-sm text-forest font-bold block mt-0.5">{createdReportCode}</strong>
                </div>

                <p className="text-slate-600 leading-relaxed text-[11px] px-3">
                  Un inspector municipal revisará tu solicitud en un plazo estimado de **3 a 5 días hábiles**. {notifOptIn && `Te enviaremos novedades del estado al correo **${notifEmail}**.`}
                </p>

                <div className="border-t border-gray-100 pt-4 flex gap-2">
                  <button
                    onClick={() => {
                      alert(`Compartido con éxito el caso ${createdReportCode}`);
                    }}
                    className="flex-1 py-2 border border-gray-200 hover:bg-gray-50 text-slate-700 font-bold rounded-lg transition-colors flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" /> Compartir
                  </button>
                  <button
                    onClick={() => { setCitizenMode("home"); resetReportFlow(); }}
                    className="flex-1 py-2 bg-forest text-white font-bold rounded-lg shadow-xs cursor-pointer"
                  >
                    Volver al Inicio
                  </button>
                </div>
              </div>
            )}

          </div>
        )}

        {/* --- POLLEN ALERTS REAL-TIME SEARCH BOARD --- */}
        {citizenMode === "pollen_panel" && (
          <div className="bg-white p-4 rounded-xl border border-gray-150 space-y-4">
            <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
              <span className="text-lg">🌬️</span>
              <h3 className="font-bold text-xs text-slate-800">Informe Polen y Alérgenos Activos</h3>
            </div>

            {loadingPollen ? (
              <div className="py-12 flex flex-col items-center justify-center gap-3 text-xs text-gray-500">
                <RefreshCw className="w-5 h-5 text-forest animate-spin" />
                <span className="animate-pulse">Consultando polines y alérgenos de Santiago en tiempo real...</span>
              </div>
            ) : pollenData ? (
              <div className="text-xs space-y-4 leading-relaxed text-slate-700">
                <div className="whitespace-pre-line bg-slate-50 p-3.5 rounded-lg border border-gray-200 shadow-3xs">
                  {pollenData.split("**").map((chunk, i) => {
                    if (i % 2 === 1) {
                      return <strong key={i} className="font-bold text-amber-800 bg-amber-100/50 px-1 rounded">{chunk}</strong>;
                    }
                    return chunk;
                  })}
                </div>

                {pollenSources && pollenSources.length > 0 && (
                  <div className="pt-2">
                    <p className="font-bold text-[10px] text-gray-400 uppercase tracking-wider mb-1.5">Fuentes oficiales citadas:</p>
                    <div className="flex flex-col gap-1.5">
                      {pollenSources.map((src, idx) => (
                        <a 
                          key={idx} 
                          href={src.uri} 
                          target="_blank" 
                          rel="referrer noopener"
                          className="text-forest font-semibold hover:underline flex items-center gap-1 text-[10px]"
                        >
                          <Info className="w-3.5 h-3.5" />
                          {src.title || src.uri}
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-gray-400 italic text-center py-6">No se pudieron cargar los datos de polen en tiempo real.</p>
            )}

            <button
              onClick={() => setCitizenMode("home")}
              className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg transition-colors text-xs cursor-pointer mt-4"
            >
              Volver al Inicio
            </button>
          </div>
        )}

        {/* --- GAMIFICATION LOGS & RANKINGS PANEL --- */}
        {citizenMode === "rank_panel" && (
          <div className="bg-white p-4 rounded-xl border border-gray-150 space-y-4">
            <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
              <Award className="w-5 h-5 text-amber-500 animate-pulse" />
              <h3 className="font-bold text-xs text-slate-800">Mi Progreso de Colaboración</h3>
            </div>

            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="bg-slate-50 p-3.5 rounded-xl border border-gray-150">
                <span className="text-[9px] text-gray-400 font-bold block uppercase">Puntaje Total</span>
                <strong className="text-xl text-forest font-extrabold mt-1 block">{citizenReportsCount * 120} PTS</strong>
              </div>
              <div className="bg-slate-50 p-3.5 rounded-xl border border-gray-150">
                <span className="text-[9px] text-gray-400 font-bold block uppercase">Medallas</span>
                <strong className="text-xl text-amber-500 font-extrabold mt-1 block">🏆 {citizenReportsCount >= 5 ? "2" : "1"}</strong>
              </div>
            </div>

            {/* Achievements milestones */}
            <div className="space-y-3.5 pt-2">
              <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Metas y Logros</h4>
              
              <div className="space-y-2.5 text-xs">
                {/* Milestone 1 */}
                <div className="flex items-start gap-3 p-2.5 bg-emerald-50 rounded-lg border border-emerald-100">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <h5 className="font-bold text-emerald-900">Primer Amigo Verde</h5>
                    <p className="text-[10px] text-emerald-700 mt-0.5">Sube tu primer reporte de árbol. (¡COMPLETADO! +100 PTS)</p>
                  </div>
                </div>

                {/* Milestone 2 */}
                <div className={`flex items-start gap-3 p-2.5 rounded-lg border ${
                  citizenReportsCount >= 5 ? "bg-emerald-50 border-emerald-100" : "bg-slate-50 border-slate-100"
                }`}>
                  {citizenReportsCount >= 5 ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <Star className="w-4 h-4 text-gray-300 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <h5 className={`font-bold ${citizenReportsCount >= 5 ? "text-emerald-900" : "text-gray-500"}`}>Guardián Supremo</h5>
                    <p className={`text-[10px] mt-0.5 ${citizenReportsCount >= 5 ? "text-emerald-700" : "text-gray-400"}`}>
                      Alcanza 5 reportes activos de arbolado. (Progreso: {citizenReportsCount}/5)
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <button
              onClick={() => setCitizenMode("home")}
              className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg transition-colors text-xs cursor-pointer mt-2"
            >
              Volver al Inicio
            </button>
          </div>
        )}

      </div>

    </div>
  );
}
