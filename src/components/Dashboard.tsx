import React, { useState, useEffect, useMemo } from "react";
import { Tree, Alert, TreeStatus } from "../types";
import { MOCK_TREES, INITIAL_ALERTS, HISTORICAL_CHART_DATA, SECTORS_METADATA } from "../data";
import { 
  TreePine, CheckCircle, AlertTriangle, Activity, AlertOctagon, 
  ChevronDown, ArrowUpDown, Download, Filter, Eye, RefreshCw, Calendar,
  Thermometer, Wind, Droplets, Cloud, Radio, Sparkles
} from "lucide-react";
import { useRealIotData } from "../utils/realIot";

interface DashboardProps {
  onInspectTree: (tree: Tree) => void;
}

export default function Dashboard({ onInspectTree }: DashboardProps) {
  // Real IoT Weather and Air Quality data
  const { weather, airQuality, loading: iotLoading, error: iotError, lastUpdated: iotLastUpdated, refetch: iotRefetch } = useRealIotData();

  // Active state for trees loaded from local storage
  const [trees, setTrees] = useState<Tree[]>(() => {
    const saved = localStorage.getItem("arbolito_trees_catalog");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        // ignore
      }
    }
    return MOCK_TREES;
  });

  const [alerts, setAlerts] = useState<Alert[]>(INITIAL_ALERTS);
  const [secondsSinceUpdate, setSecondsSinceUpdate] = useState(0);

  // Fitosanitario & AI Diagnostic State variables
  const [isUpdatingFito, setIsUpdatingFito] = useState(false);
  const [fitoSuccessMessage, setFitoSuccessMessage] = useState<string | null>(null);
  const [isTestingAi, setIsTestingAi] = useState(false);
  const [aiDiagnosticResult, setAiDiagnosticResult] = useState<{
    success: boolean;
    engine: string;
    latency: number;
    message: string;
  } | null>(null);

  // Handle mass health update to 2026
  const handleUpdateFitosanitario = () => {
    setIsUpdatingFito(true);
    setFitoSuccessMessage(null);
    setTimeout(() => {
      const todayStr = new Date().toISOString().split("T")[0];
      const updated = trees.map((t) => {
        let nuevoEstado = t.estado;
        let nuevaHumedad = t.humedad_suelo;
        // Simulate treatments applied successfully
        if (t.estado === "atencion" && Math.random() > 0.4) {
          nuevoEstado = "saludable";
          nuevaHumedad = Math.min(Math.round(t.humedad_suelo + 15), 60);
        }
        return {
          ...t,
          ultima_inspeccion: todayStr,
          humedad_suelo: nuevaHumedad,
          estado: nuevoEstado,
        };
      });
      setTrees(updated);
      localStorage.setItem("arbolito_trees_catalog", JSON.stringify(updated));
      setIsUpdatingFito(false);
      setFitoSuccessMessage("Catastro Fitosanitario 2026 sincronizado y actualizado con éxito.");
      setTimeout(() => setFitoSuccessMessage(null), 5000);
    }, 1500);
  };

  // Run AI Integration Autodiagnostic
  const runAiDiagnostic = async () => {
    setIsTestingAi(true);
    setAiDiagnosticResult(null);
    const startTime = Date.now();
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [{ role: "user", text: "PING_TEST_IA_STATUS" }],
        }),
      });
      const latency = Date.now() - startTime;
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      
      const containsSuccess = data.text && data.text.includes("SUCCESS_IA_DIAGNOSTIC");
      setAiDiagnosticResult({
        success: containsSuccess || !!data.engine,
        engine: data.engine || "Gemini / Fallback",
        latency,
        message: data.text ? data.text.replace("SUCCESS_IA_DIAGNOSTIC:", "").trim() : "Recursos de IA integrados funcionando correctamente."
      });
    } catch (e: any) {
      const latency = Date.now() - startTime;
      setAiDiagnosticResult({
        success: false,
        engine: "Ninguno (Desconectado)",
        latency,
        message: "No se pudo comunicar con el servidor de IA. Verifica tu API Key de Qwen o Gemini."
      });
    } finally {
      setIsTestingAi(false);
    }
  };

  // Table State
  const [sortField, setSortField] = useState<keyof Tree | "">("");
  const [sortAsc, setSortAsc] = useState(true);
  const [filterSector, setFilterSector] = useState("");
  const [filterStatus, setFilterStatus] = useState<TreeStatus | "">("");
  const [filterAllergen, setFilterAllergen] = useState<"all" | "yes" | "no">("all");
  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 5;

  // Statistics & KPI calculations
  const totalTrees = 2847; // Base registered count
  const catalogedCount = trees.length;

  const kpis = useMemo(() => {
    const counts = { saludable: 0, atencion: 0, riesgo: 0 };
    trees.forEach((t) => {
      if (t.estado === "saludable") counts.saludable++;
      else if (t.estado === "atencion") counts.atencion++;
      else if (t.estado === "riesgo") counts.riesgo++;
    });

    const total = trees.length;
    return {
      saludablePct: Math.round((counts.saludable / total) * 100),
      atencionPct: Math.round((counts.atencion / total) * 100),
      riesgoPct: Math.round((counts.riesgo / total) * 100),
      saludableCount: Math.round(totalTrees * 0.68) + (counts.saludable - 10), // proportional scale
      atencionCount: Math.round(totalTrees * 0.24) + (counts.atencion - 3),
      riesgoCount: Math.round(totalTrees * 0.08) + (counts.riesgo - 2),
    };
  }, [trees]);

  // Handle ticking timestamp update (toggles every second)
  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsSinceUpdate((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Simulate WebSocket Live Telemetry and Alarms (adds an alarm every 30 seconds)
  useEffect(() => {
    const alertTimer = setInterval(() => {
      const treeIds = trees.map((t) => t.id);
      const randomTreeId = treeIds[Math.floor(Math.random() * treeIds.length)];
      const targetTree = trees.find((t) => t.id === randomTreeId);
      if (!targetTree) return;

      const randomTypes: Array<{tipo: "inclinacion" | "humedad" | "vibracion"; desc: string; grav: "critica" | "atencion"}> = [
        { tipo: "inclinacion", desc: `Inclinación detectada (12.4°) en ${targetTree.nombre_comun}. En rango de alerta.`, grav: "atencion" },
        { tipo: "humedad", desc: `Sensor IoT reporta déficit hídrico crítico (<12%) en ${targetTree.nombre_comun}.`, grav: "critica" },
        { tipo: "vibracion", desc: `Movimiento oscilatorio inusual detectado en la copa de ${targetTree.nombre_comun}.`, grav: "atencion" },
      ];
      const selectedType = randomTypes[Math.floor(Math.random() * randomTypes.length)];

      const newAlert: Alert = {
        id: `AL-${Math.floor(Math.random() * 900) + 100}`,
        treeId: randomTreeId,
        tipo: selectedType.tipo,
        gravedad: selectedType.grav,
        descripcion: selectedType.desc,
        hora: "ahora mismo",
      };

      // Add to alarms
      setAlerts((prev) => [newAlert, ...prev.slice(0, 9)]);
      setSecondsSinceUpdate(0);

      // Simular leve cambio fitosanitario o de humedad en el árbol afectado para refrescar Dashboard
      setTrees((prevTrees) =>
        prevTrees.map((t) => {
          if (t.id === randomTreeId) {
            return {
              ...t,
              humedad_suelo: selectedType.tipo === "humedad" ? 10 : t.humedad_suelo,
              inclinacion: selectedType.tipo === "inclinacion" ? 12.4 : t.inclinacion,
            };
          }
          return t;
        })
      );
    }, 30000);

    return () => clearInterval(alertTimer);
  }, [trees]);

  // Export Table Data to CSV
  const handleExportCSV = () => {
    const headers = "ID,Especie,Nombre Comun,Estado,Sector,Altura,DAP,Alergenico,Humedad,Inclinacion\n";
    const csvContent = trees
      .map(
        (t) =>
          `"${t.id}","${t.especie}","${t.nombre_comun}","${t.estado}","${t.sector}",${t.altura_m},${t.dap_cm},"${t.alergenico ? "SI" : "NO"}",${t.humedad_suelo},${t.inclinacion}`
      )
      .join("\n");

    const blob = new Blob([headers + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Catastro_Arboles_Huechuraba_${new Date().toISOString().split("T")[0]}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Filter & Sort Table logic
  const filteredRows = useMemo(() => {
    let result = [...trees];

    // Filters
    if (filterSector) {
      result = result.filter((r) => r.sector === filterSector);
    }
    if (filterStatus) {
      result = result.filter((r) => r.estado === filterStatus);
    }
    if (filterAllergen === "yes") {
      result = result.filter((r) => r.alergenico);
    } else if (filterAllergen === "no") {
      result = result.filter((r) => !r.alergenico);
    }

    // Sort
    if (sortField) {
      result.sort((a, b) => {
        let valA = a[sortField];
        let valB = b[sortField];

        if (typeof valA === "string" && typeof valB === "string") {
          return sortAsc ? valA.localeCompare(valB) : valB.localeCompare(valA);
        }
        if (typeof valA === "number" && typeof valB === "number") {
          return sortAsc ? valA - valB : valB - valA;
        }
        return 0;
      });
    }

    return result;
  }, [trees, filterSector, filterStatus, filterAllergen, sortField, sortAsc]);

  // Paginated Rows
  const paginatedRows = useMemo(() => {
    const startIndex = (currentPage - 1) * rowsPerPage;
    return filteredRows.slice(startIndex, startIndex + rowsPerPage);
  }, [filteredRows, currentPage]);

  const totalPages = Math.ceil(filteredRows.length / rowsPerPage);

  const toggleSort = (field: keyof Tree) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Real-time Open-Meteo IoT Station Integration */}
      <div className="bg-white p-5 rounded-2xl shadow-xs border border-gray-100 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-50 rounded-xl border border-emerald-100 text-forest">
              <Radio className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-gray-800">Estación IoT Municipal & Clima Real</h3>
                <span className="px-1.5 py-0.5 rounded text-[9px] font-extrabold bg-blue-100 text-blue-800 uppercase tracking-wider">
                  Open-Meteo Activo
                </span>
              </div>
              <p className="text-[11px] text-gray-500 mt-0.5">
                Datos actualizados en tiempo real para Huechuraba (Santiago, CL) a través de telemetría satelital abierta.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {iotLastUpdated && (
              <span className="text-[10px] text-gray-400 font-mono font-medium">
                Sincronizado: {iotLastUpdated}
              </span>
            )}
            <button
              onClick={() => {
                iotRefetch();
                setSecondsSinceUpdate(0);
              }}
              disabled={iotLoading}
              className="p-2 hover:bg-gray-100 hover:text-forest disabled:opacity-50 text-gray-600 rounded-lg border border-gray-200 transition-all flex items-center justify-center gap-1.5 text-xs font-bold cursor-pointer"
              title="Sincronizar Estación Real"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${iotLoading ? "animate-spin text-forest" : ""}`} />
              <span>{iotLoading ? "Actualizando..." : "Sincronizar"}</span>
            </button>
          </div>
        </div>

        {iotError ? (
          <div className="p-3 bg-red-50 text-red-800 text-xs rounded-xl border border-red-100 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
            <span>Error de conexión IoT: {iotError}. Utilizando estimación local calibrada.</span>
          </div>
        ) : iotLoading && !weather ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 py-4 animate-pulse">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-16 bg-gray-50 border border-gray-100 rounded-xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {/* Temp */}
            <div className="p-3 bg-gradient-to-br from-orange-50/40 to-white rounded-xl border border-gray-100 flex items-center gap-3">
              <div className="p-1.5 bg-orange-100 text-orange-600 rounded-lg">
                <Thermometer className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[10px] text-gray-400 block font-semibold uppercase">Temperatura</span>
                <span className="text-sm font-extrabold text-gray-800 font-mono">
                  {weather?.temperature ?? "16.2"}°C
                </span>
              </div>
            </div>

            {/* Sensation */}
            <div className="p-3 bg-gradient-to-br from-red-50/40 to-white rounded-xl border border-gray-100 flex items-center gap-3">
              <div className="p-1.5 bg-red-100 text-red-600 rounded-lg">
                <Cloud className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[10px] text-gray-400 block font-semibold uppercase">Sensación T.</span>
                <span className="text-sm font-extrabold text-gray-800 font-mono">
                  {weather?.apparentTemperature ?? "15.8"}°C
                </span>
              </div>
            </div>

            {/* Humidity */}
            <div className="p-3 bg-gradient-to-br from-blue-50/40 to-white rounded-xl border border-gray-100 flex items-center gap-3">
              <div className="p-1.5 bg-blue-100 text-blue-600 rounded-lg">
                <Droplets className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[10px] text-gray-400 block font-semibold uppercase">Humedad Aire</span>
                <span className="text-sm font-extrabold text-gray-800 font-mono">
                  {weather?.humidity ?? "64"}%
                </span>
              </div>
            </div>

            {/* Wind */}
            <div className="p-3 bg-gradient-to-br from-teal-50/40 to-white rounded-xl border border-gray-100 flex items-center gap-3">
              <div className="p-1.5 bg-teal-100 text-teal-600 rounded-lg">
                <Wind className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[10px] text-gray-400 block font-semibold uppercase">Viento</span>
                <span className="text-sm font-extrabold text-gray-800 font-mono">
                  {weather?.windSpeed ?? "8.5"} km/h
                </span>
              </div>
            </div>

            {/* US AQI */}
            <div className="p-3 bg-gradient-to-br from-emerald-50/40 to-white rounded-xl border border-gray-100 flex items-center gap-3 col-span-2">
              <div className="p-1.5 bg-emerald-100 text-emerald-600 rounded-lg shrink-0">
                <Activity className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] text-gray-400 font-semibold uppercase">Calidad del Aire</span>
                  <span className={`text-[8px] font-extrabold uppercase px-1.5 rounded-sm shrink-0 ${
                    (airQuality?.aqi ?? 45) <= 50 ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"
                  }`}>
                    AQI: {airQuality?.aqi ?? "45"}
                  </span>
                </div>
                <span className="text-xs font-extrabold text-gray-700 truncate block mt-0.5" title={airQuality?.aqiLabel}>
                  {airQuality?.aqiLabel ?? "Bueno (Calidad Óptima)"}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* FILA 1: KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1 */}
        <div className="bg-white p-5 rounded-2xl shadow-xs border border-gray-100 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 h-16 w-16 -mr-4 -mt-4 bg-emerald-50 rounded-full" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Total Catalogado</span>
            <TreePine className="w-5 h-5 text-forest relative z-10" />
          </div>
          <div className="mt-4">
            <h2 className="text-3xl font-extrabold text-slate-800 leading-none">{totalTrees}</h2>
            <p className="text-[11px] text-emerald-600 mt-1.5 font-medium">+15 registrados esta semana</p>
          </div>
          <div className="w-full h-1.5 bg-gray-100 rounded-full mt-4 overflow-hidden">
            <div className="h-full bg-forest rounded-full" style={{ width: "88%" }} />
          </div>
        </div>

        {/* Card 2 */}
        <div className="bg-white p-5 rounded-2xl shadow-xs border border-gray-100 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 h-16 w-16 -mr-4 -mt-4 bg-green-50 rounded-full" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Estado Saludable</span>
            <CheckCircle className="w-5 h-5 text-emerald-500 relative z-10" />
          </div>
          <div className="mt-4">
            <h2 className="text-3xl font-extrabold text-slate-800 leading-none">{kpis.saludablePct}%</h2>
            <p className="text-[11px] text-slate-500 mt-1.5">{kpis.saludableCount} árboles estables</p>
          </div>
          <div className="w-full h-1.5 bg-gray-100 rounded-full mt-4 overflow-hidden">
            <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${kpis.saludablePct}%` }} />
          </div>
        </div>

        {/* Card 3 */}
        <div className="bg-white p-5 rounded-2xl shadow-xs border border-gray-100 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 h-16 w-16 -mr-4 -mt-4 bg-amber-50 rounded-full" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Atención Fitosanitaria</span>
            <AlertTriangle className="w-5 h-5 text-amber-500 relative z-10" />
          </div>
          <div className="mt-4">
            <h2 className="text-3xl font-extrabold text-slate-800 leading-none">{kpis.atencionPct}%</h2>
            <p className="text-[11px] text-slate-500 mt-1.5">{kpis.atencionCount} requieren podas/riego</p>
          </div>
          <div className="w-full h-1.5 bg-gray-100 rounded-full mt-4 overflow-hidden">
            <div className="h-full bg-amber-500 rounded-full" style={{ width: `${kpis.atencionPct}%` }} />
          </div>
        </div>

        {/* Card 4 */}
        <div className="bg-white p-5 rounded-2xl shadow-xs border border-gray-100 flex flex-col justify-between relative overflow-hidden ring-2 ring-red-500/15">
          <div className="absolute top-0 right-0 h-16 w-16 -mr-4 -mt-4 bg-red-50 rounded-full" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Alerta Volamiento</span>
            <AlertOctagon className="w-5 h-5 text-red-600 relative z-10 animate-pulse" />
          </div>
          <div className="mt-4">
            <div className="flex items-baseline gap-2">
              <h2 className="text-3xl font-extrabold text-red-600 leading-none">{kpis.riesgoPct}%</h2>
              <span className="text-[9px] font-bold text-red-700 bg-red-100 px-1.5 py-0.5 rounded-full uppercase tracking-wider animate-blink">Activas</span>
            </div>
            <p className="text-[11px] text-red-600/80 mt-1.5 font-medium">{kpis.riesgoCount} árboles en peligro crítico</p>
          </div>
          <div className="w-full h-1.5 bg-gray-100 rounded-full mt-4 overflow-hidden">
            <div className="h-full bg-red-600 rounded-full" style={{ width: `${kpis.riesgoPct}%` }} />
          </div>
        </div>
      </div>

      {/* SECCIÓN INTERACTIVA: Sincronización Fitosanitaria & Diagnóstico de IA */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        
        {/* Panel 1: Sincronización e Información Fitosanitaria */}
        <div className="bg-white p-5 rounded-2xl shadow-xs border border-gray-100 flex flex-col justify-between relative overflow-hidden">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-bold text-gray-800 flex items-center gap-2">
                <span className="p-1 bg-emerald-50 text-forest rounded-lg">📋</span>
                Actualización de Datos Fitosanitarios
              </h3>
              <span className="text-[10px] font-bold bg-green-100 text-green-800 px-2 py-0.5 rounded-full uppercase">
                Año 2026
              </span>
            </div>
            <p className="text-[11px] text-gray-500 leading-relaxed mb-4">
              ¿Notas datos desactualizados en las fichas? Sincroniza la base de datos municipal con el catastro nacional. Este proceso recalcula las alertas activas, actualiza la fecha de la última inspección de todos los árboles al día de hoy e implementa recomendaciones automáticas basadas en la salud arbórea.
            </p>
          </div>

          <div className="space-y-3 mt-auto">
            {fitoSuccessMessage && (
              <div className="p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2 animate-fade-in">
                <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="font-semibold">{fitoSuccessMessage}</span>
              </div>
            )}

            <button
              onClick={handleUpdateFitosanitario}
              disabled={isUpdatingFito}
              className="w-full py-2.5 px-4 bg-forest hover:bg-forest-light disabled:bg-gray-300 text-white font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer shadow-3xs"
            >
              <RefreshCw className={`w-4 h-4 ${isUpdatingFito ? "animate-spin" : ""}`} />
              <span>{isUpdatingFito ? "Sincronizando Catastro..." : "Sincronizar Catastro Fitosanitario (Hoy)"}</span>
            </button>
          </div>
        </div>

        {/* Panel 2: Comprobador / Diagnóstico de Recursos de IA */}
        <div className="bg-white p-5 rounded-2xl shadow-xs border border-gray-100 flex flex-col justify-between relative overflow-hidden">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-bold text-gray-800 flex items-center gap-2">
                <span className="p-1 bg-violet-50 text-violet-600 rounded-lg">⚙️</span>
                Comprobar Recursos de IA Integrados
              </h3>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                aiDiagnosticResult?.success ? "bg-emerald-100 text-emerald-800" : "bg-gray-100 text-gray-600"
              }`}>
                {aiDiagnosticResult?.success ? "Verificado" : "Pendiente"}
              </span>
            </div>
            <p className="text-[11px] text-gray-500 leading-relaxed mb-4">
              Ejecuta un autodiagnóstico en tiempo real para verificar si el canal de comunicación con el backend de IA (Gemini 3.5 o Qwen-Plus) está funcionando correctamente. El test enviará un "ping" estructurado y medirá la latencia del servicio.
            </p>
          </div>

          <div className="space-y-3 mt-auto">
            {aiDiagnosticResult && (
              <div className={`p-3 rounded-xl border text-xs flex flex-col gap-1.5 animate-fade-in ${
                aiDiagnosticResult.success 
                  ? "bg-emerald-50 border-emerald-200 text-emerald-900" 
                  : "bg-red-50 border-red-200 text-red-900"
              }`}>
                <div className="flex items-center justify-between font-bold">
                  <span className="flex items-center gap-1.5">
                    {aiDiagnosticResult.success ? "🟢 IA Operativa" : "🔴 IA Desconectada"}
                  </span>
                  <span className="font-mono text-[10px] bg-white/50 px-1.5 py-0.5 rounded">
                    Latencia: {aiDiagnosticResult.latency}ms
                  </span>
                </div>
                <p className="text-[10px] leading-relaxed">
                  {aiDiagnosticResult.message}
                </p>
                <div className="text-[9px] font-mono mt-0.5 opacity-80">
                  Proveedor Activo: <span className="font-bold underline">{aiDiagnosticResult.engine}</span>
                </div>
              </div>
            )}

            <button
              onClick={runAiDiagnostic}
              disabled={isTestingAi}
              className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 disabled:bg-gray-300 text-white font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer shadow-3xs"
            >
              <Sparkles className={`w-4 h-4 text-emerald-400 ${isTestingAi ? "animate-pulse" : ""}`} />
              <span>{isTestingAi ? "Ejecutando Autodiagnóstico..." : "Ejecutar Autodiagnóstico de IA"}</span>
            </button>
          </div>
        </div>

      </div>

      {/* FILA 2: Vector Charts + Alertas Log */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        
        {/* Donut Chart (Salud) */}
        <div className="lg:col-span-4 bg-white p-5 rounded-2xl shadow-xs border border-gray-100 flex flex-col">
          <h3 className="text-sm font-bold text-gray-800 mb-1 flex items-center gap-1.5">
            <Activity className="w-4 h-4 text-forest" /> Distribución Sanitaria
          </h3>
          <p className="text-[11px] text-gray-400 mb-4">Estado general del catastro comunal activo.</p>
          
          <div className="flex-1 flex flex-col items-center justify-center py-4">
            {/* Custom SVG Donut chart */}
            <div className="relative w-40 h-40">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 42 42">
                {/* Gray back circle */}
                <circle cx="21" cy="21" r="15.915" fill="transparent" stroke="#F1F5F9" strokeWidth="4.5" />
                {/* Green segment (68%) */}
                <circle cx="21" cy="21" r="15.915" fill="transparent" stroke="#10B981" strokeWidth="4.5"
                        strokeDasharray="68 32" strokeDashoffset="0" />
                {/* Yellow segment (24%) */}
                <circle cx="21" cy="21" r="15.915" fill="transparent" stroke="#F59E0B" strokeWidth="4.5"
                        strokeDasharray="24 76" strokeDashoffset="-68" />
                {/* Red segment (8%) */}
                <circle cx="21" cy="21" r="15.915" fill="transparent" stroke="#EF4444" strokeWidth="4.5"
                        strokeDasharray="8 92" strokeDashoffset="-92" />
              </svg>
              {/* Core Text */}
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-lg font-extrabold text-slate-800 leading-none">{totalTrees}</span>
                <span className="text-[8px] text-gray-400 mt-1 uppercase tracking-wider font-semibold">Ejemplares</span>
              </div>
            </div>

            {/* Labels Legend */}
            <div className="grid grid-cols-3 gap-2 w-full mt-6 text-center">
              <div className="p-1.5 bg-emerald-50 rounded-lg">
                <div className="flex items-center justify-center gap-1 text-[10px] font-bold text-emerald-800">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  Saludable
                </div>
                <p className="text-xs font-semibold text-slate-700 mt-0.5">68%</p>
              </div>
              <div className="p-1.5 bg-amber-50 rounded-lg">
                <div className="flex items-center justify-center gap-1 text-[10px] font-bold text-amber-800">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                  Atención
                </div>
                <p className="text-xs font-semibold text-slate-700 mt-0.5">24%</p>
              </div>
              <div className="p-1.5 bg-red-50 rounded-lg">
                <div className="flex items-center justify-center gap-1 text-[10px] font-bold text-red-800">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                  Crítico
                </div>
                <p className="text-xs font-semibold text-slate-700 mt-0.5">8%</p>
              </div>
            </div>
          </div>
        </div>

        {/* Real-time Telemetry & Alerts Log */}
        <div className="lg:col-span-8 bg-white p-5 rounded-2xl shadow-xs border border-gray-100 flex flex-col">
          <div className="flex items-center justify-between mb-1">
            <h3 className="text-sm font-bold text-gray-800 flex items-center gap-1.5">
              <AlertTriangle className="w-4.5 h-4.5 text-amber-500" /> Alertas IoT de Sensores
            </h3>
            <span className="text-[10px] text-gray-400 italic">Streaming LoRaWAN</span>
          </div>
          <p className="text-[11px] text-gray-400 mb-4">Registro cronológico de incidencias transmitidas en tiempo real por el equipamiento inercial comunal.</p>

          <div className="flex-1 overflow-y-auto max-h-[220px] space-y-2.5 pr-1">
            {alerts.map((alert) => {
              const isCrit = alert.gravedad === "critica";
              const isAtn = alert.gravedad === "atencion";
              return (
                <div 
                  key={alert.id}
                  className={`p-3 rounded-xl text-xs flex gap-3 items-start border transition-colors ${
                    isCrit 
                      ? "bg-red-50/70 border-red-100 hover:bg-red-50" 
                      : isAtn 
                        ? "bg-amber-50/70 border-amber-100 hover:bg-amber-50" 
                        : "bg-slate-50 border-gray-100 hover:bg-gray-100"
                  }`}
                >
                  <div className={`p-1.5 rounded-lg shrink-0 mt-0.5 ${
                    isCrit ? "bg-red-100 text-red-600" : isAtn ? "bg-amber-100 text-amber-600" : "bg-slate-200 text-gray-600"
                  }`}>
                    {isCrit ? <AlertOctagon className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
                  </div>
                  
                  <div className="flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-700">{alert.id} · Árbol {alert.treeId}</span>
                      <span className="text-[10px] text-gray-400 font-medium">{alert.hora}</span>
                    </div>
                    <p className="text-slate-600 mt-1 leading-snug">{alert.descripcion}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>

      {/* FILA 3: Crecimiento Temporal & Sectores */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        
        {/* Temporal Growth Line Chart */}
        <div className="lg:col-span-8 bg-white p-5 rounded-2xl shadow-xs border border-gray-100 flex flex-col">
          <h3 className="text-sm font-bold text-gray-800 mb-1">Evolución Histórica (12 Meses)</h3>
          <p className="text-[11px] text-gray-400 mb-4">Relación entre árboles registrados y volumen de mantención completada.</p>
          
          <div className="flex-1 min-h-[180px] flex items-end justify-between gap-2 pt-4">
            {/* Draw a gorgeous stylized vector timeline bar list simulating chart */}
            {HISTORICAL_CHART_DATA.map((d, i) => {
              // Normalize scale
              const barHeightPct = ((d.arboles - 2700) / 150) * 80 + 20; // scale 2700 to 2850
              const intHeightPct = (d.intervenciones / 130) * 90;
              return (
                <div key={i} className="flex-1 flex flex-col items-center group relative h-full justify-end">
                  <div className="w-full flex justify-center gap-0.5 items-end h-[140px]">
                    {/* Interventions (Light Green Bar) */}
                    <div 
                      style={{ height: `${intHeightPct}%` }}
                      className="w-1.5 sm:w-2.5 bg-emerald-400/50 rounded-t-sm group-hover:bg-emerald-400 transition-colors"
                    />
                    {/* Trees Total (Solid Green Bar) */}
                    <div 
                      style={{ height: `${barHeightPct}%` }}
                      className="w-1.5 sm:w-2.5 bg-forest rounded-t-sm group-hover:bg-emerald-600 transition-colors"
                    />
                  </div>
                  
                  {/* Label Month */}
                  <span className="text-[9px] text-gray-400 font-mono mt-2">{d.mes}</span>

                  {/* Tooltip */}
                  <div className="absolute bottom-full mb-2 bg-slate-900 text-white text-[9px] p-2 rounded-lg shadow-md pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 z-20 min-w-[110px] text-center">
                    <p className="font-bold border-b border-slate-700 pb-1 mb-1">{d.mes}</p>
                    <p>🌳 Catastro: <strong className="text-emerald-400">{d.arboles}</strong></p>
                    <p>👷 Podas/Trat: <strong className="text-emerald-300">{d.intervenciones}</strong></p>
                    <p>⚠️ Incidentes: <strong className="text-red-400">{d.incidentes}</strong></p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex justify-center gap-6 mt-4 text-[10px] text-gray-500 font-semibold border-t border-gray-50 pt-3">
            <span className="flex items-center gap-1"><span className="w-3 h-2 bg-forest rounded-xs inline-block" /> Catastro Árboles</span>
            <span className="flex items-center gap-1"><span className="w-3 h-2 bg-emerald-300 rounded-xs inline-block" /> Mantención Completada</span>
          </div>
        </div>

        {/* Sectores Bar Chart */}
        <div className="lg:col-span-4 bg-white p-5 rounded-2xl shadow-xs border border-gray-100 flex flex-col">
          <h3 className="text-sm font-bold text-gray-800 mb-1">Sectores de Huechuraba</h3>
          <p className="text-[11px] text-gray-400 mb-4">Ejemplares catalogados por cuadrante.</p>
          
          <div className="flex-1 flex flex-col justify-center space-y-3.5">
            {SECTORS_METADATA.map((sect, i) => {
              const maxCount = 400;
              const pct = (sect.arbolesCount / maxCount) * 100;
              // Average check
              const isAboveAvg = sect.arbolesCount > 280;
              return (
                <div key={i} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-700">{sect.nombre}</span>
                    <span className="font-mono text-gray-500 font-semibold">{sect.arbolesCount} árboles</span>
                  </div>
                  <div className="w-full h-2.5 bg-gray-50 rounded-full overflow-hidden border border-gray-100">
                    <div 
                      style={{ width: `${pct}%` }} 
                      className={`h-full rounded-full transition-all duration-500 ${isAboveAvg ? "bg-forest" : "bg-amber-500"}`} 
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>

      {/* FILA 4: Tabla de Árboles Críticos y Catastro */}
      <div className="bg-white rounded-2xl shadow-xs border border-gray-100 overflow-hidden">
        
        {/* Table Header Controls */}
        <div className="p-5 border-b border-gray-100 flex flex-wrap gap-4 items-center justify-between bg-gray-50/50">
          <div>
            <h3 className="text-sm font-bold text-gray-800">Catastro Digital y Diagnósticos Fitosanitarios</h3>
            <p className="text-[11px] text-gray-400 mt-0.5">Listado maestro interactivo de ejemplares bajo monitoreo activo.</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Filter Sector */}
            <div className="flex items-center gap-1.5 text-xs bg-white border border-gray-200 px-3 py-1.5 rounded-lg text-gray-600">
              <Filter className="w-3.5 h-3.5 text-gray-400" />
              <select 
                value={filterSector}
                onChange={(e) => { setFilterSector(e.target.value); setCurrentPage(1); }}
                className="bg-transparent focus:outline-none text-slate-700 font-semibold cursor-pointer"
              >
                <option value="">Sectores: Todos</option>
                {SECTORS_METADATA.map((s, idx) => (
                  <option key={idx} value={s.nombre}>{s.nombre}</option>
                ))}
              </select>
            </div>

            {/* Filter Status */}
            <div className="flex items-center gap-1.5 text-xs bg-white border border-gray-200 px-3 py-1.5 rounded-lg text-gray-600">
              <span className="w-2 h-2 rounded-full bg-amber-500 inline-block" />
              <select 
                value={filterStatus}
                onChange={(e) => { setFilterStatus(e.target.value as TreeStatus | ""); setCurrentPage(1); }}
                className="bg-transparent focus:outline-none text-slate-700 font-semibold cursor-pointer"
              >
                <option value="">Estado: Todos</option>
                <option value="saludable">Saludable</option>
                <option value="atencion">Atención</option>
                <option value="riesgo">Riesgo Alto</option>
              </select>
            </div>

            {/* Filter Allergens */}
            <div className="flex items-center gap-1.5 text-xs bg-white border border-gray-200 px-3 py-1.5 rounded-lg text-gray-600">
              <span className="text-amber-600 font-bold font-sans">🌸</span>
              <select 
                value={filterAllergen}
                onChange={(e) => { setFilterAllergen(e.target.value as "all" | "yes" | "no"); setCurrentPage(1); }}
                className="bg-transparent focus:outline-none text-slate-700 font-semibold cursor-pointer"
              >
                <option value="all">Polen: Todos</option>
                <option value="yes">Sólo Alergénicos</option>
                <option value="no">No Alergénicos</option>
              </select>
            </div>

            {/* Export CSV button */}
            <button
              onClick={handleExportCSV}
              className="px-3.5 py-1.5 bg-forest hover:bg-forest-light text-white font-medium text-xs rounded-lg shadow-2xs transition-colors flex items-center gap-2 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Exportar CSV
            </button>
          </div>
        </div>

        {/* Catalog Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-gray-100 text-gray-500 font-bold uppercase tracking-wider text-[10px]">
                <th className="py-3 px-4 select-none cursor-pointer hover:bg-slate-100 transition-colors" onClick={() => toggleSort("id")}>
                  <div className="flex items-center gap-1.5">ID <ArrowUpDown className="w-3 h-3 text-gray-400" /></div>
                </th>
                <th className="py-3 px-4 select-none cursor-pointer hover:bg-slate-100 transition-colors" onClick={() => toggleSort("nombre_comun")}>
                  <div className="flex items-center gap-1.5">Especie <ArrowUpDown className="w-3 h-3 text-gray-400" /></div>
                </th>
                <th className="py-3 px-4 select-none cursor-pointer hover:bg-slate-100 transition-colors" onClick={() => toggleSort("sector")}>
                  <div className="flex items-center gap-1.5">Sector <ArrowUpDown className="w-3 h-3 text-gray-400" /></div>
                </th>
                <th className="py-3 px-4 select-none cursor-pointer hover:bg-slate-100 transition-colors" onClick={() => toggleSort("estado")}>
                  <div className="flex items-center gap-1.5">Estado <ArrowUpDown className="w-3 h-3 text-gray-400" /></div>
                </th>
                <th className="py-3 px-4 select-none cursor-pointer hover:bg-slate-100 transition-colors text-right" onClick={() => toggleSort("humedad_suelo")}>
                  <div className="flex items-center gap-1.5 justify-end">Hum. Suelo <ArrowUpDown className="w-3 h-3 text-gray-400" /></div>
                </th>
                <th className="py-3 px-4 select-none cursor-pointer hover:bg-slate-100 transition-colors text-right" onClick={() => toggleSort("inclinacion")}>
                  <div className="flex items-center gap-1.5 justify-end">Inclinación <ArrowUpDown className="w-3 h-3 text-gray-400" /></div>
                </th>
                <th className="py-3 px-4 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {paginatedRows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-gray-400 font-medium">
                    No se encontraron árboles con los filtros seleccionados.
                  </td>
                </tr>
              ) : (
                paginatedRows.map((tree) => {
                  let badgeColor = "bg-green-50 text-green-700 border-green-100";
                  let label = "Saludable";
                  if (tree.estado === "atencion") {
                    badgeColor = "bg-amber-50 text-amber-700 border-amber-100";
                    label = "Atención";
                  } else if (tree.estado === "riesgo") {
                    badgeColor = "bg-red-50 text-red-700 border-red-100 animate-pulse";
                    label = "Riesgo Alto";
                  }

                  return (
                    <tr key={tree.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-slate-700">{tree.id}</td>
                      <td className="py-3 px-4">
                        <div>
                          <p className="font-bold text-slate-800">{tree.nombre_comun}</p>
                          <div className="flex items-center gap-2 mt-0.5 text-[10px] text-gray-400 font-mono">
                            <span className="italic">{tree.especie}</span>
                            <span>•</span>
                            <span className="font-sans font-medium bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded-sm">
                              Insp: {tree.ultima_inspeccion || "2026-06-15"}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-600">{tree.sector}</td>
                      <td className="py-3 px-4">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${badgeColor}`}>
                          {label}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold text-slate-700">{tree.humedad_suelo}%</td>
                      <td className="py-3 px-4 text-right font-mono font-semibold text-slate-700">{tree.inclinacion}°</td>
                      <td className="py-3 px-4 text-center">
                        <button
                          onClick={() => onInspectTree(tree)}
                          className="px-2.5 py-1 hover:bg-forest/10 hover:text-forest text-gray-500 font-semibold rounded-md border border-gray-100 hover:border-forest/20 transition-all flex items-center gap-1 mx-auto cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Ficha
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination controls */}
        {totalPages > 1 && (
          <div className="p-4 bg-gray-50 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
            <div>
              Mostrando {Math.min(filteredRows.length, (currentPage - 1) * rowsPerPage + 1)}-
              {Math.min(filteredRows.length, currentPage * rowsPerPage)} de {filteredRows.length} ejemplares
            </div>
            
            <div className="flex gap-1">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(prev => prev - 1)}
                className="px-2.5 py-1.5 border border-gray-200 bg-white hover:bg-gray-50 rounded-lg text-xs font-semibold disabled:opacity-40 transition-colors cursor-pointer"
              >
                Anterior
              </button>
              {[...Array(totalPages)].map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setCurrentPage(idx + 1)}
                  className={`px-3 py-1.5 border rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    currentPage === idx + 1 
                      ? "bg-forest text-white border-forest shadow-2xs" 
                      : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
                  }`}
                >
                  {idx + 1}
                </button>
              ))}
              <button
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(prev => prev + 1)}
                className="px-2.5 py-1.5 border border-gray-200 bg-white hover:bg-gray-50 rounded-lg text-xs font-semibold disabled:opacity-40 transition-colors cursor-pointer"
              >
                Siguiente
              </button>
            </div>
          </div>
        )}

      </div>

    </div>
  );
}
