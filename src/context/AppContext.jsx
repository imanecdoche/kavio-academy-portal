import { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import {
  onAuthStateChanged,
  signInAnonymously,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { auth } from '../lib/firebase';
import {
  seedUserPortalIfEmpty,
  subscribePortalData,
  fetchPortalSnapshot,
  syncSubmitTask,
  syncRescheduleSession,
  syncCancelReschedule,
  syncCompleteModule,
  syncPackageAndPayment,
  syncMarkNotificationsRead,
  isAleshaAccount,
  backfillMissingAleshaRoadmap,
} from '../lib/portalService';
import { isAdminEmail } from '../lib/adminService';
import { computePackageQuote, formatIDR } from '../data/packageCatalog';
import { formatSessionSequenceTitle } from '../lib/scheduleUtils';
import { isPhoneInput, toFirebaseAuthEmail } from '../lib/phoneAuth';
import {
  isPushSupported,
  getNotificationPermission,
  getCurrentPushSubscription,
  subscribeUserToPush,
  unsubscribeUserFromPush,
  sendPushNotificationEvent,
} from '../lib/pushClient';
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

const AppContext = createContext(null);
const THEME_STORAGE_KEY = 'kavio-theme';

function getStoredTheme() {
  if (typeof window === 'undefined') return 'dark';
  try {
    const val = window.localStorage.getItem(THEME_STORAGE_KEY);
    return val === 'light' || val === 'dark' || val === 'system' ? val : 'dark';
  } catch {
    return 'dark';
  }
}

function getSystemTheme() {
  if (typeof window === 'undefined' || !window.matchMedia) return 'dark';
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

export function AppProvider({ children }) {
  const [theme, setThemeState] = useState(getStoredTheme);
  const [systemTheme, setSystemTheme] = useState(getSystemTheme);
  const resolvedTheme = theme === 'system' ? systemTheme : theme;

  const setTheme = useCallback((nextTheme) => {
    const normalized = nextTheme === 'light' || nextTheme === 'system' ? nextTheme : 'dark';
    setThemeState(normalized);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, normalized);
      } catch {
        // Ignore storage quota errors
      }
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: light)');
    const handleChange = () => setSystemTheme(mq.matches ? 'light' : 'dark');
    mq.addEventListener?.('change', handleChange);
    return () => mq.removeEventListener?.('change', handleChange);
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.setAttribute('data-theme', resolvedTheme);
    const themeColorMeta = document.querySelector('meta[name="theme-color"]');
    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', resolvedTheme === 'light' ? '#f3f4f6' : '#0b0b0c');
    }
  }, [resolvedTheme]);
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [role, setRole] = useState('siswa'); // 'siswa' | 'wali'
  const [user, setUser] = useState(mockUser);
  const [modules, setModules] = useState(initialModules);
  const [tasks, setTasks] = useState(initialTasks);
  const [schedules, setSchedules] = useState(initialSchedules);
  const [payments, setPayments] = useState(initialPayments);
  const [notifications, setNotifications] = useState([]);
  const [toast, setToast] = useState(null);
  const [modalLockCount, setModalLockCount] = useState(0);
  const [showLoginPromoSplash, setShowLoginPromoSplash] = useState(false);
  const [pushEnabled, setPushEnabled] = useState(false);
  const [pushPermission, setPushPermission] = useState(() => getNotificationPermission());
  const [pushBusy, setPushBusy] = useState(false);
  const toastTimerRef = useRef(null);

  const pushSupported = isPushSupported();

  const showToast = useCallback((message, type = 'success') => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), message, type });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 3200);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast(null);
  }, []);

  useEffect(() => {
    if (!firebaseUser) {
      setPushEnabled(false);
      return;
    }
    setPushPermission(getNotificationPermission());
    getCurrentPushSubscription()
      .then((sub) => setPushEnabled(Boolean(sub)))
      .catch(() => setPushEnabled(false));
  }, [firebaseUser]);

  const enablePushNotifications = useCallback(async () => {
    if (!firebaseUser || pushBusy) return false;
    setPushBusy(true);
    try {
      const effectiveRole = isAdminEmail(firebaseUser.email || '') ? 'admin' : role;
      await subscribeUserToPush(firebaseUser.uid, effectiveRole);
      setPushEnabled(true);
      setPushPermission(getNotificationPermission());
      showToast('Notifikasi push berhasil diaktifkan pada perangkat ini.', 'success');
      return true;
    } catch (err) {
      setPushPermission(getNotificationPermission());
      showToast(err?.message || 'Gagal mengaktifkan notifikasi push.', 'info');
      return false;
    } finally {
      setPushBusy(false);
    }
  }, [firebaseUser, pushBusy, role, showToast]);

  const disablePushNotifications = useCallback(async () => {
    if (!firebaseUser || pushBusy) return;
    setPushBusy(true);
    try {
      await unsubscribeUserFromPush(firebaseUser.uid);
      setPushEnabled(false);
      setPushPermission(getNotificationPermission());
      showToast('Notifikasi push dinonaktifkan untuk perangkat ini.', 'info');
    } catch (err) {
      showToast(err?.message || 'Gagal menonaktifkan notifikasi push.', 'info');
    } finally {
      setPushBusy(false);
    }
  }, [firebaseUser, pushBusy, showToast]);

  const sendTestPushNotification = useCallback(async () => {
    if (!firebaseUser) return;
    const result = await sendPushNotificationEvent({
      eventType: 'test_push',
      data: { url: isAdminEmail(firebaseUser.email || '') ? '/admin' : '/' },
    });
    if (result?.ok && result.sent > 0) {
      showToast(`Tes notifikasi terkirim ke ${result.sent} perangkat.`, 'success');
    } else if (result?.ok && result.sent === 0) {
      showToast('Belum ada langganan push aktif di Firestore. Klik Aktifkan ulang.', 'info');
    } else {
      showToast(result?.error || 'Gagal mengirim tes notifikasi push.', 'info');
    }
  }, [firebaseUser, showToast]);

  const dismissLoginPromoSplash = useCallback(() => {
    setShowLoginPromoSplash(false);
  }, []);

  const refreshPortalData = useCallback(async () => {
    if (!firebaseUser || isAdminEmail(firebaseUser.email || '')) return;
    try {
      if (isAleshaAccount(firebaseUser.email || '')) {
        await backfillMissingAleshaRoadmap(firebaseUser.uid).catch(() => {});
      }
      const snap = await fetchPortalSnapshot(firebaseUser.uid);
      if (snap.user) {
        setUser(snap.user);
        if (snap.user.role) setRole(snap.user.role);
      }
      if (snap.modules) setModules(snap.modules);
      if (snap.tasks) setTasks(snap.tasks);
      if (snap.schedules) setSchedules(snap.schedules);
      if (snap.payments) setPayments(snap.payments);
      if (snap.notifications) setNotifications(snap.notifications);
    } catch (err) {
      console.warn('Manual portal refresh warning:', err?.message || err);
    }
  }, [firebaseUser]);

  const lockScroll = useCallback(() => {
    setModalLockCount((c) => c + 1);
  }, []);

  const unlockScroll = useCallback(() => {
    setModalLockCount((c) => Math.max(0, c - 1));
  }, []);

  // Listen to Firebase Auth state and subscribe to Firestore portal data
  useEffect(() => {
    let unsubFirestore = null;

    const unsubAuth = onAuthStateChanged(auth, (fbUser) => {
      setFirebaseUser(fbUser);
      setAuthReady(true);

      if (unsubFirestore) {
        unsubFirestore();
        unsubFirestore = null;
      }

      if (fbUser) {
        setIsAuthenticated(true);
        if (isAdminEmail(fbUser.email || '')) {
          setRole('admin');
          return;
        }
        setNotifications([]);
        if (isAleshaAccount(fbUser.email || '')) {
          backfillMissingAleshaRoadmap(fbUser.uid).catch((err) => {
            console.warn('Alesha roadmap backfill skipped:', err?.message || err);
          });
        }
        unsubFirestore = subscribePortalData(fbUser.uid, {
          onUser: (data) => {
            setUser(data);
            if (data.role) setRole(data.role);
          },
          onModules: setModules,
          onTasks: setTasks,
          onSchedules: setSchedules,
          onPayments: setPayments,
          onNotifications: setNotifications,
          onError: (err) => {
            console.warn('Firestore sync standby:', err?.message || err);
          },
        });
      } else {
        setIsAuthenticated(false);
    setShowLoginPromoSplash(false);
      }
    });

    return () => {
      unsubAuth();
      if (unsubFirestore) unsubFirestore();
    };
  }, []);

  const login = useCallback(
    async (selectedRole = 'siswa', credentials = {}) => {
      const { identifier, email, password, isDemo } = credentials;
      const rawId = (identifier ?? email ?? '').trim();

      try {
        let userCred;
        let authIdentifier = rawId;

        if (!rawId || !password || (!isPhoneInput(rawId) && !rawId.includes('@'))) {
          showToast('Masukkan nomor telepon/email dan kata sandi yang valid.', 'info');
          return false;
        }
        const authEmail = toFirebaseAuthEmail(rawId);
        authIdentifier = authEmail;
        userCred = await signInWithEmailAndPassword(auth, authEmail, password);

        const uid = userCred.user.uid;
        if (isAdminEmail(authIdentifier)) {
          setRole('admin');
          setIsAuthenticated(true);
          showToast('Selamat datang di KAVIO Admin Desktop!', 'success');
          return true;
        }

        const useAlesha = isAleshaAccount(authIdentifier);
        const activeBaseUser = useAlesha ? aleshaUser : mockUser;

        setRole(selectedRole);
        setUser({ ...activeBaseUser, role: selectedRole });
        if (useAlesha) {
          setModules(aleshaModules);
          setTasks(aleshaTasks);
          setSchedules(aleshaSchedules);
          setPayments(aleshaPayments);
          setNotifications(aleshaNotifications);
        } else {
          setModules(initialModules);
          setTasks(initialTasks);
          setSchedules(initialSchedules);
          setPayments(initialPayments);
          setNotifications(initialNotifications);
        }
        setIsAuthenticated(true);
        setShowLoginPromoSplash(true);

        // Seed or update role in Firestore (non-blocking if Firestore not enabled yet)
        seedUserPortalIfEmpty(uid, selectedRole, authIdentifier).catch((err) => {
          console.warn('Firestore seed skipped:', err?.message || err);
        });

        showToast(
          selectedRole === 'wali'
            ? `Selamat datang, ${activeBaseUser.guardianName} (Wali Murid)`
            : `Selamat datang kembali, ${activeBaseUser.name}!`,
          'success'
        );
        return true;
      } catch (err) {
        console.error('Firebase Auth error:', err);
        const msg =
          err?.code === 'auth/invalid-credential' ||
          err?.code === 'auth/wrong-password' ||
          err?.code === 'auth/user-not-found'
            ? 'Nomor telepon atau kata sandi tidak sesuai.'
            : 'Gagal masuk ke Firebase. Periksa koneksi atau gunakan Demo Quick Login.';
        showToast(msg, 'info');
        return false;
      }
    },
    [showToast]
  );

  const logout = useCallback(async () => {
    try {
      await signOut(auth);
    } catch (err) {
      console.warn('Sign out warning:', err);
    }
    setIsAuthenticated(false);
    setShowLoginPromoSplash(false);
    setUser(mockUser);
    setModules(initialModules);
    setTasks(initialTasks);
    setSchedules(initialSchedules);
    setPayments(initialPayments);
    setNotifications(initialNotifications);
    showToast('Anda telah keluar dari akun KAVIO Academy.', 'info');
  }, [showToast]);

  const submitTask = useCallback(
    (taskId, { answerText, fileName, attachmentData, attachmentType }) => {
      const targetTask = tasks.find((t) => t.id === taskId);
      const shouldIncrement = targetTask?.status === 'belum_dikirim';
      const nextCompleted = shouldIncrement
        ? Math.min(user.stats.tasksTotal, user.stats.tasksCompleted + 1)
        : user.stats.tasksCompleted;

      setTasks((prev) =>
        prev.map((t) => {
          if (t.id !== taskId) return t;
          return {
            ...t,
            status: 'dikirim',
            due: 'Baru saja dikirim',
            submittedAnswer: answerText || `Lampiran: ${fileName}`,
            fileName: fileName || null,
            attachmentData: attachmentData || null,
            attachmentType: attachmentType || null,
          };
        })
      );

      setUser((prev) => ({
        ...prev,
        stats: {
          ...prev.stats,
          tasksCompleted: nextCompleted,
        },
      }));

      if (firebaseUser) {
        syncSubmitTask(
          firebaseUser.uid,
          taskId,
          { answerText, fileName, attachmentData, attachmentType },
          nextCompleted,
          user.stats
        ).catch((err) => console.warn('Firestore submitTask error:', err));

        sendPushNotificationEvent({
          eventType: 'task_submitted',
          data: {
            studentName: user.name,
            taskId,
            taskTitle: targetTask?.title || 'Tugas Harian',
          },
        });
      }

      showToast('Tugas berhasil dikirim ke Kak Argon!', 'success');
    },
    [firebaseUser, tasks, user.stats, showToast]
  );

  const rescheduleSession = useCallback(
    (sessionId, { newDate, newSlot, reason }) => {
      const target = schedules.find((s) => s.id === sessionId);
      const seqTitle = formatSessionSequenceTitle(target, schedules);
      const now = new Date();
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
      const hh = String(now.getHours()).padStart(2, '0');
      const min = String(now.getMinutes()).padStart(2, '0');
      const dateLabel = `${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()} • ${hh}:${min}`;

      const notificationDoc = {
        id: `notif-${Date.now()}`,
        category: 'jadwal',
        type: 'reschedule_sent',
        scheduleId: sessionId,
        sessionTitle: seqTitle,
        originalSchedule: target
          ? `${target.dateLabel || ''} • ${target.shortTime || target.time || ''}`.trim()
          : '',
        requestedSchedule: `${newDate} (${newSlot})`,
        reason: reason || null,
        title: 'Request Perubahan Jadwal Terkirim',
        message: `Pengajuan reschedule untuk ${seqTitle} ke ${newDate} (${newSlot}) menunggu konfirmasi Admin.`,
        dateLabel,
        isRead: false,
        createdAtMs: Date.now(),
      };

      setSchedules((prev) =>
        prev.map((s) => {
          if (s.id !== sessionId) return s;
          return {
            ...s,
            status: 'menunggu_konfirmasi',
            rescheduleInfo: { newDate, newSlot, reason },
          };
        })
      );
      setNotifications((prev) => [notificationDoc, ...prev]);

      if (firebaseUser) {
        syncRescheduleSession(
          firebaseUser.uid,
          sessionId,
          { newDate, newSlot, reason },
          notificationDoc
        ).catch((err) => console.warn('Firestore reschedule error:', err));

        sendPushNotificationEvent({
          eventType: 'reschedule_requested',
          data: {
            studentName: user.name,
            scheduleId: sessionId,
            sessionTitle: seqTitle,
            newDate,
            newSlot,
          },
        });
      }

      showToast('Permintaan reschedule dikirim ke Admin & Kak Argon.', 'success');
    },
    [firebaseUser, schedules, showToast]
  );

  const markNotificationsRead = useCallback(
    (ids) => {
      const targetIds = ids && ids.length > 0
        ? ids
        : notifications.filter((n) => !n.isRead).map((n) => n.id);
      if (!targetIds.length) return;

      const idSet = new Set(targetIds);
      setNotifications((prev) =>
        prev.map((n) => (idSet.has(n.id) ? { ...n, isRead: true } : n))
      );

      if (firebaseUser) {
        const persistedIds = targetIds.filter((id) => !String(id).startsWith('derived-'));
        if (persistedIds.length > 0) {
          syncMarkNotificationsRead(firebaseUser.uid, persistedIds).catch((err) =>
            console.warn('Firestore markNotificationsRead error:', err)
          );
        }
      }
    },
    [firebaseUser, notifications]
  );

  const cancelReschedule = useCallback(
    (sessionId) => {
      setSchedules((prev) =>
        prev.map((s) => {
          if (s.id !== sessionId) return s;
          return {
            ...s,
            status: 'terjadwal',
            rescheduleInfo: null,
          };
        })
      );

      if (firebaseUser) {
        syncCancelReschedule(firebaseUser.uid, sessionId).catch((err) =>
          console.warn('Firestore cancelReschedule error:', err)
        );
      }

      showToast('Pengajuan perubahan jadwal dibatalkan.', 'info');
    },
    [firebaseUser, showToast]
  );

  const completeModuleProgress = useCallback(
    (moduleId) => {
      const shouldUnlockMod4 = moduleId === 'mod-3';

      setModules((prev) => {
        const updated = prev.map((m) => {
          if (m.id !== moduleId) return m;
          return {
            ...m,
            progress: 100,
            status: 'selesai',
          };
        });
        const mod3 = updated.find((m) => m.id === 'mod-3');
        if (mod3 && mod3.progress === 100) {
          return updated.map((m) =>
            m.id === 'mod-4' && m.status === 'terkunci'
              ? { ...m, status: 'berlangsung', progress: 10 }
              : m
          );
        }
        return updated;
      });

      if (firebaseUser) {
        syncCompleteModule(firebaseUser.uid, moduleId, shouldUnlockMod4).catch((err) =>
          console.warn('Firestore completeModule error:', err)
        );
      }

      showToast('Latihan selesai! Progres modul diperbarui ke 100%.', 'success');
    },
    [firebaseUser, showToast]
  );

  const submitPackageAction = useCallback(
    ({ actionType, tierCode, durationCode, paymentScheme, method, note }) => {
      if (role !== 'wali') {
        showToast('Perubahan paket & pembayaran hanya dapat dilakukan oleh Wali Murid.', 'info');
        return null;
      }

      const quote = computePackageQuote(tierCode, durationCode, paymentScheme);
      const now = new Date();
      const dd = String(now.getDate()).padStart(2, '0');
      const mm = String(now.getMonth() + 1).padStart(2, '0');
      const yy = String(now.getFullYear()).slice(-2);
      const rand = String(Math.floor(Math.random() * 900) + 100);
      const invoiceNo = `INV/KEEN/${dd}${mm}${yy}/${rand}`;

      const monthsShort = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
      const paidAtLabel = `${now.getDate()} ${monthsShort[now.getMonth()]} ${now.getFullYear()}`;
      const dueDate = new Date(now);
      dueDate.setDate(dueDate.getDate() + 7);
      const dueDateLabel = `${dueDate.getDate()} ${monthsShort[dueDate.getMonth()]} ${dueDate.getFullYear()}`;

      const currentPkg = user.activePackage || aleshaUser.activePackage;
      const isPelunasan = actionType === 'pelunasan';
      const activeDpPayment = isPelunasan
        ? payments.find((p) => p.status === 'dp_terbayar' && p.remainingBalance > 0)
        : null;

      const amount = isPelunasan && activeDpPayment ? activeDpPayment.remainingBalance : quote.amountDue;
      const totalPackageAmount =
        isPelunasan && activeDpPayment ? activeDpPayment.totalPackageAmount : quote.totalPackageAmount;
      const remainingBalance = isPelunasan ? 0 : quote.remainingBalance;

      const actionLabel =
        actionType === 'perpanjang'
          ? 'Perpanjangan Paket'
          : actionType === 'ganti_paket'
          ? 'Ganti Paket'
          : 'Pelunasan Paket';

      const newPayment = {
        id: `pay-${Date.now()}`,
        invoiceNo,
        actionType,
        packageTier: quote.tier.code,
        durationCode: quote.duration.code,
        durationMonths: quote.duration.months,
        paymentScheme: isPelunasan ? 'pelunasan' : paymentScheme,
        totalPackageAmount,
        amount,
        remainingBalance,
        method,
        status: 'menunggu_verifikasi',
        paidAtLabel,
        dueDateLabel: remainingBalance > 0 ? dueDateLabel : paidAtLabel,
        note:
          note ||
          `${actionLabel} ${quote.tier.name} • ${quote.duration.name} (${formatIDR(amount)})`,
        createdAtMs: Date.now(),
      };

      const nextActivePackage = {
        ...currentPkg,
        billingStatus: 'menunggu_verifikasi',
        pendingRequest: {
          actionType,
          tierCode: quote.tier.code,
          durationCode: quote.duration.code,
          amountDue: amount,
          totalPackageAmount,
          scheme: isPelunasan ? 'pelunasan' : paymentScheme,
          method,
          invoiceNo,
          requestedAtLabel: paidAtLabel,
        },
      };

      setPayments((prev) => [newPayment, ...prev]);
      setUser((prev) => ({
        ...prev,
        activePackage: nextActivePackage,
      }));

      if (firebaseUser) {
        syncPackageAndPayment(firebaseUser.uid, {
          nextActivePackage,
          newPayment,
        }).catch((err) => console.warn('Firestore submitPackageAction error:', err));

        sendPushNotificationEvent({
          eventType: 'payment_submitted',
          data: {
            studentName: user.name,
            invoiceNo,
            amountLabel: formatIDR(amount),
          },
        });
      }

      showToast(`${actionLabel} tercatat (${invoiceNo}). Konfirmasi ke Admin untuk verifikasi.`, 'success');
      return newPayment;
    },
    [role, user.activePackage, payments, firebaseUser, showToast]
  );

  return (
    <AppContext.Provider
      value={{
        theme,
        resolvedTheme,
        setTheme,
        authReady,
        firebaseUser,
        isAuthenticated,
        isAdmin: isAdminEmail(firebaseUser?.email || ''),
        role,
        setRole,
        user,
        modules,
        tasks,
        schedules,
        payments,
        notifications,
        toast,
        showToast,
        dismissToast,
        isScrollLocked: modalLockCount > 0,
        lockScroll,
        unlockScroll,
        showLoginPromoSplash,
        dismissLoginPromoSplash,
        refreshPortalData,
        pushSupported,
        pushEnabled,
        pushPermission,
        pushBusy,
        enablePushNotifications,
        disablePushNotifications,
        sendTestPushNotification,
        login,
        logout,
        submitTask,
        rescheduleSession,
        cancelReschedule,
        markNotificationsRead,
        completeModuleProgress,
        submitPackageAction,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
