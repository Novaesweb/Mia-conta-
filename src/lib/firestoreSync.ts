import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  writeBatch,
  Unsubscribe,
  getDocs,
  getDoc,
} from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType, ensureAppAuthenticated } from './firebase';
import { Expense, InstallmentGroup, RecurringTemplate, UserFinancialSettings } from '../types';
import { User } from 'firebase/auth';

// Helper to sanitize objects for Firestore (removes undefined fields recursively)
function cleanObject<T extends Record<string, any>>(obj: T): Record<string, any> {
  const result: Record<string, any> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
        result[key] = cleanObject(value);
      } else {
        result[key] = value;
      }
    }
  }
  return result;
}

function getSafeUid(userId: string): string {
  if (userId) return userId;
  return auth.currentUser?.uid || 'admin';
}

export async function syncUserProfile(user: User): Promise<void> {
  const uid = user.uid;
  const path = `users/${uid}`;
  try {
    await setDoc(
      doc(db, 'users', uid),
      cleanObject({
        uid,
        name: user.displayName || user.email?.split('@')[0] || 'Usuário',
        email: user.email || 'appuser@contas.local',
        photoURL: user.photoURL || '',
        updatedAt: new Date().toISOString(),
      }),
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeToUserData(
  userId: string,
  callbacks: {
    onExpenses: (expenses: Expense[]) => void;
    onInstallments: (groups: InstallmentGroup[]) => void;
    onRecurring: (templates: RecurringTemplate[]) => void;
    onSettings: (settings: UserFinancialSettings) => void;
  }
): () => void {
  const safeUid = getSafeUid(userId);
  const unsubs: Unsubscribe[] = [];

  // 1. Expenses subscription
  const expensesPath = `users/${safeUid}/expenses`;
  const unsubExpenses = onSnapshot(
    collection(db, 'users', safeUid, 'expenses'),
    (snapshot) => {
      const list: Expense[] = [];
      snapshot.forEach((d) => {
        list.push(d.data() as Expense);
      });
      callbacks.onExpenses(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, expensesPath);
    }
  );
  unsubs.push(unsubExpenses);

  // 2. Installments subscription
  const instPath = `users/${safeUid}/installmentGroups`;
  const unsubInst = onSnapshot(
    collection(db, 'users', safeUid, 'installmentGroups'),
    (snapshot) => {
      const list: InstallmentGroup[] = [];
      snapshot.forEach((d) => {
        list.push(d.data() as InstallmentGroup);
      });
      callbacks.onInstallments(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, instPath);
    }
  );
  unsubs.push(unsubInst);

  // 3. Recurring Templates subscription
  const recPath = `users/${safeUid}/recurringTemplates`;
  const unsubRec = onSnapshot(
    collection(db, 'users', safeUid, 'recurringTemplates'),
    (snapshot) => {
      const list: RecurringTemplate[] = [];
      snapshot.forEach((d) => {
        list.push(d.data() as RecurringTemplate);
      });
      callbacks.onRecurring(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, recPath);
    }
  );
  unsubs.push(unsubRec);

  // 4. Financial Settings subscription
  const settingsPath = `users/${safeUid}/settings/financial`;
  const unsubSettings = onSnapshot(
    doc(db, 'users', safeUid, 'settings', 'financial'),
    (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        callbacks.onSettings({
          monthlyIncome: data.monthlyIncome ?? 0,
          currency: data.currency ?? 'BRL',
          phraseIntervalSeconds: data.phraseIntervalSeconds ?? 60,
          showMotivationalBanner: data.showMotivationalBanner ?? true,
        });
      }
    },
    (err) => {
      handleFirestoreError(err, OperationType.GET, settingsPath);
    }
  );
  unsubs.push(unsubSettings);

  return () => {
    unsubs.forEach((u) => u());
  };
}

export async function saveExpenseToFirestore(userId: string, expense: Expense): Promise<void> {
  const safeUid = getSafeUid(userId);
  const path = `users/${safeUid}/expenses/${expense.id}`;
  try {
    await setDoc(doc(db, 'users', safeUid, 'expenses', expense.id), cleanObject({
      ...expense,
      userId: safeUid,
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteExpenseFromFirestore(userId: string, expenseId: string): Promise<void> {
  const safeUid = getSafeUid(userId);
  const path = `users/${safeUid}/expenses/${expenseId}`;
  try {
    await deleteDoc(doc(db, 'users', safeUid, 'expenses', expenseId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveInstallmentGroupToFirestore(
  userId: string,
  group: InstallmentGroup,
  expenses: Expense[]
): Promise<void> {
  const safeUid = getSafeUid(userId);
  const basePath = `users/${safeUid}`;
  try {
    const batch = writeBatch(db);
    // Add group doc
    const groupRef = doc(db, 'users', safeUid, 'installmentGroups', group.id);
    batch.set(groupRef, cleanObject({ ...group, userId: safeUid }));

    // Add installment expenses
    for (const exp of expenses) {
      const expRef = doc(db, 'users', safeUid, 'expenses', exp.id);
      batch.set(expRef, cleanObject({ ...exp, userId: safeUid }));
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${basePath}/installmentGroups`);
  }
}

export async function deleteInstallmentGroupFromFirestore(
  userId: string,
  groupId: string,
  associatedExpenseIds: string[]
): Promise<void> {
  const safeUid = getSafeUid(userId);
  const basePath = `users/${safeUid}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'users', safeUid, 'installmentGroups', groupId));

    for (const expId of associatedExpenseIds) {
      batch.delete(doc(db, 'users', safeUid, 'expenses', expId));
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${basePath}/installmentGroups/${groupId}`);
  }
}

export async function saveRecurringTemplateToFirestore(
  userId: string,
  template: RecurringTemplate
): Promise<void> {
  const safeUid = getSafeUid(userId);
  const path = `users/${safeUid}/recurringTemplates/${template.id}`;
  try {
    await setDoc(doc(db, 'users', safeUid, 'recurringTemplates', template.id), cleanObject({
      ...template,
      userId: safeUid,
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteRecurringTemplateFromFirestore(
  userId: string,
  templateId: string
): Promise<void> {
  const safeUid = getSafeUid(userId);
  const path = `users/${safeUid}/recurringTemplates/${templateId}`;
  try {
    await deleteDoc(doc(db, 'users', safeUid, 'recurringTemplates', templateId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveSettingsToFirestore(
  userId: string,
  settings: UserFinancialSettings
): Promise<void> {
  const safeUid = getSafeUid(userId);
  const path = `users/${safeUid}/settings/financial`;
  try {
    await setDoc(doc(db, 'users', safeUid, 'settings', 'financial'), cleanObject({
      ...settings,
      userId: safeUid,
      updatedAt: new Date().toISOString(),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// Bulk update multiple expenses (and optionally clean up deleted items)
export async function batchUpdateExpensesInFirestore(
  userId: string,
  updatedExpenses: Expense[],
  updatedGroups?: InstallmentGroup[],
  deletedExpenseIds?: string[],
  deletedGroupIds?: string[]
): Promise<void> {
  const safeUid = getSafeUid(userId);
  const basePath = `users/${safeUid}`;
  try {
    const batch = writeBatch(db);

    for (const exp of updatedExpenses) {
      const expRef = doc(db, 'users', safeUid, 'expenses', exp.id);
      batch.set(expRef, cleanObject({ ...exp, userId: safeUid }));
    }

    if (deletedExpenseIds && deletedExpenseIds.length > 0) {
      for (const expId of deletedExpenseIds) {
        const expRef = doc(db, 'users', safeUid, 'expenses', expId);
        batch.delete(expRef);
      }
    }

    if (updatedGroups && updatedGroups.length > 0) {
      for (const grp of updatedGroups) {
        const grpRef = doc(db, 'users', safeUid, 'installmentGroups', grp.id);
        batch.set(grpRef, cleanObject({ ...grp, userId: safeUid }));
      }
    }

    if (deletedGroupIds && deletedGroupIds.length > 0) {
      for (const grpId of deletedGroupIds) {
        const grpRef = doc(db, 'users', safeUid, 'installmentGroups', grpId);
        batch.delete(grpRef);
      }
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${basePath}/expenses_batch`);
  }
}

// Initial full sync / fetch of all data for a specific user
export async function fetchAllFirestoreData(userId: string): Promise<{
  expenses: Expense[];
  installmentGroups: InstallmentGroup[];
  recurringTemplates: RecurringTemplate[];
  settings: UserFinancialSettings | null;
}> {
  const safeUid = getSafeUid(userId);
  try {
    await ensureAppAuthenticated();

    // 1. Fetch Expenses
    const expSnap = await getDocs(collection(db, 'users', safeUid, 'expenses'));
    const expenses: Expense[] = [];
    expSnap.forEach((d) => expenses.push(d.data() as Expense));

    // 2. Fetch Installment Groups
    const instSnap = await getDocs(collection(db, 'users', safeUid, 'installmentGroups'));
    const installmentGroups: InstallmentGroup[] = [];
    instSnap.forEach((d) => installmentGroups.push(d.data() as InstallmentGroup));

    // 3. Fetch Recurring Templates
    const recSnap = await getDocs(collection(db, 'users', safeUid, 'recurringTemplates'));
    const recurringTemplates: RecurringTemplate[] = [];
    recSnap.forEach((d) => recurringTemplates.push(d.data() as RecurringTemplate));

    // 4. Fetch Settings
    const setSnap = await getDoc(doc(db, 'users', safeUid, 'settings', 'financial'));
    let settings: UserFinancialSettings | null = null;
    if (setSnap.exists()) {
      const data = setSnap.data();
      settings = {
        monthlyIncome: data.monthlyIncome ?? 0,
        currency: data.currency ?? 'BRL',
        phraseIntervalSeconds: data.phraseIntervalSeconds ?? 60,
        showMotivationalBanner: data.showMotivationalBanner ?? true,
      };
    }

    return { expenses, installmentGroups, recurringTemplates, settings };
  } catch (error) {
    console.warn('Could not fetch cloud data, falling back to local storage:', error);
    return {
      expenses: [],
      installmentGroups: [],
      recurringTemplates: [],
      settings: null,
    };
  }
}

export async function syncAllDataToFirestore(
  userId: string,
  data: {
    expenses: Expense[];
    installmentGroups: InstallmentGroup[];
    recurringTemplates: RecurringTemplate[];
    settings?: UserFinancialSettings;
  }
): Promise<void> {
  const safeUid = getSafeUid(userId);
  const basePath = `users/${safeUid}`;
  try {
    const batch = writeBatch(db);

    for (const exp of data.expenses) {
      const expRef = doc(db, 'users', safeUid, 'expenses', exp.id);
      batch.set(expRef, cleanObject({ ...exp, userId: safeUid }));
    }

    for (const grp of data.installmentGroups) {
      const grpRef = doc(db, 'users', safeUid, 'installmentGroups', grp.id);
      batch.set(grpRef, cleanObject({ ...grp, userId: safeUid }));
    }

    for (const rec of data.recurringTemplates) {
      const recRef = doc(db, 'users', safeUid, 'recurringTemplates', rec.id);
      batch.set(recRef, cleanObject({ ...rec, userId: safeUid }));
    }

    if (data.settings) {
      const setRef = doc(db, 'users', safeUid, 'settings', 'financial');
      batch.set(setRef, cleanObject({ ...data.settings, userId: safeUid }));
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${basePath}/sync_all`);
  }
}

export async function clearAllUserDataFromFirestore(userId: string): Promise<void> {
  const safeUid = getSafeUid(userId);
  const basePath = `users/${safeUid}`;
  try {
    const expSnap = await getDocs(collection(db, 'users', safeUid, 'expenses'));
    const instSnap = await getDocs(collection(db, 'users', safeUid, 'installmentGroups'));
    const recSnap = await getDocs(collection(db, 'users', safeUid, 'recurringTemplates'));

    const batch = writeBatch(db);
    expSnap.forEach((d) => batch.delete(d.ref));
    instSnap.forEach((d) => batch.delete(d.ref));
    recSnap.forEach((d) => batch.delete(d.ref));
    batch.delete(doc(db, 'users', safeUid, 'settings', 'financial'));

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, basePath);
  }
}
