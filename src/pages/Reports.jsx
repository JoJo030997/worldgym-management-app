import React, { useState } from 'react';
import { useDatabase } from '../context/DatabaseContext';
import { 
  TrendingUp, 
  Calendar, 
  XOctagon, 
  ChevronLeft, 
  ChevronRight, 
  User,
  ShieldAlert
} from 'lucide-react';
import { formatCurrency, formatDate } from '../utils/formatters';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid 
} from 'recharts';
import { subDays, eachDayOfInterval, format, parseISO } from 'date-fns';
import ConfirmModal from '../components/ConfirmModal';

// Custom Chart Tooltip
const CustomTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-slate-900 border border-slate-850 p-2.5 rounded-lg shadow-xl">
        <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Fecha: {payload[0].payload.fecha}</p>
        <p className="text-xs text-emerald-400 font-extrabold mt-0.5">
          Recaudado: {formatCurrency(payload[0].value)}
        </p>
      </div>
    );
  }
  return null;
};

export default function Reports() {
  const { payments, voidPayment, currentUser } = useDatabase();
  const [confirmVoidOpen, setConfirmVoidOpen] = useState(false);
  const [paymentToVoid, setPaymentToVoid] = useState(null);

  // Pagination State for Ledger
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  const today = new Date();
  
  // 1. Generate 30 days of data for the chart
  const last30Days = eachDayOfInterval({
    start: subDays(today, 29),
    end: today
  });

  const chartData = last30Days.map((day) => {
    const dayStr = format(day, 'yyyy-MM-dd');
    const dayLabel = format(day, 'dd/MM');
    
    // Sum all non-voided payments on this day
    const daySum = payments
      .filter((p) => {
        if (p.voided) return false;
        // Compare dates (ignoring time)
        return p.date.split(' ')[0] === dayStr;
      })
      .reduce((sum, p) => sum + p.amount, 0);

    return {
      fecha: dayLabel,
      Ingreso: daySum
    };
  });

  // 2. Calculations
  const totalRevenue30Days = chartData.reduce((sum, d) => sum + d.Ingreso, 0);
  const transactionCount = payments.filter(p => !p.voided).length;

  // 3. Paginate Ledger
  const totalPages = Math.ceil(payments.length / itemsPerPage) || 1;
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentPayments = payments.slice(startIndex, startIndex + itemsPerPage);

  const handleOpenVoidConfirm = (payment) => {
    if (currentUser?.role !== 'Admin') return;
    setPaymentToVoid(payment);
    setConfirmVoidOpen(true);
  };

  const handleVoidSubmit = async () => {
    if (paymentToVoid) {
      await voidPayment(paymentToVoid.id);
      setPaymentToVoid(null);
    }
  };



  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-base font-bold text-white tracking-wide">Reportes de Caja</h2>
        <p className="text-[11px] text-slate-500 mt-0.5">
          Monitorea los ingresos generados e inspecciona el historial cronológico de caja.
        </p>
      </div>

      {/* Stats bar */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex items-center justify-between shadow-sm">
          <div className="space-y-1">
            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Recaudación (Últimos 30 días)</span>
            <span className="text-2xl font-extrabold text-white">
              {formatCurrency(totalRevenue30Days)}
            </span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
            <TrendingUp className="w-5 h-5 text-emerald-500" />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex items-center justify-between shadow-sm">
          <div className="space-y-1">
            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Transacciones Activas</span>
            <span className="text-2xl font-extrabold text-white">{transactionCount}</span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
            <Calendar className="w-5 h-5 text-indigo-500" />
          </div>
        </div>
      </div>

      {/* Chart Visualization */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
        <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider mb-4 flex items-center gap-1.5">
          <TrendingUp className="w-4 h-4 text-emerald-500" />
          Tendencia de Ingresos Diarios (Últimos 30 Días)
        </h3>
        
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorIngreso" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#e53e3e" stopOpacity={0.15}/>
                  <stop offset="95%" stopColor="#e53e3e" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.3} />
              <XAxis 
                dataKey="fecha" 
                stroke="#64748b" 
                fontSize={10} 
                tickLine={false} 
                axisLine={false} 
              />
              <YAxis 
                stroke="#64748b" 
                fontSize={10} 
                tickLine={false} 
                axisLine={false} 
                tickFormatter={(value) => `Q${value}`}
              />
              <Tooltip content={<CustomTooltip />} />
              <Area 
                type="monotone" 
                dataKey="Ingreso" 
                stroke="#e53e3e" 
                strokeWidth={2}
                fillOpacity={1} 
                fill="url(#colorIngreso)" 
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* chronological ledger */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800 bg-slate-900/60">
          <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider">Historial del Libro de Caja</h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-950/40 border-b border-slate-800/80">
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">ID Pago</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Miembro</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Fecha / Hora</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Plan Adquirido</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Monto</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Cajero</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-xs">
              {currentPayments.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-6 py-12 text-center text-slate-550">
                    No se registran transacciones de pago en el historial.
                  </td>
                </tr>
              ) : (
                currentPayments.map((payment) => (
                  <tr 
                    key={payment.id} 
                    className={`hover:bg-slate-800/20 transition-colors ${payment.voided ? 'text-slate-600 bg-slate-950/30' : ''}`}
                  >
                    <td className="px-6 py-4 font-mono font-bold text-[10px] text-slate-500">
                      {payment.id.substring(0, 12)}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`font-bold ${payment.voided ? 'line-through text-slate-550' : 'text-slate-200'}`}>
                        {payment.memberName}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-400">{payment.date}</td>
                    <td className="px-6 py-4 font-semibold text-slate-450">{payment.planName}</td>
                    <td className="px-6 py-4 font-bold text-slate-200">
                      {payment.voided ? (
                        <span className="line-through text-slate-550">{formatCurrency(payment.amount)}</span>
                      ) : (
                        formatCurrency(payment.amount)
                      )}
                    </td>
                    <td className="px-6 py-4 text-slate-400 font-medium">
                      <div className="flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        <span className="truncate max-w-[80px]">{payment.cashierName}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      {payment.voided ? (
                        <span className="px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-rose-500/10 border border-rose-500/25 text-rose-400">
                          Anulado
                        </span>
                      ) : currentUser?.role === 'Admin' ? (
                        <button
                          onClick={() => handleOpenVoidConfirm(payment)}
                          className="px-2.5 py-1 bg-slate-800 hover:bg-rose-500/15 border border-slate-700 hover:border-rose-500/40 rounded-lg text-slate-300 hover:text-rose-400 font-bold transition-all text-[10px] flex items-center gap-1 ml-auto"
                        >
                          <XOctagon className="w-3.5 h-3.5" />
                          Anular
                        </button>
                      ) : (
                        <span 
                          className="px-2.5 py-1 bg-slate-800/40 border border-slate-800/65 rounded-lg text-slate-650 font-bold text-[10px] inline-flex items-center gap-1 cursor-not-allowed opacity-50 select-none ml-auto"
                          title="Anulación (Restringido - Solo Admin)"
                        >
                          <ShieldAlert className="w-3.5 h-3.5" />
                          Bloqueado
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-6 py-4 bg-slate-950/20 border-t border-slate-800/80 flex items-center justify-between">
            <button
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed text-slate-300 font-semibold rounded-lg text-xs transition-colors flex items-center gap-1"
            >
              <ChevronLeft className="w-4 h-4" />
              Anterior
            </button>
            <span className="text-xs text-slate-400 font-medium">
              Página {currentPage} de {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed text-slate-300 font-semibold rounded-lg text-xs transition-colors flex items-center gap-1"
            >
              Siguiente
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Void Payment Confirmation */}
      <ConfirmModal
        isOpen={confirmVoidOpen}
        onClose={() => setConfirmVoidOpen(false)}
        onConfirm={handleVoidSubmit}
        title="¿Anular cobro de membresía?"
        message={`¿Estás seguro de que deseas anular el pago de ${paymentToVoid?.memberName} por ${formatCurrency(paymentToVoid?.amount)}? Esto reajustará el vencimiento del miembro y registrará un registro en la auditoría.`}
        confirmText="Anular Pago"
        cancelText="Conservar Transacción"
        type="warning"
      />
    </div>
  );
}
