import React from 'react';
import { useDatabase } from '../context/DatabaseContext';
import { 
  LayoutDashboard, 
  Users, 
  CreditCard, 
  TrendingUp, 
  Settings as SettingsIcon,
  ShieldAlert,
  LogOut
} from 'lucide-react';
import defaultLogo from '../assets/logo.webp';

export default function Sidebar({ activeTab, setActiveTab }) {
  const { settings, currentUser, logOut } = useDatabase();

  const prefetchRoute = (tabId) => {
    switch (tabId) {
      case 'dashboard':
        import('../pages/Dashboard');
        break;
      case 'members':
        import('../pages/Members');
        break;
      case 'plans':
        import('../pages/Plans');
        break;
      case 'reports':
        import('../pages/Reports');
        break;
      case 'settings':
        import('../pages/Settings');
        break;
      default:
        break;
    }
  };

  const navItems = [
    { id: 'dashboard', label: 'Tablero', icon: LayoutDashboard, minRole: 'Employee' },
    { id: 'members', label: 'Miembros', icon: Users, minRole: 'Employee' },
    { id: 'plans', label: 'Planes y Precios', icon: CreditCard, minRole: 'Employee' },
    { id: 'reports', label: 'Reportes de Caja', icon: TrendingUp, minRole: 'Employee' },
    { id: 'settings', label: 'Configuración', icon: SettingsIcon, minRole: 'Admin' }
  ];

  return (
    <aside className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col h-full shrink-0">
      {/* Brand area */}
      <div className="h-16 flex items-center px-6 border-b border-slate-800 gap-3">
        <div className="w-8 h-8 rounded-lg overflow-hidden border border-slate-800 flex items-center justify-center bg-slate-950">
          <img src={settings?.gymLogo || defaultLogo} alt="Logo" className="w-full h-full object-cover" />
        </div>
        <div>
          <h1 className="text-base font-bold tracking-wide text-white leading-tight truncate w-40">
            {settings?.gymName || 'World Gym'}
          </h1>
          <span className="text-[10px] text-slate-400 font-semibold tracking-wider uppercase block">
            Command Center
          </span>
        </div>
      </div>

      {/* Nav Menu */}
      <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isAllowed = item.minRole === 'Employee' || (currentUser?.role === 'Admin');

          if (!isAllowed) {
            return (
              <div 
                key={item.id} 
                className="flex items-center px-4 py-3 rounded-lg text-slate-600 gap-3 cursor-not-allowed opacity-50 select-none text-sm"
                title="Acceso Restringido (Solo Admin)"
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
                <ShieldAlert className="w-3 h-3 ml-auto text-slate-600" />
              </div>
            );
          }

          const isActive = activeTab === item.id;

          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              onMouseEnter={() => prefetchRoute(item.id)}
              className={`w-full flex items-center px-4 py-3 rounded-lg text-sm font-medium transition-all duration-250 gap-3 ${
                isActive 
                  ? 'bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 shadow-sm shadow-emerald-500/5' 
                  : 'text-slate-400 border border-transparent hover:bg-slate-800/50 hover:text-slate-200'
              }`}
            >
              <Icon className={`w-4 h-4 transition-colors ${isActive ? 'text-emerald-400' : 'text-slate-400'}`} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Current User Card & Logout button */}
      {currentUser && (
        <div className="p-4 border-t border-slate-800 bg-slate-950/30 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-slate-800 flex items-center justify-center font-bold text-slate-300 border border-slate-700">
              {currentUser.name.charAt(0)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-200 truncate">{currentUser.name}</p>
              <p className="text-[10px] text-slate-400 truncate">{currentUser.email}</p>
            </div>
            <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
              currentUser.role === 'Admin' 
                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                : 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
            }`}>
              {currentUser.role}
            </span>
          </div>

          <button
            onClick={logOut}
            className="w-full flex items-center justify-center gap-1.5 py-2 bg-slate-800 hover:bg-rose-500/10 border border-slate-700 hover:border-rose-500/35 text-slate-350 hover:text-rose-400 rounded-lg text-xs font-bold transition-all"
          >
            <LogOut className="w-3.5 h-3.5" />
            Cerrar Sesión
          </button>
        </div>
      )}
    </aside>
  );
}
