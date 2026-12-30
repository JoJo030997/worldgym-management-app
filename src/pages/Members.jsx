import React, { useState } from 'react';
import { useDatabase } from '../context/DatabaseContext';
import { 
  Plus, 
  Search, 
  CreditCard, 
  Edit, 
  Trash2, 
  Filter, 
  ChevronLeft, 
  ChevronRight,
  ShieldAlert
} from 'lucide-react';
import { formatDate, formatDateFriendly } from '../utils/formatters';
import SlidingModal from '../components/SlidingModal';
import ConfirmModal from '../components/ConfirmModal';
import MemberForm from '../components/Forms/MemberForm';
import PaymentForm from '../components/Forms/PaymentForm';

export default function Members({ searchQuery }) {
  const { members, deleteMember, currentUser, getComputedStatus } = useDatabase();
  
  // Modals & Panels State
  const [memberFormOpen, setMemberFormOpen] = useState(false);
  const [paymentFormOpen, setPaymentFormOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  
  const [selectedMember, setSelectedMember] = useState(null);
  const [selectedMemberId, setSelectedMemberId] = useState('');
  
  // Status filter state: 'all' | 'Active' | 'Overdue' | 'Inactive'
  const [statusFilter, setStatusFilter] = useState('all');
  
  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // 1. Process members to compute their real-time status
  const processedMembers = members.map(m => ({
    ...m,
    computedStatus: getComputedStatus(m.expirationDate, m.status)
  }));

  // 2. Filter list by search query and status filter
  const filteredMembers = processedMembers.filter((m) => {
    // Status Filter
    if (statusFilter !== 'all' && m.computedStatus !== statusFilter) return false;
    
    // Search Query
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return m.name.toLowerCase().includes(q) || m.phone.includes(q);
  });

  // 3. Paginate
  const totalPages = Math.ceil(filteredMembers.length / itemsPerPage) || 1;
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentMembers = filteredMembers.slice(startIndex, startIndex + itemsPerPage);

  const handleOpenAddMember = () => {
    setSelectedMember(null);
    setMemberFormOpen(true);
  };

  const handleOpenEditMember = (member) => {
    setSelectedMember(member);
    setMemberFormOpen(true);
  };

  const handleOpenRegisterPayment = (memberId) => {
    setSelectedMemberId(memberId);
    setPaymentFormOpen(true);
  };

  const handleOpenDeleteConfirm = (memberId) => {
    if (currentUser?.role !== 'Admin') return;
    setSelectedMemberId(memberId);
    setConfirmDeleteOpen(true);
  };

  const handleDeleteSubmit = async () => {
    await deleteMember(selectedMemberId);
  };

  const statusBadges = {
    Active: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/25',
    Overdue: 'bg-rose-500/10 text-rose-400 border border-rose-500/25',
    Inactive: 'bg-slate-800 text-slate-400 border border-slate-700/50'
  };

  const statusLabels = {
    Active: 'Activo',
    Overdue: 'Vencido',
    Inactive: 'Inactivo'
  };

  return (
    <div className="space-y-5">
      {/* Table Header Section */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-white tracking-wide">Directorio de Miembros</h2>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Administra los perfiles, membresías y cobros de tus afiliados.
          </p>
        </div>
        <button
          onClick={handleOpenAddMember}
          className="h-9 px-4 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Registrar Miembro
        </button>
      </div>

      {/* Controls: Filters & Stats bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Status Filters */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => { setStatusFilter('all'); setCurrentPage(1); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              statusFilter === 'all' 
                ? 'bg-slate-800 text-slate-200 border border-slate-700 shadow-inner' 
                : 'text-slate-400 border border-transparent hover:text-slate-200 hover:bg-slate-800/30'
            }`}
          >
            Todos ({processedMembers.length})
          </button>
          <button
            onClick={() => { setStatusFilter('Active'); setCurrentPage(1); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              statusFilter === 'Active' 
                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                : 'text-slate-400 border border-transparent hover:text-slate-200 hover:bg-slate-800/30'
            }`}
          >
            Activos ({processedMembers.filter(m => m.computedStatus === 'Active').length})
          </button>
          <button
            onClick={() => { setStatusFilter('Overdue'); setCurrentPage(1); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              statusFilter === 'Overdue' 
                ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' 
                : 'text-slate-400 border border-transparent hover:text-slate-200 hover:bg-slate-800/30'
            }`}
          >
            Vencidos ({processedMembers.filter(m => m.computedStatus === 'Overdue').length})
          </button>
          <button
            onClick={() => { setStatusFilter('Inactive'); setCurrentPage(1); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              statusFilter === 'Inactive' 
                ? 'bg-slate-800/80 text-slate-400 border border-slate-750' 
                : 'text-slate-400 border border-transparent hover:text-slate-200 hover:bg-slate-800/30'
            }`}
          >
            Inactivos ({processedMembers.filter(m => m.computedStatus === 'Inactive').length})
          </button>
        </div>

        {/* Counter Info */}
        <span className="text-[11px] text-slate-500 font-medium">
          Mostrando {filteredMembers.length > 0 ? startIndex + 1 : 0} - {Math.min(startIndex + itemsPerPage, filteredMembers.length)} de {filteredMembers.length} registros filtrados
        </span>
      </div>

      {/* Members Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-950/40 border-b border-slate-800/80">
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Nombre</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Teléfono</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Ingreso</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Plan</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Vencimiento</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Estado</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-xs">
              {currentMembers.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-6 py-12 text-center text-slate-500">
                    No se encontraron miembros registrados.
                  </td>
                </tr>
              ) : (
                currentMembers.map((member) => (
                  <tr key={member.id} className="hover:bg-slate-800/25 transition-colors">
                    <td className="px-6 py-4 font-bold text-slate-200">{member.name}</td>
                    <td className="px-6 py-4 text-slate-400 font-medium">{member.phone}</td>
                    <td className="px-6 py-4 text-slate-400">{formatDate(member.joinDate)}</td>
                    <td className="px-6 py-4 font-semibold text-slate-300">{member.planName || 'Sin Plan'}</td>
                    <td className="px-6 py-4 text-slate-300">{formatDate(member.expirationDate)}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${statusBadges[member.computedStatus]}`}>
                        {statusLabels[member.computedStatus]}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {/* Register payment */}
                        <button
                          onClick={() => handleOpenRegisterPayment(member.id)}
                          className="p-1.5 bg-slate-800 hover:bg-emerald-500/10 border border-slate-700 hover:border-emerald-500/35 rounded-lg text-slate-400 hover:text-emerald-400 transition-colors"
                          title="Cobrar Mensualidad"
                        >
                          <CreditCard className="w-4 h-4" />
                        </button>
                        
                        {/* Edit member details */}
                        <button
                          onClick={() => handleOpenEditMember(member)}
                          className="p-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-slate-400 hover:text-slate-200 transition-colors"
                          title="Editar Detalles"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        
                        {/* Delete member details (Admin Only) */}
                        {currentUser?.role === 'Admin' ? (
                          <button
                            onClick={() => handleOpenDeleteConfirm(member.id)}
                            className="p-1.5 bg-slate-800 hover:bg-rose-500/10 border border-slate-700 hover:border-rose-500/35 rounded-lg text-slate-400 hover:text-rose-500 transition-colors"
                            title="Eliminar Miembro"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        ) : (
                          <span 
                            className="p-1.5 bg-slate-800/40 border border-slate-800/60 rounded-lg text-slate-650 cursor-not-allowed opacity-50 flex items-center justify-center"
                            title="Eliminar (Restringido - Solo Admin)"
                          >
                            <ShieldAlert className="w-4 h-4" />
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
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

      {/* Member Form Drawer */}
      <SlidingModal
        isOpen={memberFormOpen}
        onClose={() => setMemberFormOpen(false)}
        title={selectedMember ? 'Editar Datos de Miembro' : 'Registrar Nuevo Miembro'}
      >
        <MemberForm
          member={selectedMember}
          onSuccess={() => setMemberFormOpen(false)}
          onCancel={() => setMemberFormOpen(false)}
        />
      </SlidingModal>

      {/* Payment Form Drawer */}
      <SlidingModal
        isOpen={paymentFormOpen}
        onClose={() => setPaymentFormOpen(false)}
        title="Registrar Cobro de Mensualidad"
      >
        <PaymentForm
          memberId={selectedMemberId}
          onSuccess={() => setPaymentFormOpen(false)}
          onCancel={() => setPaymentFormOpen(false)}
        />
      </SlidingModal>

      {/* Delete Member Confirmation */}
      <ConfirmModal
        isOpen={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        onConfirm={handleDeleteSubmit}
        title="¿Eliminar Miembro del Sistema?"
        message="Esta acción es irreversible y eliminará al miembro permanentemente del gimnasio. Se generará un registro de auditoría."
        confirmText="Eliminar permanentemente"
        cancelText="Conservar miembro"
        type="danger"
      />
    </div>
  );
}
