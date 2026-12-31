importScripts("https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.12.0/firebase-messaging-compat.js");

firebase.initializeApp({
  apiKey: "AIzaSyA_xVCyE4hb5Ag8aMn--MJamyQ1HCQSJWw",
  authDomain: "rentmatch-f19af.firebaseapp.com",
  projectId: "rentmatch-f19af",
  storageBucket: "rentmatch-f19af.firebasestorage.app",
  messagingSenderId: "90676462139",
  appId: "1:90676462139:web:828d4a2f4ae28bc7bb121e",
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const title = payload?.notification?.title || payload?.data?.title || "RentMatch";
  const body = payload?.notification?.body || payload?.data?.body || "";
  const clickUrl = payload?.data?.clickUrl || payload?.fcmOptions?.link || "/notification";

  self.registration.showNotification(title, {
    body,
    icon: "/logo192.png",
    data: { clickUrl },
  });
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = event.notification?.data?.clickUrl || "/notification";
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ("focus" in client) {
          client.focus();
          if ("navigate" in client) {
            return client.navigate(targetUrl);
          }
          return;
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })
  );
});
