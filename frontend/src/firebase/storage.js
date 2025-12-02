import { getStorage } from 'firebase/storage';
import { getApp } from 'firebase/app';

// Get the default Firebase app instance that's already initialized in config.js
const app = getApp();

// Initialize Firebase Storage
export const storage = getStorage(app);