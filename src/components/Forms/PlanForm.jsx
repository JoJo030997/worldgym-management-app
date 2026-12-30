import React, { useState, useEffect } from 'react';
import { useDatabase } from '../../context/DatabaseContext';

export default function PlanForm({ plan, onSuccess, onCancel }) {
  const { savePlan } = useDatabase();

  const [name, setName] = useState('');
  const [durationDays, setDurationDays] = useState(30);
  const [price, setPrice] = useState('');
  const [archived, setArchived] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (plan) {
      setName(plan.name || '');
      setDurationDays(plan.durationDays || 30);
      setPrice(plan.price || '');
      setArchived(plan.archived || false);
    }
  }, [plan]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Por favor, ingresa el nombre del plan.');
      return;
    }
    if (!durationDays || isNaN(parseInt(durationDays, 10)) || parseInt(durationDays, 10) <= 0) {
      setError('Por favor, ingresa una duración en días válida (mayor a 0).');
      return;
    }
    if (!price || isNaN(parseFloat(price)) || parseFloat(price) < 0) {
      setError('Por favor, ingresa un precio válido.');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      await savePlan({
        id: plan?.id,
        name: name.trim(),
        durationDays: parseInt(durationDays, 10),
        price: parseFloat(price),
        archived
      });
      onSuccess();
    } catch (err) {
      console.error(err);
      setError('Error al guardar el plan de membresía.');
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

      {/* Nombre del Plan */}
      <div>
        <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
          Nombre del Plan *
        </label>
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="E.g., Mensualidad Estándar"
          className="w-full h-10 px-3 bg-slate-950 border border-slate-800 rounded-lg text-xs font-medium text-slate-200 placeholder-slate-600 focus:outline-none focus:border-emerald-500/50 transition-colors"
        />
      </div>

      {/* Duración (Días) */}
      <div>
        <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
          Duración del Plan (En Días) *
        </label>
        <input
          type="number"
          required
          min="1"
          value={durationDays}
          onChange={(e) => setDurationDays(e.target.value)}
          className="w-full h-10 px-3 bg-slate-950 border border-slate-800 rounded-lg text-xs font-medium text-slate-200 focus:outline-none focus:border-emerald-500/50 transition-colors"
        />
      </div>

      {/* Precio */}
      <div>
        <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
          Precio (Quetzales) *
        </label>
        <div className="relative">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500 text-xs font-semibold">
            Q
          </span>
          <input
            type="number"
            step="0.01"
            required
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="0.00"
            className="w-full h-10 pl-8 pr-3 bg-slate-950 border border-slate-800 rounded-lg text-xs font-medium text-slate-200 placeholder-slate-600 focus:outline-none focus:border-emerald-500/50 transition-colors"
          />
        </div>
      </div>

      {/* Archivado (Solo visible si editando) */}
      {plan && (
        <div className="flex items-center gap-3 py-2">
          <input
            type="checkbox"
            id="plan-archived"
            checked={archived}
            onChange={(e) => setArchived(e.target.checked)}
            className="w-4 h-4 bg-slate-950 border-slate-850 border rounded text-emerald-600 focus:ring-emerald-500/30 focus:ring-opacity-50 cursor-pointer"
          />
          <label htmlFor="plan-archived" className="text-xs font-semibold text-slate-300 cursor-pointer select-none">
            Archivar plan (No aparecerá para nuevos registros)
          </label>
        </div>
      )}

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
          {isSubmitting ? 'Guardando...' : 'Guardar Plan'}
        </button>
      </div>
    </form>
  );
}
