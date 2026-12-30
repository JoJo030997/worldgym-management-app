import React, { useState, useEffect } from 'react';
import { useDatabase } from '../context/DatabaseContext';
import { 
  Plus, 
  Trash2, 
  Settings as SettingsIcon, 
  Users, 
  FileSpreadsheet,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  ShieldAlert,
  Download,
  Upload,
  KeyRound
} from 'lucide-react';
import SlidingModal from '../components/SlidingModal';
import ConfirmModal from '../components/ConfirmModal';
import EmployeeForm from '../components/Forms/EmployeeForm';
import defaultLogo from '../assets/logo.webp';

export default function Settings() {
  const { 
    settings, 
    employees, 
    deleteEmployee, 
    auditLogs, 
    currentUser,
    exportBackup,
    validateBackup,
    applyBackup,
    gymAuth,
    changePins
  } = useDatabase();

  const [employeeFormOpen, setEmployeeFormOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  
  // Security PIN states (start empty to not pre-fill hashed values)
  const [adminPin, setAdminPin] = useState('');
  const [employeePin, setEmployeePin] = useState('');

  // Two-stage restore states
  const [backupDataToApply, setBackupDataToApply] = useState(null);
  const [backupInfo, setBackupInfo] = useState(null);
  const [backupModalOpen, setBackupModalOpen] = useState(false);
  const [backupModalMessage, setBackupModalMessage] = useState('');

  // Audit log pagination
  const [auditPage, setAuditPage] = useState(1);
  const logsPerPage = 10;

  // Enforce Admin check
  if (currentUser?.role !== 'Admin') {
    return (
      <div className="h-[400px] flex flex-col items-center justify-center text-center space-y-3 bg-slate-900 border border-slate-800 rounded-xl p-8 max-w-lg mx-auto mt-12">
        <ShieldAlert className="w-12 h-12 text-rose-500 animate-bounce" />
        <h3 className="text-base font-bold text-white">Acceso Denegado</h3>
        <p className="text-xs text-slate-400 max-w-sm">
          Este módulo está restringido para administradores. Tu rol actual es <span className="font-bold text-indigo-400">{currentUser?.role}</span>.
        </p>
      </div>
    );
  }

  const handleSavePins = async (e) => {
    e.preventDefault();
    const ap = adminPin.trim();
    const ep = employeePin.trim();

    if (!ap || !ep) {
      alert('Por favor, completa todos los campos de PIN.');
      return;
    }

    if (ap === ep) {
      alert('Los códigos PIN de Administrador y Empleados deben ser diferentes.');
      return;
    }

    try {
      await changePins(ap, ep);
      alert('Códigos PIN de seguridad actualizados con éxito.');
      setAdminPin('');
      setEmployeePin('');
    } catch (err) {
      alert('Error al guardar códigos PIN.');
    }
  };

  const handleOpenAddEmployee = () => {
    setEmployeeFormOpen(true);
  };

  const handleOpenDeleteEmployee = (empId) => {
    if (empId === currentUser.id) {
      alert('No puedes eliminar tu propia cuenta en sesión.');
      return;
    }
    const admins = employees.filter(e => e.role === 'Admin');
    const targetEmployee = employees.find(e => e.id === empId);
    if (targetEmployee?.role === 'Admin' && admins.length <= 1) {
      alert('Debe existir al menos una cuenta de administrador activa.');
      return;
    }

    setSelectedEmployeeId(empId);
    setConfirmDeleteOpen(true);
  };

  const handleDeleteEmployeeSubmit = async () => {
    if (selectedEmployeeId) {
      await deleteEmployee(selectedEmployeeId);
      setSelectedEmployeeId('');
    }
  };

  const handleExportBackup = async () => {
    const success = await exportBackup();
    if (!success) {
      alert('Error al exportar la copia de seguridad.');
    }
  };

  const handleImportFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const content = evt.target.result;
        const result = await validateBackup(content);
        
        let msg = `Estás a punto de restaurar la base de datos desde un archivo firmado. Esto reemplazará todos los datos actuales de la aplicación.

Resumen del respaldo a aplicar:
- Miembros/Afiliados: ${result.counts.members}
- Planes de Membresía: ${result.counts.plans}
- Pagos Registrados: ${result.counts.payments}
- Cuentas de Personal: ${result.counts.employees}`;

        if (result.newAdmins.length > 0) {
          msg += `\n\n⚠️ ¡ATENCIÓN! Se detectaron nuevos ADMINISTRADORES en el respaldo:\n` + 
                 result.newAdmins.map(name => `  - ${name}`).join('\n') + 
                 `\n\n¿Estás completamente seguro de que confías en el origen de este archivo?`;
        }

        setBackupDataToApply(result.data);
        setBackupInfo(result.counts);
        setBackupModalMessage(msg);
        setBackupModalOpen(true);
        e.target.value = '';
      } catch (err) {
        alert('Error de validación: ' + err.message);
        e.target.value = '';
      }
    };
    reader.readAsText(file);
  };

  const handleConfirmRestore = async () => {
    if (backupDataToApply) {
      try {
        await applyBackup(backupDataToApply);
        alert('Base de datos restaurada y verificada con éxito.');
      } catch (err) {
        alert('Error al aplicar el respaldo: ' + err.message);
      } finally {
        setBackupDataToApply(null);
        setBackupModalOpen(false);
      }
    }
  };

  // Pagination calculations for Audit Logs
  const totalLogPages = Math.ceil(auditLogs.length / logsPerPage) || 1;
  const startLogIndex = (auditPage - 1) * logsPerPage;
  const currentLogs = auditLogs.slice(startLogIndex, startLogIndex + logsPerPage);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Left Columns - Settings, Security, Employees & Backups */}
      <div className="lg:col-span-1 space-y-6">
        
        {/* Gym Information (Read Only) */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm">
          <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider mb-4 flex items-center gap-1.5">
            <SettingsIcon className="w-4 h-4 text-emerald-500" />
            Configuración General
          </h3>
          
          <div className="space-y-4">
            <div className="flex items-center gap-4 p-3 bg-slate-950 border border-slate-850 rounded-xl">
              <div className="w-14 h-14 rounded-lg overflow-hidden border border-slate-800 flex items-center justify-center bg-slate-900 shrink-0">
                <img src={settings?.gymLogo || defaultLogo} alt="Logo" className="w-full h-full object-contain" />
              </div>
              <div className="min-w-0">
                <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider">Nombre del Gimnasio</h4>
                <p className="text-sm font-black text-white truncate mt-0.5">{settings?.gymName || 'World Gym'}</p>
                <span className="inline-block px-1.5 py-0.5 rounded text-[8px] font-bold uppercase tracking-wider bg-slate-900 text-slate-450 border border-slate-800 mt-1.5">
                  Solo Lectura (Sede Central)
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Security PIN Settings Form */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm">
          <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider mb-4 flex items-center gap-1.5">
            <KeyRound className="w-4 h-4 text-emerald-550" />
            Códigos PIN de Seguridad
          </h3>
          
          <form onSubmit={handleSavePins} className="space-y-4">
            {/* Admin PIN */}
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                PIN de Administrador
              </label>
              <input
                type="password"
                required
                value={adminPin}
                onChange={(e) => setAdminPin(e.target.value)}
                placeholder="••••"
                className="w-full h-9 px-3 bg-slate-950 border border-slate-800 rounded-lg text-xs font-medium text-slate-200 focus:outline-none focus:border-emerald-500/50 transition-colors"
              />
            </div>

            {/* Employee PIN */}
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                PIN de Empleados
              </label>
              <input
                type="password"
                required
                value={employeePin}
                onChange={(e) => setEmployeePin(e.target.value)}
                placeholder="••••"
                className="w-full h-9 px-3 bg-slate-950 border border-slate-800 rounded-lg text-xs font-medium text-slate-200 focus:outline-none focus:border-emerald-500/50 transition-colors"
              />
            </div>

            <button
              type="submit"
              className="w-full h-9 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg transition-colors mt-2"
            >
              Actualizar Códigos PIN
            </button>
          </form>
        </div>

        {/* Employees Accounts */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
              <Users className="w-4 h-4 text-indigo-500" />
              Cajeros y Personal
            </h3>
            <button
              onClick={handleOpenAddEmployee}
              className="p-1.5 bg-slate-800 hover:bg-indigo-500/10 border border-slate-700 hover:border-indigo-500/25 rounded-md text-slate-350 hover:text-indigo-400 transition-colors"
              title="Registrar Empleado/Cajero"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-2.5 max-h-48 overflow-y-auto pr-1">
            {employees.map((emp) => (
              <div 
                key={emp.id}
                className="p-3 bg-slate-950 border border-slate-850 hover:border-slate-800 rounded-lg flex items-center justify-between transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h4 className="text-xs font-bold text-slate-200 truncate max-w-[120px]">{emp.name}</h4>
                    <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold uppercase tracking-wider ${
                      emp.role === 'Admin' 
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                        : 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                    }`}>
                      {emp.role}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-500 truncate mt-0.5">{emp.email}</p>
                </div>

                {emp.id !== currentUser.id && (
                  <button
                    onClick={() => handleOpenDeleteEmployee(emp.id)}
                    className="p-1.5 bg-slate-800 hover:bg-rose-500/15 border border-slate-700 hover:border-rose-500/35 rounded-lg text-slate-400 hover:text-rose-500 transition-colors"
                    title="Eliminar Personal"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Local Backup Panel */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm">
          <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider mb-4 flex items-center gap-1.5">
            <FileSpreadsheet className="w-4 h-4 text-amber-500" />
            Copia de Seguridad y Respaldos
          </h3>
          
          <div className="space-y-4">
            {/* Export */}
            <div>
              <span className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1.5">
                Exportar Base de Datos
              </span>
              <button
                type="button"
                onClick={handleExportBackup}
                className="w-full h-9 bg-slate-850 hover:bg-slate-800 text-slate-200 text-xs font-bold rounded-lg transition-colors border border-slate-750 flex items-center justify-center gap-1.5"
              >
                <Download className="w-4 h-4 text-emerald-400" />
                Exportar Respaldo (.json)
              </button>
            </div>

            {/* Import */}
            <div className="pt-3 border-t border-slate-800/80">
              <span className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1.5">
                Importar Base de Datos
              </span>
              <div className="relative">
                <input
                  type="file"
                  accept=".json"
                  onChange={handleImportFileChange}
                  id="import-backup-file"
                  className="hidden"
                />
                <label
                  htmlFor="import-backup-file"
                  className="w-full h-9 bg-slate-850 hover:bg-slate-800 text-slate-200 text-xs font-bold rounded-lg transition-colors border border-slate-750 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-4 h-4 text-indigo-400" />
                  Cargar Respaldo (.json)
                </label>
              </div>
              <p className="text-[9px] text-slate-500 mt-1.5 leading-normal">
                Nota: Importar reemplazará todas las membresías, planes y transacciones locales actuales.
              </p>
            </div>
          </div>
        </div>

      </div>

      {/* Right Column - Audit Log */}
      <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm flex flex-col h-[740px]">
        <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider mb-4 flex items-center gap-1.5">
          <FileSpreadsheet className="w-4 h-4 text-emerald-500" />
          Bitácora de Auditoría del Sistema
        </h3>

        <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
          {currentLogs.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-550 space-y-2">
              <FileSpreadsheet className="w-8 h-8 opacity-25" />
              <p className="text-xs font-semibold">No se registran eventos de auditoría.</p>
            </div>
          ) : (
            currentLogs.map((log) => (
              <div 
                key={log.id}
                className="p-3 bg-slate-950 border border-slate-850 hover:border-slate-800 rounded-lg space-y-1.5 transition-colors"
              >
                <div className="flex items-center justify-between text-[10px]">
                  <div className="flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                    <span className="font-extrabold text-slate-300">{log.action}</span>
                  </div>
                  <span className="text-slate-500 font-medium">{log.timestamp}</span>
                </div>
                
                <p className="text-xs text-slate-400 leading-normal">{log.details}</p>
                
                <div className="text-[10px] text-slate-500 font-medium flex items-center gap-1">
                  <span>Operador por:</span>
                  <span className="text-slate-400 font-bold">{log.userName} (ID: {log.userId})</span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Audit Log Pagination */}
        {totalLogPages > 1 && (
          <div className="pt-4 border-t border-slate-800/80 flex items-center justify-between mt-4">
            <button
              onClick={() => setAuditPage(prev => Math.max(prev - 1, 1))}
              disabled={auditPage === 1}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed text-slate-300 font-semibold rounded-lg text-xs transition-colors flex items-center gap-1"
            >
              <ChevronLeft className="w-4 h-4" />
              Anterior
            </button>
            <span className="text-xs text-slate-400 font-medium">
              Página {auditPage} de {totalLogPages}
            </span>
            <button
              onClick={() => setAuditPage(prev => Math.min(prev + 1, totalLogPages))}
              disabled={auditPage === totalLogPages}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed text-slate-300 font-semibold rounded-lg text-xs transition-colors flex items-center gap-1"
            >
              Siguiente
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Employee Add Form Modal */}
      <SlidingModal
        isOpen={employeeFormOpen}
        onClose={() => setEmployeeFormOpen(false)}
        title="Agregar Nuevo Cajero/Personal"
      >
        <EmployeeForm
          onSuccess={() => setEmployeeFormOpen(false)}
          onCancel={() => setEmployeeFormOpen(false)}
        />
      </SlidingModal>

      {/* Delete Employee Confirmation Modal */}
      <ConfirmModal
        isOpen={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        onConfirm={handleDeleteEmployeeSubmit}
        title="¿Eliminar Personal Administrativo?"
        message="Esta acción removerá el acceso de la cuenta al sistema de cobro. Se generará un registro permanente en la bitácora."
        confirmText="Remover Personal"
        cancelText="Conservar Cuenta"
        type="danger"
      />

      {/* Restore Database Confirmation Modal */}
      <ConfirmModal
        isOpen={backupModalOpen}
        onClose={() => {
          setBackupModalOpen(false);
          setBackupDataToApply(null);
        }}
        onConfirm={handleConfirmRestore}
        title="¿Confirmar restauración de base de datos?"
        message={backupModalMessage}
        confirmText="Restaurar Base de Datos"
        cancelText="Cancelar"
        type={backupInfo && backupInfo.employees > 0 ? "warning" : "danger"}
      />
    </div>
  );
}
