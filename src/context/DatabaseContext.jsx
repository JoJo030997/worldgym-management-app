import React, { createContext, useContext, useState, useEffect } from 'react';
import { isFirebaseConfigured } from '../services/firebase';
import { firestoreService } from '../services/db';
import { loadMockDb, saveMockDb } from '../services/mockDb';
import { format, addDays } from 'date-fns';

async function hashPin(pin, saltHex) {
  if (!pin) throw new Error('PIN vacío');
  const encoder = new TextEncoder();
  const pinData = encoder.encode(pin);
  
  const salt = new Uint8Array(saltHex.match(/.{1,2}/g).map(byte => parseInt(byte, 16)));
  
  const baseKey = await crypto.subtle.importKey(
    'raw',
    pinData,
    { name: 'PBKDF2' },
    false,
    ['deriveBits', 'deriveKey']
  );
  
  const derivedKey = await crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt,
      iterations: 600000,
      hash: 'SHA-256'
    },
    baseKey,
    { name: 'HMAC', hash: 'SHA-256', length: 256 },
    true,
    ['sign']
  );
  
  const exportedKey = await crypto.subtle.exportKey('raw', derivedKey);
  const hashArray = Array.from(new Uint8Array(exportedKey));
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  return hashHex;
}

async function signSession(userPayload, keyMaterial) {
  const encoder = new TextEncoder();
  const keyData = encoder.encode(keyMaterial);
  const key = await crypto.subtle.importKey(
    'raw',
    keyData,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign(
    'HMAC',
    key,
    encoder.encode(JSON.stringify(userPayload))
  );
  return Array.from(new Uint8Array(signature)).map(b => b.toString(16).padStart(2, '0')).join('');
}


const DatabaseContext = createContext();

export const useDatabase = () => useContext(DatabaseContext);

export const DatabaseProvider = ({ children }) => {
  const [isFirebase, setIsFirebase] = useState(isFirebaseConfigured);
  const [members, setMembers] = useState([]);
  const [plans, setPlans] = useState([]);
  const [payments, setPayments] = useState([]);
  const [settings, setSettings] = useState({ gymName: 'World Gym', gymLogo: '', currency: 'Q', countryCode: '' });
  const [auditLogs, setAuditLogs] = useState([]);
  const [employees, setEmployees] = useState([]);
  
  // Read active session from storage on boot (signature verified in useEffect)
  const [currentUser, setCurrentUser] = useState(() => {
    const storedUser = localStorage.getItem('gym_active_user');
    if (storedUser) {
      try {
        const parsed = JSON.parse(storedUser);
        return parsed.payload || null;
      } catch (e) {
        console.error('Failed parsing active user session', e);
      }
    }
    // Live portfolio demo fallback when Firebase is unconfigured and no local PIN setup exists
    if (!isFirebaseConfigured && !localStorage.getItem('gym_auth')) {
      return { id: 'demo-admin', name: 'Demo Admin', role: 'Admin', email: 'demo@worldgym.local' };
    }
    return null;
  });

  // Track if security PINs are configured
  const [pinsSetup, setPinsSetup] = useState(() => {
    const storedAuth = localStorage.getItem('gym_auth');
    if (!storedAuth) return !isFirebaseConfigured;
    try {
      const parsed = JSON.parse(storedAuth);
      return !!parsed.salt;
    } catch (e) {
      return false;
    }
  });

  // Load local security PIN credentials with migration
  const [gymAuth, setGymAuth] = useState(() => {
    const storedAuth = localStorage.getItem('gym_auth');
    if (storedAuth) {
      try {
        const parsed = JSON.parse(storedAuth);
        if ('backdoorPin' in parsed || !parsed.salt) {
          localStorage.removeItem('gym_auth');
          localStorage.removeItem('gym_active_user');
          return null;
        }
        return parsed;
      } catch (e) {
        console.error('Failed parsing security PIN configuration', e);
      }
    }
    return null;
  });

  // Verify session signature on boot / gymAuth change
  useEffect(() => {
    const verifyActiveSession = async () => {
      const storedUser = localStorage.getItem('gym_active_user');
      if (storedUser && gymAuth) {
        const secret = localStorage.getItem('gym_machine_secret') || '';
        const keyMaterial = gymAuth.adminPin + secret;
        try {
          const parsed = JSON.parse(storedUser);
          if (parsed.payload && parsed.sig) {
            const computedSig = await signSession(parsed.payload, keyMaterial);
            if (computedSig !== parsed.sig) {
              console.warn('Session signature mismatch! Discarding session.');
              logOut();
            }
          } else {
            console.warn('Session signature missing! Discarding session.');
            logOut();
          }
        } catch (e) {
          console.error('Error verifying active session', e);
          logOut();
        }
      } else if (storedUser && !gymAuth) {
        logOut();
      }
    };
    verifyActiveSession();
  }, [gymAuth]);

  // Sync auth across tabs/windows (BG-010)
  useEffect(() => {
    const handleStorageChange = (e) => {
      if (e.key === 'gym_auth') {
        const storedAuth = localStorage.getItem('gym_auth');
        if (storedAuth) {
          try {
            const parsed = JSON.parse(storedAuth);
            if (!('backdoorPin' in parsed) && parsed.salt) {
              setGymAuth(parsed);
              setPinsSetup(true);
            } else {
              localStorage.removeItem('gym_auth');
              localStorage.removeItem('gym_active_user');
              setGymAuth(null);
              setPinsSetup(false);
              setCurrentUser(null);
            }
          } catch (err) {
            console.error('Failed parsing security PIN configuration from storage event', err);
          }
        } else {
          setGymAuth(null);
          setPinsSetup(false);
          setCurrentUser(null);
        }
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  // Sync state
  useEffect(() => {
    if (isFirebase) {
      const unsubscribeMembers = firestoreService.subscribeMembers((data) => {
        setMembers(data);
      });
      const unsubscribePlans = firestoreService.subscribePlans((data) => {
        setPlans(data);
      });
      const unsubscribePayments = firestoreService.subscribePayments((data) => {
        setPayments(data);
      });
      const unsubscribeSettings = firestoreService.subscribeSettings((data) => {
        setSettings(data);
      });
      const unsubscribeAuditLogs = firestoreService.subscribeAuditLogs((data) => {
        setAuditLogs(data);
      });
      const unsubscribeEmployees = firestoreService.subscribeEmployees((data) => {
        setEmployees(data);
      });

      return () => {
        unsubscribeMembers();
        unsubscribePlans();
        unsubscribePayments();
        unsubscribeSettings();
        unsubscribeAuditLogs();
        unsubscribeEmployees();
      };
    } else {
      const localData = loadMockDb();
      setMembers(localData.members);
      setPlans(localData.plans);
      setPayments(localData.payments);
      setSettings(localData.settings);
      setEmployees(localData.employees);
      setAuditLogs(localData.auditLogs);
    }
  }, [isFirebase]);

  // Helper to add audit logs, supporting optional override for login/logout actions
  async function logAction(action, details, operatorOverride = null) {
    const timestamp = format(new Date(), 'yyyy-MM-dd HH:mm:ss');
    const operator = operatorOverride || currentUser;
    const newLog = {
      id: `log-${Date.now()}`,
      timestamp,
      userId: operator?.id || 'system',
      userName: operator?.name || 'Sistema/Anónimo',
      action,
      details
    };

    if (isFirebase) {
      await firestoreService.addAuditLog(newLog);
    } else {
      const updatedLogs = [newLog, ...auditLogs];
      setAuditLogs(updatedLogs);
      saveMockDb('AUDIT_LOGS', updatedLogs);
    }
  };

  // Auth Operations
  const seedFirstAdmin = async (adminPin, employeePin, adminName, adminEmail) => {
    if (!adminPin || !employeePin || !adminName || !adminEmail) {
      throw new Error('Todos los campos son requeridos.');
    }

    const saltBytes = new Uint8Array(16);
    crypto.getRandomValues(saltBytes);
    const saltHex = Array.from(saltBytes).map(b => b.toString(16).padStart(2, '0')).join('');

    const hashedAdmin = await hashPin(adminPin, saltHex);
    const hashedEmployee = await hashPin(employeePin, saltHex);

    if (!hashedAdmin || !hashedEmployee) {
      throw new Error('Configuración de PIN inválida');
    }

    const authData = { salt: saltHex, adminPin: hashedAdmin, employeePin: hashedEmployee };
    localStorage.setItem('gym_auth', JSON.stringify(authData));
    setGymAuth(authData);
    setPinsSetup(true);

    let secret = localStorage.getItem('gym_machine_secret');
    if (!secret) {
      const secretBytes = new Uint8Array(32);
      crypto.getRandomValues(secretBytes);
      secret = Array.from(secretBytes).map(b => b.toString(16).padStart(2, '0')).join('');
      localStorage.setItem('gym_machine_secret', secret);
    }

    const firstAdmin = {
      id: `emp-${Date.now()}`,
      name: adminName,
      email: adminEmail,
      role: 'Admin'
    };

    if (isFirebase) {
      await firestoreService.saveEmployee(firstAdmin);
    } else {
      const updatedEmployees = [firstAdmin];
      setEmployees(updatedEmployees);
      saveMockDb('EMPLOYEES', updatedEmployees);
    }

    await logAction('Sistema Inicializado', 'PINs de seguridad configurados y primer administrador creado.', { id: firstAdmin.id, name: firstAdmin.name });

    const encoder = new TextEncoder();
    const data = encoder.encode(secret + '_RESET_ALL_PINS_SECRET_KEY');
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, '0')).join('').substring(0, 16);
  };

  const configurePins = async (adminPin, employeePin) => {
    if (!adminPin || !employeePin) {
      throw new Error('Todos los campos son requeridos.');
    }
    const saltBytes = new Uint8Array(16);
    crypto.getRandomValues(saltBytes);
    const saltHex = Array.from(saltBytes).map(b => b.toString(16).padStart(2, '0')).join('');

    const hashedAdmin = await hashPin(adminPin, saltHex);
    const hashedEmployee = await hashPin(employeePin, saltHex);

    if (!hashedAdmin || !hashedEmployee) {
      throw new Error('Configuración de PIN inválida');
    }

    const authData = { salt: saltHex, adminPin: hashedAdmin, employeePin: hashedEmployee };
    localStorage.setItem('gym_auth', JSON.stringify(authData));
    setGymAuth(authData);
    setPinsSetup(true);
    await logAction('Sistema Inicializado', 'PINs de seguridad configurados.', { id: 'setup', name: 'Instalador' });
  };

  const changePins = async (adminPin, employeePin) => {
    if (!adminPin || !employeePin) {
      throw new Error('Todos los campos son requeridos.');
    }
    const saltHex = gymAuth?.salt || (() => {
      const saltBytes = new Uint8Array(16);
      crypto.getRandomValues(saltBytes);
      return Array.from(saltBytes).map(b => b.toString(16).padStart(2, '0')).join('');
    })();

    const hashedAdmin = await hashPin(adminPin, saltHex);
    const hashedEmployee = await hashPin(employeePin, saltHex);

    if (!hashedAdmin || !hashedEmployee) {
      throw new Error('Configuración de PIN inválida');
    }

    const authData = { salt: saltHex, adminPin: hashedAdmin, employeePin: hashedEmployee };
    localStorage.setItem('gym_auth', JSON.stringify(authData));
    setGymAuth(authData);
    await logAction('Códigos PIN Modificados', 'PINs de seguridad actualizados en la configuración.');
  };

  const resetPinsWithCode = async (code) => {
    const secret = localStorage.getItem('gym_machine_secret');
    if (!secret) return false;

    const encoder = new TextEncoder();
    const data = encoder.encode(secret + '_RESET_ALL_PINS_SECRET_KEY');
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const expectedCode = Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, '0')).join('').substring(0, 16);

    if (code.trim() === expectedCode) {
      localStorage.removeItem('gym_auth');
      localStorage.removeItem('gym_active_user');
      setGymAuth(null);
      setPinsSetup(false);
      setCurrentUser(null);
      await logAction('Sistema Restablecido', 'La configuración de PINs fue restablecida mediante código de recuperación de máquina.');
      return true;
    }
    return false;
  };

  const logIn = async (userId, pin) => {
    const targetUser = employees.find(e => e.id === userId);
    if (!targetUser) {
      throw new Error('Usuario no encontrado.');
    }

    if (!gymAuth || !gymAuth.salt || !gymAuth.adminPin || !gymAuth.employeePin) {
      throw new Error('Configuración de PIN inválida');
    }

    const { salt, adminPin, employeePin } = gymAuth;
    const hashedInput = await hashPin(pin, salt);

    const isMatched = (targetUser.role === 'Admin' && hashedInput === adminPin) || 
                      (targetUser.role === 'Employee' && hashedInput === employeePin);

    if (isMatched) {
      setCurrentUser(targetUser);
      const secret = localStorage.getItem('gym_machine_secret') || '';
      const keyMaterial = adminPin + secret;
      const signature = await signSession(targetUser, keyMaterial);
      localStorage.setItem('gym_active_user', JSON.stringify({ payload: targetUser, sig: signature }));
      await logAction('Sesión Iniciada', `${targetUser.name} ingresó al sistema.`, targetUser);
      return targetUser;
    } else {
      throw new Error('Código PIN incorrecto.');
    }
  };

  function logOut() {
    if (currentUser) {
      logAction('Sesión Cerrada', `${currentUser.name} salió del sistema.`, currentUser);
    }
    setCurrentUser(null);
    localStorage.removeItem('gym_active_user');
  }

  // Compute status on-the-fly dynamically to keep visual elements consistent
  const getComputedStatus = (memberExpirationDate, currentStatus) => {
    if (currentStatus === 'Inactive') return 'Inactive';
    const todayStr = format(new Date(), 'yyyy-MM-dd');
    return memberExpirationDate < todayStr ? 'Overdue' : 'Active';
  };

  // 1. Members CRUD
  const saveMember = async (memberData) => {
    const id = memberData.id || `mem-${Date.now()}`;
    const todayStr = format(new Date(), 'yyyy-MM-dd');
    const expDate = memberData.expirationDate || todayStr;
    const computedStatus = getComputedStatus(expDate, memberData.status || 'Active');

    const member = {
      id,
      name: memberData.name,
      phone: memberData.phone,
      joinDate: memberData.joinDate || todayStr,
      status: computedStatus,
      planId: memberData.planId || '',
      planName: memberData.planName || '',
      expirationDate: expDate
    };

    if (isFirebase) {
      await firestoreService.saveMember(member);
    } else {
      let updatedMembers;
      if (memberData.id) {
        updatedMembers = members.map(m => m.id === memberData.id ? member : m);
      } else {
        updatedMembers = [...members, member];
      }
      setMembers(updatedMembers);
      saveMockDb('MEMBERS', updatedMembers);
    }

    const action = memberData.id ? 'Miembro Actualizado' : 'Miembro Registrado';
    await logAction(action, `${member.name} (Plan: ${member.planName || 'Ninguno'})`);
    return id;
  };

  const deleteMember = async (id) => {
    const member = members.find(m => m.id === id);
    if (!member) return;

    if (isFirebase) {
      await firestoreService.deleteMember(id);
    } else {
      const updatedMembers = members.filter(m => m.id !== id);
      setMembers(updatedMembers);
      saveMockDb('MEMBERS', updatedMembers);
    }

    await logAction('Miembro Eliminado', `${member.name} fue eliminado.`);
  };

  // 2. Plans CRUD
  const savePlan = async (planData) => {
    const id = planData.id || `plan-${Date.now()}`;
    const plan = {
      id,
      name: planData.name,
      durationDays: parseInt(planData.durationDays, 10),
      price: parseFloat(planData.price),
      archived: planData.archived || false
    };

    if (isFirebase) {
      await firestoreService.savePlan(plan);
    } else {
      let updatedPlans;
      if (planData.id) {
        updatedPlans = plans.map(p => p.id === planData.id ? plan : p);
      } else {
        updatedPlans = [...plans, plan];
      }
      setPlans(updatedPlans);
      saveMockDb('PLANS', updatedPlans);
    }

    const action = planData.id ? 'Plan Actualizado' : 'Plan Creado';
    await logAction(action, `Plan ${plan.name} (${plan.durationDays} días, Q ${plan.price})`);
  };

  // 3. Register Payment
  const registerPayment = async (paymentData) => {
    if (!currentUser) throw new Error('Sesión requerida para registrar un pago');

    const id = `pay-${Date.now()}`;
    const todayStr = format(new Date(), 'yyyy-MM-dd HH:mm:ss');
    
    const member = members.find(m => m.id === paymentData.memberId);
    if (!member) throw new Error('Miembro no encontrado');

    const plan = plans.find(p => p.id === paymentData.planId);
    if (!plan) throw new Error('Plan no encontrado');

    const today = new Date();
    const currentExp = new Date(member.expirationDate);
    const baseDate = (member.status === 'Active' && currentExp > today) ? currentExp : today;
    const newExp = addDays(baseDate, plan.durationDays);
    const newExpirationDateStr = format(newExp, 'yyyy-MM-dd');

    const payment = {
      id,
      memberId: member.id,
      memberName: member.name,
      date: todayStr,
      amount: parseFloat(paymentData.amount || plan.price),
      planId: plan.id,
      planName: plan.name,
      expirationDate: newExpirationDateStr,
      cashierId: currentUser.id,
      cashierName: currentUser.name,
      voided: false
    };

    if (isFirebase) {
      await firestoreService.savePayment(payment);
    } else {
      const updatedPayments = [payment, ...payments];
      setPayments(updatedPayments);
      saveMockDb('PAYMENTS', updatedPayments);
    }

    const updatedMember = {
      ...member,
      status: 'Active',
      planId: plan.id,
      planName: plan.name,
      expirationDate: newExpirationDateStr
    };

    if (isFirebase) {
      await firestoreService.saveMember(updatedMember);
    } else {
      const updatedMembers = members.map(m => m.id === member.id ? updatedMember : m);
      setMembers(updatedMembers);
      saveMockDb('MEMBERS', updatedMembers);
    }

    await logAction('Pago Registrado', `Q ${payment.amount} cobrados a ${member.name} por ${plan.name}`);
  };

  const voidPayment = async (paymentId) => {
    const payment = payments.find(p => p.id === paymentId);
    if (!payment) return;

    const updatedPayment = {
      ...payment,
      voided: true,
      voidedBy: currentUser?.id,
      voidedAt: format(new Date(), 'yyyy-MM-dd HH:mm:ss')
    };

    const updatedPayments = payments.map(p => p.id === paymentId ? updatedPayment : p);

    if (isFirebase) {
      await firestoreService.savePayment(updatedPayment);
    } else {
      setPayments(updatedPayments);
      saveMockDb('PAYMENTS', updatedPayments);
    }

    const member = members.find(m => m.id === payment.memberId);
    if (member) {
      const memberPayments = updatedPayments
        .filter(p => p.memberId === member.id && !p.voided)
        .sort((a, b) => new Date(b.date) - new Date(a.date));

      let newExpDate = member.joinDate;
      let newPlanId = '';
      let newPlanName = 'Ninguno';

      if (memberPayments.length > 0) {
        const latestPay = memberPayments[0];
        newExpDate = latestPay.expirationDate;
        newPlanId = latestPay.planId;
        newPlanName = latestPay.planName;
      }

      const computedStatus = getComputedStatus(newExpDate, member.status);

      const updatedMember = {
        ...member,
        expirationDate: newExpDate,
        planId: newPlanId,
        planName: newPlanName,
        status: computedStatus
      };

      if (isFirebase) {
        await firestoreService.saveMember(updatedMember);
      } else {
        const updatedMembers = members.map(m => m.id === member.id ? updatedMember : m);
        setMembers(updatedMembers);
        saveMockDb('MEMBERS', updatedMembers);
      }
    }

    await logAction('Pago Anulado', `Pago ID ${paymentId} de ${payment.memberName} por Q ${payment.amount} fue anulado.`);
  };

  // 4. Settings
  const saveSettings = async (newSettings) => {
    const updatedSettings = {
      ...settings,
      ...newSettings
    };

    if (isFirebase) {
      await firestoreService.saveSettings(updatedSettings);
    } else {
      setSettings(updatedSettings);
      saveMockDb('SETTINGS', updatedSettings);
    }

    await logAction('Configuración Actualizada', `Nombre de gimnasio cambiado a: ${updatedSettings.gymName}`);
  };

  // 5. Employees CRUD
  const saveEmployee = async (employeeData) => {
    const id = employeeData.id || `emp-${Date.now()}`;
    const employee = {
      id,
      name: employeeData.name,
      email: employeeData.email,
      role: employeeData.role
    };

    if (isFirebase) {
      await firestoreService.saveEmployee(employee);
    } else {
      let updatedEmployees;
      if (employeeData.id) {
        updatedEmployees = employees.map(e => e.id === employeeData.id ? employee : e);
      } else {
        updatedEmployees = [...employees, employee];
      }
      setEmployees(updatedEmployees);
      saveMockDb('EMPLOYEES', updatedEmployees);
    }

    const action = employeeData.id ? 'Empleado Actualizado' : 'Empleado Agregado';
    await logAction(action, `${employee.name} (${employee.role})`);
  };

  const deleteEmployee = async (id) => {
    const employee = employees.find(e => e.id === id);
    if (!employee) return;

    if (isFirebase) {
      await firestoreService.deleteEmployee(id);
    } else {
      const updatedEmployees = employees.filter(e => e.id !== id);
      setEmployees(updatedEmployees);
      saveMockDb('EMPLOYEES', updatedEmployees);
    }

    await logAction('Empleado Eliminado', `${employee.name} fue removido.`);
  };

  const exportBackup = async () => {
    try {
      const backupData = {
        version: '1.0',
        settings,
        members,
        plans,
        payments,
        employees,
        auditLogs
      };
      
      const serialized = JSON.stringify(backupData);
      const secret = localStorage.getItem('gym_machine_secret') || '';
      
      const encoder = new TextEncoder();
      const keyData = encoder.encode(secret);
      const key = await crypto.subtle.importKey(
        'raw',
        keyData,
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign']
      );
      const signatureBuffer = await crypto.subtle.sign(
        'HMAC',
        key,
        encoder.encode(serialized)
      );
      const signature = Array.from(new Uint8Array(signatureBuffer)).map(b => b.toString(16).padStart(2, '0')).join('');
      
      const fullBackup = {
        data: backupData,
        signature
      };
      
      const blob = new Blob([JSON.stringify(fullBackup, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const todayStr = format(new Date(), 'yyyy-MM-dd');
      
      link.href = url;
      link.download = `respaldo_worldgym_${todayStr}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      await logAction('Respaldo Exportado', 'Copia de seguridad local generada y firmada digitalmente.');
      return true;
    } catch (err) {
      console.error('Error exporting backup', err);
      return false;
    }
  };

  const validateBackup = async (backupString) => {
    try {
      const parsed = JSON.parse(backupString);
      
      // Reject unknown top level keys
      const allowedKeys = ['data', 'signature'];
      const keys = Object.keys(parsed);
      for (const key of keys) {
        if (!allowedKeys.includes(key)) {
          throw new Error('El archivo contiene propiedades desconocidas fuera de la firma.');
        }
      }

      if (!parsed.data || !parsed.signature) {
        throw new Error('El archivo no posee datos de respaldo o firma digital.');
      }

      const { data, signature } = parsed;

      // Reject unknown data keys
      const allowedDataKeys = ['version', 'settings', 'members', 'plans', 'payments', 'employees', 'auditLogs'];
      const dataKeys = Object.keys(data);
      for (const key of dataKeys) {
        if (!allowedDataKeys.includes(key)) {
          throw new Error('Las propiedades internas del respaldo son inválidas.');
        }
      }

      // Verify signature
      const serialized = JSON.stringify(data);
      const secret = localStorage.getItem('gym_machine_secret') || '';
      const encoder = new TextEncoder();
      const keyData = encoder.encode(secret);
      const key = await crypto.subtle.importKey(
        'raw',
        keyData,
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign']
      );
      const signatureBuffer = await crypto.subtle.sign(
        'HMAC',
        key,
        encoder.encode(serialized)
      );
      const computedSignature = Array.from(new Uint8Array(signatureBuffer)).map(b => b.toString(16).padStart(2, '0')).join('');

      if (computedSignature !== signature) {
        throw new Error('Firma digital inválida. Este archivo ha sido modificado o proviene de otra instalación.');
      }

      if (!data.settings || !Array.isArray(data.members) || !Array.isArray(data.plans) || !Array.isArray(data.payments)) {
        throw new Error('El formato interno de los datos no es válido.');
      }

      const backupEmployees = data.employees || [];
      const currentAdminIds = new Set(employees.filter(e => e.role === 'Admin').map(e => e.id));
      const backupAdmins = backupEmployees.filter(e => e.role === 'Admin');
      const newAdmins = backupAdmins.filter(e => !currentAdminIds.has(e.id)).map(e => e.name);

      return {
        data,
        counts: {
          members: data.members.length,
          plans: data.plans.length,
          payments: data.payments.length,
          employees: backupEmployees.length
        },
        newAdmins
      };
    } catch (err) {
      console.error('Error validating backup', err);
      throw err;
    }
  };

  const applyBackup = async (data) => {
    try {
      setSettings(data.settings);
      setMembers(data.members);
      setPlans(data.plans);
      setPayments(data.payments);
      
      if (Array.isArray(data.employees)) {
        setEmployees(data.employees);
      }
      
      const timestamp = format(new Date(), 'yyyy-MM-dd HH:mm:ss');
      const newLog = {
        id: `log-${Date.now()}`,
        timestamp,
        userId: currentUser?.id || 'unknown',
        userName: currentUser?.name || 'Sistema',
        action: 'Respaldo Importado',
        details: 'Base de datos restaurada completamente desde archivo JSON firmado.'
      };
      
      const originalLogs = Array.isArray(data.auditLogs) ? data.auditLogs : [];
      const updatedLogs = [newLog, ...originalLogs];
      setAuditLogs(updatedLogs);

      saveMockDb('SETTINGS', data.settings);
      saveMockDb('MEMBERS', data.members);
      saveMockDb('PLANS', data.plans);
      saveMockDb('PAYMENTS', data.payments);
      saveMockDb('AUDIT_LOGS', updatedLogs);
      
      if (Array.isArray(data.employees)) {
        saveMockDb('EMPLOYEES', data.employees);
      }
      
      return true;
    } catch (err) {
      console.error('Error applying backup', err);
      throw err;
    }
  };

  return (
    <DatabaseContext.Provider value={{
      isFirebase,
      members,
      plans,
      payments,
      settings,
      auditLogs,
      employees,
      currentUser,
      pinsSetup,
      gymAuth,
      configurePins,
      changePins,
      seedFirstAdmin,
      resetPinsWithCode,
      logIn,
      logOut,
      saveMember,
      deleteMember,
      savePlan,
      registerPayment,
      voidPayment,
      saveSettings,
      saveEmployee,
      deleteEmployee,
      getComputedStatus,
      exportBackup,
      validateBackup,
      applyBackup
    }}>
      {children}
    </DatabaseContext.Provider>
  );
};
