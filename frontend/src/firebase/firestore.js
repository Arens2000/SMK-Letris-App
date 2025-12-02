import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  addDoc, 
  updateDoc, 
  query,
  where
} from 'firebase/firestore';
import { db } from './config';

// ==================== USERS ====================

export const getUsers = async () => {
  const querySnapshot = await getDocs(collection(db, 'users'));
  return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};

export const getUserById = async (userId) => {
  const docRef = doc(db, 'users', userId);
  const docSnap = await getDoc(docRef);
  
  if (docSnap.exists()) {
    return { id: docSnap.id, ...docSnap.data() };
  }
  return null;
};

// ==================== GRADES ====================

export const getGradesByStudent = async (studentId) => {
  const q = query(
    collection(db, 'grades'),
    where('studentId', '==', studentId)
  );
  
  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};

export const addGrade = async (gradeData) => {
  return await addDoc(collection(db, 'grades'), {
    ...gradeData,
    createdAt: new Date().toISOString()
  });
};