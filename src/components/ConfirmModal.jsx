import React from 'react';
import { AlertTriangle } from 'lucide-react';

export default function ConfirmModal({ 
  isOpen, 
  onClose, 
  onConfirm, 
  title, 
  message, 
  confirmText = 'Confirmar', 
  cancelText = 'Cancelar',
  type = 'danger' 
}) {
  if (!isOpen) return null;

  const btnColors = {
    danger: 'bg-rose-600 hover:bg-rose-500 text-white focus:ring-rose-500/50',
    warning: 'bg-amber-600 hover:bg-amber-500 text-white focus:ring-amber-500/50',
    info: 'bg-indigo-600 hover:bg-indigo-500 text-white focus:ring-indigo-500/50'
  };

  const borderColors = {
    danger: 'border-rose-500/35 bg-rose-500/5',
    warning: 'border-amber-500/35 bg-amber-500/5',
    info: 'border-indigo-500/35 bg-indigo-500/5'
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        onClick={onClose} 
        className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm transition-opacity"
      />

      {/* Modal Dialog */}
      <div className="relative w-full max-w-sm bg-slate-900 border border-slate-800 rounded-xl shadow-2xl p-6 overflow-hidden z-10 animate-in zoom-in-95 duration-200">
        {/* Header Icon */}
        <div className={`w-12 h-12 rounded-full border flex items-center justify-center mb-4 ${borderColors[type]}`}>
          <AlertTriangle className={`w-6 h-6 ${
            type === 'danger' ? 'text-rose-500' : (type === 'warning' ? 'text-amber-500' : 'text-indigo-500')
          }`} />
        </div>

        {/* Contents */}
        <h3 className="text-base font-bold text-slate-100 mb-2">{title}</h3>
        <p className="text-xs text-slate-400 leading-relaxed mb-6 whitespace-pre-wrap">{message}</p>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-2.5">
          <button
            onClick={onClose}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-lg text-xs transition-colors"
          >
            {cancelText}
          </button>
          <button
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={`px-3.5 py-2 font-semibold rounded-lg text-xs focus:ring-2 focus:outline-none transition-colors ${btnColors[type]}`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
