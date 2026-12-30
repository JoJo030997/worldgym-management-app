import React, { useState, useEffect } from 'react';
import { useDatabase } from '../context/DatabaseContext';
import { KeyRound, ShieldAlert, LifeBuoy } from 'lucide-react';
import defaultLogo from '../assets/logo.webp';

export default function Login() {
  const { employees, logIn, resetPinsWithCode, settings } = useDatabase();
  const [selectedUserId, setSelectedUserId] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [isRecovering, setIsRecovering] = useState(false);
  const [recoveryCodeInput, setRecoveryCodeInput] = useState('');

  useEffect(() => {
    if (employees && employees.length > 0) {
      setSelectedUserId(employees[0].id);
    }
  }, [employees]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!selectedUserId) {
      setError('Por favor, selecciona tu usuario.');
      return;
    }
    if (!pin.trim()) {
      setError('Por favor, ingresa tu código PIN.');
      return;
    }

    try {
      await logIn(selectedUserId, pin.trim());
    } catch (err) {
      setError(err.message || 'Código PIN incorrecto.');
    }
  };

  const handleRecover = async (e) => {
    e.preventDefault();
    setError('');

    if (!recoveryCodeInput.trim()) {
      setError('Por favor, ingresa el código de recuperación.');
      return;
    }

    try {
      const success = await resetPinsWithCode(recoveryCodeInput.trim());
      if (success) {
        window.location.reload();
      } else {
        setError('Código de recuperación inválido o incompatible con esta máquina.');
      }
    } catch (err) {
      setError('Error al procesar la recuperación.');
    }
  };

  // 1. Safeguard Empty Employees State (Deadlock prevention)
  if (!employees || employees.length === 0) {
    return (
      <div className="min-h-screen w-screen bg-slate-950 flex items-center justify-center p-4 select-none font-sans">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(229,62,62,0.06),transparent)] pointer-events-none" />
        <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-8 space-y-6 text-center relative z-10 animate-in zoom-in-95 duration-200">
          <ShieldAlert className="w-12 h-12 text-rose-500 mx-auto" />
          <h3 className="text-white text-base font-bold">No se registran Empleados</h3>
          <p className="text-xs text-slate-400">
            No se detectó ningún administrador o personal configurado en la base de datos local.
          </p>
          <button 
            onClick={() => {
              localStorage.removeItem('gym_auth');
              window.location.reload();
            }}
            className="w-full h-10 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg transition-all"
          >
            Reconfigurar Administrador Inicial
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-screen bg-slate-950 flex items-center justify-center p-4 select-none font-sans">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(229,62,62,0.06),transparent)] pointer-events-none" />
      
      <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-8 space-y-6 relative overflow-hidden z-10">
        
        {/* Gym Brand Header */}
        <div className="text-center space-y-2">
          <div className="w-20 h-20 rounded-xl overflow-hidden border border-slate-800 flex items-center justify-center mx-auto bg-slate-950">
            <img src={settings?.gymLogo || defaultLogo} alt="Logo" className="w-full h-full object-contain" />
          </div>
          <h2 className="text-lg font-extrabold text-white tracking-wide truncate max-w-[280px] mx-auto">
            {settings?.gymName || 'World Gym'}
          </h2>
          <p className="text-xs text-slate-400">
            {isRecovering ? 'Restablecer Seguridad' : 'Ingreso al Sistema Administrativo'}
          </p>
        </div>

        {error && (
          <div className="p-3 bg-rose-500/10 border border-rose-500/25 rounded-lg text-xs font-semibold text-rose-400 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {isRecovering ? (
          /* Recovery Mode form */
          <form onSubmit={handleRecover} className="space-y-4">
            <div>
              <label className="flex text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 items-center gap-1">
                <LifeBuoy className="w-3.5 h-3.5 text-amber-500" />
                Código de Recuperación Físico
              </label>
              <input
                type="text"
                required
                value={recoveryCodeInput}
                onChange={(e) => setRecoveryCodeInput(e.target.value)}
                placeholder="Ingresa el código de 16 caracteres"
                className="w-full h-10 px-3 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-center text-amber-400 focus:outline-none focus:border-amber-500/50 transition-colors uppercase tracking-wider"
              />
              <span className="text-[9px] text-slate-500 block mt-1.5 leading-normal">
                Ingresa el código que te fue provisto durante el setup inicial de esta máquina para borrar la configuración y volver a comenzar.
              </span>
            </div>

            <button
              type="submit"
              className="w-full h-10 bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold rounded-lg transition-all shadow-sm mt-4"
            >
              Confirmar Restablecimiento
            </button>

            <button
              type="button"
              onClick={() => {
                setIsRecovering(false);
                setError('');
              }}
              className="w-full text-center text-[10px] font-bold text-slate-450 hover:text-slate-300 transition-colors pt-2 block"
            >
              Cancelar y Regresar
            </button>
          </form>
        ) : (
          /* Standard Login form */
          <form onSubmit={handleSubmit} className="space-y-4">
            
            {/* User selector */}
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                Selecciona tu Usuario
              </label>
              <select
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
                className="w-full h-10 px-3 bg-slate-950 border border-slate-800 rounded-lg text-xs font-semibold text-slate-200 focus:outline-none focus:border-emerald-500/50 transition-colors cursor-pointer"
              >
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id} className="bg-slate-900 text-slate-200 font-medium">
                    {emp.name} ({emp.role})
                  </option>
                ))}
              </select>
            </div>

            {/* PIN Input */}
            <div>
              <label className="flex text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 items-center gap-1">
                <KeyRound className="w-3.5 h-3.5 text-emerald-500" />
                Código PIN de Acceso
              </label>
              <input
                type="password"
                required
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="••••"
                className="w-full h-10 px-3 bg-slate-950 border border-slate-800 rounded-lg text-xs font-medium text-slate-200 text-center tracking-widest focus:outline-none focus:border-emerald-500/50 transition-colors"
              />
            </div>

            {/* Submit */}
            <button
              type="submit"
              className="w-full h-10 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg transition-all shadow-sm shadow-emerald-600/10 mt-6"
            >
              Iniciar Sesión
            </button>

            <button
              type="button"
              onClick={() => {
                setIsRecovering(true);
                setError('');
              }}
              className="w-full text-center text-[10px] font-bold text-slate-450 hover:text-slate-350 transition-colors pt-3 block"
            >
              ¿Olvidaste tu código PIN?
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
