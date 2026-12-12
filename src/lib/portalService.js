import {
  doc,
  getDoc,
  getDocs,
  updateDoc,
  collection,
  writeBatch,
  onSnapshot,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from './firebase';
import {
  mockUser,
  initialModules,
  initialTasks,
  initialSchedules,
  initialPayments,
  initialNotifications,
} from '../data/mockData';
import {
  aleshaUser,
  aleshaModules,
  aleshaTasks,
  aleshaSchedules,
  aleshaPayments,
  aleshaNotifications,
} from '../data/aleshaData';

export function isAleshaAccount(identifier = '') {
  const lower = String(identifier).toLowerCase();
  return lower.includes('085220441224') || lower.includes('081292705685');
}

export async function seedUserPortalIfEmpty(uid, selectedRole, identifier = '') {
  const userRef = doc(db, 'users', uid);
  const snap = await getDoc(userRef);

  const useAlesha = isAleshaAccount(identifier);
  const baseUser = useAlesha ? aleshaUser : mockUser;
  const baseModules = useAlesha ? aleshaModules : initialModules;
  const baseTasks = useAlesha ? aleshaTasks : initialTasks;
  const baseSchedules = useAlesha ? aleshaSchedules : initialSchedules;
  const basePayments = useAlesha ? aleshaPayments : initialPayments;
  const baseNotifications = useAlesha ? aleshaNotifications : initialNotifications;

  if (!snap.exists()) {
    const batch = writeBatch(db);

    batch.set(userRef, {
      ...baseUser,
      role: selectedRole,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    for (const mod of baseModules) {
      batch.set(doc(db, 'users', uid, 'modules', mod.id), {
        ...mod,
        updatedAt: serverTimestamp(),
      });
    }

    for (const task of baseTasks) {
      batch.set(doc(db, 'users', uid, 'tasks', task.id), {
        ...task,
        updatedAt: serverTimestamp(),
      });
    }

    for (const sch of baseSchedules) {
      batch.set(doc(db, 'users', uid, 'schedules', sch.id), {
        ...sch,
        updatedAt: serverTimestamp(),
      });
    }

    for (const notif of baseNotifications) {
      batch.set(doc(db, 'users', uid, 'notifications', notif.id), {
        ...notif,
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } else {
    await updateDoc(userRef, {
      role: selectedRole,
      updatedAt: serverTimestamp(),
    });
    if (useAlesha) {
      await backfillMissingAleshaRoadmap(uid);
    }
  }
}

export async function backfillMissingAleshaRoadmap(uid) {
  const [userSnap, modSnap, taskSnap, schSnap] = await Promise.all([
    getDoc(doc(db, 'users', uid)),
    getDocs(collection(db, 'users', uid, 'modules')),
    getDocs(collection(db, 'users', uid, 'tasks')),
    getDocs(collection(db, 'users', uid, 'schedules')),
  ]);
  const userData = userSnap.data();

  const batch = writeBatch(db);
  let hasWrites = false;

  const modMap = new Map(modSnap.docs.map((d) => [d.id, d.data()]));
  for (const mod of aleshaModules) {
    const existing = modMap.get(mod.id);
    if (!existing || existing.title !== mod.title) {
      batch.set(doc(db, 'users', uid, 'modules', mod.id), {
        ...(existing || mod),
        title: mod.title,
        updatedAt: serverTimestamp(),
      });
      hasWrites = true;
    }
  }

  // Clear initial seeded tasks for Alesha if user has default mock tasks from earlier seed
  let removedMockTasks = false;
  for (const tDoc of taskSnap.docs) {
    if (['task-01', 'task-02', 'task-03', 'task-04'].includes(tDoc.id)) {
      batch.delete(tDoc.ref);
      removedMockTasks = true;
      hasWrites = true;
    }
  }

  if (userData && removedMockTasks) {
    batch.update(doc(db, 'users', uid), {
      stats: {
        ...userData.stats,
        tasksCompleted: 0,
        tasksTotal: 0,
        averageScore: 0,
      },
      updatedAt: serverTimestamp(),
    });
    hasWrites = true;
  }

  const schMap = new Map(schSnap.docs.map((d) => [d.id, d.data()]));
  for (const sch of aleshaSchedules) {
    const existing = schMap.get(sch.id);
    if (!existing || existing.title !== sch.title) {
      batch.set(doc(db, 'users', uid, 'schedules', sch.id), {
        ...(existing || sch),
        title: sch.title,
        status: existing?.rescheduleInfo ? existing.status : sch.status,
        updatedAt: serverTimestamp(),
      });
      hasWrites = true;
    }
  }

  if (hasWrites) {
    await batch.commit();
  }
}

export function subscribePortalData(
  uid,
  { onUser, onModules, onTasks, onSchedules, onPayments, onNotifications, onError }
) {
  const unsubUser = onSnapshot(
    doc(db, 'users', uid),
    (snap) => {
      if (snap.exists()) {
        onUser(snap.data());
      }
    },
    onError
  );

  const unsubModules = onSnapshot(
    collection(db, 'users', uid, 'modules'),
    (snap) => {
      if (!snap.empty) {
        const list = snap.docs
          .map((d) => d.data())
          .sort((a, b) => a.id.localeCompare(b.id));
        onModules(list);
      }
    },
    onError
  );

  const unsubTasks = onSnapshot(
    collection(db, 'users', uid, 'tasks'),
    (snap) => {
      const list = snap.docs
        .map((d) => d.data())
        .sort((a, b) => b.id.localeCompare(a.id));
      onTasks(list);
    },
    onError
  );

  const unsubSchedules = onSnapshot(
    collection(db, 'users', uid, 'schedules'),
    (snap) => {
      if (!snap.empty) {
        const list = snap.docs
          .map((d) => d.data())
          .sort((a, b) => a.dateKey.localeCompare(b.dateKey));
        onSchedules(list);
      }
    },
    onError
  );

  const unsubPayments = onPayments
    ? onSnapshot(
        collection(db, 'users', uid, 'payments'),
        (snap) => {
          const list = snap.docs
            .map((d) => d.data())
            .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
          onPayments(list);
        },
        onError
      )
    : () => {};

  const unsubNotifications = onNotifications
    ? onSnapshot(
        collection(db, 'users', uid, 'notifications'),
        (snap) => {
          const list = snap.docs
            .map((d) => d.data())
            .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
          onNotifications(list);
        },
        onError
      )
    : () => {};

  return () => {
    unsubUser();
    unsubModules();
    unsubTasks();
    unsubSchedules();
    unsubPayments();
    unsubNotifications();
  };
}

export async function fetchPortalSnapshot(uid) {
  const [userSnap, modSnap, taskSnap, schSnap, paySnap, notifSnap] = await Promise.all([
    getDoc(doc(db, 'users', uid)),
    getDocs(collection(db, 'users', uid, 'modules')),
    getDocs(collection(db, 'users', uid, 'tasks')),
    getDocs(collection(db, 'users', uid, 'schedules')),
    getDocs(collection(db, 'users', uid, 'payments')),
    getDocs(collection(db, 'users', uid, 'notifications')),
  ]);

  return {
    user: userSnap.exists() ? userSnap.data() : null,
    modules: !modSnap.empty
      ? modSnap.docs.map((d) => d.data()).sort((a, b) => a.id.localeCompare(b.id))
      : null,
    tasks: taskSnap.docs.map((d) => d.data()).sort((a, b) => b.id.localeCompare(a.id)),
    schedules: !schSnap.empty
      ? schSnap.docs.map((d) => d.data()).sort((a, b) => a.dateKey.localeCompare(b.dateKey))
      : null,
    payments: paySnap.docs
      .map((d) => d.data())
      .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0)),
    notifications: notifSnap.docs
      .map((d) => d.data())
      .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0)),
  };
}

export async function syncSubmitTask(
  uid,
  taskId,
  { answerText, fileName, attachmentData, attachmentType },
  nextTasksCompleted,
  currentStats
) {
  const batch = writeBatch(db);
  batch.update(doc(db, 'users', uid, 'tasks', taskId), {
    status: 'dikirim',
    due: 'Baru saja dikirim',
    submittedAnswer: answerText || `Lampiran: ${fileName}`,
    fileName: fileName || null,
    attachmentData: attachmentData || null,
    attachmentType: attachmentType || null,
    submittedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'users', uid), {
    stats: {
      ...currentStats,
      tasksCompleted: nextTasksCompleted,
    },
    updatedAt: serverTimestamp(),
  });
  await batch.commit();
}

export async function syncRescheduleSession(
  uid,
  sessionId,
  { newDate, newSlot, reason },
  notificationDoc = null
) {
  const batch = writeBatch(db);
  batch.update(doc(db, 'users', uid, 'schedules', sessionId), {
    status: 'menunggu_konfirmasi',
    rescheduleInfo: { newDate, newSlot, reason },
    updatedAt: serverTimestamp(),
  });
  if (notificationDoc) {
    batch.set(doc(db, 'users', uid, 'notifications', notificationDoc.id), {
      ...notificationDoc,
      updatedAt: serverTimestamp(),
    });
  }
  await batch.commit();
}

export async function syncMarkNotificationsRead(uid, notificationIds = []) {
  if (!notificationIds.length) return;
  const batch = writeBatch(db);
  for (const id of notificationIds) {
    batch.update(doc(db, 'users', uid, 'notifications', id), {
      isRead: true,
      updatedAt: serverTimestamp(),
    });
  }
  await batch.commit();
}

export async function syncCancelReschedule(uid, sessionId) {
  await updateDoc(doc(db, 'users', uid, 'schedules', sessionId), {
    status: 'terjadwal',
    rescheduleInfo: null,
    updatedAt: serverTimestamp(),
  });
}

export async function syncCompleteModule(uid, moduleId, shouldUnlockMod4) {
  const batch = writeBatch(db);
  batch.update(doc(db, 'users', uid, 'modules', moduleId), {
    progress: 100,
    status: 'selesai',
    updatedAt: serverTimestamp(),
  });
  if (shouldUnlockMod4) {
    batch.update(doc(db, 'users', uid, 'modules', 'mod-4'), {
      status: 'berlangsung',
      progress: 10,
      updatedAt: serverTimestamp(),
    });
  }
  await batch.commit();
}
