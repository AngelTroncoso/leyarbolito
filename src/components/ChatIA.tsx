import React, { useState, useRef, useEffect } from "react";
import { Message } from "../types";
import { Send, Paperclip, Mic, MicOff, Sparkles, X, Image as ImageIcon, CornerDownLeft } from "lucide-react";

interface ChatIAProps {
  onClose?: () => void;
}

export default function ChatIA({ onClose }: ChatIAProps) {
  const [messages, setMessages] = useState<Message[]>(() => {
    const saved = localStorage.getItem("arbolito_chat_history");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        // ignore
      }
    }
    return [
      {
        id: "welcome",
        role: "assistant",
        text: "¡Hola, vecino/a! 👋 Soy **ArboBot**, el asistente de inteligencia artificial de **Ley Arbolito** en Huechuraba. \n\nPuedo ayudarte a:\n1. 🔍 **Identificar especies** subiendo una foto.\n2. 🏥 Evaluar síntomas fitosanitarios y de salud de árboles.\n3. 📋 Explicar normas y ordenanzas de poda o el proyecto de Ley Boletín 14.213-12.\n4. 🌡️ Consultar el estado de sensores IoT de la comuna.\n\n¿En qué te asisto hoy?",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      }
    ];
  });

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  
  // Image attachments state
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  const [attachedMimeType, setAttachedMimeType] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);

  // Sync scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  // Persist chat history
  useEffect(() => {
    localStorage.setItem("arbolito_chat_history", JSON.stringify(messages.slice(-50)));
  }, [messages]);

  // Initialize Speech Recognition
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = "es-CL";

      rec.onresult = (event: any) => {
        const text = event.results[0][0].transcript;
        setInput(prev => (prev ? prev + " " + text : text));
        setIsListening(false);
      };

      rec.onerror = (err: any) => {
        console.error("Speech Recognition Error:", err);
        setIsListening(false);
      };

      rec.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = rec;
    }
  }, []);

  // Mic Handler
  const toggleSpeech = () => {
    if (!recognitionRef.current) {
      alert("La transcripción de voz no está soportada en este navegador. Por favor usa Google Chrome.");
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      setIsListening(true);
      recognitionRef.current.start();
    }
  };

  // Image upload handler
  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 8 * 1024 * 1024) {
        alert("La imagen excede el límite de 8MB. Elige un archivo más liviano.");
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        setAttachedImage(reader.result as string);
        setAttachedMimeType(file.type);
      };
      reader.readAsDataURL(file);
    }
  };

  // Remove attached image
  const removeAttachedImage = () => {
    setAttachedImage(null);
    setAttachedMimeType(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // Send message
  const handleSend = async (textToSend?: string) => {
    const messageText = textToSend || input;
    if (!messageText.trim() && !attachedImage) return;

    setInput("");
    const userMessageId = `user-${Date.now()}`;
    const timestampStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    const userMessage: Message = {
      id: userMessageId,
      role: "user",
      text: messageText,
      timestamp: timestampStr,
      image: attachedImage || undefined,
    };

    setMessages(prev => [...prev, userMessage]);
    setLoading(true);

    const backupImage = attachedImage;
    const backupMimeType = attachedMimeType;
    
    // Clear attachments for next message
    removeAttachedImage();

    try {
      // Build proper chat payload to match the backend expectations
      const chatHistoryPayload = [...messages, userMessage].map(msg => ({
        role: msg.role,
        text: msg.text
      }));

      // Retrieve real IoT cached data to supply to the bot
      const iotCached = localStorage.getItem("huechuraba_real_iot");
      let realIot = null;
      if (iotCached) {
        try {
          realIot = JSON.parse(iotCached);
        } catch (e) {
          // ignore
        }
      }

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: chatHistoryPayload,
          image: backupImage ? { data: backupImage, mimeType: backupMimeType } : null,
          realIot: realIot,
        }),
      });

      if (!res.ok) {
        throw new Error("Respuesta del servidor no exitosa");
      }

      const data = await res.json();
      
      const assistantMessage: Message = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        text: data.text || "Lo siento, no logré procesar tu solicitud.",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        sources: data.sources || null
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (e: any) {
      console.error(e);
      const errorMessage: Message = {
        id: `error-${Date.now()}`,
        role: "assistant",
        text: "🚨 **Error de conexión**: No pude contactar al servidor de inteligencia artificial. Recuerda que el bot puede operar en modo simulado local si la API Key de Gemini no está activa. ¿Quieres que simulemos un diagnóstico fitosanitario?",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Suggestion chips
  const suggestionChips = [
    { label: "🌿 Especies alergénicas hoy", query: "¿Cuáles son las especies alergénicas activas en Santiago hoy y qué nivel de polen tienen?" },
    { label: "🚨 Reportar árbol caído", query: "Necesito reportar un árbol que está inclinado y en serio peligro de volamiento." },
    { label: "📅 Calendario de podas", query: "¿Cuál es el calendario municipal de podas en Huechuraba para este año?" },
    { label: "⚖️ Proyecto Ley Arbolito", query: "Explícame qué regula el proyecto de ley del Arbolado Urbano (Boletín 14.213-12)." },
  ];

  return (
    <div className="flex flex-col h-full bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden relative">
      
      {/* Header */}
      <div className="p-4 bg-forest text-white flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-2">
          <div className="bg-white/10 p-2 rounded-lg">
            <Sparkles className="w-5 h-5 text-emerald-300 animate-pulse" />
          </div>
          <div>
            <h3 className="font-bold text-sm font-sans tracking-wide">ArboBot · Ley Arbolito</h3>
            <p className="text-[10px] text-emerald-200 flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping inline-block" />
              IA Gemini 2.0 Activa
            </p>
          </div>
        </div>
        
        {onClose && (
          <button onClick={onClose} className="p-1 hover:bg-white/10 rounded-lg transition-colors">
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Messages Thread */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50">
        {messages.map((msg) => {
          const isUser = msg.role === "user";
          return (
            <div key={msg.id} className={`flex gap-2.5 ${isUser ? "justify-end" : "justify-start"}`}>
              {/* Avatar for AI */}
              {!isUser && (
                <div className="w-8 h-8 rounded-full bg-forest text-white flex items-center justify-center text-sm shrink-0 shadow-xs border border-emerald-600 select-none">
                  🌳
                </div>
              )}

              <div className="max-w-[85%] flex flex-col">
                <div
                  className={`p-3 rounded-2xl text-xs leading-relaxed shadow-3xs ${
                    isUser
                      ? "bg-forest text-white rounded-br-xs"
                      : "bg-white text-gray-800 rounded-bl-xs border border-gray-100"
                  }`}
                >
                  {/* Inline attached user image inside bubble if exists */}
                  {msg.image && (
                    <div className="mb-2 max-w-full overflow-hidden rounded-lg border border-white/20">
                      <img src={msg.image} alt="User Upload" className="max-h-48 object-cover w-full" />
                    </div>
                  )}

                  {/* Text render with basic markdown formatting */}
                  <p className="whitespace-pre-line">
                    {msg.text.split("**").map((chunk, i) => {
                      if (i % 2 === 1) {
                        return <strong key={i} className="font-bold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/20 px-1 rounded">{chunk}</strong>;
                      }
                      return chunk;
                    })}
                  </p>

                  {/* Render Search Citations if present */}
                  {msg.sources && msg.sources.length > 0 && (
                    <div className="mt-2 pt-2 border-t border-gray-100 text-[10px] text-gray-400">
                      <p className="font-semibold text-gray-500 mb-1">Fuentes e información relacionada:</p>
                      <div className="flex flex-col gap-1">
                        {msg.sources.map((src, sIdx) => (
                          <a
                            key={sIdx}
                            href={src.uri}
                            target="_blank"
                            rel="referrer noopener"
                            className="text-forest hover:underline flex items-center gap-0.5"
                          >
                            • {src.title || src.uri}
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                
                <span className={`text-[9px] text-gray-400 mt-1 px-1 ${isUser ? "text-right" : "text-left"}`}>
                  {msg.timestamp}
                </span>
              </div>

              {/* Avatar for User */}
              {isUser && (
                <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center text-sm shrink-0 border border-slate-300 select-none">
                  👤
                </div>
              )}
            </div>
          );
        })}

        {loading && (
          <div className="flex gap-2.5 justify-start">
            <div className="w-8 h-8 rounded-full bg-forest text-white flex items-center justify-center text-sm shrink-0 select-none">
              🌳
            </div>
            <div className="p-3 bg-white border border-gray-100 rounded-2xl rounded-bl-xs text-xs shadow-3xs flex items-center gap-1.5 text-gray-500">
              <span className="w-1.5 h-1.5 bg-forest rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <span className="w-1.5 h-1.5 bg-forest rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <span className="w-1.5 h-1.5 bg-forest rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              <span className="ml-1 text-[10px] text-gray-400 italic">ArboBot está pensando...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggestion Chips */}
      <div className="px-3 py-2 bg-slate-50 border-t border-gray-100 overflow-x-auto flex gap-1.5 scrollbar-thin scrollbar-thumb-gray-200">
        {suggestionChips.map((chip, idx) => (
          <button
            key={idx}
            disabled={loading}
            onClick={() => handleSend(chip.query)}
            className="whitespace-nowrap px-2.5 py-1 text-[10px] font-medium text-forest hover:bg-forest/10 border border-forest/20 rounded-full transition-colors bg-white hover:text-forest select-none shrink-0"
          >
            {chip.label}
          </button>
        ))}
      </div>

      {/* Attached Image Preview bar */}
      {attachedImage && (
        <div className="px-4 py-2 bg-emerald-50 border-t border-emerald-100 flex items-center justify-between text-xs text-emerald-800 animate-slide-up">
          <div className="flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-forest" />
            <span className="font-semibold">Foto adjunta lista para analizar</span>
            <div className="h-6 w-6 rounded border border-emerald-200 overflow-hidden bg-white">
              <img src={attachedImage} className="h-full w-full object-cover" />
            </div>
          </div>
          <button onClick={removeAttachedImage} className="p-1 hover:bg-emerald-100 text-emerald-600 rounded-full">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Input area */}
      <div className="p-3 bg-white border-t border-gray-100 flex items-center gap-2">
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleImageFileChange}
          accept="image/*"
          className="hidden"
        />

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={loading}
          className="p-2 hover:bg-gray-100 text-gray-500 hover:text-forest rounded-lg transition-colors cursor-pointer shrink-0"
          title="Adjuntar foto de árbol u hoja"
        >
          <Paperclip className="w-4.5 h-4.5" />
        </button>

        <div className="flex-1 relative flex items-center">
          <textarea
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyPress}
            placeholder="Pregunta a ArboBot..."
            disabled={loading}
            className="w-full pl-3 pr-10 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-forest focus:border-transparent resize-none leading-normal"
          />
          <button
            type="button"
            onClick={toggleSpeech}
            className={`absolute right-2 p-1 rounded-md transition-colors ${
              isListening ? "bg-red-100 text-red-600 animate-pulse" : "text-gray-400 hover:text-forest"
            }`}
            title="Dictar por voz"
          >
            {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>
        </div>

        <button
          onClick={() => handleSend()}
          disabled={loading || (!input.trim() && !attachedImage)}
          className="p-2 bg-forest text-white rounded-lg hover:bg-forest-light transition-all shadow-xs flex items-center justify-center shrink-0 disabled:opacity-30 disabled:hover:bg-forest cursor-pointer"
        >
          <Send className="w-4 h-4" />
        </button>
      </div>

    </div>
  );
}
