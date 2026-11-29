import { Link, useLocation } from "react-router-dom";
import { useAuthStore } from "../../store/authStore";
import {
  Home,
  ShoppingCart,
  Package,
  Users,
  LogOut,
  UserCircle,
  BarChart3,
  X,
  Smartphone,
} from "lucide-react";

export default function Sidebar({ isOpen, onClose }) {
  const location = useLocation();
  const { profile, logout } = useAuthStore();

  const navLinks = [
    { name: "Inicio", path: "/", icon: Home, show: true },
    { name: "Ventas", path: "/ventas", icon: ShoppingCart, show: true },
    { name: "Reportes", path: "/reportes", icon: BarChart3, show: true },
    { name: "Productos", path: "/productos", icon: Package, show: true },
    { name: "Modo Pistola", path: "/escaner", icon: Smartphone, show: true },
    {
      name: "Usuarios",
      path: "/usuarios",
      icon: Users,
      show: profile?.rol === "admin",
    },
  ];

  return (
    <>
      {/* Fondo oscuro semitransparente solo en celular cuando el menú está abierto */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-black/60 z-40 md:hidden backdrop-blur-xs"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-gray-900 border-r border-gray-800 flex flex-col h-screen text-gray-300 transform transition-transform duration-300 ease-in-out md:static md:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Logo */}
        <div className="h-20 flex items-center justify-between px-5 border-b border-gray-800">
          <div className="flex items-center">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-500/20 to-blue-500/20 border border-emerald-500/30 flex items-center justify-center mr-3 shrink-0 shadow-lg shadow-emerald-950/40">
              <svg
                viewBox="0 0 48 48"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="w-8 h-8"
              >
                <rect
                  x="8"
                  y="20"
                  width="32"
                  height="20"
                  rx="3"
                  fill="#1E293B"
                  stroke="#38BDF8"
                  strokeWidth="2.5"
                />
                <rect
                  x="13"
                  y="27"
                  width="9"
                  height="13"
                  rx="1.5"
                  fill="#10B981"
                />
                <circle cx="19.5" cy="33.5" r="1" fill="#ECFDF5" />
                <rect
                  x="26"
                  y="27"
                  width="9"
                  height="7"
                  rx="1.5"
                  fill="#38BDF8"
                />
                <path
                  d="M6 14L10 8H38L42 14V18C42 20.2091 40.2091 22 38 22C35.7909 22 34 20.2091 34 18C34 20.2091 32.2091 22 30 22C27.7909 22 26 20.2091 26 18C26 20.2091 24.2091 22 22 22C19.7909 22 18 20.2091 18 18C18 20.2091 16.2091 22 14 22C11.7909 22 10 20.2091 10 18C10 20.2091 8.20914 22 6 22V14Z"
                  fill="#F97316"
                />
                <path
                  d="M14 8H20L18 18C18 20.2091 16.2091 22 14 22C11.7909 22 10 20.2091 10 18L14 8Z"
                  fill="#FACC15"
                />
                <path
                  d="M28 8H34L34 18C34 20.2091 32.2091 22 30 22C27.7909 22 26 20.2091 26 18L28 8Z"
                  fill="#FACC15"
                />
              </svg>
            </div>
            <div className="leading-tight">
              <h1 className="text-lg font-extrabold text-white tracking-wide">
                Abasto
              </h1>
              <span className="text-sm font-bold text-emerald-400 tracking-wider uppercase">
                Eliomar
              </span>
            </div>
          </div>

          {/* Botón cerrar (X) solo visible en celular */}
          <button
            onClick={onClose}
            className="md:hidden p-2 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
            aria-label="Cerrar menú"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Enlaces de Navegación */}
        <nav className="flex-1 px-4 py-6 space-y-2 overflow-y-auto">
          {navLinks
            .filter((link) => link.show)
            .map((link) => {
              const Icon = link.icon;
              const isActive = location.pathname === link.path;

              return (
                <Link
                  key={link.path}
                  to={link.path}
                  onClick={onClose}
                  className={`flex items-center px-4 py-3 rounded-xl transition-all duration-200 ${
                    isActive
                      ? "bg-blue-600/10 text-blue-400 border border-blue-500/20 font-semibold"
                      : "hover:bg-gray-800/60 hover:text-white"
                  }`}
                >
                  <Icon
                    className={`w-5 h-5 mr-3 ${isActive ? "text-blue-400" : "text-gray-400"}`}
                  />
                  {link.name}
                </Link>
              );
            })}
        </nav>

        {/* Perfil y Cerrar Sesión */}
        <div className="p-4 border-t border-gray-800 space-y-3">
          <div className="flex items-center px-2">
            <UserCircle className="w-9 h-9 text-gray-500 mr-3 shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white truncate">
                {profile?.nombre_completo || "Usuario"}
              </p>
              <p className="text-xs text-gray-500 capitalize">
                {profile?.rol || "vendedor"}
              </p>
            </div>
          </div>

          <button
            onClick={logout}
            className="w-full flex items-center justify-center px-4 py-2.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 text-sm font-semibold transition-colors"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Cerrar Sesión
          </button>
        </div>
      </aside>
    </>
  );
}
