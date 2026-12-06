import { createRequire } from 'node:module';
import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

const require = createRequire(import.meta.url);
const webpush = require('web-push');

export const ADMIN_UID = 'WBcitYhbXNhGaV93nelOaWmA0WL2';
export const ADMIN_EMAIL = 'admin@kavio.id';

function parseServiceAccount() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    try {
      const decoded = Buffer.from(raw, 'base64').toString('utf8');
      return JSON.parse(decoded);
    } catch {
      return null;
    }
  }
}

export function getFirebaseAdmin() {
  const sa = parseServiceAccount();
  if (!sa) {
    throw new Error('FIREBASE_SERVICE_ACCOUNT environment variable is not configured.');
  }
  if (!getApps().length) {
    initializeApp({ credential: cert(sa) });
  }
  return {
    adminAuth: getAuth(),
    adminDb: getFirestore(),
  };
}

export function configureWebPush() {
  const publicKey = process.env.VAPID_PUBLIC_KEY || process.env.VITE_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT || 'mailto:admin@kavio.id';
  if (!publicKey || !privateKey) {
    throw new Error('VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY must be configured.');
  }
  webpush.setVapidDetails(subject, publicKey, privateKey);
  return webpush;
}

export async function sendPushToUserIds(adminDb, wp, userIds, payload) {
  let sent = 0;
  let removed = 0;
  let failed = 0;
  const body = JSON.stringify(payload);

  for (const uid of userIds) {
    const snap = await adminDb.collection('users').doc(uid).collection('pushSubscriptions').get();
    for (const docSnap of snap.docs) {
      const sub = docSnap.data();
      if (!sub?.endpoint || !sub?.keys?.p256dh || !sub?.keys?.auth) continue;
      try {
        await wp.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: {
              p256dh: sub.keys.p256dh,
              auth: sub.keys.auth,
            },
          },
          body
        );
        sent++;
      } catch (err) {
        if (err?.statusCode === 404 || err?.statusCode === 410) {
          await docSnap.ref.delete().catch(() => {});
          removed++;
        } else {
          failed++;
        }
      }
    }
  }

  return { sent, removed, failed };
}
