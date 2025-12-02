import { 
  signInWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged,
  updatePassword,
  EmailAuthProvider,
  reauthenticateWithCredential
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from './config';

// Login user
export const loginUser = async (email, password) => {
  try {
    // Sign in dengan Firebase Auth
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;
    
    console.log('✅ Firebase Auth successful, UID:', user.uid);
    
    // Get user data dari Firestore menggunakan UID
    const userDocRef = doc(db, 'users', user.uid);
    const userDoc = await getDoc(userDocRef);
    
    if (!userDoc.exists()) {
      console.error('❌ User document not found in Firestore for UID:', user.uid);
      throw new Error('Data user tidak ditemukan! Hubungi administrator.');
    }
    
    const userData = userDoc.data();
    console.log('✅ User data loaded:', userData);
    
    return {
      id: user.uid,
      email: user.email,
      ...userData
    };
  } catch (error) {
    console.error('❌ Login error:', error);
    throw error;
  }
};

// Logout user
export const logoutUser = async () => {
  try {
    await signOut(auth);
    console.log('✅ Logout successful');
  } catch (error) {
    console.error('❌ Logout error:', error);
    throw error;
  }
};

// Listen to auth state changes
export const onAuthStateChange = (callback) => {
  return onAuthStateChanged(auth, async (user) => {
    if (user) {
      try {
        // Get user data from Firestore
        const userDocRef = doc(db, 'users', user.uid);
        const userDoc = await getDoc(userDocRef);
        
        if (userDoc.exists()) {
          const userData = {
            id: user.uid,
            email: user.email,
            ...userDoc.data()
          };
          callback(userData);
        } else {
          console.error('User document not found');
          callback(null);
        }
      } catch (error) {
        console.error('Error loading user data:', error);
        callback(null);
      }
    } else {
      callback(null);
    }
  });
};

// Change password
export const changePassword = async (currentPassword, newPassword) => {
  try {
    const user = auth.currentUser;
    if (!user) {
      throw new Error('No user logged in');
    }

    // Re-authenticate user
    const credential = EmailAuthProvider.credential(
      user.email,
      currentPassword
    );
    await reauthenticateWithCredential(user, credential);

    // Update password
    await updatePassword(user, newPassword);
    
    console.log('✅ Password changed successfully');
  } catch (error) {
    console.error('❌ Change password error:', error);
    throw error;
  }
};