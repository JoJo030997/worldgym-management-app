import React, { useState } from 'react';
import { useDatabase } from '../context/DatabaseContext';
import { 
  Users, 
  AlertOctagon, 
  Clock, 
  TrendingUp, 
  MessageSquare,
  CreditCard,
  Search
} from 'lucide-react';
import { formatCurrency, formatDate } from '../utils/formatters';
import { getWhatsAppLink, getOverdueMessage, getUpcomingMessage } from '../utils/whatsapp';
import { differenceInCalendarDays, parseISO, isSameDay, format } from 'date-fns';
import SlidingModal from '../components/SlidingModal';
import PaymentForm from '../components/Forms/PaymentForm';

export default function Dashboard({ searchQuery }) {
  const { members, payments, settings, getComputedStatus } = useDatabase();
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [selectedMemberId, setSelectedMemberId] = useState('');

  const today = new Date();
  const todayStr = format(today, 'yyyy-MM-dd');
  
  // 1. Calculate computed states for all members to ensure real-time accuracy
  const processedMembers = members.map(member => ({
    ...member,
    computedStatus: getComputedStatus(member.expirationDate, member.status)
  }));

  // 2. Metrics calculations
  const totalActive = processedMembers.filter(m => m.computedStatus === 'Active').length;
  const totalOverdue = processedMembers.filter(m => m.computedStatus === 'Overdue').length;
  
  const expiringToday = processedMembers.filter(m => {
    if (m.status === 'Inactive') return false;
    return m.expirationDate === todayStr;
  }).length;

  const currentMonthRevenue = payments
    .filter(p => {
      if (p.voided) return false;
      // Filter by current month & year
      const payDate = parseISO(p.date.split(' ')[0]);
      return payDate.getMonth() === today.getMonth() && payDate.getFullYear() === today.getFullYear();
    })
    .reduce((sum, p) => sum + p.amount, 0);

  // 3. Search filter helper
  const matchesSearch = (member) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return member.name.toLowerCase().includes(q) || member.phone.includes(q);
  };

  // 4. Overdue Members List (sorted by most days overdue)
  const overdueList = processedMembers
    .filter(m => m.computedStatus === 'Overdue' && matchesSearch(m))
    .map(m => {
      const expDate = parseISO(m.expirationDate);
      const daysOverdue = differenceInCalendarDays(today, expDate);
      return { ...m, daysOverdue };
    })
    .sort((a, b) => b.daysOverdue - a.daysOverdue);

  // 5. Upcoming Expirations List (vence en los próximos 7 días, excluyendo hoy)
  const upcomingList = processedMembers
    .filter(m => {
      if (m.computedStatus !== 'Active') return false;
      const expDate = parseISO(m.expirationDate);
      const daysLeft = differenceInCalendarDays(expDate, today);
      return daysLeft > 0 && daysLeft <= 7 && matchesSearch(m);
    })
    .map(m => {
      const expDate = parseISO(m.expirationDate);
      const daysLeft = differenceInCalendarDays(expDate, today);
      return { ...m, daysLeft };
    })
    .sort((a, b) => a.daysLeft - b.daysLeft);

  const handleOpenPayment = (memberId) => {
    setSelectedMemberId(memberId);
    setPaymentModalOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
        {/* Active Members KPI */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex items-center justify-between shadow-sm scroll-animated-card">
          <div className="space-y-1">
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Activos</p>
            <h3 className="text-2xl font-bold text-white leading-none">{totalActive}</h3>
            <span className="text-[10px] text-slate-500 font-medium">Membresías al día</span>
          </div>
          <div className="w-12 h-12 rounded-lg bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20">
            <Users className="w-6 h-6 text-emerald-500" />
          </div>
        </div>

        {/* Overdue Members KPI */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex items-center justify-between shadow-sm scroll-animated-card">
          <div className="space-y-1">
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Vencidos</p>
            <h3 className="text-2xl font-bold text-white leading-none">{totalOverdue}</h3>
            <span className="text-[10px] text-rose-500 font-medium flex items-center gap-0.5">
              Requieren atención
            </span>
          </div>
          <div className="w-12 h-12 rounded-lg bg-rose-500/10 flex items-center justify-center border border-rose-500/20">
            <AlertOctagon className="w-6 h-6 text-rose-500" />
          </div>
        </div>

        {/* Expiring Today KPI */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex items-center justify-between shadow-sm scroll-animated-card">
          <div className="space-y-1">
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Vencen Hoy</p>
            <h3 className="text-2xl font-bold text-white leading-none">{expiringToday}</h3>
            <span className="text-[10px] text-slate-500 font-medium">Expiran a medianoche</span>
          </div>
          <div className="w-12 h-12 rounded-lg bg-amber-500/10 flex items-center justify-center border border-amber-500/20">
            <Clock className="w-6 h-6 text-amber-500" />
          </div>
        </div>

        {/* Revenue KPI */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex items-center justify-between shadow-sm scroll-animated-card">
          <div className="space-y-1">
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Caja del Mes</p>
            <h3 className="text-2xl font-bold text-white leading-none">
              {formatCurrency(currentMonthRevenue)}
            </h3>
            <span className="text-[10px] text-slate-500 font-medium">Ingresos brutos del mes</span>
          </div>
          <div className="w-12 h-12 rounded-lg bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20">
            <TrendingUp className="w-6 h-6 text-indigo-500" />
          </div>
        </div>
      </div>

      {/* Alert Lists Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Pagos Vencidos Section */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl flex flex-col h-[480px]">
          <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/60 rounded-t-xl">
            <div>
              <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                <AlertOctagon className="w-4 h-4 text-rose-500" />
                Pagos Vencidos ({overdueList.length})
              </h4>
              <p className="text-[10px] text-slate-500 font-medium mt-0.5">
                Membresías expiradas ordenadas por días transcurridos.
              </p>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
            {overdueList.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-550 space-y-2">
                <Users className="w-8 h-8 opacity-20" />
                <p className="text-xs font-medium">No hay pagos vencidos {searchQuery ? 'coincidentes' : ''}</p>
              </div>
            ) : (
              overdueList.map((member) => {
                const waMessage = getOverdueMessage(member.name, formatDate(member.expirationDate), settings?.gymName);
                const waLink = getWhatsAppLink(member.phone, waMessage);

                return (
                  <div 
                    key={member.id}
                    className="p-3 bg-slate-950 border border-slate-850 hover:border-slate-800 rounded-lg flex items-center justify-between transition-colors"
                  >
                    <div>
                      <h5 className="text-xs font-bold text-slate-200">{member.name}</h5>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[10px] text-rose-500 font-semibold bg-rose-550/5 border border-rose-550/10 px-1.5 py-0.5 rounded">
                          Vencido hace {member.daysOverdue} {member.daysOverdue === 1 ? 'día' : 'días'}
                        </span>
                        <span className="text-[10px] text-slate-400 font-medium">
                          ({formatDate(member.expirationDate)})
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <a 
                        href={waLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 bg-slate-800 hover:bg-emerald-500/10 border border-slate-700 hover:border-emerald-500/30 rounded-lg text-slate-300 hover:text-emerald-400 transition-colors"
                        title="Enviar Recordatorio por WhatsApp"
                      >
                        <MessageSquare className="w-4 h-4" />
                      </a>
                      <button
                        onClick={() => handleOpenPayment(member.id)}
                        className="px-3 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg text-xs transition-colors flex items-center gap-1"
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        Pagar
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Próximos a Vencer Section */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl flex flex-col h-[480px]">
          <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/60 rounded-t-xl">
            <div>
              <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-amber-500" />
                Próximos a Vencer ({upcomingList.length})
              </h4>
              <p className="text-[10px] text-slate-500 font-medium mt-0.5">
                Membresías activas que expiran en los próximos 7 días.
              </p>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
            {upcomingList.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-550 space-y-2">
                <Clock className="w-8 h-8 opacity-20" />
                <p className="text-xs font-medium">No hay membresías próximas a vencer {searchQuery ? 'coincidentes' : ''}</p>
              </div>
            ) : (
              upcomingList.map((member) => {
                const waMessage = getUpcomingMessage(member.name, formatDate(member.expirationDate), member.daysLeft, settings?.gymName);
                const waLink = getWhatsAppLink(member.phone, waMessage);

                return (
                  <div 
                    key={member.id}
                    className="p-3 bg-slate-950 border border-slate-850 hover:border-slate-800 rounded-lg flex items-center justify-between transition-colors"
                  >
                    <div>
                      <h5 className="text-xs font-bold text-slate-200">{member.name}</h5>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[10px] text-amber-500 font-semibold bg-amber-550/5 border border-amber-550/10 px-1.5 py-0.5 rounded">
                          Vence en {member.daysLeft} {member.daysLeft === 1 ? 'día' : 'días'}
                        </span>
                        <span className="text-[10px] text-slate-400 font-medium">
                          ({formatDate(member.expirationDate)})
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <a 
                        href={waLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 bg-slate-800 hover:bg-emerald-500/10 border border-slate-700 hover:border-emerald-500/30 rounded-lg text-slate-300 hover:text-emerald-400 transition-colors"
                        title="Enviar recordatorio amistoso"
                      >
                        <MessageSquare className="w-4 h-4" />
                      </a>
                      <button
                        onClick={() => handleOpenPayment(member.id)}
                        className="px-3 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg text-xs transition-colors flex items-center gap-1"
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        Renovar
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

      </div>

      {/* Register Payment Modal */}
      <SlidingModal
        isOpen={paymentModalOpen}
        onClose={() => setPaymentModalOpen(false)}
        title="Registrar Cobro de Mensualidad"
      >
        <PaymentForm
          memberId={selectedMemberId}
          onSuccess={() => setPaymentModalOpen(false)}
          onCancel={() => setPaymentModalOpen(false)}
        />
      </SlidingModal>
    </div>
  );
}
