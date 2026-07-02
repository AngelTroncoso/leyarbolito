import { useState, useEffect } from "react";
import { Tree, Report } from "./types";
import { MOCK_TREES } from "./data";
import MunicipalMap from "./components/MunicipalMap";
import ChatIA from "./components/ChatIA";
import Dashboard from "./components/Dashboard";
import TreeFicha from "./components/TreeFicha";
import CitizenPortal from "./components/CitizenPortal";
import { 
  Trees, Sparkles, Map, BarChart3, MessageSquare, 
  User, Shield, HelpCircle, ArrowRight 
} from "lucide-react";

export default function App() {
  // Portal Navigation State
  // "municipal" = technician control room, "citizen" = mobile citizen hub
  const [portalMode, setPortalMode] = useState<"municipal" | "citizen">("municipal");

  // Municipal Sub-Tabs: "map" (geospatial GIS) or "metrics" (full catalog dashboard)
  const [muniTab, setMuniTab] = useState<"map" | "metrics">("map");

  // Global State Stores
  const [trees, setTrees] = useState<Tree[]>(MOCK_TREES);
  const [selectedTree, setSelectedTree] = useState<Tree | null>(null);
  const [activeFichaTree, setActiveFichaTree] = useState<Tree | null>(null);
  
  // Side drawer states
  const [showChatDrawer, setShowChatDrawer] = useState(false);

  // Sync loaded trees from local storage if available
  useEffect(() => {
    const saved = localStorage.getItem("arbolito_trees_catalog");
    if (saved) {
      try {
        setTrees(JSON.parse(saved));
      } catch (e) {
        // ignore
      }
    }
  }, []);

  // Update trees catalog helper
  const handleUpdateTrees = (newTrees: Tree[]) => {
    setTrees(newTrees);
    localStorage.setItem("arbolito_trees_catalog", JSON.stringify(newTrees));
  };

  // Add a new citizen report globally
  const handleAddReportGlobal = (report: Report) => {
    // If the report points to a specific tree, let's update its state to "atencion" or "riesgo" depending on urgency
    if (report.treeId) {
      const updated = trees.map(t => {
        if (t.id === report.treeId) {
          return {
            ...t,
            estado: report.urgency >= 4 ? ("riesgo" as const) : ("atencion" as const)
          };
        }
        return t;
      });
      handleUpdateTrees(updated);
    }
    
    // Add success notification block
    console.log("Global Citizen Report Logged:", report);
  };

  return (
    <div className="min-h-screen md:h-screen w-full bg-[#F8F9FA] text-[#1A1A2E] font-sans flex flex-row antialiased overflow-hidden">
      
      {/* 0. SLEEK SIDEBAR NAVIGATION */}
      <aside className="hidden md:flex w-20 flex-shrink-0 flex-col items-center py-6 border-r border-gray-200 bg-[#1D6A47] text-white">
        {/* Logo */}
        <div className="w-12 h-12 mb-10 bg-white/20 rounded-xl flex items-center justify-center">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
            <path d="M12 2L19 21H5L12 2Z" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
        
        {/* Navigation */}
        <nav className="flex flex-col space-y-8">
          <button 
            onClick={() => { setPortalMode("municipal"); setShowChatDrawer(false); }}
            title="Portal Técnico"
            className={`p-3 rounded-xl transition-all cursor-pointer ${
              portalMode === "municipal" 
                ? "bg-white/15 text-white shadow-xs border border-white/10" 
                : "text-white/50 hover:text-white/80 hover:bg-white/5"
            }`}
          >
            <Shield className="w-5 h-5" />
          </button>
          
          <button 
            onClick={() => { setPortalMode("citizen"); setShowChatDrawer(false); }}
            title="Portal Vecino"
            className={`p-3 rounded-xl transition-all cursor-pointer ${
              portalMode === "citizen" 
                ? "bg-white/15 text-white shadow-xs border border-white/10" 
                : "text-white/50 hover:text-white/80 hover:bg-white/5"
            }`}
          >
            <User className="w-5 h-5" />
          </button>

          {portalMode === "municipal" && (
            <button 
              onClick={() => setShowChatDrawer(!showChatDrawer)}
              title="ArboBot IA"
              className={`p-3 rounded-xl transition-all cursor-pointer ${
                showChatDrawer 
                  ? "bg-white/15 text-white shadow-xs border border-white/10" 
                  : "text-white/50 hover:text-white/80 hover:bg-white/5"
              }`}
            >
              <MessageSquare className="w-5 h-5" />
            </button>
          )}
        </nav>

        {/* Settings Icon at bottom */}
        <div className="mt-auto mb-4 text-white/30 hover:text-white/60 transition-colors cursor-pointer" title="Configuración">
          <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="3"/>
            <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z"/>
          </svg>
        </div>
      </aside>

      {/* Main App column */}
      <div className="flex-1 flex flex-col overflow-hidden">
        
        {/* 1. TOP BAR / MAIN NAV */}
        <header className="sticky top-0 z-40 bg-white border-b border-gray-200 px-6 py-3.5 flex items-center justify-between shadow-3xs shrink-0">
          
          {/* Brand Logo pairing */}
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-[#1D6A47] flex items-center justify-center text-white shadow-xs border border-emerald-700 md:hidden">
              <Trees className="w-5.5 h-5.5 text-emerald-300 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-bold text-2xl tracking-tight leading-none" style={{ fontFamily: "'Playfair Display', serif", color: "#1D6A47" }}>
                  Ley Arbolito
                </h1>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-green-100 text-green-800 uppercase tracking-widest leading-none">
                  Huechuraba v2.0
                </span>
              </div>
              <p className="text-[10px] text-gray-400 font-medium font-sans mt-1">Plataforma Inteligente de Arbolado Urbano</p>
            </div>
          </div>

          {/* Center search bar or Status information */}
          <div className="hidden md:flex items-center space-x-6 text-xs font-semibold">
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
              <span className="text-gray-500">Sistema Online</span>
            </div>
            <div className="flex items-center space-x-3 bg-gray-50 px-3 py-2 rounded-lg border border-gray-150">
              <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" className="text-gray-400">
                <circle cx="11" cy="11" r="8"/>
                <path d="M21 21l-4.35-4.35"/>
              </svg>
              <span className="text-gray-400">Buscar sector o ID...</span>
            </div>
          </div>

          {/* Right Side Info & Portal toggle (rendered only on small screens, on large screens the sidebar serves as the portal switcher!) */}
          <div className="flex items-center gap-3">
            {/* Show portal toggles in header only on mobile / small screens where sidebar is hidden */}
            <div className="md:hidden bg-slate-100 p-1 rounded-xl flex gap-1 border border-gray-100 select-none">
              <button
                onClick={() => { setPortalMode("municipal"); setShowChatDrawer(false); }}
                className={`flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all ${
                  portalMode === "municipal"
                    ? "bg-white text-[#1D6A47] shadow-xs border border-gray-200/50"
                    : "text-gray-500"
                }`}
              >
                Técnico
              </button>
              
              <button
                onClick={() => { setPortalMode("citizen"); setShowChatDrawer(false); }}
                className={`flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all ${
                  portalMode === "citizen"
                    ? "bg-white text-[#1D6A47] shadow-xs border border-gray-200/50"
                    : "text-gray-500"
                }`}
              >
                Vecino
              </button>
            </div>

            {/* Extra widgets (Chat Trigger) for header on mobile / small screens */}
            {portalMode === "municipal" && (
              <button
                onClick={() => setShowChatDrawer(!showChatDrawer)}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer ${
                  showChatDrawer 
                    ? "bg-[#1D6A47] text-white border-[#1D6A47]" 
                    : "bg-white text-slate-700 border-gray-250 hover:bg-slate-50 md:hidden"
                }`}
              >
                <MessageSquare className="w-4 h-4" />
                <span className="md:hidden">ArboBot IA</span>
              </button>
            )}

            <div className="flex items-center space-x-2 border-l border-gray-200 pl-4">
              <div className="w-8 h-8 rounded-full bg-[#B45309] flex items-center justify-center text-white text-xs font-bold shadow-xs">MA</div>
              <span className="text-gray-700 text-xs font-bold hidden sm:inline">Mun. Admin</span>
            </div>
          </div>

        </header>

      {/* 2. MAIN CORE LAYOUT */}
      <main className="flex-1 flex overflow-hidden relative">

        {/* --- PORTAL 1: MUNICIPAL / TECHNICIAN --- */}
        {portalMode === "municipal" && (
          <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
            
            {/* Left Content Area (Grid & Dashboard map) */}
            <div className="flex-1 flex flex-col overflow-y-auto p-6 space-y-6">
              
              {/* Secondary view tabs switcher */}
              <div className="flex items-center justify-between border-b border-gray-200 pb-3">
                <div className="flex gap-2">
                  <button
                    onClick={() => setMuniTab("map")}
                    className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg border transition-all cursor-pointer ${
                      muniTab === "map"
                        ? "bg-white border-gray-300 text-forest shadow-xs"
                        : "border-transparent text-gray-500 hover:text-gray-800"
                    }`}
                  >
                    <Map className="w-4 h-4" />
                    Visualizador Geográfico GIS
                  </button>
                  <button
                    onClick={() => setMuniTab("metrics")}
                    className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg border transition-all cursor-pointer ${
                      muniTab === "metrics"
                        ? "bg-white border-gray-300 text-forest shadow-xs"
                        : "border-transparent text-gray-500 hover:text-gray-800"
                    }`}
                  >
                    <BarChart3 className="w-4 h-4" />
                    Panel de Control y Catastro
                  </button>
                </div>

                <div className="text-xs text-gray-400 font-semibold font-mono hidden sm:block">
                  Municipalidad de Huechuraba · Área Infraestructura Verde
                </div>
              </div>

              {/* RENDER CURRENT TAB */}
              <div className="flex-1 min-h-[500px]">
                {muniTab === "map" ? (
                  <MunicipalMap 
                    trees={trees}
                    selectedTree={selectedTree}
                    onSelectTree={(tree) => setSelectedTree(tree)}
                    onOpenFicha={(tree) => setActiveFichaTree(tree)}
                    onReportProblem={(tree) => {
                      setSelectedTree(tree);
                      setActiveFichaTree(tree);
                    }}
                  />
                ) : (
                  <Dashboard 
                    onInspectTree={(tree) => {
                      setSelectedTree(tree);
                      setActiveFichaTree(tree);
                    }}
                  />
                )}
              </div>

            </div>

            {/* Right Assistant Sidebar (Drawer or sticky sidebar depending on state) */}
            {showChatDrawer && (
              <div className="w-full md:w-[380px] h-full shrink-0 border-l border-gray-150 flex flex-col bg-white shadow-lg animate-slide-left">
                <ChatIA onClose={() => setShowChatDrawer(false)} />
              </div>
            )}

          </div>
        )}

        {/* --- PORTAL 2: MOBILE CITIZEN SIMULATOR --- */}
        {portalMode === "citizen" && (
          <div className="flex-1 flex flex-col items-center justify-center py-8 bg-slate-100/50 relative overflow-y-auto min-h-full">
            
            {/* Backdrop visual grids */}
            <div className="absolute inset-0 bg-grid-slate-200 [mask-image:linear-gradient(0deg,white,rgba(255,255,255,0.6))] pointer-events-none" />
            
            {/* Guide Info Floating Card */}
            <div className="mb-6 max-w-sm text-center text-xs text-slate-500 px-4 relative z-10 space-y-1">
              <span className="font-extrabold text-[10px] text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full uppercase tracking-wider">Simulador Móvil</span>
              <h4 className="font-bold text-slate-700 pt-1">Portal Ciudadano (Vecinos de Huechuraba)</h4>
              <p className="leading-relaxed">Crea reportes ciudadanos rápidos en terreno, escanea códigos QR, y revisa niveles alergénicos de polen con grounding de IA.</p>
              
              <button 
                onClick={() => setPortalMode("municipal")} 
                className="text-forest hover:underline font-bold pt-1.5 flex items-center gap-1 justify-center mx-auto"
              >
                Volver al panel municipal <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            {/* Device Wrapper */}
            <div className="relative z-10 w-full max-w-md px-4">
              <CitizenPortal 
                trees={trees}
                onSelectTree={(tree) => {
                  setSelectedTree(tree);
                  setActiveFichaTree(tree);
                }}
                onAddReportGlobal={handleAddReportGlobal}
              />
            </div>

          </div>
        )}

      </main>

      {/* 3. LIGHT INSPECTION MODAL PANEL (Ficha Digital) */}
      {activeFichaTree && (
        <TreeFicha 
          tree={activeFichaTree}
          onClose={() => setActiveFichaTree(null)}
          onAddReport={(newRep) => {
            handleAddReportGlobal(newRep);
          }}
        />
      )}

      </div>
    </div>
  );
}
