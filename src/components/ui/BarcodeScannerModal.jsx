import { useEffect, useRef, useState } from "react";
import { Html5Qrcode, Html5QrcodeSupportedFormats } from "html5-qrcode";
import { X, Camera } from "lucide-react";

// Sonido "bip" corto al detectar un código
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
  const scannerRef = useRef(null);
  const hasScannedRef = useRef(false);

  useEffect(() => {
    if (!isOpen) return;

    hasScannedRef.current = false;
    setErrorMsg("");

    const html5QrCode = new Html5Qrcode("barcode-reader-box", {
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
          if (hasScannedRef.current) return;
          hasScannedRef.current = true;
          playBeep();
          html5QrCode
            .stop()
            .catch(() => {})
            .finally(() => {
              onScanSuccess(decodedText.trim());
              onClose();
            });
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
  }, [isOpen, onClose, onScanSuccess]);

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
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Visor de la cámara */}
        <div className="p-4">
          <div
            id="barcode-reader-box"
            className="w-full rounded-xl overflow-hidden bg-black min-h-[240px]"
          />
          {errorMsg ? (
            <p className="text-red-400 text-xs text-center mt-3">{errorMsg}</p>
          ) : (
            <p className="text-gray-400 text-xs text-center mt-3">
              Apunta la cámara al código de barras del producto.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
