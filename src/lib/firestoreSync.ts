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
import { db, handleFirestoreError, OperationType } from './firebase';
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

export async function syncUserProfile(user: User): Promise<void> {
  const path = `users/${user.uid}`;
  try {
    await setDoc(
      doc(db, 'users', user.uid),
      cleanObject({
        uid: user.uid,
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
  const unsubs: Unsubscribe[] = [];

  // 1. Expenses subscription
  const expensesPath = `users/${userId}/expenses`;
  const unsubExpenses = onSnapshot(
    collection(db, 'users', userId, 'expenses'),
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
  const instPath = `users/${userId}/installmentGroups`;
  const unsubInst = onSnapshot(
    collection(db, 'users', userId, 'installmentGroups'),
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
  const recPath = `users/${userId}/recurringTemplates`;
  const unsubRec = onSnapshot(
    collection(db, 'users', userId, 'recurringTemplates'),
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
  const settingsPath = `users/${userId}/settings/financial`;
  const unsubSettings = onSnapshot(
    doc(db, 'users', userId, 'settings', 'financial'),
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
  const path = `users/${userId}/expenses/${expense.id}`;
  try {
    await setDoc(doc(db, 'users', userId, 'expenses', expense.id), cleanObject({
      ...expense,
      userId,
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteExpenseFromFirestore(userId: string, expenseId: string): Promise<void> {
  const path = `users/${userId}/expenses/${expenseId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'expenses', expenseId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveInstallmentGroupToFirestore(
  userId: string,
  group: InstallmentGroup,
  expenses: Expense[]
): Promise<void> {
  const basePath = `users/${userId}`;
  try {
    const batch = writeBatch(db);
    // Add group doc
    const groupRef = doc(db, 'users', userId, 'installmentGroups', group.id);
    batch.set(groupRef, cleanObject({ ...group, userId }));

    // Add installment expenses
    for (const exp of expenses) {
      const expRef = doc(db, 'users', userId, 'expenses', exp.id);
      batch.set(expRef, cleanObject({ ...exp, userId }));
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
  const basePath = `users/${userId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'users', userId, 'installmentGroups', groupId));

    for (const expId of associatedExpenseIds) {
      batch.delete(doc(db, 'users', userId, 'expenses', expId));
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
  const path = `users/${userId}/recurringTemplates/${template.id}`;
  try {
    await setDoc(doc(db, 'users', userId, 'recurringTemplates', template.id), cleanObject({
      ...template,
      userId,
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteRecurringTemplateFromFirestore(
  userId: string,
  templateId: string
): Promise<void> {
  const path = `users/${userId}/recurringTemplates/${templateId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'recurringTemplates', templateId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveSettingsToFirestore(
  userId: string,
  settings: UserFinancialSettings
): Promise<void> {
  const path = `users/${userId}/settings/financial`;
  try {
    await setDoc(doc(db, 'users', userId, 'settings', 'financial'), cleanObject({
      ...settings,
      userId,
      updatedAt: new Date().toISOString(),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// Bulk update multiple expenses (e.g. Pay All visible, update group status, etc.)
export async function batchUpdateExpensesInFirestore(
  userId: string,
  updatedExpenses: Expense[],
  updatedGroups?: InstallmentGroup[]
): Promise<void> {
  const path = `users/${userId}/expenses`;
  try {
    const batch = writeBatch(db);
    for (const exp of updatedExpenses) {
      batch.set(doc(db, 'users', userId, 'expenses', exp.id), cleanObject({ ...exp, userId }));
    }
    if (updatedGroups) {
      for (const grp of updatedGroups) {
        batch.set(doc(db, 'users', userId, 'installmentGroups', grp.id), cleanObject({ ...grp, userId }));
      }
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// Fetch all documents from Firestore
export async function fetchAllFirestoreData(userId: string): Promise<{
  expenses: Expense[];
  installmentGroups: InstallmentGroup[];
  recurringTemplates: RecurringTemplate[];
  settings: UserFinancialSettings | null;
}> {
  const expensesSnap = await getDocs(collection(db, 'users', userId, 'expenses'));
  const instSnap = await getDocs(collection(db, 'users', userId, 'installmentGroups'));
  const recSnap = await getDocs(collection(db, 'users', userId, 'recurringTemplates'));
  const settingsSnap = await getDoc(doc(db, 'users', userId, 'settings', 'financial'));

  const expenses: Expense[] = [];
  expensesSnap.forEach((d) => expenses.push(d.data() as Expense));

  const installmentGroups: InstallmentGroup[] = [];
  instSnap.forEach((d) => installmentGroups.push(d.data() as InstallmentGroup));

  const recurringTemplates: RecurringTemplate[] = [];
  recSnap.forEach((d) => recurringTemplates.push(d.data() as RecurringTemplate));

  let settings: UserFinancialSettings | null = null;
  if (settingsSnap.exists()) {
    const data = settingsSnap.data();
    settings = {
      monthlyIncome: data.monthlyIncome ?? 0,
      currency: data.currency ?? 'BRL',
      phraseIntervalSeconds: data.phraseIntervalSeconds ?? 60,
      showMotivationalBanner: data.showMotivationalBanner ?? true,
    };
  }

  return { expenses, installmentGroups, recurringTemplates, settings };
}

// Sync all local data to Firestore ensuring 100% persistence
export async function syncAllDataToFirestore(
  userId: string,
  data: {
    expenses: Expense[];
    installmentGroups: InstallmentGroup[];
    recurringTemplates: RecurringTemplate[];
    settings: UserFinancialSettings;
  }
): Promise<{ count: number }> {
  let count = 0;
  // 1. Settings
  await saveSettingsToFirestore(userId, data.settings);
  count++;

  // 2. Installment groups & expenses in batches of up to 400
  const allExpenses = data.expenses;
  const allGroups = data.installmentGroups;
  const allTemplates = data.recurringTemplates;

  // Save templates
  for (const t of allTemplates) {
    await saveRecurringTemplateToFirestore(userId, t);
    count++;
  }

  // Save groups and expenses in batches
  const batch = writeBatch(db);
  for (const g of allGroups) {
    batch.set(doc(db, 'users', userId, 'installmentGroups', g.id), cleanObject({ ...g, userId }));
    count++;
  }
  for (const e of allExpenses) {
    batch.set(doc(db, 'users', userId, 'expenses', e.id), cleanObject({ ...e, userId }));
    count++;
  }
  await batch.commit();

  return { count };
}

// Clear all user data from Firestore
export async function clearAllUserDataFromFirestore(userId: string): Promise<void> {
  const basePath = `users/${userId}`;
  try {
    const expensesSnap = await getDocs(collection(db, 'users', userId, 'expenses'));
    const instSnap = await getDocs(collection(db, 'users', userId, 'installmentGroups'));
    const recSnap = await getDocs(collection(db, 'users', userId, 'recurringTemplates'));

    const batch = writeBatch(db);
    expensesSnap.forEach((d) => batch.delete(d.ref));
    instSnap.forEach((d) => batch.delete(d.ref));
    recSnap.forEach((d) => batch.delete(d.ref));

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, basePath);
  }
}
