/* Shows "your turn" notifications while the site is closed. Firebase shows the notification part of each message itself. */
importScripts('https://www.gstatic.com/firebasejs/13.4.0/firebase-app-compat.js', 'https://www.gstatic.com/firebasejs/13.4.0/firebase-messaging-compat.js');
firebase.initializeApp({
  apiKey: 'AIzaSyDQbn0_S3snj66U0yDd-6csDP0KnW_q5pQ',
  projectId: 'mama-hanan-games',
  messagingSenderId: '738240729049',
  appId: '1:738240729049:web:0e1d429fefbd31768613c8'
});
firebase.messaging();
