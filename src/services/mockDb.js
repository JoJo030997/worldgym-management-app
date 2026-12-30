import { addDays, subDays, format } from 'date-fns';

const MOCK_STORAGE_KEYS = {
  SETTINGS: 'gym_settings',
  MEMBERS: 'gym_members',
  PLANS: 'gym_plans',
  PAYMENTS: 'gym_payments',
  AUDIT_LOGS: 'gym_audit_logs',
  EMPLOYEES: 'gym_employees'
};

const getSeedData = () => {
  const today = new Date();
  
  // Plans
  const plans = [
    { id: 'plan-1', name: 'Mensual Básico', durationDays: 30, price: 150, archived: false },
    { id: 'plan-2', name: 'Trimestre VIP', durationDays: 90, price: 400, archived: false },
    { id: 'plan-3', name: 'Año Fit', durationDays: 365, price: 1500, archived: false },
    { id: 'plan-4', name: 'Plan Semanal', durationDays: 7, price: 50, archived: true }
  ];

  // Members relative dates
  const activeExp = format(addDays(today, 20), 'yyyy-MM-dd');
  const overdueExp = format(subDays(today, 5), 'yyyy-MM-dd');
  const upcomingExp = format(addDays(today, 3), 'yyyy-MM-dd');
  const inactiveExp = format(subDays(today, 45), 'yyyy-MM-dd');

  const members = [
    {
      id: 'mem-1',
      name: 'Alejandro Gómez',
      phone: '55443322',
      joinDate: format(subDays(today, 40), 'yyyy-MM-dd'),
      status: 'Active',
      planId: 'plan-1',
      planName: 'Mensual Básico',
      expirationDate: activeExp
    },
    {
      id: 'mem-2',
      name: 'Sofía Rodríguez',
      phone: '44332211',
      joinDate: format(subDays(today, 95), 'yyyy-MM-dd'),
      status: 'Overdue',
      planId: 'plan-1',
      planName: 'Mensual Básico',
      expirationDate: overdueExp
    },
    {
      id: 'mem-3',
      name: 'Carlos Mendoza',
      phone: '33221100',
      joinDate: format(subDays(today, 87), 'yyyy-MM-dd'),
      status: 'Active',
      planId: 'plan-2',
      planName: 'Trimestre VIP',
      expirationDate: upcomingExp
    },
    {
      id: 'mem-4',
      name: 'Lucía Fernández',
      phone: '66778899',
      joinDate: format(subDays(today, 120), 'yyyy-MM-dd'),
      status: 'Inactive',
      planId: 'plan-1',
      planName: 'Mensual Básico',
      expirationDate: inactiveExp
    }
  ];

  // Payments relative dates
  const payments = [
    {
      id: 'pay-1',
      memberId: 'mem-1',
      memberName: 'Alejandro Gómez',
      date: format(subDays(today, 10), 'yyyy-MM-dd HH:mm:ss'),
      amount: 150,
      planId: 'plan-1',
      planName: 'Mensual Básico',
      expirationDate: activeExp,
      cashierId: 'emp-2',
      cashierName: 'Usuario',
      voided: false
    },
    {
      id: 'pay-2',
      memberId: 'mem-2',
      memberName: 'Sofía Rodríguez',
      date: format(subDays(today, 35), 'yyyy-MM-dd HH:mm:ss'),
      amount: 150,
      planId: 'plan-1',
      planName: 'Mensual Básico',
      expirationDate: overdueExp,
      cashierId: 'emp-2',
      cashierName: 'Usuario',
      voided: false
    },
    {
      id: 'pay-3',
      memberId: 'mem-3',
      memberName: 'Carlos Mendoza',
      date: format(subDays(today, 87), 'yyyy-MM-dd HH:mm:ss'),
      amount: 400,
      planId: 'plan-2',
      planName: 'Trimestre VIP',
      expirationDate: upcomingExp,
      cashierId: 'emp-1',
      cashierName: 'Admin',
      voided: false
    },
    {
      id: 'pay-4',
      memberId: 'mem-4',
      memberName: 'Lucía Fernández',
      date: format(subDays(today, 75), 'yyyy-MM-dd HH:mm:ss'),
      amount: 150,
      planId: 'plan-1',
      planName: 'Mensual Básico',
      expirationDate: inactiveExp,
      cashierId: 'emp-2',
      cashierName: 'Usuario',
      voided: true,
      voidedBy: 'emp-1',
      voidedAt: format(subDays(today, 74), 'yyyy-MM-dd HH:mm:ss')
    }
  ];

  // Settings
  const settings = {
    gymName: 'World Gym',
    gymLogo: '',
    currency: 'Q',
    countryCode: ''
  };

  // Employees
  const employees = [
    { id: 'emp-1', name: 'Admin', email: 'admin@worldgym.com', role: 'Admin' },
    { id: 'emp-2', name: 'Usuario', email: 'usuario@worldgym.com', role: 'Employee' }
  ];

  // Audit Logs
  const auditLogs = [
    {
      id: 'log-1',
      timestamp: format(subDays(today, 87), 'yyyy-MM-dd HH:mm:ss'),
      userId: 'emp-1',
      userName: 'Admin',
      action: 'Membresía Registrada',
      details: 'Carlos Mendoza registrado en Trimestre VIP'
    },
    {
      id: 'log-2',
      timestamp: format(subDays(today, 75), 'yyyy-MM-dd HH:mm:ss'),
      userId: 'emp-2',
      userName: 'Usuario',
      action: 'Pago Registrado',
      details: 'Pago de Q 150 registrado para Lucía Fernández'
    },
    {
      id: 'log-3',
      timestamp: format(subDays(today, 74), 'yyyy-MM-dd HH:mm:ss'),
      userId: 'emp-1',
      userName: 'Admin',
      action: 'Pago Anulado',
      details: 'Pago de Lucía Fernández (pay-4) anulado por error de cobro'
    }
  ];

  return { plans, members, payments, settings, employees, auditLogs };
};

export const loadMockDb = () => {
  const getOrSeed = (key, defaultData) => {
    const stored = localStorage.getItem(key);
    if (stored) {
      try {
        return JSON.parse(stored);
      } catch (e) {
        console.error(`Failed parsing ${key}`, e);
      }
    }
    localStorage.setItem(key, JSON.stringify(defaultData));
    return defaultData;
  };

  const seed = getSeedData();

  return {
    settings: getOrSeed(MOCK_STORAGE_KEYS.SETTINGS, seed.settings),
    members: getOrSeed(MOCK_STORAGE_KEYS.MEMBERS, seed.members),
    plans: getOrSeed(MOCK_STORAGE_KEYS.PLANS, seed.plans),
    payments: getOrSeed(MOCK_STORAGE_KEYS.PAYMENTS, seed.payments),
    employees: getOrSeed(MOCK_STORAGE_KEYS.EMPLOYEES, seed.employees),
    auditLogs: getOrSeed(MOCK_STORAGE_KEYS.AUDIT_LOGS, seed.auditLogs)
  };
};

export const saveMockDb = (key, data) => {
  localStorage.setItem(MOCK_STORAGE_KEYS[key], JSON.stringify(data));
};
