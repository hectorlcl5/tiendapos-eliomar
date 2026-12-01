import { useState } from "react";
import {
  X,
  DollarSign,
  CreditCard,
  Smartphone,
  CheckCircle,
  Wallet,
  Send,
  MessageCircle,
  Copy,
  Check,
} from "lucide-react";
import { supabase } from "../../services/supabase";
import { useCartStore } from "../../store/cartStore";
import { usePosStore } from "../../store/posStore";
import { useConfigStore } from "../../store/configStore";

export default function CheckoutModal({ isOpen, onClose }) {
  const { cart, getSubtotal, getIvaTotal, getTotal, clearCart } =
    useCartStore();
  const { activeSession } = usePosStore();
  const { tasaBcv } = useConfigStore();

  const [selectedMethod, setSelectedMethod] = useState("bs_punto");
  const [isProcessing, setIsProcessing] = useState(false);
  const [success, setSuccess] = useState(false);
  const [wantsWhatsApp, setWantsWhatsApp] = useState(false);
  const [customerPhone, setCustomerPhone] = useState("");
  const [lastSaleReceipt, setLastSaleReceipt] = useState(null);
  const [copied, setCopied] = useState(false);

  const tasa = parseFloat(tasaBcv) || 1;
  const subtotalUsd = getSubtotal();
  const ivaUsd = getIvaTotal();
  const totalUsd = getTotal();

  const subtotalBs = subtotalUsd * tasa;
  const ivaBs = ivaUsd * tasa;
  const totalBs = totalUsd * tasa;

  const paymentMethods = [
    {
      id: "usd_efectivo",
      label: "$ Efectivo",
      icon: DollarSign,
      color: "text-emerald-400",
    },
    {
      id: "bs_efectivo",
      label: "Bs. Efectivo",
      icon: Wallet,
      color: "text-blue-400",
    },
    {
      id: "bs_punto",
      label: "Bs. Punto",
      icon: CreditCard,
      color: "text-purple-400",
    },
    {
      id: "bs_biopago",
      label: "Bs. Bio Pago",
      icon: CheckCircle,
      color: "text-orange-400",
    },
    {
      id: "bs_pagomovil",
      label: "Bs. Pago Móvil",
      icon: Smartphone,
      color: "text-pink-400",
    },
  ];

  // Formatear teléfono venezolano (ej. 04121234567 -> 584121234567)
  const formatVenezuelaPhone = (rawPhone) => {
    const digits = rawPhone.replace(/\D/g, "");
    if (!digits) return "";
    if (digits.startsWith("0")) {
      return "58" + digits.slice(1);
    }
    if (digits.length === 10 && digits.startsWith("4")) {
      return "58" + digits;
    }
    return digits;
  };

  const buildReceiptText = (receiptData) => {
    if (!receiptData) return "";
    const {
      fecha,
      items,
      subtotalBs,
      ivaBs,
      totalBs,
      totalUsd,
      tasa,
      metodoLabel,
    } = receiptData;

    const fechaStr = fecha.toLocaleDateString("es-VE");
    const horaStr = fecha.toLocaleTimeString("es-VE", {
      hour: "2-digit",
      minute: "2-digit",
    });

    const lineasProductos = items
      .map((item) => {
        const cantStr = item.es_granel
          ? `${Number(item.cantidad).toLocaleString("es-VE", { maximumFractionDigits: 3 })} Kg`
          : `${item.cantidad} x`;
        const totalLineaBs = (item.cantidad * item.precio_venta * tasa).toFixed(
          2,
        );
        const ivaTag = item.aplica_iva ? " (+IVA)" : "";
        return `• ${cantStr} ${item.descripcion}${ivaTag}: *Bs. ${totalLineaBs}*`;
      })
      .join("\n");

    return [
      `🧾 *ABASTO ELIOMAR*`,
      `Comprobante de Compra`,
      `📅 ${fechaStr} - ${horaStr}`,
      `--------------------------`,
      lineasProductos,
      `--------------------------`,
      `Subtotal: Bs. ${subtotalBs.toFixed(2)}`,
      ...(ivaBs > 0 ? [`IVA: Bs. ${ivaBs.toFixed(2)}`] : []),
      `*TOTAL: Bs. ${totalBs.toFixed(2)}*`,
      `Ref: $${totalUsd.toFixed(2)} _(Tasa BCV: Bs. ${tasa.toFixed(2)})_`,
      `💳 Pago: ${metodoLabel}`,
      `--------------------------`,
      `¡Gracias por su compra!`,
    ].join("\n");
  };

  const openWhatsAppReceipt = (receiptData, phoneInput) => {
    const mensaje = buildReceiptText(receiptData);
    if (!mensaje) return;

    const encodedText = encodeURIComponent(mensaje);
    const formattedPhone = formatVenezuelaPhone(phoneInput);
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

    if (isMobile) {
      const mobileUrl = formattedPhone
        ? `https://wa.me/${formattedPhone}?text=${encodedText}`
        : `https://wa.me/?text=${encodedText}`;
      window.open(mobileUrl, "_blank");
    } else {
      // En PC va directo a WhatsApp Web sin pantalla intermedia y reutiliza la misma pestaña
      const webUrl = formattedPhone
        ? `https://web.whatsapp.com/send?phone=${formattedPhone}&text=${encodedText}`
        : `https://web.whatsapp.com/send?text=${encodedText}`;
      window.open(webUrl, "pos_whatsapp_tab");
    }
  };

  const handleCopyReceipt = async () => {
    const mensaje = buildReceiptText(lastSaleReceipt);
    if (!mensaje) return;
    try {
      await navigator.clipboard.writeText(mensaje);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch (err) {
      console.error("No se pudo copiar:", err);
    }
  };

  const handlePayment = async () => {
    setIsProcessing(true);
    try {
      const { data: venta, error: ventaError } = await supabase
        .from("ventas")
        .insert([
          {
            sesion_id: activeSession.id,
            metodo_pago: selectedMethod,
            subtotal_usd: subtotalUsd,
            iva_usd: ivaUsd,
            iva_bs: ivaBs,
            total: totalUsd,
            tasa_bcv: tasa,
            total_bs: totalBs,
          },
        ])
        .select()
        .single();

      if (ventaError) throw ventaError;

      const itemsToInsert = cart.map((item) => ({
        venta_id: venta.id,
        producto_id: item.id,
        cantidad: item.cantidad,
        precio_unitario: item.precio_venta,
        subtotal: item.cantidad * item.precio_venta,
      }));

      const { error: itemsError } = await supabase
        .from("ventas_items")
        .insert(itemsToInsert);
      if (itemsError) throw itemsError;

      for (const item of cart) {
        const { data: prodData } = await supabase
          .from("productos")
          .select("stock_actual")
          .eq("id", item.id)
          .single();
        const nuevoStock = (prodData?.stock_actual || 0) - item.cantidad;
        await supabase
          .from("productos")
          .update({ stock_actual: nuevoStock })
          .eq("id", item.id);
      }

      const methodLabel =
        paymentMethods.find((m) => m.id === selectedMethod)?.label ||
        selectedMethod;

      const receiptSnapshot = {
        id: venta.id,
        fecha: new Date(),
        items: [...cart],
        subtotalBs,
        ivaBs,
        totalBs,
        totalUsd,
        tasa,
        metodoLabel: methodLabel,
      };

      setLastSaleReceipt(receiptSnapshot);
      setSuccess(true);
      clearCart();

      // Si el cliente pidió recibo antes de cobrar y ya dio su número, abre WhatsApp directo
      if (wantsWhatsApp && customerPhone.trim() !== "") {
        openWhatsAppReceipt(receiptSnapshot, customerPhone);
      }
    } catch (error) {
      console.error("Error al procesar el pago:", error.message);
      alert("Hubo un error al procesar la venta. Revisa la consola.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleClose = () => {
    setSuccess(false);
    setSelectedMethod("bs_punto");
    setWantsWhatsApp(false);
    setCustomerPhone("");
    setLastSaleReceipt(null);
    setCopied(false);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-gray-900 border border-gray-800 rounded-3xl p-8 w-full max-w-xl shadow-2xl relative my-4">
        {!success ? (
          <>
            <button
              onClick={onClose}
              className="absolute top-6 right-6 text-gray-500 hover:text-white"
            >
              <X className="w-6 h-6" />
            </button>

            <h2 className="text-3xl font-bold text-white mb-6 text-center">
              Confirmar Pago
            </h2>

            <div className="bg-gray-950 rounded-2xl p-5 mb-6 text-center border border-gray-800">
              <div className="flex justify-center gap-6 text-xs text-gray-400 mb-3 pb-3 border-b border-gray-800/80">
                <span>Subtotal: Bs. {subtotalBs.toFixed(2)}</span>
                <span className="text-amber-400">
                  IVA: Bs. {ivaBs.toFixed(2)}
                </span>
              </div>
              <p className="text-gray-400 text-sm mb-1">
                Monto total a cobrar (Bs.)
              </p>
              <p className="text-5xl font-bold text-blue-400 mb-2">
                Bs. {totalBs.toFixed(2)}
              </p>
              <p className="text-gray-500 font-medium">
                Ref: ${totalUsd.toFixed(2)}
              </p>
            </div>

            <p className="text-gray-300 font-medium mb-3">
              Selecciona el Método de Pago
            </p>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-5">
              {paymentMethods.map((method) => (
                <button
                  key={method.id}
                  onClick={() => setSelectedMethod(method.id)}
                  className={`flex flex-col items-center justify-center p-4 rounded-xl border-2 transition-all ${
                    selectedMethod === method.id
                      ? "border-blue-500 bg-blue-500/10 text-white"
                      : "border-gray-800 bg-gray-950 text-gray-400 hover:border-gray-700 hover:text-gray-300"
                  }`}
                >
                  <method.icon className={`w-6 h-6 mb-2 ${method.color}`} />
                  <span className="font-semibold text-xs text-center">
                    {method.label}
                  </span>
                </button>
              ))}
            </div>

            {/* Opción para elegir si el cliente desea recibo por WhatsApp */}
            <div className="bg-gray-950 border border-gray-800 rounded-2xl p-4 mb-6">
              <label className="flex items-center justify-between cursor-pointer">
                <div className="flex items-center gap-2.5">
                  <MessageCircle className="w-5 h-5 text-emerald-400" />
                  <span className="text-sm font-medium text-gray-200">
                    ¿El cliente desea recibo por WhatsApp?
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={wantsWhatsApp}
                  onChange={(e) => setWantsWhatsApp(e.target.checked)}
                  className="w-5 h-5 accent-emerald-500 rounded cursor-pointer"
                />
              </label>

              {wantsWhatsApp && (
                <div className="mt-3 pt-3 border-t border-gray-800">
                  <input
                    type="tel"
                    inputMode="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="Número de WhatsApp (ej. 04121234567)"
                    className="w-full bg-gray-900 border border-gray-700 text-white rounded-xl px-4 py-2.5 outline-none focus:border-emerald-500 transition-colors text-sm"
                  />
                </div>
              )}
            </div>

            <button
              onClick={handlePayment}
              disabled={isProcessing}
              className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-4 rounded-xl text-lg disabled:opacity-50 flex justify-center items-center transition-colors"
            >
              {isProcessing ? "Procesando..." : "Confirmar Venta"}
            </button>
          </>
        ) : (
          <div className="text-center py-8">
            <div className="bg-emerald-500/20 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="w-12 h-12 text-emerald-400" />
            </div>
            <h2 className="text-3xl font-bold text-white mb-2">
              ¡Venta Exitosa!
            </h2>
            <p className="text-gray-400 mb-6">
              Transacción procesada correctamente.
            </p>

            {/* Solo muestra los controles de WhatsApp si se marcó la opción (o un enlace discreto por si el cliente lo pide al final) */}
            {wantsWhatsApp ? (
              <div className="bg-gray-950 border border-gray-800 rounded-2xl p-4 mb-6 text-left space-y-3">
                <label className="block text-xs font-medium text-gray-400">
                  Número de WhatsApp del cliente
                </label>
                <input
                  type="tel"
                  inputMode="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="0414 / 0412 / 0424..."
                  className="w-full bg-gray-900 border border-gray-700 text-white rounded-xl px-4 py-3 outline-none focus:border-emerald-500 transition-colors text-sm"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      openWhatsAppReceipt(lastSaleReceipt, customerPhone)
                    }
                    className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition-colors shadow-lg shadow-emerald-600/20 text-sm"
                  >
                    <Send className="w-4 h-4" />
                    Abrir Chat
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyReceipt}
                    className="w-full bg-gray-800 hover:bg-gray-700 border border-gray-700 text-gray-200 font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition-colors text-sm"
                  >
                    {copied ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-400" />
                        <span className="text-emerald-400">¡Copiado!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        <span>Copiar Recibo</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setWantsWhatsApp(true)}
                className="text-emerald-400 hover:text-emerald-300 text-sm font-medium inline-flex items-center gap-1.5 mb-6 transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                Enviar recibo por WhatsApp
              </button>
            )}

            <button
              onClick={handleClose}
              className="w-full bg-gray-800 hover:bg-gray-700 text-white font-bold py-4 rounded-xl transition-colors"
            >
              Nueva Venta
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
