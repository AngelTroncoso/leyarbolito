import React, { useState, useMemo } from "react";
import { Tree } from "../types";
import { 
  Search, Eye, AlertTriangle, Thermometer, Wind, ZoomIn, ZoomOut, 
  Maximize2, MapPin, Globe, Compass, Map, Layers, ExternalLink, 
  ShieldAlert, Cpu, CheckCircle2, CheckSquare, Sparkles, RefreshCw,
  Clock, TreePine, Droplet, ClipboardCheck, X, BarChart3
} from "lucide-react";
import { useRealIotData } from "../utils/realIot";

interface MunicipalMapProps {
  trees: Tree[];
  selectedTree: Tree | null;
  onSelectTree: (tree: Tree | null) => void;
  onOpenFicha?: (tree: Tree) => void;
  onReportProblem: (tree: Tree) => void;
}

type MapMode = "cadastro" | "gmaps" | "streetview" | "earth" | "satellite_count";

interface MunicipalPlace {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  category: "municipal" | "parque" | "comercial" | "avenida" | "plaza";
}

const MOCK_PLACES: MunicipalPlace[] = [
  {
    id: "PLC-001",
    name: "Edificio Consistorial (Municipalidad de Huechuraba)",
    address: "Premio Nobel 5555",
    lat: -33.3615,
    lng: -70.6482,
    category: "municipal",
  },
  {
    id: "PLC-002",
    name: "Plaza Cívica de Huechuraba",
    address: "Sector Premio Nobel",
    lat: -33.3610,
    lng: -70.6491,
    category: "plaza",
  },
  {
    id: "PLC-003",
    name: "Bosque Santiago (Acceso Parque Metropolitano)",
    address: "Camino La Pirámide 967",
    lat: -33.3855,
    lng: -70.6122,
    category: "parque",
  },
  {
    id: "PLC-004",
    name: "Centro Cultural de Huechuraba",
    address: "Av. Recoleta 6178",
    lat: -33.3642,
    lng: -70.6415,
    category: "municipal",
  },
  {
    id: "PLC-005",
    name: "Polideportivo Marichiweu",
    address: "Av. Guillermo Subiabre 1015",
    lat: -33.3688,
    lng: -70.6554,
    category: "municipal",
  },
  {
    id: "PLC-006",
    name: "Ciudad Empresarial (Parque de Negocios)",
    address: "Av. Del Parque / Rinconada El Salto",
    lat: -33.3811,
    lng: -70.6167,
    category: "comercial",
  },
  {
    id: "PLC-007",
    name: "Mall Plaza Norte",
    address: "Av. Américo Vespucio 1737",
    lat: -33.3567,
    lng: -70.6782,
    category: "comercial",
  },
  {
    id: "PLC-008",
    name: "Plaza de Armas de Huechuraba",
    address: "Casco Histórico",
    lat: -33.3611,
    lng: -70.6502,
    category: "plaza",
  },
  {
    id: "PLC-009",
    name: "Av. Pedro Fontova (Centro Comercial)",
    address: "Pedro Fontova con Vespucio Norte",
    lat: -33.3585,
    lng: -70.6811,
    category: "avenida",
  },
  {
    id: "PLC-010",
    name: "Av. Américo Vespucio con Recoleta",
    address: "Paso de nivel Recoleta",
    lat: -33.3601,
    lng: -70.6432,
    category: "avenida",
  },
  {
    id: "PLC-011",
    name: "Avenida El Guanaco",
    address: "Sector Residencial El Guanaco Norte",
    lat: -33.3635,
    lng: -70.6625,
    category: "avenida",
  },
  {
    id: "PLC-012",
    name: "Parque Los Libertadores",
    address: "Av. Los Libertadores",
    lat: -33.3551,
    lng: -70.6705,
    category: "parque",
  }
];

