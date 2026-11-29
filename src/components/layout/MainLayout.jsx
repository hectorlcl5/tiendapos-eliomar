import { useState } from "react";
import { Outlet } from "react-router-dom";
import { Menu } from "lucide-react";
import Sidebar from "./Sidebar";

export default function MainLayout({ children }) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  return (
    <div className="flex h-screen bg-gray-950 text-white overflow-hidden">
      {/* Menú Lateral (Fijo en PC, deslizable en celular) */}
      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

      {/* Contenedor Derecho */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Barra Superior solo visible en celular */}
        <header className="md:hidden h-14 bg-gray-900 border-b border-gray-800 flex items-center justify-between px-4 shrink-0">
          <button
            onClick={() => setIsSidebarOpen(true)}
            className="p-2 -ml-2 rounded-lg text-gray-300 hover:text-white hover:bg-gray-800 transition-colors"
            aria-label="Abrir menú"
          >
            <Menu className="w-6 h-6" />
          </button>

          <div className="flex items-center gap-1.5">
            <span className="text-base font-extrabold text-white tracking-wide">
              Abasto
            </span>
            <span className="text-sm font-bold text-emerald-400 tracking-wider uppercase">
              Eliomar
            </span>
          </div>

          {/* Espacio vacío a la derecha para mantener el título centrado */}
          <div className="w-8" />
        </header>

        {/* Contenido Principal */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          {children || <Outlet />}
        </main>
      </div>
    </div>
  );
}
