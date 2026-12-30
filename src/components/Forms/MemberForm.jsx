import React, { useState, useEffect } from 'react';
import { useDatabase } from '../../context/DatabaseContext';
import { format } from 'date-fns';

export default function MemberForm({ member, onSuccess, onCancel }) {
  const { plans, saveMember } = useDatabase();
  
  // Filter active plans + include current member's plan even if archived
  const activePlans = plans.filter(p => !p.archived || p.id === member?.planId);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [joinDate, setJoinDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [status, setStatus] = useState('Active');
  const [planId, setPlanId] = useState('');
  const [expirationDate, setExpirationDate] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (member) {
      setName(member.name || '');
      setPhone(member.phone || '');
      setJoinDate(member.joinDate || format(new Date(), 'yyyy-MM-dd'));
      setStatus(member.status || 'Active');
      setPlanId(member.planId || '');
      setExpirationDate(member.expirationDate || '');
    } else {
      // Default to first active plan if available
      const firstPlan = activePlans.find(p => !p.archived);
      if (firstPlan) {
        setPlanId(firstPlan.id);
      }
    }
  }, [member, plans]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) {
      setError('Por favor, completa el nombre y el número de teléfono.');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      const selectedPlan = plans.find(p => p.id === planId);
      const planName = selectedPlan ? selectedPlan.name : 'Ninguno';
      
      const payload = {
        id: member?.id,
        name: name.trim(),
        phone: phone.trim(),
        joinDate,
        status,
        planId,
        planName,
        expirationDate: expirationDate || format(new Date(), 'yyyy-MM-dd')
      };

      await saveMember(payload);
      onSuccess();
    } catch (err) {
      console.error(err);
      setError('Ocurrió un error al guardar el miembro.');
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

      {/* Nombre */}
      <div>
        <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
          Nombre Completo *
        </label>
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="E.g., Walter Sobchak"
          className="w-full h-10 px-3 bg-slate-950 border border-slate-800 rounded-lg text-xs font-medium text-slate-200 placeholder-slate-600 focus:outline-none focus:border-emerald-500/50 transition-colors"
        />
      </div>

      {/* Teléfono */}
      <div>
        <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
          Número de Teléfono * (Para WhatsApp)
        </label>
        <input
          type="tel"
          required
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="E.g., 50255551234"
          className="w-full h-10 px-3 bg-slate-950 border border-slate-800 rounded-lg text-xs font-medium text-slate-200 placeholder-slate-600 focus:outline-none focus:border-emerald-500/50 transition-colors"
        />
      </div>

      {/* Fecha Ingreso */}
      <div>
        <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
          Fecha de Ingreso
        </label>
        <input
          type="date"
          value={joinDate}
          onChange={(e) => setJoinDate(e.target.value)}
          className="w-full h-10 px-3 bg-slate-950 border border-slate-800 rounded-lg text-xs font-medium text-slate-200 focus:outline-none focus:border-emerald-500/50 transition-colors"
        />
      </div>

      {/* Estado */}
      <div>
        <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
          Estado Administrativo
        </label>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="w-full h-10 px-3 bg-slate-950 border border-slate-800 rounded-lg text-xs font-medium text-slate-200 focus:outline-none focus:border-emerald-500/50 transition-colors cursor-pointer"
        >
          <option value="Active" className="bg-slate-900">Activo (Control Automático)</option>
          <option value="Overdue" className="bg-slate-900">Vencido (Control Automático)</option>
          <option value="Inactive" className="bg-slate-900">Inactivo (Forzado)</option>
        </select>
      </div>

      {/* Plan de Membresía */}
      <div>
        <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
          Plan de Membresía Actual
        </label>
        <select
          value={planId}
          onChange={(e) => setPlanId(e.target.value)}
          className="w-full h-10 px-3 bg-slate-950 border border-slate-800 rounded-lg text-xs font-medium text-slate-200 focus:outline-none focus:border-emerald-500/50 transition-colors cursor-pointer"
        >
          <option value="" className="bg-slate-900">Sin Plan</option>
          {activePlans.map(p => (
            <option key={p.id} value={p.id} className="bg-slate-900">
              {p.name} (Q {p.price} - {p.durationDays}d) {p.archived ? '[Archivado]' : ''}
            </option>
          ))}
        </select>
      </div>

      {/* Fecha Expiración (Visible al Editar o para ajuste manual) */}
      <div>
        <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
          Fecha de Vencimiento de Membresía
        </label>
        <input
          type="date"
          value={expirationDate}
          onChange={(e) => setExpirationDate(e.target.value)}
          className="w-full h-10 px-3 bg-slate-950 border border-slate-800 rounded-lg text-xs font-medium text-slate-200 focus:outline-none focus:border-emerald-500/50 transition-colors"
        />
        <p className="text-[10px] text-slate-500 mt-1">
          La fecha se extenderá automáticamente cuando registre pagos.
        </p>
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
          {isSubmitting ? 'Guardando...' : 'Guardar Miembro'}
        </button>
      </div>
    </form>
  );
}
