import React, { useState } from 'react';
import { useDatabase } from '../context/DatabaseContext';
import { Plus, Edit, Archive, CheckCircle, HelpCircle } from 'lucide-react';
import { formatCurrency } from '../utils/formatters';
import SlidingModal from '../components/SlidingModal';
import PlanForm from '../components/Forms/PlanForm';

export default function Plans() {
  const { plans, savePlan } = useDatabase();
  const [planFormOpen, setPlanFormOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(null);
  
  // Toggle to show/hide archived plans
  const [showArchived, setShowArchived] = useState(false);

  // Filter plans based on showArchived toggle
  const filteredPlans = plans.filter(p => showArchived ? true : !p.archived);

  const handleOpenAddPlan = () => {
    setSelectedPlan(null);
    setPlanFormOpen(true);
  };

  const handleOpenEditPlan = (plan) => {
    setSelectedPlan(plan);
    setPlanFormOpen(true);
  };

  const handleToggleArchive = async (plan) => {
    try {
      await savePlan({
        ...plan,
        archived: !plan.archived
      });
    } catch (err) {
      console.error('Error toggling plan archive state', err);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-white tracking-wide">Planes y Precios</h2>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Configura los planes de afiliación, precios y duraciones disponibles.
          </p>
        </div>
        <button
          onClick={handleOpenAddPlan}
          className="h-9 px-4 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Crear Plan
        </button>
      </div>

      {/* Controls */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <input
            type="checkbox"
            id="toggle-archived"
            checked={showArchived}
            onChange={(e) => setShowArchived(e.target.checked)}
            className="w-4 h-4 bg-slate-950 border-slate-850 border rounded text-emerald-600 focus:ring-emerald-500/30 focus:ring-opacity-50 cursor-pointer"
          />
          <label htmlFor="toggle-archived" className="text-xs font-semibold text-slate-300 cursor-pointer select-none">
            Mostrar planes archivados / inactivos
          </label>
        </div>
        
        <span className="text-[11px] text-slate-500 font-medium">
          {filteredPlans.length} {filteredPlans.length === 1 ? 'plan disponible' : 'planes disponibles'}
        </span>
      </div>

      {/* Grid of Plans */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {filteredPlans.length === 0 ? (
          <div className="col-span-full bg-slate-900 border border-slate-800 rounded-xl p-12 text-center text-slate-500 flex flex-col items-center justify-center space-y-2">
            <Archive className="w-8 h-8 opacity-25" />
            <p className="text-xs font-semibold">No se encontraron planes de membresía activos.</p>
          </div>
        ) : (
          filteredPlans.map((plan) => (
            <div 
              key={plan.id}
              className={`bg-slate-900 border rounded-xl p-5 flex flex-col justify-between shadow-sm relative transition-all duration-200 hover:translate-y-[-2px] ${
                plan.archived 
                  ? 'border-slate-800/60 opacity-60' 
                  : 'border-slate-800 hover:border-slate-750'
              }`}
            >
              {/* Badges / Header details */}
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-sm font-bold text-white truncate max-w-[180px]" title={plan.name}>
                    {plan.name}
                  </h3>
                  <span className="inline-block mt-1.5 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-slate-950 border border-slate-850 text-slate-400">
                    {plan.durationDays} {plan.durationDays === 1 ? 'Día' : 'Días'}
                  </span>
                </div>
                
                {plan.archived ? (
                  <span className="px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-slate-850 border border-slate-750 text-slate-500">
                    Archivado
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                    Activo
                  </span>
                )}
              </div>

              {/* Price Details */}
              <div className="my-3">
                <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Precio</span>
                <span className="text-xl font-extrabold text-white">
                  {formatCurrency(plan.price)}
                </span>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 pt-4 mt-4 border-t border-slate-800/80">
                <button
                  onClick={() => handleOpenEditPlan(plan)}
                  className="flex-1 py-2 bg-slate-800 hover:bg-slate-750 text-slate-350 hover:text-slate-200 rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-1 border border-slate-750"
                >
                  <Edit className="w-3.5 h-3.5" />
                  Editar
                </button>
                <button
                  onClick={() => handleToggleArchive(plan)}
                  className={`px-3 py-2 rounded-lg text-xs font-bold transition-colors flex items-center justify-center border ${
                    plan.archived 
                      ? 'bg-emerald-500/5 hover:bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                      : 'bg-rose-500/5 hover:bg-rose-500/10 text-rose-400 border-rose-500/20'
                  }`}
                  title={plan.archived ? 'Desarchivar Plan' : 'Archivar Plan'}
                >
                  {plan.archived ? <CheckCircle className="w-3.5 h-3.5" /> : <Archive className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Plan Form Modal */}
      <SlidingModal
        isOpen={planFormOpen}
        onClose={() => setPlanFormOpen(false)}
        title={selectedPlan ? 'Editar Plan de Membresía' : 'Crear Nuevo Plan de Membresía'}
      >
        <PlanForm
          plan={selectedPlan}
          onSuccess={() => setPlanFormOpen(false)}
          onCancel={() => setPlanFormOpen(false)}
        />
      </SlidingModal>
    </div>
  );
}
