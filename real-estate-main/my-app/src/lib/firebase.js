import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth } from "firebase/auth";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBDpXuElgNk8PfvfhFZmSlFUV06RlcrJAU",
  authDomain: "estatenexus-7116e.firebaseapp.com",
  projectId: "estatenexus-7116e",
  storageBucket: "estatenexus-7116e.firebasestorage.app",
  messagingSenderId: "230238777505",
  appId: "1:230238777505:web:5e2517f88891045495c0e0",
  measurementId: "G-DYXQQRYNDN",
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const auth = getAuth(app);

// Export the services so they can be used in other files
export { app, analytics, auth };
