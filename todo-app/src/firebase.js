import { initializeApp } from 'firebase/app';
import { getDatabase } from 'firebase/database';

// Firebase configuration - You'll need to replace these with your actual Firebase config
const firebaseConfig = {
  apiKey: "demo-api-key",
  authDomain: "todo-app-demo.firebaseapp.com",
  databaseURL: "https://todo-app-demo-default-rtdb.firebaseio.com",
  projectId: "todo-app-demo",
  storageBucket: "todo-app-demo.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abcdef123456"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Realtime Database and get a reference to the service
export const database = getDatabase(app);
export default app;