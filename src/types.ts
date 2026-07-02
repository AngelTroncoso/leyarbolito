export type TreeStatus = "saludable" | "atencion" | "riesgo" | "sin_datos";

export interface Tree {
  id: string;
  lat: number;
  lng: number;
  especie: string;
  nombre_comun: string;
  estado: TreeStatus;
  alergenico: boolean;
  altura_m: number;
  dap_cm: number; // Diámetro a la altura del pecho
  sector: string;
  ultima_inspeccion: string;
  cobertura_copa_m?: number;
  origen?: "Nativo" | "Exótico";
  familia?: string;
  ano_plantacion?: number;
  
  // IoT Sensors Real-Time State
  humedad_suelo: number; // %
  temperatura: number; // °C
  inclinacion: number; // grados (>= 15° triggers risk)
  vibracion: number; // mm/s
}

export interface Message {
  id: string;
  role: "user" | "assistant";
  text: string;
  timestamp: string;
  image?: string; // base64 string
  sources?: Array<{ title: string; uri: string }>;
}

export interface Report {
  id: string;
  treeId?: string;
  tipo: "ramas_caidas" | "inclinado_riesgo" | "raices_vereda" | "plagas_enfermedad" | "poda_urgente" | "arbol_caido";
  descripcion: string;
  urgencia: number; // 1-5
  urgency?: number; // 1-5 (alias/fallback)
  foto?: string; // base64 string
  fecha: string;
  nombre?: string;
  contacto?: string;
  estado: "pendiente" | "revisado" | "resuelto";
  ubicacion?: { lat: number; lng: number; direccion?: string };
}

export interface Alert {
  id: string;
  treeId: string;
  tipo: "inclinacion" | "humedad" | "vibracion" | "inspeccion";
  gravedad: "critica" | "atencion" | "normal";
  descripcion: string;
  hora: string;
}
