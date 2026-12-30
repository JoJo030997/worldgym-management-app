import { 
  collection, 
  doc, 
  setDoc, 
  addDoc, 
  deleteDoc, 
  query, 
  orderBy, 
  onSnapshot 
} from 'firebase/firestore';
import { db } from './firebase';

export const firestoreService = {
  // Members
  subscribeMembers: (callback) => {
    const q = query(collection(db, 'members'), orderBy('name', 'asc'));
    return onSnapshot(q, (snapshot) => {
      const members = [];
      snapshot.forEach((doc) => {
        members.push({ id: doc.id, ...doc.data() });
      });
      callback(members);
    });
  },
  saveMember: async (member) => {
    if (member.id) {
      const ref = doc(db, 'members', member.id);
      await setDoc(ref, member, { merge: true });
      return member.id;
    } else {
      const ref = collection(db, 'members');
      const docRef = await addDoc(ref, member);
      return docRef.id;
    }
  },
  deleteMember: async (id) => {
    await deleteDoc(doc(db, 'members', id));
  },

  // Plans
  subscribePlans: (callback) => {
    const q = collection(db, 'plans');
    return onSnapshot(q, (snapshot) => {
      const plans = [];
      snapshot.forEach((doc) => {
        plans.push({ id: doc.id, ...doc.data() });
      });
      callback(plans);
    });
  },
  savePlan: async (plan) => {
    if (plan.id) {
      await setDoc(doc(db, 'plans', plan.id), plan, { merge: true });
      return plan.id;
    } else {
      const docRef = await addDoc(collection(db, 'plans'), plan);
      return docRef.id;
    }
  },

  // Payments
  subscribePayments: (callback) => {
    const q = query(collection(db, 'payments'), orderBy('date', 'desc'));
    return onSnapshot(q, (snapshot) => {
      const payments = [];
      snapshot.forEach((doc) => {
        payments.push({ id: doc.id, ...doc.data() });
      });
      callback(payments);
    });
  },
  savePayment: async (payment) => {
    if (payment.id) {
      await setDoc(doc(db, 'payments', payment.id), payment, { merge: true });
      return payment.id;
    } else {
      const docRef = await addDoc(collection(db, 'payments'), payment);
      return docRef.id;
    }
  },

  // Settings
  subscribeSettings: (callback) => {
    return onSnapshot(doc(db, 'settings', 'config'), (docSnap) => {
      if (docSnap.exists()) {
        callback(docSnap.data());
      } else {
        callback({ gymName: 'World Gym', gymLogo: '', currency: 'Q', countryCode: '' });
      }
    });
  },
  saveSettings: async (settings) => {
    await setDoc(doc(db, 'settings', 'config'), settings, { merge: true });
  },

  // Audit Logs
  subscribeAuditLogs: (callback) => {
    const q = query(collection(db, 'auditLogs'), orderBy('timestamp', 'desc'));
    return onSnapshot(q, (snapshot) => {
      const logs = [];
      snapshot.forEach((doc) => {
        logs.push({ id: doc.id, ...doc.data() });
      });
      callback(logs);
    });
  },
  addAuditLog: async (log) => {
    await addDoc(collection(db, 'auditLogs'), log);
  },

  // Employees
  subscribeEmployees: (callback) => {
    return onSnapshot(collection(db, 'employees'), (snapshot) => {
      const employees = [];
      snapshot.forEach((doc) => {
        employees.push({ id: doc.id, ...doc.data() });
      });
      callback(employees);
    });
  },
  saveEmployee: async (employee) => {
    if (employee.id) {
      await setDoc(doc(db, 'employees', employee.id), employee, { merge: true });
      return employee.id;
    } else {
      const docRef = await addDoc(collection(db, 'employees'), employee);
      return docRef.id;
    }
  },
  deleteEmployee: async (id) => {
    await deleteDoc(doc(db, 'employees', id));
  }
};
