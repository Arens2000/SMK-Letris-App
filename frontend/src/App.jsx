import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ToastProvider } from './components/ToastProvider';
import { onAuthStateChange } from './firebase/auth';
import LoginPage from './pages/LoginPage';
import SiswaView from './components/SiswaView';
import GuruView from './components/GuruView';
import AdminView from './components/AdminView';

function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChange((user) => {
      setCurrentUser(user);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 font-medium">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <ToastProvider>
      <Router>
        <Routes>
          <Route 
            path="/login" 
            element={!currentUser ? <LoginPage /> : <Navigate to="/" replace />} 
          />
          
          <Route
            path="/"
            element={
              currentUser ? (
                currentUser.role === 'siswa' ? (
                  <SiswaView currentUser={currentUser} />
                ) : currentUser.role === 'guru' ? (
                  <GuruView currentUser={currentUser} />
                ) : currentUser.role === 'admin' ? (
                  <AdminView currentUser={currentUser} />
                ) : (
                  <Navigate to="/login" replace />
                )
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </ToastProvider>
  );
}

export default App;