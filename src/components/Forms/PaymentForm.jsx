import React, { useState, useEffect } from 'react';
import { useDatabase } from '../../context/DatabaseContext';
import { formatCurrency } from '../../utils/formatters';

export default function PaymentForm({ memberId, onSuccess, onCancel }) {
  const { members, plans, registerPayment } = useDatabase();

  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [amount, setAmount] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Filter out archived plans unless pre-selected
  const activePlans = plans.filter(p => !p.archived);

  useEffect(() => {
    if (memberId) {
      setSelectedMemberId(memberId);
      const member = members.find(m => m.id === memberId);
      if (member && member.planId) {
        setSelectedPlanId(member.planId);
        const plan = plans.find(p => p.id === member.planId);
        if (plan) {
          setAmount(plan.price.toString());
        }
      } else {
        const defaultPlan = activePlans[0];
        if (defaultPlan) {
          setSelectedPlanId(defaultPlan.id);
          setAmount(defaultPlan.price.toString());
        }
      }
    } else {
      const defaultMember = members[0];
      if (defaultMember) {
        setSelectedMemberId(defaultMember.id);
        if (defaultMember.planId) {
          setSelectedPlanId(defaultMember.planId);
          const plan = plans.find(p => p.id === defaultMember.planId);
          if (plan) {
            setAmount(plan.price.toString());
          }
        } else {
          const defaultPlan = activePlans[0];
          if (defaultPlan) {
            setSelectedPlanId(defaultPlan.id);
            setAmount(defaultPlan.price.toString());
          }
        }
      }
    }
  }, [memberId, members, plans]);

  // Handle plan change to auto-update amount field
  const handlePlanChange = (planId) => {
    setSelectedPlanId(planId);
    const plan = plans.find(p => p.id === planId);
    if (plan) {
      setAmount(plan.price.toString());
    } else {
      setAmount('');
    }
  };

  const handleMemberChange = (mId) => {
    setSelectedMemberId(mId);
    const member = members.find(m => m.id === mId);
    if (member && member.planId) {
      setSelectedPlanId(member.planId);
      const plan = plans.find(p => p.id === member.planId);
      if (plan) {
        setAmount(plan.price.toString());
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedMemberId) {
      setError('Por favor, selecciona un miembro.');
      return;
    }
    if (!selectedPlanId) {
      setError('Por favor, selecciona un plan.');
      return;
    }
    if (!amount || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
      setError('Por favor, ingresa un monto válido.');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      await registerPayment({
        memberId: selectedMemberId,
        planId: selectedPlanId,
        amount: parseFloat(amount)
      });
      onSuccess();
    } catch (err) {
      console.error(err);
      setError(err.message || 'Error al registrar el pago.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const currentMember = members.find(m => m.id === selectedMemberId);

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="p-3 bg-rose-500/10 border border-rose-500/25 rounded-lg text-xs font-semibold text-rose-400">
          {error}
        </div>
      )}

      {/* Miembro */}
      <div>
        <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
          Miembro
        </label>
        {memberId ? (
          <div className="w-full h-10 px-3 bg-slate-950 border border-slate-800 rounded-lg text-xs font-semibold text-slate-300 flex items-center">
            {currentMember?.name || 'Cargando...'}
          </div>
        ) : (
          <select
            value={selectedMemberId}
            onChange={(e) => handleMemberChange(e.target.value)}
            className="w-full h-10 px-3 bg-slate-950 border border-slate-800 rounded-lg text-xs font-medium text-slate-200 focus:outline-none focus:border-emerald-500/50 transition-colors cursor-pointer"
          >
            <option value="">Selecciona un miembro...</option>
            {members.map(m => (
              <option key={m.id} value={m.id} className="bg-slate-900">
                {m.name} ({m.phone}) - {m.status === 'Active' ? 'Activo' : 'Vencido'}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Plan de Membresía */}
      <div>
        <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
          Plan a Pagar
        </label>
        <select
          value={selectedPlanId}
          onChange={(e) => handlePlanChange(e.target.value)}
          className="w-full h-10 px-3 bg-slate-950 border border-slate-800 rounded-lg text-xs font-medium text-slate-200 focus:outline-none focus:border-emerald-500/50 transition-colors cursor-pointer"
        >
          <option value="">Selecciona un plan...</option>
          {activePlans.map(p => (
            <option key={p.id} value={p.id} className="bg-slate-900">
              {p.name} (Q {p.price} - {p.durationDays} días)
            </option>
          ))}
        </select>
      </div>

      {/* Monto Cobrado */}
      <div>
        <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
          Monto Cobrado (Quetzales)
        </label>
        <div className="relative">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500 text-xs font-semibold">
            Q
          </span>
          <input
            type="number"
            step="0.01"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            className="w-full h-10 pl-8 pr-3 bg-slate-950 border border-slate-800 rounded-lg text-xs font-medium text-slate-200 placeholder-slate-650 focus:outline-none focus:border-emerald-500/50 transition-colors"
          />
        </div>
      </div>

      {/* Info Expiration Preview */}
      {selectedPlanId && currentMember && (
        <div className="p-3 bg-slate-950 border border-slate-850 rounded-lg">
          <p className="text-[10px] text-slate-400 uppercase tracking-wider font-bold mb-1">
            Proyección del Vencimiento
          </p>
          <p className="text-xs text-emerald-400 font-semibold">
            Se actualizará la cuenta a Activa. La nueva fecha de vencimiento se extenderá en base a la duración del plan ({plans.find(p => p.id === selectedPlanId)?.durationDays} días).
          </p>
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
          {isSubmitting ? 'Registrando...' : 'Registrar Pago'}
        </button>
      </div>
    </form>
  );
}
