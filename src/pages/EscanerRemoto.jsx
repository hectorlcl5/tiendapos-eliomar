import { useEffect, useRef, useState } from "react";
import { Html5Qrcode, Html5QrcodeSupportedFormats } from "html5-qrcode";
import { Smartphone, Wifi, WifiOff, CheckCircle2 } from "lucide-react";
import { supabase } from "../services/supabase";

const playBeep = () => {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(1000, ctx.currentTime);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.12);
  } catch {
    // Continuar sin sonido si el navegador lo bloquea
  }
};

export default function EscanerRemoto() {
  const [isConnected, setIsConnected] = useState(false);
  const [lastCode, setLastCode] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const channelRef = useRef(null);
  const scannerRef = useRef(null);
  const lastScanTimeRef = useRef(0);

  // 1. Conectar al canal en tiempo real de Supabase
  useEffect(() => {
    const channel = supabase.channel("pos-escaner-remoto");

    channel.subscribe((status) => {
      setIsConnected(status === "SUBSCRIBED");
    });

    channelRef.current = channel;

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // 2. Encender la cámara en modo continuo (pistola)
  useEffect(() => {
    const html5QrCode = new Html5Qrcode("pistola-reader-box", {
      formatsToSupport: [
        Html5QrcodeSupportedFormats.EAN_13,
        Html5QrcodeSupportedFormats.EAN_8,
        Html5QrcodeSupportedFormats.UPC_A,
        Html5QrcodeSupportedFormats.UPC_E,
        Html5QrcodeSupportedFormats.CODE_128,
        Html5QrcodeSupportedFormats.CODE_39,
        Html5QrcodeSupportedFormats.QR_CODE,
      ],
      useBarCodeDetectorIfSupported: true,
      verbose: false,
    });

    scannerRef.current = html5QrCode;

    html5QrCode
      .start(
        { facingMode: "environment" },
        {
          fps: 15,
          qrbox: { width: 280, height: 120 },
          videoConstraints: {
            facingMode: "environment",
            width: { ideal: 1280 },
            height: { ideal: 720 },
            advanced: [{ focusMode: "continuous" }],
          },
        },
        (decodedText) => {
          const now = Date.now();
          // Pausa de 2 segundos entre lecturas para evitar envíos duplicados
          if (now - lastScanTimeRef.current < 2000) return;
          lastScanTimeRef.current = now;

          const code = decodedText.trim();
          playBeep();
          setLastCode(code);

          if (channelRef.current) {
            channelRef.current.send({
              type: "broadcast",
              event: "barcode_scanned",
              payload: { code },
            });
          }
        },
        () => {},
      )
      .catch(() => {
        setErrorMsg(
          "No se pudo abrir la cámara. Verifica los permisos del navegador y entra por tu enlace de Vercel (HTTPS).",
        );
      });

    return () => {
      if (scannerRef.current?.isScanning) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, []);

  return (
    <div className="max-w-md mx-auto space-y-4">
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-blue-600/20 border border-blue-500/30 rounded-xl text-blue-400">
            <Smartphone className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white">Modo Pistola</h1>
            <p className="text-xs text-gray-400">
              Envía códigos directo a la PC
            </p>
          </div>
        </div>

        <span
          className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full border ${
            isConnected
              ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
              : "bg-red-500/10 text-red-400 border-red-500/30"
          }`}
        >
          {isConnected ? (
            <Wifi className="w-3.5 h-3.5" />
          ) : (
            <WifiOff className="w-3.5 h-3.5" />
          )}
          {isConnected ? "Conectado" : "Conectando..."}
        </span>
      </div>

      {/* Visor de la cámara */}
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4">
        <div
          id="pistola-reader-box"
          className="w-full rounded-xl overflow-hidden bg-black min-h-[260px]"
        />
        {errorMsg ? (
          <p className="text-red-400 text-xs text-center mt-3">{errorMsg}</p>
        ) : (
          <p className="text-gray-400 text-xs text-center mt-3">
            Apunta al código de barras. Espera 2 segundos entre cada producto.
          </p>
        )}
      </div>

      {/* Último código enviado */}
      {lastCode && (
        <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-4 flex items-center gap-3">
          <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
          <div>
            <p className="text-xs text-emerald-300">
              Último código enviado a la PC:
            </p>
            <p className="text-lg font-mono font-bold text-white">{lastCode}</p>
          </div>
        </div>
      )}
    </div>
  );
}
