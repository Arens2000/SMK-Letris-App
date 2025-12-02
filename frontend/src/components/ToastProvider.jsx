import React, { useState, useEffect, createContext, useContext } from 'react';
import { CheckCircle, XCircle, AlertCircle, Info, X } from 'lucide-react';

// Toast Context
const ToastContext = createContext();

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return context;
};

// Toast Provider
export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const addToast = (message, type = 'info', duration = 3000) => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type, duration }]);
    
    if (duration > 0) {
      setTimeout(() => {
        removeToast(id);
      }, duration);
    }
  };

  const removeToast = (id) => {
    setToasts(prev => prev.filter(toast => toast.id !== id));
  };

  const toast = {
    success: (message, duration) => addToast(message, 'success', duration),
    error: (message, duration) => addToast(message, 'error', duration),
    warning: (message, duration) => addToast(message, 'warning', duration),
    info: (message, duration) => addToast(message, 'info', duration),
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <ToastContainer toasts={toasts} onClose={removeToast} />
    </ToastContext.Provider>
  );
};

// Toast Container
const ToastContainer = ({ toasts, onClose }) => {
  return (
    <div className="fixed top-4 right-4 z-[100] space-y-2 pointer-events-none">
      {toasts.map(toast => (
        <Toast 
          key={toast.id} 
          toast={toast} 
          onClose={() => onClose(toast.id)} 
        />
      ))}
    </div>
  );
};

// Individual Toast
const Toast = ({ toast, onClose }) => {
  const [isExiting, setIsExiting] = useState(false);

  const handleClose = () => {
    setIsExiting(true);
    setTimeout(() => {
      onClose();
    }, 300);
  };

  const config = {
    success: {
      icon: CheckCircle,
      className: 'bg-green-500',
      iconClassName: 'text-white'
    },
    error: {
      icon: XCircle,
      className: 'bg-red-500',
      iconClassName: 'text-white'
    },
    warning: {
      icon: AlertCircle,
      className: 'bg-yellow-500',
      iconClassName: 'text-white'
    },
    info: {
      icon: Info,
      className: 'bg-blue-500',
      iconClassName: 'text-white'
    }
  };

  const { icon: Icon, className, iconClassName } = config[toast.type];

  return (
    <div 
      className={`
        pointer-events-auto
        bg-white rounded-xl shadow-2xl p-4 min-w-[320px] max-w-md
        flex items-start space-x-3
        transform transition-all duration-300
        ${isExiting ? 'translate-x-[400px] opacity-0' : 'translate-x-0 opacity-100'}
      `}
    >
      <div className={`w-8 h-8 rounded-lg ${className} flex items-center justify-center flex-shrink-0`}>
        <Icon className={`w-5 h-5 ${iconClassName}`} />
      </div>
      <div className="flex-1 pt-0.5">
        <p className="text-sm font-semibold text-gray-800">{toast.message}</p>
      </div>
      <button
        onClick={handleClose}
        className="p-1 hover:bg-gray-100 rounded-lg transition-colors flex-shrink-0"
      >
        <X className="w-4 h-4 text-gray-400" />
      </button>
    </div>
  );
};

export default ToastProvider;