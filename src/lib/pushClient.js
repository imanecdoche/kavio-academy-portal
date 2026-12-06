import { collection, doc, setDoc, deleteDoc, getDocs, serverTimestamp } from 'firebase/firestore';
import { auth, db } from './firebase';

const VAPID_PUBLIC_KEY =
  import.meta.env.VITE_VAPID_PUBLIC_KEY ||
  'BFEOq2R59lYP2NVTcjwfBYr9X8eNnqle308bhwgES-qGOP0HUABUOonGIpdC_Qu3NBk0-YgB_d-Zq7-m4idjnwg';

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

async function hashEndpoint(endpoint) {
  if (window.crypto?.subtle) {
    const buf = await window.crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(endpoint)
    );
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
      .slice(0, 32);
  }
  return btoa(endpoint).replace(/[^a-zA-Z0-9]/g, '').slice(0, 32);
}

export function isPushSupported() {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

export function getNotificationPermission() {
  if (!isPushSupported()) return 'unsupported';
  return Notification.permission;
}

export async function getCurrentPushSubscription() {
  if (!isPushSupported()) return null;
  const reg = await navigator.serviceWorker.ready;
  return reg.pushManager.getSubscription();
}

export async function subscribeUserToPush(uid, role = 'siswa') {
  if (!isPushSupported()) {
    throw new Error('Browser ini belum mendukung Web Push Notification.');
  }

  let permission = Notification.permission;
  if (permission === 'default') {
    permission = await Notification.requestPermission();
  }
  if (permission !== 'granted') {
    throw new Error('Izin notifikasi ditolak. Aktifkan izin notifikasi di pengaturan browser.');
  }

  const reg = await navigator.serviceWorker.register('/sw.js');
  await reg.update().catch(() => {});
  await navigator.serviceWorker.ready;

  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
    });
  }

  const json = sub.toJSON();
  const subId = await hashEndpoint(sub.endpoint);

  await setDoc(doc(db, 'users', uid, 'pushSubscriptions', subId), {
    id: subId,
    endpoint: sub.endpoint,
    keys: {
      p256dh: json.keys?.p256dh || '',
      auth: json.keys?.auth || '',
    },
    role,
    userAgent: (navigator.userAgent || '').slice(0, 280),
    createdAtMs: Date.now(),
    updatedAt: serverTimestamp(),
  });

  return sub;
}

export async function unsubscribeUserFromPush(uid) {
  if (!isPushSupported()) return;
  const sub = await getCurrentPushSubscription();
  if (sub) {
    const subId = await hashEndpoint(sub.endpoint);
    await sub.unsubscribe().catch(() => {});
    if (uid) {
      await deleteDoc(doc(db, 'users', uid, 'pushSubscriptions', subId)).catch(() => {});
    }
  } else if (uid) {
    const snap = await getDocs(collection(db, 'users', uid, 'pushSubscriptions'));
    for (const d of snap.docs) {
      await deleteDoc(d.ref).catch(() => {});
    }
  }
}

export async function sendPushNotificationEvent({ eventType, targetUids = [], data = {} }) {
  try {
    const currentUser = auth.currentUser;
    if (!currentUser) return { ok: false, error: 'Not signed in' };
    const idToken = await currentUser.getIdToken();
    const res = await fetch('/api/push/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ eventType, targetUids, data }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      console.warn('Push dispatch failed:', json?.error || res.status);
      return { ok: false, error: json?.error || `HTTP ${res.status}` };
    }
    return { ok: true, ...json };
  } catch (err) {
    console.warn('Push dispatch skipped:', err?.message || err);
    return { ok: false, error: err?.message || 'Network error' };
  }
}
