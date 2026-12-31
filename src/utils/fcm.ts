import { getApp, getApps, initializeApp } from "firebase/app";
import {
  getMessaging,
  getToken,
  isSupported,
  onMessage,
  MessagePayload,
} from "firebase/messaging";

const firebaseConfig = {
  apiKey: process.env.REACT_APP_FIREBASE_API_KEY,
  authDomain: process.env.REACT_APP_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.REACT_APP_FIREBASE_PROJECT_ID,
  storageBucket: process.env.REACT_APP_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.REACT_APP_FIREBASE_APP_ID,
};

const getFirebaseApp = () => {
  if (
    !firebaseConfig.apiKey ||
    !firebaseConfig.projectId ||
    !firebaseConfig.appId
  ) {
    console.warn(
      "[FCM] Missing Firebase env config. Restart the frontend dev server after updating .env.",
    );
    return null;
  }
  return getApps().length ? getApp() : initializeApp(firebaseConfig);
};

export const getFcmToken = async (timeoutMs = 5000): Promise<string | null> => {
  try {
    if (
      typeof window === "undefined" ||
      typeof Notification === "undefined" ||
      !("serviceWorker" in navigator)
    ) {
      console.warn(
        "[FCM] Browser does not support Notification or ServiceWorker.",
        {
          origin: typeof window !== "undefined" ? window.location.origin : "",
          isSecureContext:
            typeof window !== "undefined" ? window.isSecureContext : false,
        },
      );
      return null;
    }

    if (!window.isSecureContext) {
      console.warn(
        "[FCM] Insecure context — Web Push requires HTTPS or http://localhost.",
        {
          origin: window.location.origin,
        },
      );
      return null;
    }

    // Always ask for permission if not already granted; skip prompting if already enabled
    const permissionPromise =
      Notification.permission === "granted"
        ? Promise.resolve<NotificationPermission>("granted")
        : Notification.requestPermission();

    const tokenPromise = (async (): Promise<string | null> => {
      const permission = await permissionPromise;
      if (permission !== "granted") {
        console.warn("[FCM] Notification permission not granted:", permission);
        return null;
      }

      const supported = await isSupported();
      if (!supported) {
        console.warn(
          "[FCM] Firebase Messaging is not supported in this browser.",
        );
        return null;
      }

      const app = getFirebaseApp();
      if (!app) return null;

      const vapidKey = process.env.REACT_APP_FIREBASE_VAPID_KEY;
      if (!vapidKey) {
        console.warn("[FCM] Missing REACT_APP_FIREBASE_VAPID_KEY.");
        return null;
      }

      const registration = await navigator.serviceWorker.register(
        "/firebase-messaging-sw.js",
      );
      const messaging = getMessaging(app);
      const token = await getToken(messaging, {
        vapidKey,
        serviceWorkerRegistration: registration,
      });
      console.info("[FCM] Token retrieved successfully.");
      return token || null;
    })();

    if (!timeoutMs || timeoutMs <= 0) {
      return await tokenPromise;
    }

    return await Promise.race([
      tokenPromise,
      new Promise<null>((resolve) =>
        setTimeout(() => resolve(null), timeoutMs),
      ),
    ]);
  } catch (error) {
    console.warn("[FCM] Unable to retrieve FCM token:", error);
    return null;
  }
};

export const listenForegroundNotifications = (
  onReceive: (payload: MessagePayload) => void,
): (() => void) => {
  let unsubscribe = () => {};

  (async () => {
    try {
      if (typeof window === "undefined") return;
      const supported = await isSupported();
      if (!supported) return;
      const app = getFirebaseApp();
      if (!app) return;
      const messaging = getMessaging(app);
      unsubscribe = onMessage(messaging, onReceive);
    } catch (error) {
      console.warn("Foreground FCM listener setup failed:", error);
    }
  })();

  return () => unsubscribe();
};
