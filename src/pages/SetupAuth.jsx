/* eslint-disable no-unused-vars */
import { useState } from 'react';
import { useDatabase } from '../context/DatabaseContext';
import { KeyRound, ShieldAlert, ShieldCheck } from 'lucide-react';
import defaultLogo from '../assets/logo.webp';

export default function SetupAuth() {
  const { seedFirstAdmin, settings } = useDatabase();
  const [adminName, setAdminName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPin, setAdminPin] = useState('');
  const [employeePin, setEmployeePin] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const an = adminName.trim();
    const ae = adminEmail.trim();
    const ap = adminPin.trim();
    const ep = employeePin.trim();

    if (!an || !ae || !ap || !ep) {
      setError('Por favor, completa todos los campos requeridos.');
      return;
    }

    if (ap === ep) {
      setError('Los códigos PIN deben ser diferentes entre sí para mantener la seguridad.');
      return;
    }

    try {
      const code = await seedFirstAdmin(ap, ep, an, ae);
      setRecoveryCode(code);
    } catch (err) {
      setError(err.message || 'Error al configurar el sistema.');
    }
  };

  if (recoveryCode) {
    return (
      <div className="min-h-screen w-screen bg-slate-950 flex items-center justify-center p-4 select-none font-sans">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(16,185,129,0.06),transparent)] pointer-events-none" />
        
        <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-8 space-y-6 text-center relative z-10">
          <div className="w-16 h-16 rounded-full bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20 mx-auto">
            <ShieldCheck className="w-8 h-8 text-emerald-500" />
          </div>
          
          <div className="space-y-2">
            <h2 className="text-lg font-extrabold text-white tracking-wide">¡Configuración Exitosa!</h2>
            <p className="text-xs text-slate-400">
              El sistema se ha inicializado y tu cuenta de administrador ha sido creada.
            </p>
          </div>
          
          <div className="p-4 bg-amber-500/10 border border-amber-500/25 rounded-xl text-left space-y-2.5">
            <h3 className="text-xs font-bold text-amber-500 uppercase tracking-wider flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-amber-500" />
              Código de Recuperación Físico
            </h3>
            <p className="text-[10px] text-slate-400 leading-normal">
              Guarda este código en físico. Solo funcionará en este dispositivo específico y te permitirá restablecer los accesos si olvidas tus códigos PIN:
            </p>
            <div className="bg-slate-950 border border-slate-850 rounded-lg p-3 text-center select-text">
              <span className="font-mono text-base font-black text-amber-400 tracking-widest">{recoveryCode}</span>
            </div>
          </div>

          <button
            onClick={() => {
              window.location.reload();
            }}
            className="w-full h-10 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg transition-all shadow-sm shadow-emerald-600/10"
          >
            Ir al Inicio de Sesión
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-screen bg-slate-950 flex items-center justify-center p-4 select-none font-sans">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(229,62,62,0.06),transparent)] pointer-events-none" />
      
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-8 space-y-6 relative overflow-hidden z-10">
        
        {/* Brand/Security Header */}
        <div className="text-center space-y-2">
          <div className="w-20 h-20 rounded-xl overflow-hidden border border-slate-800 flex items-center justify-center mx-auto bg-slate-950">
            <img src={settings?.gymLogo || defaultLogo} alt="Logo" className="w-full h-full object-contain" />
          </div>
          <h2 className="text-lg font-extrabold text-white tracking-wide">Configuración de Seguridad</h2>
          <p className="text-xs text-slate-400 max-w-xs mx-auto">
            Crea el usuario administrador inicial y los códigos PIN para el ingreso.
          </p>
        </div>

        {error && (
          <div className="p-3 bg-rose-500/10 border border-rose-500/25 rounded-lg text-xs font-semibold text-rose-400 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          
          {/* Admin Credentials */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                Nombre de Admin
              </label>
              <input
                type="text"
                required
                value={adminName}
                onChange={(e) => setAdminName(e.target.value)}
                placeholder="Ej. Administrador"
                className="w-full h-10 px-3 bg-slate-950 border border-slate-800 rounded-lg text-xs font-medium text-slate-200 focus:outline-none focus:border-emerald-500/50 transition-colors"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                Correo Electrónico
              </label>
              <input
                type="email"
                required
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                placeholder="admin@worldgym.com"
                className="w-full h-10 px-3 bg-slate-950 border border-slate-800 rounded-lg text-xs font-medium text-slate-200 focus:outline-none focus:border-emerald-500/50 transition-colors"
              />
            </div>
          </div>

          <hr className="border-slate-800 my-4" />

          {/* Admin PIN */}
          <div>
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 flex items-center gap-1">
              <KeyRound className="w-3 h-3 text-emerald-500" />
              PIN de Administrador (Admin)
            </label>
            <input
              type="password"
              required
              value={adminPin}
              onChange={(e) => setAdminPin(e.target.value)}
              placeholder="Ej. 1234"
              className="w-full h-10 px-3 bg-slate-950 border border-slate-800 rounded-lg text-xs font-medium text-slate-200 focus:outline-none focus:border-emerald-500/50 transition-colors"
            />
            <span className="text-[9px] text-slate-500 block mt-1">
              Requerido para cuentas con permisos totales de modificación y reportes.
            </span>
          </div>

          {/* Employee PIN */}
          <div>
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 flex items-center gap-1">
              <KeyRound className="w-3 h-3 text-indigo-500" />
              PIN de Empleados (Cajeros)
            </label>
            <input
              type="password"
              required
              value={employeePin}
              onChange={(e) => setEmployeePin(e.target.value)}
              placeholder="Ej. 5678"
              className="w-full h-10 px-3 bg-slate-950 border border-slate-800 rounded-lg text-xs font-medium text-slate-200 focus:outline-none focus:border-emerald-500/50 transition-colors"
            />
            <span className="text-[9px] text-slate-500 block mt-1">
              Requerido para cajeros y personal de registro básico.
            </span>
          </div>

          {/* Submit */}
          <button
            type="submit"
            className="w-full h-10 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg transition-all shadow-sm shadow-emerald-600/10 mt-6"
          >
            Guardar y Continuar
          </button>
        </form>
      </div>
    </div>
  );
}