export default function MunicipalMap({
  trees,
  selectedTree,
  onSelectTree,
  onOpenFicha,
  onReportProblem,
}: MunicipalMapProps) {
  const { weather, airQuality } = useRealIotData();

  // Navigation between GIS digital twin, Google Maps, Street View, and Google Earth
  const [mapMode, setMapMode] = useState<MapMode>("cadastro");

  // Local GIS SVG Map Layer Controls
  const [showNdvi, setShowNdvi] = useState(false);
  const [showHeatmap, setShowHeatmap] = useState(false);
  const [showOnlyRisk, setShowOnlyRisk] = useState(false);
  const [showAllergens, setShowAllergens] = useState(false);
  const [mapType, setMapType] = useState<"satellite" | "roadmap">("roadmap");
  
  // Google Maps custom layers
  const [gmapsType, setGmapsType] = useState<"k" | "m" | "h" | "p">("k"); // k=satellite, m=roadmap, h=hybrid, p=terrain
  
  // Google Earth Spectral bands simulation
  const [earthBand, setEarthBand] = useState<"rgb" | "ndvi" | "co2">("ndvi");
  const [earthYear, setEarthYear] = useState<number>(2026);

  // Virtual Inspection checklist state (Street View Mode)
  const [evalCopa, setEvalCopa] = useState<string>("Sano");
  const [evalRaices, setEvalRaices] = useState<string>("Sin Daño");
  const [evalRiesgo, setEvalRiesgo] = useState<string>("Bajo");
  const [isSaved, setIsSaved] = useState<boolean>(false);

  // Search query and custom selected place
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPlace, setSelectedPlace] = useState<MunicipalPlace | null>(null);
  
  // Mock Map Zoom / Offset State (For SVG map)
  const [zoom, setZoom] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  // --- COOPERATIVE SATELLITE COUNTING PLATFORM MODULE STATES ---
  const [activeSector, setActiveSector] = useState<string>("Pedro Fontova");
  const [satelliteProvider, setSatelliteProvider] = useState<"sentinel" | "planet" | "maxar">("planet");
  const [scanStatus, setScanStatus] = useState<"idle" | "connecting" | "downloading" | "segmenting" | "completed">("idle");
  const [scanProgress, setScanProgress] = useState<number>(0);
  const [scanProgressLog, setScanProgressLog] = useState<string[]>([]);
  const [scannedTreeCount, setScannedTreeCount] = useState<number | null>(null);

  // Manual box selection states
  const [manualScanPoints, setManualScanPoints] = useState<Array<{ x: number; y: number }>>([]);
  const [isDrawingScan, setIsDrawingScan] = useState<boolean>(false);
  const [manualScanResults, setManualScanResults] = useState<{ count: number; area: number } | null>(null);

  // Huechuraba's real sectors metadata for satellite canopy calculations
  const SECTORS_HUECHURABA = useMemo(() => [
    {
      name: "Pedro Fontova",
      registeredTrees: 580,
      satelliteEstTrees: 745,
      canopyPercent: 32.4,
      healthIndex: 0.72,
      polygonPoints: "120,80 280,90 320,240 150,250",
      description: "Sector residencial de alta densidad, con copas frondosas en patios traseros y plazas de condominios."
    },
    {
      name: "La Pincoya",
      registeredTrees: 390,
      satelliteEstTrees: 412,
      canopyPercent: 18.2,
      healthIndex: 0.58,
      polygonPoints: "280,90 480,100 440,220 320,240",
      description: "Zona histórica de laderas, cuenta con especies nativas rústicas resistentes a la sequía."
    },
    {
      name: "Casco Cívico Centro",
      registeredTrees: 450,
      satelliteEstTrees: 498,
      canopyPercent: 24.5,
      healthIndex: 0.65,
      polygonPoints: "150,250 320,240 340,350 180,370",
      description: "Zona histórica, incluye Plaza de Armas, Edificio Consistorial y ejes viales tradicionales de gran porte."
    },
    {
      name: "Ciudad Empresarial",
      registeredTrees: 610,
      satelliteEstTrees: 815,
      canopyPercent: 38.8,
      healthIndex: 0.81,
      polygonPoints: "480,100 680,120 640,270 440,220",
      description: "Parque de negocios tecnológico con riego optimizado por goteo y alta densidad foliar de diseño."
    },
    {
      name: "El Guanaco / Libertadores",
      registeredTrees: 320,
      satelliteEstTrees: 360,
      canopyPercent: 15.6,
      healthIndex: 0.51,
      polygonPoints: "320,240 440,220 410,380 340,350",
      description: "Eje de expansión residencial con veredas amplias y árboles jóvenes introducidos recientemente."
    },
    {
      name: "Sector Industrial Vespucio",
      registeredTrees: 240,
      satelliteEstTrees: 285,
      canopyPercent: 11.2,
      healthIndex: 0.44,
      polygonPoints: "180,370 340,350 320,460 160,460",
      description: "Parque logístico con extensas cubiertas metálicas e islas de calor. Prioridad para forestación urbana."
    },
    {
      name: "Camino La Pirámide / Bosque Santiago",
      registeredTrees: 920,
      satelliteEstTrees: 2150,
      canopyPercent: 78.4,
      healthIndex: 0.86,
      polygonPoints: "440,220 640,270 710,450 410,380",
      description: "Reserva natural protegida del Parque Metropolitano (Cerro San Cristóbal), bosque nativo denso de quillayes."
    }
  ], []);

  const runSatelliteScan = () => {
    setScanStatus("connecting");
    setScanProgress(5);
    setScanProgressLog(["[SISTEMA] Iniciando handshake con portal API Copernicus Sentinel & Planet API..."]);
    setScannedTreeCount(null);
    
    setTimeout(() => {
      setScanStatus("downloading");
      setScanProgress(30);
      setScanProgressLog(prev => [
        ...prev,
        `[DESCARGA] Adquiriendo escena ortorrectificada multitemporal con nubosidad < 1%.`,
        `[DESCARGA] Proveedor: ${
          satelliteProvider === "sentinel" ? "Copernicus Sentinel-2 (ESA - Resolución 10m)" : 
          satelliteProvider === "planet" ? "PlanetScope SuperDove (Planet Labs - Resolución 3m)" : 
          "Maxar WorldView-4 (Satélite Privado - Resolución 0.3m)"
        }`,
        `[DESCARGA] Ortofoto del sector "${activeSector}" descargada exitosamente en formato GeoTIFF.`
      ]);
    }, 1200);

    setTimeout(() => {
      setScanStatus("segmenting");
      setScanProgress(65);
      setScanProgressLog(prev => [
        ...prev,
        `[PROCESAMIENTO] Generando capa ráster espectral con índice NDVI normalizado.`,
        `[PROCESAMIENTO] Ejecutando segmentación semántica YOLOv8-Arbor para copas individuales...`,
        `[PROCESAMIENTO] Removiendo interferencias espectrales de jardines particulares y canchas sintéticas.`
      ]);
    }, 2500);

    setTimeout(() => {
      setScanStatus("completed");
      setScanProgress(100);
      const sector = SECTORS_HUECHURABA.find(s => s.name === activeSector);
      const countResult = sector ? sector.satelliteEstTrees : 450;
      setScannedTreeCount(countResult);
      setScanProgressLog(prev => [
        ...prev,
        `[ÉXITO] Análisis finalizado.`,
        `[ÉXITO] Árboles individuales detectados mediante firma espectral: ${countResult} copas de follaje activo.`,
        `[REGISTRO] Árboles físicos censados: ${sector?.registeredTrees} | Copas invisibles desde calle (patios traseros): +${countResult - (sector?.registeredTrees || 0)}`
      ]);
    }, 4000);
  };

  const handleDrawManualScan = (e: React.MouseEvent<SVGSVGElement>) => {
    if (mapMode !== "satellite_count" || !isDrawingScan) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    if (manualScanPoints.length >= 4) {
      setManualScanPoints([{ x, y }]);
    } else {
      setManualScanPoints([...manualScanPoints, { x, y }]);
    }
  };

  const triggerManualScan = () => {
    if (manualScanPoints.length < 3) {
      alert("Por favor, dibuja un polígono de al menos 3 puntos en el mapa para escanear.");
      return;
    }
    
    // Calculate a simulated canopy count inside the custom polygon area
    // Just a fun mathematical simulation based on polygon width/height
    let minX = 800, maxX = 0, minY = 500, maxY = 0;
    manualScanPoints.forEach(p => {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    });

    const width = maxX - minX;
    const height = maxY - minY;
    const areaPixels = Math.round(width * height);
    const simulatedAreaM2 = Math.round(areaPixels * 12.5); // 1 pixel is ~12.5m2 in scaling
    const simulatedCount = Math.max(2, Math.round(areaPixels / 250)); // 1 tree per 250px

    setScanStatus("connecting");
    setScanProgress(20);
    setScanProgressLog(["[RADAR] Calibrando cuadrícula del polígono de escaneo manual...", `[RADAR] Área delimitada: ${simulatedAreaM2} m²`]);

    setTimeout(() => {
      setScanStatus("segmenting");
      setScanProgress(60);
      setScanProgressLog(prev => [...prev, "[RADAR] Detectando firmas de clorofila activa en las coordenadas del polígono..."]);
    }, 1200);

    setTimeout(() => {
      setScanStatus("completed");
      setScanProgress(100);
      setManualScanResults({ count: simulatedCount, area: simulatedAreaM2 });
      setScanProgressLog(prev => [
        ...prev,
        `[ÉXITO] Escaneo manual completado.`,
        `[DETECCIÓN] Copas detectadas en la parcela: ${simulatedCount} árboles.`,
        `[COBERTURA] Índice de cobertura de copa calculado: ${Math.round((simulatedCount * 30 / simulatedAreaM2) * 100)}% de la parcela.`
      ]);
    }, 2400);
  };

  // Filtered Trees for catalog / SVG rendering
  const filteredTrees = useMemo(() => {
    return trees.filter((tree) => {
      // Filter by Search Query
      if (
        searchQuery &&
        !tree.id.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !tree.especie.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !tree.nombre_comun.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !tree.sector.toLowerCase().includes(searchQuery.toLowerCase())
      ) {
        return false;
      }
      // Filter by Risk
      if (showOnlyRisk && tree.estado !== "riesgo") {
        return false;
      }
      // Filter by Allergens
      if (showAllergens && !tree.alergenico) {
        return false;
      }
      return true;
    });
  }, [trees, searchQuery, showOnlyRisk, showAllergens]);

  // Translate GPS Coords into map SVG coordinates
  // Huechuraba bounds: Lat -33.355 to -33.375, Lng -70.665 to -70.640
  const getMapCoords = (lat: number, lng: number) => {
    const mapWidth = 800;
    const mapHeight = 500;
    
    // Normalize coordinates
    const xPct = (lng - (-70.665)) / (-70.640 - (-70.665));
    const yPct = (lat - (-33.355)) / (-33.375 - (-33.355));
    
    const x = xPct * mapWidth;
    const y = yPct * mapHeight;
    
    return { x, y };
  };

  // Drag handlers for the local SVG map area
  const handleMouseDown = (e: React.MouseEvent) => {
    if (mapMode !== "cadastro") return;
    setIsDragging(true);
    setDragStart({ x: e.clientX - offsetX, y: e.clientY - offsetY });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || mapMode !== "cadastro") return;
    setOffsetX(e.clientX - dragStart.x);
    setOffsetY(e.clientY - dragStart.y);
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const resetMap = () => {
    setZoom(1);
    setOffsetX(0);
    setOffsetY(0);
    setSearchQuery("");
    setUserLocation(null);
    setSelectedPlace(null);
  };

  // User geolocation and search feedback state
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number; accuracy?: number } | null>(null);
  const [isTrackingLocation, setIsTrackingLocation] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [searchFeedback, setSearchFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // Helper to center local SVG map based on coordinates
  const centerOnCoords = (lat: number, lng: number, targetZoom?: number) => {
    const { x, y } = getMapCoords(lat, lng);
    const newZoom = targetZoom ?? zoom;
    setZoom(newZoom);
    setOffsetX((400 - x) * newZoom);
    setOffsetY((250 - y) * newZoom);
  };

  // Auto-center SVG map when selected tree or selected place changes
  React.useEffect(() => {
    if (selectedTree) {
      centerOnCoords(selectedTree.lat, selectedTree.lng, 1.4);
    } else if (selectedPlace) {
      centerOnCoords(selectedPlace.lat, selectedPlace.lng, 1.3);
    }
  }, [selectedTree, selectedPlace]);

  // Real GPS Geolocation tracking
  const handleLocateUser = () => {
    if (!navigator.geolocation) {
      setLocationError("Tu navegador no soporta geolocalización.");
      return;
    }

    setIsTrackingLocation(true);
    setLocationError(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        };
        setUserLocation(coords);
        setIsTrackingLocation(false);
        onSelectTree(null);
        setSelectedPlace(null);
        
        // Center SVG map
        centerOnCoords(coords.lat, coords.lng, 1.3);
        
        setSearchFeedback({
          type: "success",
          message: `Ubicación detectada: ${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}`
        });
        setTimeout(() => setSearchFeedback(null), 4000);
      },
      (err) => {
        setIsTrackingLocation(false);
        let msg = "No se pudo obtener la ubicación.";
        if (err.code === 1) msg = "Permiso de ubicación denegado por el navegador.";
        else if (err.code === 2) msg = "Señal de GPS no disponible.";
        else if (err.code === 3) msg = "Tiempo de espera agotado al buscar GPS.";
        setLocationError(msg);
        setTimeout(() => setLocationError(null), 5000);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  // Robust Search Handler
  const handleSearchSubmit = (query: string) => {
    const q = query.trim().toLowerCase();
    if (!q) return;

    setSearchFeedback(null);

    // 1. Search in trees first
    const matchedTree = trees.find(t =>
      t.id.toLowerCase().includes(q) ||
      t.especie.toLowerCase().includes(q) ||
      t.nombre_comun.toLowerCase().includes(q) ||
      t.sector.toLowerCase().includes(q)
    );

    if (matchedTree) {
      onSelectTree(matchedTree);
      setSelectedPlace(null);
      setSearchQuery("");
      setSearchFeedback({
        type: "success",
        message: `Árbol encontrado: ${matchedTree.nombre_comun} (${matchedTree.id})`
      });
      setTimeout(() => setSearchFeedback(null), 3500);
      return;
    }

    // 2. Search in Mock Places
    const matchedPlace = MOCK_PLACES.find(p =>
      p.name.toLowerCase().includes(q) ||
      p.address.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q)
    );

    if (matchedPlace) {
      onSelectTree(null);
      setSelectedPlace(matchedPlace);
      if (mapMode === "cadastro") {
        setMapMode("gmaps");
      }
      setSearchQuery("");
      setSearchFeedback({
        type: "success",
        message: `Lugar de interés: ${matchedPlace.name}`
      });
      setTimeout(() => setSearchFeedback(null), 3500);
      return;
    }

    // 3. Geocoding search via OpenStreetMap Nominatim API (Free, Real, Public Address search)
    setSearchFeedback({
      type: "success",
      message: `Buscando "${query}" en Huechuraba...`
    });

    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query + ", Huechuraba, Santiago, Chile")}&limit=1`;
    
    fetch(url)
      .then(res => res.json())
      .then(data => {
        if (data && data.length > 0) {
          const lat = parseFloat(data[0].lat);
          const lng = parseFloat(data[0].lon);
          const displayName = data[0].display_name;
          const parts = displayName.split(",");
          const name = parts[0] || query;
          const address = parts.slice(1, 4).join(",").trim() || displayName;

          const customPlace: MunicipalPlace = {
            id: `LOC-${Math.floor(100 + Math.random() * 900)}`,
            name: name,
            address: address,
            lat: lat,
            lng: lng,
            category: "avenida"
          };

          onSelectTree(null);
          setSelectedPlace(customPlace);
          
          if (mapMode === "cadastro") {
            setMapMode("gmaps");
          }
          
          setSearchQuery("");
          setSearchFeedback({
            type: "success",
            message: `Ubicación encontrada: ${name}`
          });
          setTimeout(() => setSearchFeedback(null), 4000);
        } else {
          setSearchFeedback({
            type: "error",
            message: `No se encontró "${query}" en Huechuraba.`
          });
          setTimeout(() => setSearchFeedback(null), 5000);
        }
      })
      .catch((err) => {
        console.error("OSM Geocoding Error:", err);
        setSearchFeedback({
          type: "error",
          message: "Error de red al buscar la dirección."
        });
        setTimeout(() => setSearchFeedback(null), 5000);
      });
  };

  // Synchronize: Clear selected custom place if a real tree is selected
  React.useEffect(() => {
    if (selectedTree) {
      setSelectedPlace(null);
    }
  }, [selectedTree]);

  // Filtered Places for lookup
  const filteredPlaces = useMemo(() => {
    if (!searchQuery) return [];
    return MOCK_PLACES.filter((place) => {
      return (
        place.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        place.address.toLowerCase().includes(searchQuery.toLowerCase()) ||
        place.category.toLowerCase().includes(searchQuery.toLowerCase())
      );
    });
  }, [searchQuery]);

  // Dynamically set up the coordinates for embedded viewports
  const targetLat = selectedTree 
    ? selectedTree.lat 
    : (selectedPlace 
        ? selectedPlace.lat 
        : (userLocation ? userLocation.lat : -33.3621));
  const targetLng = selectedTree 
    ? selectedTree.lng 
    : (selectedPlace 
        ? selectedPlace.lng 
        : (userLocation ? userLocation.lng : -70.6489));
  const zoomLevel = selectedTree 
    ? 19 
    : (selectedPlace ? 18 : (userLocation ? 18 : 15));

  const saveVirtualInspection = () => {
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 3000);
    // Simulate updating tree details
    if (selectedTree) {
      selectedTree.ultima_inspeccion = new Date().toISOString().split("T")[0];
    }
  };

  return (
    <div className="flex flex-col h-full bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      
      {/* 1. SECTOR SEARCH AND PORTAL TABS */}
      <div className="p-4 bg-gray-50 border-b border-gray-150 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        
        {/* Search input (Always visible for fast filter) */}
        <div className="relative flex-1 min-w-[240px]">
          <div className="flex flex-col gap-1.5">
            <div className="relative flex-1 flex gap-2">
              <div className="relative flex-1">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-gray-400">
                  <Search className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  className="w-full pl-9 pr-4 py-2 bg-white border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-[#1D6A47] focus:border-transparent transition-all"
                  placeholder="Buscar por ID, Especie, Sector, Calle o Lugar..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      handleSearchSubmit(searchQuery);
                    }
                  }}
                />
              </div>
              <button
                onClick={() => handleSearchSubmit(searchQuery)}
                className="px-3.5 py-2 bg-[#1D6A47] hover:bg-[#155235] text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                title="Buscar ubicación o árbol"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Buscar</span>
              </button>
            </div>

            {/* Location Errors or Search Feedback Notifications */}
            {locationError && (
              <div className="text-[10px] text-red-600 bg-red-50 border border-red-100 rounded-md px-2.5 py-1 flex items-center gap-1.5 animate-pulse">
                <AlertTriangle className="w-3 h-3 text-red-500" />
                <span>{locationError}</span>
              </div>
            )}
            {searchFeedback && (
              <div className={`text-[10px] rounded-md px-2.5 py-1 flex items-center gap-1.5 border ${
                searchFeedback.type === "success" 
                  ? "text-emerald-700 bg-emerald-50 border-emerald-100" 
                  : "text-red-600 bg-red-50 border-red-100"
              }`}>
                {searchFeedback.type === "success" ? (
                  <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                ) : (
                  <AlertTriangle className="w-3 h-3 text-red-500" />
                )}
                <span>{searchFeedback.message}</span>
              </div>
            )}
          </div>

          {searchQuery && (filteredTrees.length > 0 || filteredPlaces.length > 0) && (
            <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-50 max-h-80 overflow-y-auto divide-y divide-gray-100">
              {/* Category 1: Trees */}
              {filteredTrees.length > 0 && (
                <div className="py-1">
                  <div className="px-3 py-1 text-[9px] font-bold text-gray-400 uppercase tracking-wider bg-gray-50 flex items-center justify-between">
                    <span>🌳 Árboles en Catastro ({filteredTrees.length})</span>
                  </div>
                  {filteredTrees.slice(0, 5).map((tree) => (
                    <button
                      key={tree.id}
                      onClick={() => {
                        onSelectTree(tree);
                        setSelectedPlace(null);
                        setSearchQuery(""); // Clear search on select
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-emerald-50/40 flex items-center justify-between border-b last:border-0 transition-colors cursor-pointer"
                    >
                      <div>
                        <div className="text-xs font-bold text-gray-800 flex items-center gap-1.5">
                          <span className="text-[10px] font-mono px-1 py-0.2 bg-gray-100 text-gray-600 rounded">
                            {tree.id}
                          </span>
                          {tree.nombre_comun}
                        </div>
                        <div className="text-[10px] text-gray-400 italic">
                          {tree.especie} • {tree.sector}
                        </div>
                      </div>
                      <span className={`text-[8px] font-extrabold uppercase px-1.5 py-0.5 rounded-full ${
                        tree.estado === "saludable" ? "bg-green-100 text-green-800" :
                        tree.estado === "atencion" ? "bg-amber-100 text-amber-800" :
                        "bg-red-100 text-red-800"
                      }`}>
                        {tree.estado}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {/* Category 2: Places and Locations */}
              {filteredPlaces.length > 0 && (
                <div className="py-1">
                  <div className="px-3 py-1 text-[9px] font-bold text-gray-400 uppercase tracking-wider bg-gray-50 flex items-center justify-between">
                    <span>📍 Lugares e Ubicaciones ({filteredPlaces.length})</span>
                  </div>
                  {filteredPlaces.slice(0, 5).map((place) => {
                    let catLabel = "📍 Lugar";
                    let catColor = "bg-slate-100 text-slate-700";
                    if (place.category === "municipal") {
                      catLabel = "🏢 Municipal";
                      catColor = "bg-blue-100 text-blue-800";
                    } else if (place.category === "parque") {
                      catLabel = "🌳 Parque";
                      catColor = "bg-emerald-100 text-emerald-800";
                    } else if (place.category === "plaza") {
                      catLabel = "⛲ Plaza";
                      catColor = "bg-indigo-100 text-indigo-800";
                    } else if (place.category === "avenida") {
                      catLabel = "🛣️ Avenida";
                      catColor = "bg-amber-100 text-amber-800";
                    }

                    return (
                      <button
                        key={place.id}
                        onClick={() => {
                          onSelectTree(null as any); // Reset tree selection
                          setSelectedPlace(place);
                          // Automatically switch to gmaps mode or streetview if in a non-compatible mode
                          if (mapMode === "cadastro") {
                            setMapMode("gmaps");
                          }
                          setSearchQuery(""); // Clear search on select
                        }}
                        className="w-full text-left px-3 py-2 hover:bg-violet-50/40 flex items-center justify-between border-b last:border-0 transition-colors cursor-pointer"
                      >
                        <div>
                          <div className="text-xs font-bold text-gray-800 flex items-center gap-1.5">
                            <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded ${catColor}`}>
                              {catLabel}
                            </span>
                            {place.name}
                          </div>
                          <div className="text-[10px] text-gray-400">
                            {place.address}
                          </div>
                        </div>
                        <span className="text-[9px] font-mono text-gray-400 font-medium">
                          {place.lat.toFixed(4)}, {place.lng.toFixed(4)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
        
        {/* OPERATIVE VIEW CONTROLLER (Segmented tabs) */}
        <div className="flex flex-wrap items-center gap-1.5 bg-gray-200/60 p-1 rounded-xl border border-gray-200">
          <button
            onClick={() => setMapMode("cadastro")}
            className={`flex items-center gap-1 px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
              mapMode === "cadastro"
                ? "bg-white text-[#1D6A47] shadow-xs border border-gray-100"
                : "text-gray-500 hover:text-gray-800"
            }`}
          >
            <Map className="w-3.5 h-3.5" />
            📍 Catastro SVG
          </button>
          
          <button
            onClick={() => setMapMode("gmaps")}
            className={`flex items-center gap-1 px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
              mapMode === "gmaps"
                ? "bg-white text-[#1D6A47] shadow-xs border border-gray-100"
                : "text-gray-500 hover:text-gray-800"
            }`}
          >
            <Globe className="w-3.5 h-3.5 text-emerald-600" />
            🗺️ Google Maps Satélite
          </button>
          
          <button
            onClick={() => setMapMode("streetview")}
            className={`flex items-center gap-1 px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
              mapMode === "streetview"
                ? "bg-white text-[#1D6A47] shadow-xs border border-gray-100"
                : "text-gray-500 hover:text-gray-800"
            }`}
          >
            <Compass className="w-3.5 h-3.5 text-amber-600 animate-spin-slow" />
            👁️ Tele-Inspección (Street View)
          </button>
          
          <button
            onClick={() => setMapMode("earth")}
            className={`flex items-center gap-1 px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
              mapMode === "earth"
                ? "bg-white text-[#1D6A47] shadow-xs border border-gray-100"
                : "text-gray-500 hover:text-gray-800"
            }`}
          >
            <Layers className="w-3.5 h-3.5 text-blue-600" />
            🌐 Google Earth Engine
          </button>

          <button
            onClick={() => {
              setMapMode("satellite_count");
              onSelectTree(null);
            }}
            className={`flex items-center gap-1 px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
              mapMode === "satellite_count"
                ? "bg-white text-[#1D6A47] shadow-xs border border-gray-100"
                : "text-gray-500 hover:text-gray-800"
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5 text-emerald-600" />
            📊 Conteo Satelital por Sector
          </button>
        </div>

        {/* Global actions */}
        <div className="flex items-center gap-2">
          {mapMode === "cadastro" && (
            <button
              onClick={handleLocateUser}
              className="px-3 py-1.5 bg-white border border-gray-200 hover:border-[#1D6A47] hover:text-[#1D6A47] text-xs font-medium rounded-lg shadow-2xs transition-all flex items-center gap-1"
            >
              <MapPin className="w-3.5 h-3.5 text-[#1D6A47]" />
              Mi Ubicación
            </button>
          )}
          <span className="text-[10px] bg-green-50 border border-green-200 px-2 py-1 text-green-700 font-bold uppercase rounded-lg hidden xl:inline-block">
            Vuelos 2026 Activos
          </span>
        </div>
      </div>

      {/* 2. CORE VIEWPORT */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden relative min-h-[500px]">
        
        {/* LEFT VIEWPORT AREA */}
        <div className="flex-1 relative bg-slate-900 overflow-hidden select-none">
          
          {/* VIEWPORT 1: GIS LOCAL SVG CANVAS */}
          {mapMode === "cadastro" && (
            <div 
              className="absolute inset-0 cursor-grab active:cursor-grabbing"
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
            >
              <div
                className="absolute inset-0 transition-transform duration-75 ease-out"
                style={{
                  transform: `translate(${offsetX}px, ${offsetY}px) scale(${zoom})`,
                  transformOrigin: "center center",
                }}
              >
                {/* SVG MAP DRAWING */}
                <svg
                  width="800"
                  height="500"
                  className="w-full h-full min-w-[800px] min-h-[500px]"
                  style={{
                    backgroundColor: mapType === "roadmap" ? "#F1F5F9" : "#0F172A",
                  }}
                >
                  {/* Background elements if satellite */}
                  {mapType === "satellite" && (
                    <>
                      <rect width="800" height="500" fill="#1E293B" opacity="0.8" />
                      <path d="M 0,0 L 250,0 Q 300,120 120,250 T 0,320 Z" fill="#064E3B" opacity="0.3" />
                      <path d="M 500,500 L 800,500 L 800,200 Q 650,280 500,400 Z" fill="#064E3B" opacity="0.25" />
                    </>
                  )}

                  {/* Background elements if roadmap */}
                  {mapType === "roadmap" && (
                    <>
                      <path d="M 0,0 L 250,0 Q 300,120 120,250 T 0,320 Z" fill="#D1FAE5" opacity="0.6" />
                      <path d="M 500,500 L 800,500 L 800,200 Q 650,280 500,400 Z" fill="#D1FAE5" opacity="0.5" />
                    </>
                  )}

                  {/* Municipal Sectors Outline */}
                  <g stroke={mapType === "roadmap" ? "#CBD5E1" : "#334155"} strokeWidth="1.5" fill="none" strokeDasharray="4 4">
                    <rect x="20" y="20" width="300" height="200" rx="10" />
                    <rect x="340" y="20" width="440" height="180" rx="10" />
                    <rect x="340" y="220" width="220" height="260" rx="10" />
                    <rect x="20" y="240" width="300" height="240" rx="10" />
                    <rect x="580" y="220" width="200" height="260" rx="10" />
                  </g>

                  {/* Sector Label Texts */}
                  <g fill={mapType === "roadmap" ? "#64748B" : "#94A3B8"} fontSize="11" fontWeight="600" opacity="0.8">
                    <text x="35" y="40">Sector: El Salto</text>
                    <text x="355" y="40">Sector: Los Dominicos</text>
                    <text x="355" y="240">Sector: Huechuraba Centro</text>
                    <text x="35" y="260">Sector: Valle Verde</text>
                    <text x="595" y="240">Sector: La Palmilla</text>
                  </g>

                  {/* Simulated Streets (Grids) */}
                  <g stroke={mapType === "roadmap" ? "#FFFFFF" : "#475569"} strokeWidth="6" strokeLinecap="round" opacity="0.8">
                    <line x1="120" y1="20" x2="120" y2="480" />
                    <line x1="680" y1="20" x2="680" y2="480" />
                    <line x1="20" y1="210" x2="780" y2="210" stroke={mapType === "roadmap" ? "#E2E8F0" : "#334155"} strokeWidth="10" />
                    <line x1="20" y1="100" x2="300" y2="100" strokeWidth="4" />
                    <line x1="340" y1="100" x2="780" y2="100" strokeWidth="4" />
                    <line x1="20" y1="360" x2="780" y2="360" strokeWidth="4" />
                    <line x1="420" y1="210" x2="420" y2="480" strokeWidth="4" />
                  </g>

                  <g stroke="#94A3B8" strokeWidth="1" opacity="0.5">
                    <text x="75" y="150" fill={mapType === "roadmap" ? "#94A3B8" : "#64748B"} fontSize="8" transform="rotate(-90 75 150)">Av. Pedro Fontova</text>
                    <text x="710" y="150" fill={mapType === "roadmap" ? "#94A3B8" : "#64748B"} fontSize="8" transform="rotate(-90 710 150)">Av. El Salto</text>
                    <text x="250" y="203" fill={mapType === "roadmap" ? "#94A3B8" : "#64748B"} fontSize="8">Autopista Vespucio Norte</text>
                  </g>

                  {/* Earth Engine NDVI Overlay layer */}
                  {showNdvi && (
                    <g opacity="0.65">
                      <circle cx="160" cy="80" r="90" fill="url(#ndviGreenGlow)" />
                      <circle cx="680" cy="110" r="110" fill="url(#ndviGreenGlow)" />
                      <circle cx="200" cy="380" r="100" fill="url(#ndviGreenGlow)" />
                      <circle cx="480" cy="300" r="70" fill="url(#ndviGreenGlow)" />
                      <circle cx="720" cy="400" r="85" fill="url(#ndviGreenGlow)" />
                      <circle cx="410" cy="210" r="50" fill="url(#ndviRedGlow)" />
                      <circle cx="120" cy="210" r="40" fill="url(#ndviRedGlow)" />
                    </g>
                  )}

                  {/* Thermal / Humidity Heatmap layer */}
                  {showHeatmap && (
                    <g opacity="0.55">
                      <circle cx="359" cy="98" r="80" fill="url(#heatRed)" />
                      <circle cx="111" cy="243" r="110" fill="url(#heatOrange)" />
                      <circle cx="705" cy="456" r="70" fill="url(#heatRed)" />
                    </g>
                  )}

                  {/* GRADIENT DEFINITIONS */}
                  <defs>
                    <radialGradient id="ndviGreenGlow">
                      <stop offset="0%" stopColor="#047857" stopOpacity="0.8" />
                      <stop offset="50%" stopColor="#10B981" stopOpacity="0.4" />
                      <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
                    </radialGradient>
                    <radialGradient id="ndviRedGlow">
                      <stop offset="0%" stopColor="#DC2626" stopOpacity="0.6" />
                      <stop offset="60%" stopColor="#F59E0B" stopOpacity="0.2" />
                      <stop offset="100%" stopColor="#EF4444" stopOpacity="0" />
                    </radialGradient>
                    <radialGradient id="heatRed">
                      <stop offset="0%" stopColor="#EF4444" stopOpacity="0.7" />
                      <stop offset="50%" stopColor="#F97316" stopOpacity="0.3" />
                      <stop offset="100%" stopColor="#FBBF24" stopOpacity="0" />
                    </radialGradient>
                    <radialGradient id="heatOrange">
                      <stop offset="0%" stopColor="#F97316" stopOpacity="0.6" />
                      <stop offset="60%" stopColor="#EAB308" stopOpacity="0.2" />
                      <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                    </radialGradient>
                  </defs>

                  {/* ACTIVE TREES MARKERS */}
                  {filteredTrees.map((tree) => {
                    const { x, y } = getMapCoords(tree.lat, tree.lng);
                    const isSelected = selectedTree?.id === tree.id;
                    
                    let markerColor = "#22C55E";
                    let glowClass = "map-glow-green";
                    if (tree.estado === "atencion") {
                      markerColor = "#EAB308";
                      glowClass = "map-glow-yellow";
                    } else if (tree.estado === "riesgo") {
                      markerColor = "#EF4444";
                      glowClass = "map-glow-red";
                    } else if (tree.estado === "sin_datos") {
                      markerColor = "#6B7280";
                      glowClass = "";
                    }

                    if (showAllergens && tree.alergenico) {
                      markerColor = "#F97316";
                      glowClass = "map-glow-orange";
                    }

                    return (
                      <g
                        key={tree.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectTree(tree);
                        }}
                        className="cursor-pointer group"
                      >
                        {tree.estado === "riesgo" && (
                          <circle
                            cx={x}
                            cy={y}
                            r="16"
                            fill="#EF4444"
                            className="animate-ripple"
                            opacity="0.3"
                          />
                        )}

                        <circle
                          cx={x}
                          cy={y}
                          r={isSelected ? "11" : "8"}
                          fill={isSelected ? "#1D6A47" : "#FFFFFF"}
                          stroke={markerColor}
                          strokeWidth={isSelected ? "3" : "2"}
                          className={`transition-all duration-200 shadow-sm ${glowClass}`}
                        />

                        <g transform={`translate(${x - 5}, ${y - 6}) scale(0.45)`} pointerEvents="none">
                          <path
                            d="M10 2C6.13 2 3 5.13 3 9c0 3.31 2.3 6.09 5.38 6.84L8 19c0 .55.45 1 1 1h2c.55 0 1-.45 1-1l-.38-3.16C14.7 15.09 17 12.31 17 9c0-3.87-3.13-7-7-7zm0 12c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5z"
                            fill={isSelected ? "#FFFFFF" : markerColor}
                          />
                        </g>

                        <g className="opacity-0 group-hover:opacity-100 transition-opacity duration-150" pointerEvents="none">
                          <rect
                            x={x + 12}
                            y={y - 18}
                            width="140"
                            height="36"
                            rx="6"
                            fill="#1E293B"
                            opacity="0.9"
                          />
                          <text x={x + 18} y={y - 6} fill="#FFFFFF" fontSize="9" fontWeight="600">
                            {tree.id} - {tree.nombre_comun}
                          </text>
                          <text x={x + 18} y={y + 5} fill="#94A3B8" fontSize="8">
                            Alt: {tree.altura_m}m | DAP: {tree.dap_cm}cm
                          </text>
                        </g>
                      </g>
                    );
                  })}

                  {/* SELECTED PLACE VISUAL PIN ON SVG MAP */}
                  {selectedPlace && !selectedTree && (() => {
                    const { x, y } = getMapCoords(selectedPlace.lat, selectedPlace.lng);
                    return (
                      <g className="cursor-pointer">
                        {/* Ripple animation effect */}
                        <circle
                          cx={x}
                          cy={y}
                          r="18"
                          fill="#8B5CF6"
                          className="animate-pulse"
                          opacity="0.4"
                        />
                        <circle
                          cx={x}
                          cy={y}
                          r="8"
                          fill="#8B5CF6"
                          stroke="#FFFFFF"
                          strokeWidth="2.5"
                          className="shadow-md"
                        />
                        {/* A distinct visual pin stem */}
                        <path
                          d={`M${x - 4} ${y - 8} L${x} ${y - 18} L${x + 4} ${y - 8} Z`}
                          fill="#8B5CF6"
                        />
                        <circle
                          cx={x}
                          cy={y - 18}
                          r="6"
                          fill="#7C3AED"
                        />
                        {/* Tooltip Label */}
                        <g pointerEvents="none" className="opacity-95">
                          <rect
                            x={x + 12}
                            y={y - 22}
                            width="160"
                            height="38"
                            rx="6"
                            fill="#6D28D9"
                          />
                          <text x={x + 18} y={y - 10} fill="#FFFFFF" fontSize="9" fontWeight="700">
                            📍 {selectedPlace.name.length > 25 ? selectedPlace.name.slice(0, 23) + "..." : selectedPlace.name}
                          </text>
                          <text x={x + 18} y={y + 2} fill="#DDD6FE" fontSize="8" fontWeight="500">
                            {selectedPlace.address}
                          </text>
                        </g>
                      </g>
                    );
                  })()}

                  {/* USER LOCATION VISUAL PIN ON SVG MAP */}
                  {userLocation && (() => {
                    const { x, y } = getMapCoords(userLocation.lat, userLocation.lng);
                    if (x >= 0 && x <= 800 && y >= 0 && y <= 500) {
                      return (
                        <g className="cursor-pointer">
                          <circle
                            cx={x}
                            cy={y}
                            r="20"
                            fill="#3B82F6"
                            className="animate-pulse"
                            opacity="0.3"
                          />
                          <circle
                            cx={x}
                            cy={y}
                            r="7"
                            fill="#3B82F6"
                            stroke="#FFFFFF"
                            strokeWidth="2"
                            className="shadow-md"
                          />
                        </g>
                      );
                    }
                    return null;
                  })()}
                </svg>
              </div>
            </div>
          )}

          {/* VIEWPORT 2: ACTUAL INTERACTIVE GOOGLE MAP */}
          {mapMode === "gmaps" && (
            <div className="absolute inset-0 flex flex-col bg-slate-950">
              {/* Google Map Web Iframe - 100% functional, real satellite view with lat,lng search */}
              <iframe
                title="Google Maps Satellite View"
                src={`https://maps.google.com/maps?q=${targetLat},${targetLng}&t=${gmapsType}&z=${zoomLevel}&output=embed`}
                className="w-full h-full border-none"
                allowFullScreen
                loading="lazy"
                referrerPolicy="no-referrer"
              />
              
              {/* Floating Maps Overlay Selector */}
              <div className="absolute bottom-4 left-4 z-10 flex gap-1.5 p-1.5 bg-white/95 backdrop-blur-md rounded-lg shadow-lg border border-gray-100">
                <button
                  onClick={() => setGmapsType("k")}
                  className={`px-2.5 py-1 text-[10px] font-bold rounded-md transition-all ${
                    gmapsType === "k" ? "bg-[#1D6A47] text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  🛰️ Satelital
                </button>
                <button
                  onClick={() => setGmapsType("h")}
                  className={`px-2.5 py-1 text-[10px] font-bold rounded-md transition-all ${
                    gmapsType === "h" ? "bg-[#1D6A47] text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  🗺️ Híbrido
                </button>
                <button
                  onClick={() => setGmapsType("m")}
                  className={`px-2.5 py-1 text-[10px] font-bold rounded-md transition-all ${
                    gmapsType === "m" ? "bg-[#1D6A47] text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  🏙️ Vectorial
                </button>
                <button
                  onClick={() => setGmapsType("p")}
                  className={`px-2.5 py-1 text-[10px] font-bold rounded-md transition-all ${
                    gmapsType === "p" ? "bg-[#1D6A47] text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  ⛰️ Relieve
                </button>
              </div>

              {/* Coordinate overlay badge */}
              <div className="absolute top-4 left-4 bg-slate-900/90 text-white backdrop-blur-md p-2.5 rounded-lg border border-slate-700 text-xs flex items-center gap-2 shadow-lg">
                <div className="h-2 w-2 rounded-full bg-red-500 animate-ping" />
                <span className="font-mono text-[11px] text-gray-300">
                  WGS84: {targetLat.toFixed(5)}, {targetLng.toFixed(5)}
                </span>
                {selectedTree && (
                  <span className="px-2 py-0.5 bg-[#1D6A47] rounded font-bold uppercase text-[9px]">
                    {selectedTree.id}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* VIEWPORT 3: TELE-INSPECCION STREET VIEW */}
          {mapMode === "streetview" && (
            <div className="absolute inset-0 flex flex-col bg-slate-950">
              <iframe
                title="Google Maps Street View Inspección"
                src={`https://maps.google.com/maps?q=${targetLat},${targetLng}&layer=c&cbll=${targetLat},${targetLng}&cbp=11,0,0,0,0&output=embed`}
                className="w-full h-full border-none"
                allowFullScreen
                loading="lazy"
                referrerPolicy="no-referrer"
              />
              
              {/* Overlay warning if no tree is selected */}
              {!selectedTree && (
                <div className="absolute inset-0 pointer-events-none bg-black/40 flex items-center justify-center p-4">
                  <div className="bg-slate-900/95 text-white backdrop-blur-md p-4 rounded-xl border border-slate-700 text-center max-w-sm pointer-events-auto shadow-2xl">
                    <Compass className="w-8 h-8 text-amber-500 mx-auto mb-2 animate-bounce" />
                    <h5 className="font-bold text-sm">Vista General de Huechuraba</h5>
                    <p className="text-[11px] text-gray-400 mt-1">
                      Selecciona un árbol específico de la lista lateral o del catastro para cargar su Street View correspondiente y realizar una inspección fitosanitaria virtual en 360 grados.
                    </p>
                  </div>
                </div>
              )}

              {/* Quick camera guide info */}
              <div className="absolute bottom-4 left-4 bg-slate-900/90 text-white backdrop-blur-md px-3 py-2 rounded-lg border border-slate-700 text-[10px] flex items-center gap-2 shadow-lg max-w-xs">
                <span className="text-amber-400 font-bold">💡 Operativo:</span>
                <span>Arrastra el cursor en pantalla para rotar 360° y evaluar el follaje e inclinación real.</span>
              </div>
            </div>
          )}

          {/* VIEWPORT 4: GOOGLE EARTH ENGINE DATA MONITORING */}
          {mapMode === "earth" && (
            <div className="absolute inset-0 flex flex-col bg-slate-950">
              {/* Google Earth / Maps Terrain Hybrid Embed */}
              <iframe
                title="Google Earth Engine Satellite Monitor"
                src={`https://maps.google.com/maps?q=${targetLat},${targetLng}&t=h&z=15&output=embed`}
                className="w-full h-full border-none opacity-80"
                allowFullScreen
                loading="lazy"
                referrerPolicy="no-referrer"
              />

              {/* Spectral layer simulator HUD overlay */}
              <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-4">
                
                {/* Header HUD: Active Spectral Index */}
                <div className="flex justify-between items-start pointer-events-auto">
                  <div className="bg-slate-900/95 backdrop-blur-md border border-slate-800 p-3 rounded-xl text-white shadow-xl max-w-xs">
                    <div className="flex items-center gap-2">
                      <Layers className="w-4 h-4 text-blue-400 animate-pulse" />
                      <h4 className="text-xs font-bold uppercase tracking-wider">Copiloto Google Earth</h4>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1">
                      Monitoreo espectral multitemporal satelital (Sentinel-2 & Landsat-9) para la comuna de Huechuraba.
                    </p>
                  </div>

                  <div className="bg-slate-900/95 backdrop-blur-md border border-slate-800 p-3 rounded-xl text-white shadow-xl text-right">
                    <span className="text-[9px] font-bold text-emerald-400 uppercase tracking-widest block">Índice Activo</span>
                    <span className="text-xs font-bold font-mono">
                      {earthBand === "ndvi" ? "NDVI (Biomasa de Clorofila)" : earthBand === "rgb" ? "RGB Color Real (Alta Res)" : "Secuestro Neto de CO2 / Año"}
                    </span>
                  </div>
                </div>

                {/* Footer HUD: Controls */}
                <div className="bg-slate-900/95 backdrop-blur-md border border-slate-800 p-4 rounded-xl text-white pointer-events-auto shadow-2xl flex flex-col md:flex-row items-center gap-4 justify-between">
                  {/* Select Spectral Band */}
                  <div className="flex flex-col gap-1 w-full md:w-auto">
                    <span className="text-[9px] font-semibold text-slate-400 uppercase">Procesamiento de Bandas (GEE)</span>
                    <div className="flex gap-1.5 mt-1">
                      <button
                        onClick={() => setEarthBand("ndvi")}
                        className={`px-2.5 py-1 text-[11px] font-bold rounded ${
                          earthBand === "ndvi" ? "bg-emerald-600 text-white" : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                        }`}
                      >
                        🌿 Infrarrojo NDVI
                      </button>
                      <button
                        onClick={() => setEarthBand("rgb")}
                        className={`px-2.5 py-1 text-[11px] font-bold rounded ${
                          earthBand === "rgb" ? "bg-blue-600 text-white" : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                        }`}
                      >
                        📷 Color Real (RGB)
                      </button>
                      <button
                        onClick={() => setEarthBand("co2")}
                        className={`px-2.5 py-1 text-[11px] font-bold rounded ${
                          earthBand === "co2" ? "bg-cyan-600 text-white" : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                        }`}
                      >
                        ☁️ Captura de CO2
                      </button>
                    </div>
                  </div>

                  {/* Satellite Timeline Slider */}
                  <div className="flex flex-col gap-1 w-full md:w-48">
                    <div className="flex justify-between text-[9px] font-semibold text-slate-400 uppercase">
                      <span>Línea del Tiempo</span>
                      <span className="text-emerald-400 font-bold">{earthYear}</span>
                    </div>
                    <input
                      type="range"
                      min={1990}
                      max={2026}
                      step={2}
                      value={earthYear}
                      onChange={(e) => setEarthYear(Number(e.target.value))}
                      className="w-full accent-emerald-500 h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer mt-1"
                    />
                    <div className="flex justify-between text-[8px] text-slate-500 font-mono mt-0.5">
                      <span>1990 (Histórico)</span>
                      <span>2026 (Actual)</span>
                    </div>
                  </div>

                  {/* DIRECT BUTTON TO GOOGLE EARTH 3D WEB */}
                  <a
                    href={`https://earth.google.com/web/@${targetLat},${targetLng},520a,35y,0h,45t,0r`}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full md:w-auto px-3.5 py-2 bg-[#1D6A47] hover:bg-[#155235] text-white text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 shadow-md transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Abrir en Google Earth 3D 🚀
                  </a>

                </div>

              </div>
            </div>
          )}

          {/* VIEWPORT 5: INTERACTIVE SATELLITE CANOPY COUNTING & SECTOR ANALYSIS */}
          {mapMode === "satellite_count" && (
            <div className="absolute inset-0 flex flex-col bg-slate-950 font-sans text-white overflow-hidden">
              {/* Radar and Scanning HUD background */}
              <div className="flex-1 relative bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-black p-4 flex flex-col justify-between overflow-hidden select-none">
                
                {/* Floating Map Controls & Info */}
                <div className="flex justify-between items-start z-10">
                  <div className="bg-slate-900/90 backdrop-blur-md border border-slate-800 p-3 rounded-xl shadow-xl max-w-sm pointer-events-auto">
                    <div className="flex items-center gap-2">
                      <Globe className="w-4 h-4 text-emerald-400 animate-spin-slow" />
                      <h4 className="text-xs font-bold uppercase tracking-wider">Servicio Satelital Copernicus & Planet</h4>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1 leading-normal">
                      Delimita un sector de Huechuraba para calcular de forma remota la cobertura de copas y detectar árboles no catalogados en predios privados.
                    </p>
                  </div>

                  <div className="bg-slate-900/90 backdrop-blur-md border border-slate-800 p-2.5 rounded-xl text-right text-xs shadow-xl pointer-events-auto">
                    <span className="text-[9px] font-bold text-emerald-400 uppercase tracking-widest block">Herramienta Activa</span>
                    <span className="font-bold">
                      {isDrawingScan ? "✏️ Dibujo de Polígono de Parcela" : "🗺️ Selección de Sector Catastrado"}
                    </span>
                  </div>
                </div>

                {/* Styled Map Container */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-auto">
                  <svg
                    width="800"
                    height="500"
                    className="w-full h-full min-w-[800px] min-h-[500px] cursor-crosshair relative"
                    onClick={handleDrawManualScan}
                  >
                    {/* High-tech radial background grid */}
                    <defs>
                      <pattern id="sat-grid" width="40" height="40" patternUnits="userSpaceOnUse">
                        <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(16, 185, 129, 0.08)" strokeWidth="0.5" />
                        <circle cx="40" cy="40" r="1" fill="rgba(16, 185, 129, 0.2)" />
                      </pattern>
                    </defs>
                    <rect width="100%" height="100%" fill="url(#sat-grid)" />
                    
                    {/* Simulated Hills/Hinterland of Huechuraba (Cerros de Huechuraba & Cerro San Cristóbal) */}
                    <path d="M 0,220 Q 200,100 400,250 T 800,200 L 800,500 L 0,500 Z" fill="rgba(16, 185, 129, 0.03)" stroke="rgba(16, 185, 129, 0.05)" strokeWidth="1" />
                    
                    {/* Render Sector Polygons */}
                    {SECTORS_HUECHURABA.map((sec) => {
                      const isActive = activeSector === sec.name && !isDrawingScan;
                      return (
                        <g 
                          key={sec.name}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (isDrawingScan) return;
                            setActiveSector(sec.name);
                            setScannedTreeCount(null);
                            setScanStatus("idle");
                            setScanProgress(0);
                            setScanProgressLog([]);
                          }}
                          className="cursor-pointer group"
                        >
                          <polygon
                            points={sec.polygonPoints}
                            fill={isActive ? "rgba(16, 185, 129, 0.25)" : "rgba(16, 185, 129, 0.05)"}
                            stroke={isActive ? "#10B981" : "rgba(16, 185, 129, 0.3)"}
                            strokeWidth={isActive ? "2" : "1"}
                            strokeDasharray={isActive ? "" : "4,4"}
                            className="transition-all duration-300 group-hover:fill-emerald-500/15"
                          />
                          {/* Label on polygon centroid or centroid approximation */}
                          {(() => {
                            const pts = sec.polygonPoints.split(" ").map(p => p.split(",").map(Number));
                            const xSum = pts.reduce((sum, p) => sum + p[0], 0);
                            const ySum = pts.reduce((sum, p) => sum + p[1], 0);
                            const cX = xSum / pts.length;
                            const cY = ySum / pts.length;
                            return (
                              <g transform={`translate(${cX}, ${cY})`} className="pointer-events-none">
                                <rect 
                                  x="-55" 
                                  y="-10" 
                                  width="110" 
                                  height="20" 
                                  rx="4" 
                                  fill="rgba(15, 23, 42, 0.85)" 
                                  stroke={isActive ? "#10B981" : "rgba(16, 185, 129, 0.4)"} 
                                  strokeWidth="0.5"
                                />
                                <text 
                                  textAnchor="middle" 
                                  alignmentBaseline="middle" 
                                  fontSize="8" 
                                  fontWeight="bold" 
                                  fill={isActive ? "#34D399" : "#E2E8F0"}
                                >
                                  {sec.name}
                                </text>
                              </g>
                            );
                          })()}
                        </g>
                      );
                    })}

                    {/* Render custom manual scan polygon if drawing */}
                    {manualScanPoints.length > 0 && (
                      <g>
                        {/* Drawn lines */}
                        {manualScanPoints.map((p, idx) => {
                          const isLast = idx === manualScanPoints.length - 1;
                          return (
                            <g key={idx}>
                              <circle cx={p.x} cy={p.y} r="4" fill="#3B82F6" stroke="#FFFFFF" strokeWidth="1" />
                              <text x={p.x + 6} y={p.y - 6} fontSize="8" fill="#93C5FD" className="font-mono">P{idx + 1}</text>
                              {!isLast && (
                                <line 
                                  x1={p.x} 
                                  y1={p.y} 
                                  x2={manualScanPoints[idx + 1].x} 
                                  y2={manualScanPoints[idx + 1].y} 
                                  stroke="#3B82F6" 
                                  strokeWidth="1.5" 
                                />
                              )}
                            </g>
                          );
                        })}
                        {/* Closing polygon line if completed (3+ points) */}
                        {manualScanPoints.length >= 3 && (
                          <polygon
                            points={manualScanPoints.map(p => `${p.x},${p.y}`).join(" ")}
                            fill="rgba(59, 130, 246, 0.15)"
                            stroke="#3B82F6"
                            strokeWidth="1.5"
                            strokeDasharray="2,2"
                          />
                        )}
                      </g>
                    )}

                    {/* Simulated neon-green tree canopy markers inside the selected active sector polygon (shows up after successful scan) */}
                    {scanStatus === "completed" && !isDrawingScan && (() => {
                      const activeSecObj = SECTORS_HUECHURABA.find(s => s.name === activeSector);
                      if (!activeSecObj) return null;
                      // Extract center coordinates of current polygon to scatter points around it
                      const pts = activeSecObj.polygonPoints.split(" ").map(p => p.split(",").map(Number));
                      const xSum = pts.reduce((sum, p) => sum + p[0], 0);
                      const ySum = pts.reduce((sum, p) => sum + p[1], 0);
                      const cX = xSum / pts.length;
                      const cY = ySum / pts.length;

                      // Seeded random dots representation representing tree detection!
                      const numDots = Math.min(60, Math.round(activeSecObj.satelliteEstTrees / 10));
                      return (
                        <g>
                          {Array.from({ length: numDots }).map((_, i) => {
                            // Pseudo random around cX, cY
                            const angle = (i * 137.5) * (Math.PI / 180);
                            const r = Math.sqrt(i) * 12 + 10;
                            const dx = Math.cos(angle) * r;
                            const dy = Math.sin(angle) * r;
                            const cx = cX + dx;
                            const cy = cY + dy;
                            
                            // Check if roughly near center
                            if (cx < 20 || cx > 780 || cy < 20 || cy > 480) return null;

                            return (
                              <g key={i}>
                                <circle
                                  cx={cx}
                                  cy={cy}
                                  r="4.5"
                                  fill="#10B981"
                                  className="animate-pulse"
                                  opacity="0.8"
                                  stroke="#FFFFFF"
                                  strokeWidth="0.5"
                                />
                                <circle
                                  cx={cx}
                                  cy={cy}
                                  r="8"
                                  fill="none"
                                  stroke="#10B981"
                                  strokeWidth="0.5"
                                  opacity="0.3"
                                />
                              </g>
                            );
                          })}
                        </g>
                      );
                    })()}

                    {/* Real-time scanning laser line animation */}
                    {(scanStatus === "connecting" || scanStatus === "downloading" || scanStatus === "segmenting") && (
                      <g>
                        <line 
                          x1="0" 
                          y1={100 + (scanProgress / 100) * 300} 
                          x2="800" 
                          y2={100 + (scanProgress / 100) * 300} 
                          stroke="#10B981" 
                          strokeWidth="3" 
                          className="shadow-2xl opacity-80"
                        />
                        <rect
                          x="0"
                          y={100 + (scanProgress / 100) * 300 - 40}
                          width="800"
                          height="40"
                          fill="url(#laser-glow)"
                          className="opacity-40 pointer-events-none"
                        />
                        <defs>
                          <linearGradient id="laser-glow" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#10B981" stopOpacity="0" />
                            <stop offset="100%" stopColor="#10B981" stopOpacity="0.4" />
                          </linearGradient>
                        </defs>
                      </g>
                    )}
                  </svg>
                </div>

                {/* Bottom Guide Overlay HUD */}
                <div className="absolute bottom-4 left-4 right-4 flex justify-between items-end pointer-events-none z-10">
                  {/* Drawing Instructions or feedback */}
                  <div className="bg-slate-900/95 border border-slate-800 p-2.5 rounded-lg text-[10px] text-gray-300 max-w-xs pointer-events-auto shadow-xl">
                    {isDrawingScan ? (
                      <div>
                        <span className="text-blue-400 font-bold block mb-0.5">💡 Modo Dibujo Activado:</span>
                        <span>Haz clic repetidas veces en el mapa para posicionar los vértices (P1, P2, P3, P4). El polígono se autocompletará. Al finalizar, oprime "Escanear Polígono" en el panel.</span>
                      </div>
                    ) : (
                      <div>
                        <span className="text-emerald-400 font-bold block mb-0.5">💡 Modo Sector Activado:</span>
                        <span>Haz clic en cualquier sector delimitado (ej. Pedro Fontova o Bosque Santiago) para consultar e iniciar el recuento satelital automático.</span>
                      </div>
                    )}
                  </div>

                  {/* Manual Drawing Selector Button */}
                  <button
                    onClick={() => {
                      setIsDrawingScan(!isDrawingScan);
                      setManualScanPoints([]);
                      setManualScanResults(null);
                      setScanStatus("idle");
                      setScanProgress(0);
                      setScanProgressLog([]);
                    }}
                    className={`px-3 py-2 text-xs font-bold rounded-lg border flex items-center gap-1.5 transition-all pointer-events-auto shadow-xl cursor-pointer ${
                      isDrawingScan 
                        ? "bg-blue-600 border-blue-500 text-white hover:bg-blue-700" 
                        : "bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800"
                    }`}
                  >
                    <span>{isDrawingScan ? "🚫 Salir de Dibujo" : "✏️ Dibujar Parcela Manual"}</span>
                  </button>
                </div>

              </div>
            </div>
          )}

          {/* SVG MAP PERSISTENT LAYOUT FLOATING WIDGET (Top-Left) */}
          {mapMode === "cadastro" && (
            <div className="absolute top-4 left-4 z-10 flex flex-col gap-2 p-3 bg-white/95 backdrop-blur-md rounded-xl shadow-md border border-gray-100 max-w-[200px]" onMouseDown={(e) => e.stopPropagation()}>
              <h4 className="text-[10px] font-bold text-gray-800 uppercase tracking-wider flex items-center gap-1">
                <Eye className="w-3.5 h-3.5 text-[#1D6A47]" /> Capas del Catastro
              </h4>
              
              <div className="flex flex-col gap-1.5 mt-1">
                <label className="flex items-center gap-2 text-[10px] text-gray-600 hover:text-gray-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showNdvi}
                    onChange={() => setShowNdvi(!showNdvi)}
                    className="rounded border-gray-300 text-[#1D6A47] focus:ring-[#1D6A47] w-3.5 h-3.5"
                  />
                  <span className="flex items-center gap-1">🌿 Capa NDVI (GEE)</span>
                </label>

                <label className="flex items-center gap-2 text-[10px] text-gray-600 hover:text-gray-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showHeatmap}
                    onChange={() => setShowHeatmap(!showHeatmap)}
                    className="rounded border-gray-300 text-[#1D6A47] focus:ring-[#1D6A47] w-3.5 h-3.5"
                  />
                  <span className="flex items-center gap-1">🌡️ Heatmap Humedad</span>
                </label>

                <label className="flex items-center gap-2 text-[10px] text-gray-600 hover:text-gray-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showOnlyRisk}
                    onChange={() => setShowOnlyRisk(!showOnlyRisk)}
                    className="rounded border-gray-300 text-red-500 focus:ring-red-500 w-3.5 h-3.5"
                  />
                  <span className="flex items-center gap-1 text-red-600 font-semibold">🚨 Solo en Riesgo</span>
                </label>

                <label className="flex items-center gap-2 text-[10px] text-gray-600 hover:text-gray-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showAllergens}
                    onChange={() => setShowAllergens(!showAllergens)}
                    className="rounded border-gray-300 text-amber-500 focus:ring-amber-500 w-3.5 h-3.5"
                  />
                  <span className="flex items-center gap-1 text-amber-600 font-semibold">🌸 Alergénicos (Naranja)</span>
                </label>
              </div>
            </div>
          )}

          {/* LOCAL SVG MAP ZOOM CONTROLS (Bottom-Right) */}
          {mapMode === "cadastro" && (
            <div className="absolute bottom-4 right-4 z-10 flex flex-col gap-1 p-1 bg-white/95 backdrop-blur-md rounded-lg shadow-md border border-gray-100" onMouseDown={(e) => e.stopPropagation()}>
              <button
                onClick={() => setZoom(Math.min(zoom + 0.15, 2.5))}
                className="p-1.5 hover:bg-gray-100 text-gray-600 rounded-md transition-colors"
                title="Aumentar Zoom"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                onClick={() => setZoom(Math.max(zoom - 0.15, 0.6))}
                className="p-1.5 hover:bg-gray-100 text-gray-600 rounded-md transition-colors"
                title="Disminuir Zoom"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <button
                onClick={resetMap}
                className="p-1.5 hover:bg-gray-100 text-gray-600 rounded-md transition-colors border-t border-gray-100"
                title="Restablecer Vista"
              >
                <Maximize2 className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* SVG NDVI Scale overlay */}
          {mapMode === "cadastro" && showNdvi && (
            <div className="absolute bottom-4 left-4 z-10 p-2.5 bg-slate-900/95 backdrop-blur-xs text-white rounded-lg border border-slate-700 text-[10px]" onMouseDown={(e) => e.stopPropagation()}>
              <p className="font-bold text-emerald-400 mb-1">Índice Vegetación NDVI (S2 median)</p>
              <div className="flex items-center gap-1.5">
                <span className="text-gray-400">Sin Veg (-0.2)</span>
                <div className="w-24 h-2 bg-gradient-to-r from-red-500 via-yellow-400 to-green-600 rounded-sm" />
                <span className="text-emerald-400">Densa (0.8)</span>
              </div>
            </div>
          )}

        </div>

        {/* RIGHT DIAGNOSTIC PANEL (Adjusts to selected mode) */}
        <aside className="w-full lg:w-80 border-t lg:border-t-0 lg:border-l border-gray-200 bg-gray-50 flex flex-col p-4 shrink-0 overflow-y-auto">
          
          {mapMode === "satellite_count" ? (
            <div className="space-y-4 text-xs">
              
              {/* Card 1: Selector de Sector */}
              {!isDrawingScan ? (
                <div className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-xs space-y-3">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#1D6A47] border-b pb-2">
                    <Globe className="w-4 h-4" />
                    <span>Conteo de Copas por Sector</span>
                  </div>

                  <div>
                    <label className="text-[9px] font-bold text-gray-500 uppercase block mb-1">Sector Huechuraba</label>
                    <select
                      value={activeSector}
                      onChange={(e) => {
                        setActiveSector(e.target.value);
                        setScannedTreeCount(null);
                        setScanStatus("idle");
                        setScanProgress(0);
                        setScanProgressLog([]);
                      }}
                      className="w-full p-2 bg-gray-50 border border-gray-200 rounded text-xs text-gray-800 font-medium focus:outline-none focus:ring-1 focus:ring-[#1D6A47]"
                    >
                      {SECTORS_HUECHURABA.map(sec => (
                        <option key={sec.name} value={sec.name}>{sec.name}</option>
                      ))}
                    </select>
                  </div>

                  <p className="text-[10px] text-gray-500 leading-relaxed bg-slate-50 p-2 rounded border border-gray-100 italic">
                    "{SECTORS_HUECHURABA.find(s => s.name === activeSector)?.description}"
                  </p>
                </div>
              ) : (
                <div className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-xs space-y-3">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-blue-600 border-b pb-2">
                    <Sparkles className="w-4 h-4" />
                    <span>Análisis de Parcela Libre</span>
                  </div>

                  <p className="text-[10px] text-gray-500 leading-relaxed">
                    Dibuja un polígono personalizado de hasta 4 puntos directamente sobre la cuadrícula espectral del mapa de Huechuraba para aislar un área de interés catastral.
                  </p>

                  <div className="flex justify-between items-center bg-blue-50/50 p-2 rounded border border-blue-100 text-[10px] text-blue-800 font-mono">
                    <span>Vértices Marcados:</span>
                    <span className="font-bold">{manualScanPoints.length} de 4</span>
                  </div>

                  {manualScanPoints.length >= 3 && (
                    <button
                      onClick={triggerManualScan}
                      disabled={scanStatus !== "idle" && scanStatus !== "completed"}
                      className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-lg shadow-sm transition-colors cursor-pointer flex items-center justify-center gap-1"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Escanear Polígono ({manualScanPoints.length} pts) 🎯
                    </button>
                  )}

                  <button
                    onClick={() => {
                      setManualScanPoints([]);
                      setManualScanResults(null);
                      setScanStatus("idle");
                      setScanProgress(0);
                      setScanProgressLog([]);
                    }}
                    className="w-full py-1 text-center text-red-500 hover:text-red-700 text-[10px] font-bold"
                  >
                    Borrar puntos dibujados
                  </button>
                </div>
              )}

              {/* Card 2: Constelación / Proveedor Satelital */}
              <div className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-xs space-y-3">
                <div className="flex items-center justify-between border-b pb-2">
                  <span className="text-xs font-bold text-gray-800">Plataforma Satelital</span>
                  <span className="text-[9px] font-mono text-gray-400">Selecciona resolución</span>
                </div>

                <div className="grid grid-cols-3 gap-1">
                  <button
                    onClick={() => setSatelliteProvider("sentinel")}
                    className={`p-1.5 rounded-md border text-[10px] text-center font-bold flex flex-col items-center transition-all cursor-pointer ${
                      satelliteProvider === "sentinel"
                        ? "bg-[#1D6A47]/10 border-[#1D6A47] text-[#1D6A47] shadow-xs"
                        : "border-gray-100 bg-gray-50 text-gray-500 hover:bg-gray-100"
                    }`}
                  >
                    <span className="text-xs">🛰️ ESA</span>
                    <span className="text-[8px] font-normal block mt-0.5 text-gray-400">Sentinel-2 (10m)</span>
                  </button>

                  <button
                    onClick={() => setSatelliteProvider("planet")}
                    className={`p-1.5 rounded-md border text-[10px] text-center font-bold flex flex-col items-center transition-all cursor-pointer ${
                      satelliteProvider === "planet"
                        ? "bg-[#1D6A47]/10 border-[#1D6A47] text-[#1D6A47] shadow-xs"
                        : "border-gray-100 bg-gray-50 text-gray-500 hover:bg-gray-100"
                    }`}
                  >
                    <span className="text-xs">🌍 Planet</span>
                    <span className="text-[8px] font-normal block mt-0.5 text-gray-400">SuperDove (3m)</span>
                  </button>

                  <button
                    onClick={() => setSatelliteProvider("maxar")}
                    className={`p-1.5 rounded-md border text-[10px] text-center font-bold flex flex-col items-center transition-all cursor-pointer ${
                      satelliteProvider === "maxar"
                        ? "bg-[#1D6A47]/10 border-[#1D6A47] text-[#1D6A47] shadow-xs"
                        : "border-gray-100 bg-gray-50 text-gray-500 hover:bg-gray-100"
                    }`}
                  >
                    <span className="text-xs">🚀 Maxar</span>
                    <span className="text-[8px] font-normal block mt-0.5 text-gray-400">WorldView (0.3m)</span>
                  </button>
                </div>
              </div>

              {/* Card 3: Scan Command */}
              {!isDrawingScan && (
                <div className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-xs space-y-3">
                  <button
                    onClick={runSatelliteScan}
                    disabled={scanStatus !== "idle" && scanStatus !== "completed"}
                    className={`w-full py-2.5 rounded-lg font-bold text-xs shadow-md transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                      scanStatus !== "idle" && scanStatus !== "completed"
                        ? "bg-gray-300 text-gray-600 cursor-not-allowed"
                        : "bg-[#1D6A47] hover:bg-[#155235] text-white"
                    }`}
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${scanStatus !== "idle" && scanStatus !== "completed" ? "animate-spin" : ""}`} />
                    {scanStatus === "idle" ? "Iniciar Escaneo IA" : scanStatus === "completed" ? "Re-Escanear Sector" : "Procesando Ortofoto..."}
                  </button>
                </div>
              )}

              {/* Card 4: Terminal de Telemetría Satelital */}
              {scanStatus !== "idle" && (
                <div className="bg-slate-900 text-slate-300 p-3 rounded-xl border border-slate-800 space-y-2 shadow-inner">
                  <div className="flex justify-between items-center text-[9px] font-mono text-emerald-400 border-b border-slate-800 pb-1.5">
                    <span className="flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                      LOGS DE SEGMENTACIÓN IA
                    </span>
                    <span>PROGRESO: {scanProgress}%</span>
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                    <div className="bg-emerald-500 h-1.5 transition-all duration-300" style={{ width: `${scanProgress}%` }} />
                  </div>

                  {/* Live Log stream console */}
                  <div className="h-28 overflow-y-auto text-[8px] font-mono space-y-1 bg-slate-950 p-2 rounded border border-slate-800/60 leading-normal scrollbar-thin">
                    {scanProgressLog.map((log, idx) => (
                      <div key={idx} className={log.includes("[ÉXITO]") ? "text-emerald-400 font-bold" : log.includes("[PROCESAMIENTO]") ? "text-blue-400" : "text-slate-400"}>
                        {log}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Card 5: Resultados del Conteo */}
              {scanStatus === "completed" && (
                <div className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-xs space-y-3">
                  <div className="text-xs font-bold text-gray-800 flex items-center justify-between border-b pb-2">
                    <span>Métricas de Canopia Calculadas</span>
                    <span className="text-[9px] px-1.5 py-0.2 bg-emerald-100 text-emerald-800 font-mono rounded">
                      Cerrado
                    </span>
                  </div>

                  {!isDrawingScan ? (
                    (() => {
                      const sectorObj = SECTORS_HUECHURABA.find(s => s.name === activeSector);
                      if (!sectorObj) return null;
                      const diff = (scannedTreeCount ?? 0) - sectorObj.registeredTrees;
                      return (
                        <div className="space-y-3 text-[11px]">
                          <div className="grid grid-cols-2 gap-2 text-center">
                            <div className="bg-slate-50 p-2 rounded border border-gray-100">
                              <span className="text-[9px] text-gray-400 uppercase font-bold block">Censo Terreno</span>
                              <span className="text-base font-bold font-mono text-gray-700">{sectorObj.registeredTrees}</span>
                            </div>
                            <div className="bg-emerald-50/50 p-2 rounded border border-emerald-100">
                              <span className="text-[9px] text-emerald-700 uppercase font-bold block">Escaneo Satelital</span>
                              <span className="text-base font-bold font-mono text-emerald-600">{scannedTreeCount}</span>
                            </div>
                          </div>

                          <div className="bg-slate-50/50 p-2.5 rounded border border-gray-100 space-y-1.5">
                            <div className="flex justify-between">
                              <span className="text-gray-500">Diferencia Detectada:</span>
                              <span className="font-bold text-emerald-600">+{diff} ejemplares (+{Math.round(diff / sectorObj.registeredTrees * 100)}%)</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-500">Porcentaje Cobertura Copa:</span>
                              <span className="font-bold text-gray-700">{sectorObj.canopyPercent}%</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-500">Índice Promedio NDVI:</span>
                              <span className="font-bold text-emerald-600">{sectorObj.healthIndex} (Vigoroso)</span>
                            </div>
                          </div>

                          {/* Quick note explains the discrepancy */}
                          <div className="text-[9.5px] text-gray-400 leading-normal bg-amber-50/50 p-2 rounded border border-amber-100 flex gap-1 items-start">
                            <span>⚠️</span>
                            <span>
                              <strong>Nota Técnica:</strong> La discrepancia de {diff} árboles corresponde principalmente a árboles frondosos ubicados al interior de parcelas privadas inaccesibles por brigadas de calle.
                            </span>
                          </div>
                        </div>
                      );
                    })()
                  ) : (
                    manualScanResults && (
                      <div className="space-y-3 text-[11px]">
                        <div className="grid grid-cols-2 gap-2 text-center">
                          <div className="bg-slate-50 p-2 rounded border border-gray-100">
                            <span className="text-[9px] text-gray-400 uppercase font-bold block">Área Parcela</span>
                            <span className="text-sm font-bold font-mono text-gray-700">{manualScanResults.area} m²</span>
                          </div>
                          <div className="bg-blue-50/50 p-2 rounded border border-blue-100">
                            <span className="text-[9px] text-blue-700 uppercase font-bold block">Árboles AI</span>
                            <span className="text-sm font-bold font-mono text-blue-600">{manualScanResults.count}</span>
                          </div>
                        </div>

                        <div className="bg-slate-50/50 p-2 rounded border border-gray-100 flex justify-between">
                          <span className="text-gray-500">Densidad Estimada:</span>
                          <span className="font-bold text-gray-700">{Math.round(manualScanResults.count / (manualScanResults.area / 10000))} arbol/ha</span>
                        </div>
                      </div>
                    )
                  )}
                </div>
              )}

            </div>
          ) : selectedTree ? (
            <div className="space-y-4">
              
              {/* Selected Tree Identity */}
              <div className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-3xs">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold font-mono px-2 py-0.5 bg-green-50 text-[#1D6A47] rounded-md border border-green-200">
                    ID: {selectedTree.id}
                  </span>
                  
                  {/* Status indicator pill */}
                  <span className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                    selectedTree.estado === "saludable" ? "bg-green-100 text-green-800" :
                    selectedTree.estado === "atencion" ? "bg-amber-100 text-amber-800" :
                    "bg-red-100 text-red-800 animate-pulse"
                  }`}>
                    ● {selectedTree.estado}
                  </span>
                </div>
                
                <h4 className="text-sm font-bold text-gray-900" style={{ fontFamily: "'Playfair Display', serif" }}>
                  {selectedTree.nombre_comun}
                </h4>
                <p className="text-[11px] text-gray-500 italic mt-0.5">{selectedTree.especie}</p>
                <p className="text-[10px] text-slate-400 mt-2 font-medium flex items-center gap-1">
                  <MapPin className="w-3 h-3" /> Sector {selectedTree.sector}
                </p>

                {onOpenFicha && (
                  <button
                    onClick={() => onOpenFicha(selectedTree)}
                    className="w-full mt-3 py-1.5 px-3 bg-emerald-50 hover:bg-emerald-100 text-[#1D6A47] hover:text-[#155235] text-[10px] font-bold rounded-lg border border-emerald-200 transition-colors flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <ClipboardCheck className="w-3.5 h-3.5" />
                    Ver Ficha Digital Completa 📋
                  </button>
                )}
              </div>

              {/* DYNAMIC SIDEBAR TAB: INSTRUCCIONES STREET VIEW */}
              {mapMode === "streetview" ? (
                <div className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-3xs space-y-3">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-gray-800 border-b pb-2">
                    <ClipboardCheck className="w-4 h-4 text-[#1D6A47]" />
                    <span>Evaluación Fitosanitaria Virtual</span>
                  </div>
                  
                  <p className="text-[10px] text-gray-500">
                    Inspecciona visualmente el espécimen en Street View y registra tu diagnóstico oficial:
                  </p>

                  <div className="space-y-2.5 mt-2">
                    <div>
                      <label className="text-[9px] font-bold text-slate-500 uppercase block mb-1">Estado de Copa / Follaje</label>
                      <select 
                        value={evalCopa} 
                        onChange={(e) => setEvalCopa(e.target.value)}
                        className="w-full p-1.5 bg-gray-50 border border-gray-200 rounded text-[11px] focus:outline-none focus:ring-1 focus:ring-[#1D6A47]"
                      >
                        <option value="Sano">🌿 Follaje Verde & Abundante (Sano)</option>
                        <option value="Clorosis">🍂 Clorosis o Defoliación Leve</option>
                        <option value="Ramas Secas">🪓 Ramas Secas / Estructurales Rotas</option>
                        <option value="Necrosis">💀 Defoliación Crítica (&gt;50%)</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-[9px] font-bold text-slate-500 uppercase block mb-1">Presión sobre Pavimento</label>
                      <select 
                        value={evalRaices} 
                        onChange={(e) => setEvalRaices(e.target.value)}
                        className="w-full p-1.5 bg-gray-50 border border-gray-200 rounded text-[11px] focus:outline-none focus:ring-1 focus:ring-[#1D6A47]"
                      >
                        <option value="Sin Daño">✅ Sin fractura de calzada</option>
                        <option value="Leve">⚠️ Grietas leves en vereda</option>
                        <option value="Severo">🚨 Levantamiento estructural grave</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-[9px] font-bold text-slate-500 uppercase block mb-1">Nivel de Riesgo Operativo</label>
                      <select 
                        value={evalRiesgo} 
                        onChange={(e) => setEvalRiesgo(e.target.value)}
                        className="w-full p-1.5 bg-gray-50 border border-gray-200 rounded text-[11px] focus:outline-none focus:ring-1 focus:ring-[#1D6A47]"
                      >
                        <option value="Bajo">🟢 Bajo (Mantener monitoreo IoT)</option>
                        <option value="Medio">🟡 Medio (Inspección física en 15 días)</option>
                        <option value="Alto">🔴 Alto (Despachar cuadrilla de poda)</option>
                      </select>
                    </div>

                    <button
                      onClick={saveVirtualInspection}
                      className="w-full py-2 bg-[#1D6A47] hover:bg-[#155235] text-white text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow-xs"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Guardar Evaluación Virtual
                    </button>

                    {isSaved && (
                      <div className="p-2 bg-emerald-50 text-emerald-800 text-[10px] font-bold rounded-lg border border-emerald-200 text-center animate-fade-in flex items-center justify-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        ¡Diagnóstico registrado correctamente!
                      </div>
                    )}
                  </div>
                </div>
              ) : mapMode === "earth" ? (
                /* GOOGLE EARTH CO-PROCESSOR INSIGHTS */
                <div className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-3xs space-y-3">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-gray-800 border-b pb-2">
                    <Globe className="w-4 h-4 text-emerald-600 animate-spin-slow" />
                    <span>Análisis de Canopia Espectral</span>
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between items-center text-[11px]">
                      <span className="text-gray-500">Salud Vegetativa (NDVI):</span>
                      <span className="font-mono font-bold text-emerald-600">
                        {selectedTree.estado === "saludable" ? "0.78 (Óptimo)" : selectedTree.estado === "atencion" ? "0.45 (Estrés Hídrico)" : "0.22 (Crítico)"}
                      </span>
                    </div>

                    <div className="flex justify-between items-center text-[11px]">
                      <span className="text-gray-500">Diámetro Copa Est. (GEE):</span>
                      <span className="font-mono font-bold text-gray-800">{selectedTree.cobertura_copa_m || 6} metros</span>
                    </div>

                    <div className="flex justify-between items-center text-[11px]">
                      <span className="text-gray-500">Secuestro CO2 Estimado:</span>
                      <span className="font-mono font-bold text-blue-600">32.4 kg / año</span>
                    </div>

                    <div className="flex justify-between items-center text-[11px]">
                      <span className="text-gray-500">Último Vuelo Espectral:</span>
                      <span className="font-mono font-bold text-gray-800">{selectedTree.ultima_inspeccion}</span>
                    </div>
                  </div>

                  <div className="pt-2 border-t text-[10px] text-gray-400 leading-relaxed">
                    <strong>Sensor satelital Sentinel-2</strong> procesó biomasa activa de clorofila. Se detecta alta estabilidad estructural.
                  </div>
                </div>
              ) : (
                /* DEFAULT TELEMETRY SIDEBAR */
                <div className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-3xs space-y-3">
                  <div className="flex items-center justify-between border-b pb-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-gray-800">
                      <Cpu className="w-4 h-4 text-emerald-600" />
                      <span>Telemetría de Sensores IoT</span>
                    </div>
                    {weather && (
                      <span className="text-[8px] bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded-full font-bold uppercase tracking-wider">
                        Real-Time Activo
                      </span>
                    )}
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2">
                    <div className="p-2 bg-gray-50 rounded-lg border border-gray-100 text-center">
                      <span className="text-[9px] font-semibold text-gray-400 block uppercase">Humedad Suelo</span>
                      <span className={`text-sm font-bold font-mono mt-0.5 block ${selectedTree.humedad_suelo < 20 ? "text-red-500 animate-pulse" : "text-gray-800"}`}>
                        {selectedTree.humedad_suelo}%
                      </span>
                    </div>
                    <div className="p-2 bg-gray-50 rounded-lg border border-gray-100 text-center">
                      <span className="text-[9px] font-semibold text-gray-400 block uppercase">Temperatura</span>
                      <span className="text-sm font-bold font-mono mt-0.5 block text-gray-800">
                        {weather 
                          ? `${(weather.temperature + (selectedTree.id.charCodeAt(3) % 5 - 2) * 0.4).toFixed(1)}` 
                          : selectedTree.temperatura}°C
                      </span>
                    </div>
                    <div className="p-2 bg-gray-50 rounded-lg border border-gray-100 text-center">
                      <span className="text-[9px] font-semibold text-gray-400 block uppercase">Inclinación</span>
                      <span className={`text-sm font-bold font-mono mt-0.5 block ${selectedTree.inclinacion >= 15 ? "text-red-500 animate-pulse" : "text-gray-800"}`}>
                        {selectedTree.inclinacion}°
                      </span>
                    </div>
                    <div className="p-2 bg-gray-50 rounded-lg border border-gray-100 text-center">
                      <span className="text-[9px] font-semibold text-gray-400 block uppercase">Vibración</span>
                      <span className="text-sm font-bold font-mono mt-0.5 block text-gray-800">
                        {selectedTree.vibracion} mm/s
                      </span>
                    </div>
                  </div>

                  {airQuality && (
                    <div className="p-2 bg-gradient-to-r from-emerald-50/50 to-blue-50/20 border border-emerald-100 rounded-lg text-[10px] text-gray-600">
                      <div className="flex justify-between font-semibold mb-0.5 text-gray-700">
                        <span>Calidad del Aire Local:</span>
                        <span className="font-mono text-emerald-700">AQI {airQuality.aqi}</span>
                      </div>
                      <p className="text-[9px] text-gray-500 leading-tight">
                        Huechuraba reporta: {airQuality.aqiLabel}
                      </p>
                    </div>
                  )}

                  {/* Trigger warning alert if tilt or soil moisture is bad */}
                  {(selectedTree.inclinacion >= 15 || selectedTree.humedad_suelo < 20) && (
                    <div className="p-2 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2 text-[10px] text-red-800 animate-pulse">
                      <ShieldAlert className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold uppercase block">Alerta Crítica IoT</span>
                        <span>
                          {selectedTree.inclinacion >= 15 
                            ? `Inclinación excesiva de ${selectedTree.inclinacion}°, riesgo colapso.` 
                            : `Humedad de suelo crítica (${selectedTree.humedad_suelo}%).`}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Physical Specifications always visible at the bottom of diagnostic */}
              <div className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-3xs space-y-2 text-xs">
                <span className="text-[10px] font-bold text-gray-800 uppercase tracking-wide block">Especificaciones Físicas</span>
                <div className="flex justify-between items-center text-[11px] border-b pb-1">
                  <span className="text-gray-500">Altura:</span>
                  <span className="font-mono font-bold text-gray-800">{selectedTree.altura_m} metros</span>
                </div>
                <div className="flex justify-between items-center text-[11px] border-b pb-1">
                  <span className="text-gray-500">DAP (Tronco):</span>
                  <span className="font-mono font-bold text-gray-800">{selectedTree.dap_cm} cm</span>
                </div>
                <div className="flex justify-between items-center text-[11px]">
                  <span className="text-gray-500">Origen forestal:</span>
                  <span className="font-bold text-gray-800">{selectedTree.origen || "Exótico"}</span>
                </div>
              </div>

            </div>
          ) : selectedPlace ? (
            /* ACTIVE PLACE DETAILS SIDEBAR */
            <div className="w-full lg:w-72 border-t lg:border-t-0 lg:border-l border-gray-150 bg-gray-50/70 backdrop-blur-md p-4 flex flex-col justify-between shrink-0 overflow-y-auto max-h-[500px] lg:max-h-none space-y-4">
              <div className="space-y-4">
                {/* Header info */}
                <div className="bg-white p-4 rounded-xl border border-gray-150 shadow-3xs relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-1.5">
                    <span className="text-[8px] bg-violet-100 text-violet-800 px-1.5 py-0.5 rounded-full font-bold uppercase tracking-wider">
                      Ubicación de Interés
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-violet-600 mb-1.5">
                    <MapPin className="w-4 h-4 shrink-0" />
                    <span className="font-mono font-bold text-[10px] tracking-wide">
                      {selectedPlace.id}
                    </span>
                  </div>
                  <h4 className="font-bold text-sm text-gray-800 leading-tight">
                    {selectedPlace.name}
                  </h4>
                  <p className="text-[10px] text-gray-500 italic mt-0.5">
                    {selectedPlace.address}
                  </p>

                  <div className="mt-3 flex gap-1.5">
                    <button
                      onClick={() => setMapMode("gmaps")}
                      className={`flex-1 py-1 bg-violet-50 hover:bg-violet-100 text-violet-700 text-[10px] font-bold rounded-md border border-violet-200 transition-colors cursor-pointer ${mapMode === "gmaps" ? "bg-violet-250 border-violet-400" : ""}`}
                    >
                      🗺️ Ver Satélite
                    </button>
                    <button
                      onClick={() => setMapMode("streetview")}
                      className={`flex-1 py-1 bg-violet-50 hover:bg-violet-100 text-violet-700 text-[10px] font-bold rounded-md border border-violet-200 transition-colors cursor-pointer ${mapMode === "streetview" ? "bg-violet-250 border-violet-400" : ""}`}
                    >
                      👁️ Street View
                    </button>
                  </div>
                </div>

                {/* IoT weather info */}
                <div className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-3xs space-y-3">
                  <div className="flex items-center justify-between border-b pb-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-gray-800">
                      <Cpu className="w-4 h-4 text-violet-600" />
                      <span>Clima e IoT Comunal</span>
                    </div>
                    <span className="text-[8px] bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded-full font-bold uppercase tracking-wider">
                      Activo
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-center">
                    <div className="p-2 bg-gray-50 rounded-lg border border-gray-100">
                      <span className="text-[9px] font-semibold text-gray-400 block uppercase">Clasificación</span>
                      <span className="text-xs font-bold font-mono mt-0.5 block text-gray-800 capitalize">
                        {selectedPlace.category}
                      </span>
                    </div>
                    <div className="p-2 bg-gray-50 rounded-lg border border-gray-100">
                      <span className="text-[9px] font-semibold text-gray-400 block uppercase">Temp. Estimada</span>
                      <span className="text-xs font-bold font-mono mt-0.5 block text-gray-800">
                        {weather ? `${weather.temperature.toFixed(1)}°C` : "20°C"}
                      </span>
                    </div>
                  </div>

                  {airQuality && (
                    <div className="p-2 bg-gradient-to-r from-violet-50/50 to-blue-50/20 border border-violet-100 rounded-lg text-[10px] text-gray-600">
                      <div className="flex justify-between font-semibold mb-0.5 text-gray-700">
                        <span>Calidad del Aire Local:</span>
                        <span className="font-mono text-violet-700">AQI {airQuality.aqi}</span>
                      </div>
                      <p className="text-[9px] text-gray-500 leading-tight">
                        Huechuraba reporta: {airQuality.aqiLabel}
                      </p>
                    </div>
                  )}

                  <div className="pt-2 border-t text-[10px] text-gray-400 leading-relaxed">
                    Ubicación integrada bajo la <strong>Ley Arbolito de Huechuraba</strong> para optimizar cobertura urbana y reducción de islas de calor.
                  </div>
                </div>
              </div>

              {/* Reset selection button */}
              <button
                onClick={() => setSelectedPlace(null)}
                className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition-all cursor-pointer shadow-3xs flex items-center justify-center gap-1"
              >
                ← Volver al Catastro
              </button>
            </div>
          ) : (
            /* DEFAULT NOT SELECTED STATE WITH CLICKABLE LATERAL LIST */
            <div className="h-full flex flex-col space-y-4">
              <div className="flex flex-col items-center justify-center text-center p-4 space-y-3 bg-white rounded-xl border border-dashed border-gray-250 shrink-0">
                <TreePine className="w-10 h-10 text-emerald-600/60 animate-pulse" />
                <h5 className="font-bold text-xs text-gray-700" style={{ fontFamily: "'Playfair Display', serif" }}>
                  Sin Selección Fitosanitaria
                </h5>
                <p className="text-[11px] text-gray-400 leading-tight">
                  Haz clic en un árbol representado en el Catastro SVG, búscalo en el buscador de arriba, o selecciona uno de la lista lateral de abajo para iniciar la tele-inspección Street View o monitoreo satelital.
                </p>
              </div>

              {/* LISTA LATERAL: Quick tree selector list */}
              <div className="flex-1 flex flex-col min-h-[220px] bg-white rounded-xl border border-gray-200 overflow-hidden shadow-3xs">
                <div className="px-3 py-2 bg-gray-50 border-b border-gray-150 flex items-center justify-between shrink-0">
                  <span className="text-[10px] font-bold text-gray-600 uppercase tracking-wider flex items-center gap-1.5">
                    📋 Lista Lateral de Árboles
                  </span>
                  <span className="text-[9px] font-semibold text-gray-400 font-mono">
                    {filteredTrees.length} especímenes
                  </span>
                </div>
                <div className="flex-1 overflow-y-auto divide-y divide-gray-100 max-h-[350px]">
                  {filteredTrees.map((tree) => {
                    let badgeColor = "bg-green-100 text-green-800";
                    if (tree.estado === "atencion") badgeColor = "bg-amber-100 text-amber-800";
                    if (tree.estado === "riesgo") badgeColor = "bg-red-100 text-red-800";

                    return (
                      <button
                        key={tree.id}
                        onClick={() => onSelectTree(tree)}
                        className="w-full text-left px-3 py-2 hover:bg-emerald-50/20 flex items-center justify-between transition-colors text-xs cursor-pointer"
                      >
                        <div className="min-w-0 pr-2">
                          <div className="flex items-center gap-1.5 mb-0.5">
                            <span className="font-mono font-bold text-[9px] text-slate-500 bg-slate-100 px-1 py-0.2 rounded">
                              {tree.id}
                            </span>
                            <span className="font-bold text-gray-800 truncate block">
                              {tree.nombre_comun}
                            </span>
                          </div>
                          <div className="text-[10px] text-gray-400 truncate">
                            {tree.especie} • <span className="font-medium text-gray-500">{tree.sector}</span>
                          </div>
                        </div>
                        <span className={`text-[8px] font-bold uppercase px-1.5 py-0.5 rounded-full shrink-0 ${badgeColor}`}>
                          {tree.estado}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

        </aside>
      </div>

      {/* 3. FOOTER STATUS BAR */}
      <footer className="px-4 py-2.5 bg-gray-50 border-t border-gray-150 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[10px] text-gray-500 shrink-0">
        <div className="flex items-center gap-2">
          <span className="flex h-2 w-2 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
          </span>
          <span className="font-medium">
            Catastro Comunal: <strong className="text-slate-800">2.847 árboles monitoreados</strong>
          </span>
        </div>
        
        <div className="flex items-center gap-4">
          <span>
            Bajo norma de Infraestructura Verde: <strong className="text-slate-800">Ley Arbolito v2.0</strong>
          </span>
          <span className="hidden md:inline">
            Filtrados en pantalla: <strong className="text-slate-800">{filteredTrees.length} de {trees.length} ejemplares</strong>
          </span>
        </div>
      </footer>

    </div>
  );
}
