import { useEffect, useRef, useState, useCallback } from "react";
import { Html5Qrcode, Html5QrcodeSupportedFormats } from "html5-qrcode";
import { X, Camera, RefreshCw } from "lucide-react";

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
    // Si el navegador bloquea el audio, continúa sin error
  }
};

export default function BarcodeScannerModal({
  isOpen,
  onClose,
  onScanSuccess,
}) {
  const [errorMsg, setErrorMsg] = useState("");
  const [detectedCode, setDetectedCode] = useState("");
  const [restartKey, setRestartKey] = useState(0);
  const scannerRef = useRef(null);
  const hasScannedRef = useRef(false);

  const handleRefocus = useCallback(async () => {
    setDetectedCode("");
    setErrorMsg("");
    hasScannedRef.current = false;
    if (scannerRef.current?.isScanning) {
      try {
        await scannerRef.current.stop();
      } catch {
        // Ignorar errores al detener para re-enfocar
      }
    }
    setRestartKey((prev) => prev + 1);
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    hasScannedRef.current = false;
    setErrorMsg("");
    setDetectedCode("");

    const html5QrCode = new Html5Qrcode("barcode-reader-box", {
      formatsToSupport: [
        Html5QrcodeSupportedFormats.EAN_13,
        Html5QrcodeSupportedFormats.EAN_8,
        Html5QrcodeSupportedFormats.UPC_A,
        Html5QrcodeSupportedFormats.UPC_E,
        Html5QrcodeSupportedFormats.CODE_128,
        Html5QrcodeSupportedFormats.CODE_39,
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
          if (hasScannedRef.current) return;
          hasScannedRef.current = true;
          const cleanCode = decodedText.trim();
          setDetectedCode(cleanCode);
          playBeep();

          setTimeout(() => {
            html5QrCode
              .stop()
              .catch(() => {})
              .finally(() => {
                onScanSuccess(cleanCode);
                onClose();
              });
          }, 250);
        },
        () => {},
      )
      .catch(() => {
        setErrorMsg(
          "No se pudo abrir la cámara. Verifica los permisos del navegador y que estés usando HTTPS.",
        );
      });

    return () => {
      if (scannerRef.current?.isScanning) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, [isOpen, restartKey, onClose, onScanSuccess]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden shadow-2xl">
        {/* Encabezado */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800">
          <div className="flex items-center gap-2 text-white font-bold">
            <Camera className="w-5 h-5 text-blue-400" />
            <span>Escanear Código de Barras</span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleRefocus}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-blue-400 hover:text-blue-300 bg-blue-500/10 hover:bg-blue-500/20 transition-colors"
              title="Re-enfocar cámara"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Re-enfocar</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Visor de la cámara */}
        <div className="p-4">
          <div
            id="barcode-reader-box"
            className="w-full rounded-xl overflow-hidden bg-black min-h-[240px]"
          />

          {detectedCode && (
            <p className="text-emerald-400 text-xs font-semibold text-center mt-3">
              Código leído: {detectedCode}
            </p>
          )}

          {errorMsg ? (
            <p className="text-red-400 text-xs text-center mt-3">{errorMsg}</p>
          ) : (
            !detectedCode && (
              <p className="text-gray-400 text-xs text-center mt-3">
                Mantén el código horizontal a unos 15–20 cm. Si se nubla, toca{" "}
                <span className="text-blue-400 font-medium">Re-enfocar</span>.
              </p>
            )
          )}
        </div>
      </div>
    </div>
  );
}
