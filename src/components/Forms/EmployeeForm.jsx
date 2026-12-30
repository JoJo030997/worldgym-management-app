import React, { useState, useEffect } from 'react';
import { useDatabase } from '../../context/DatabaseContext';

export default function EmployeeForm({ employee, onSuccess, onCancel }) {
  const { saveEmployee } = useDatabase();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('Employee');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (employee) {
      setName(employee.name || '');
      setEmail(employee.email || '');
      setRole(employee.role || 'Employee');
    }
  }, [employee]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Por favor, ingresa el nombre.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Por favor, ingresa un correo electrónico válido.');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      await saveEmployee({
        id: employee?.id,
        name: name.trim(),
        email: email.trim(),
        role
      });
      onSuccess();
    } catch (err) {
      console.error(err);
      setError('Error al guardar el empleado.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="p-3 bg-rose-500/10 border border-rose-500/25 rounded-lg text-xs font-semibold text-rose-400">
          {error}
        </div>
      )}

      {/* Nombre Completo */}
      <div>
        <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
          Nombre Completo *
        </label>
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="E.g., Juan Pérez"
          className="w-full h-10 px-3 bg-slate-950 border border-slate-800 rounded-lg text-xs font-medium text-slate-200 placeholder-slate-650 focus:outline-none focus:border-emerald-500/50 transition-colors"
        />
      </div>

      {/* Correo Electrónico */}
      <div>
        <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
          Correo Electrónico *
        </label>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="E.g., juan@gimnasio.com"
          className="w-full h-10 px-3 bg-slate-950 border border-slate-800 rounded-lg text-xs font-medium text-slate-200 placeholder-slate-650 focus:outline-none focus:border-emerald-500/50 transition-colors"
        />
      </div>

      {/* Rol / Permiso */}
      <div>
        <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
          Rol de Sistema *
        </label>
        <select
          value={role}
          onChange={(e) => setRole(e.target.value)}
          className="w-full h-10 px-3 bg-slate-950 border border-slate-800 rounded-lg text-xs font-medium text-slate-200 focus:outline-none focus:border-emerald-500/50 transition-colors cursor-pointer"
        >
          <option value="Employee" className="bg-slate-900">Empleado (Cajero, Registros)</option>
          <option value="Admin" className="bg-slate-900">Administrador (Control total, Anulaciones)</option>
        </select>
      </div>

      {/* Botones */}
      <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-800/80">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-lg text-xs transition-colors"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-lg text-xs disabled:opacity-50 disabled:cursor-not-allowed transition-all"
        >
          {isSubmitting ? 'Guardando...' : 'Guardar Empleado'}
        </button>
      </div>
    </form>
  );
}
