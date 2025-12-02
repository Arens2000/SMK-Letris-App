import React, { useState } from 'react';
import { User, LogOut, Key, Settings, ChevronDown } from 'lucide-react';

const ProfileDropdown = ({ currentUser, onLogout, onChangePassword }) => {
  const [isOpen, setIsOpen] = useState(false);

  const getInitials = (name) => {
    return name
      ?.split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || 'U';
  };

  const getRoleBadge = (role) => {
    const roleMap = {
      'admin': { label: 'ADMIN', color: 'bg-red-100 text-red-700' },
      'guru': { label: 'GURU', color: 'bg-blue-100 text-blue-700' },
      'siswa': { label: 'SISWA', color: 'bg-green-100 text-green-700' }
    };
    return roleMap[role] || { label: role?.toUpperCase(), color: 'bg-gray-100 text-gray-700' };
  };

  const roleBadge = getRoleBadge(currentUser.role);

  return (
    <div className="relative">
      {/* Profile Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center space-x-3 px-4 py-2 rounded-xl hover:bg-white/10 transition-all duration-200 group"
      >
        {/* Avatar */}
        <div className="relative">
          {currentUser.photoURL ? (
            <img 
              src={currentUser.photoURL} 
              alt={currentUser.name}
              className="w-10 h-10 rounded-full object-cover border-2 border-white/20"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center text-white font-bold border-2 border-white/20">
              {getInitials(currentUser.name)}
            </div>
          )}
          <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-white"></div>
        </div>

        {/* User Info */}
        <div className="hidden md:block text-left">
          <p className="text-sm font-semibold text-white">{currentUser.name}</p>
          <p className="text-xs text-white/70">{currentUser.email}</p>
        </div>

        {/* Dropdown Icon */}
        <ChevronDown className={`w-4 h-4 text-white/70 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <>
          {/* Backdrop */}
          <div 
            className="fixed inset-0 z-40" 
            onClick={() => setIsOpen(false)}
          ></div>

          {/* Menu */}
          <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-2xl z-50 overflow-hidden border border-gray-100">
            {/* Header */}
            <div className="p-6 bg-gradient-to-br from-gray-50 to-white border-b border-gray-100">
              <div className="flex items-center space-x-4">
                {currentUser.photoURL ? (
                  <img 
                    src={currentUser.photoURL} 
                    alt={currentUser.name}
                    className="w-16 h-16 rounded-full object-cover border-4 border-white shadow-lg"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white font-bold text-2xl shadow-lg border-4 border-white">
                    {getInitials(currentUser.name)}
                  </div>
                )}
                <div className="flex-1">
                  <h3 className="text-lg font-bold text-gray-800">{currentUser.name}</h3>
                  <p className="text-sm text-gray-600 mb-2">{currentUser.email}</p>
                  <span className={`inline-block px-3 py-1 rounded-lg text-xs font-bold ${roleBadge.color}`}>
                    {roleBadge.label}
                  </span>
                </div>
              </div>

              {/* Additional Info */}
              <div className="mt-4 grid grid-cols-2 gap-3">
                {currentUser.nis && (
                  <div className="bg-white rounded-lg p-3 shadow-sm">
                    <p className="text-xs text-gray-500">NIS</p>
                    <p className="text-sm font-bold text-gray-800">{currentUser.nis}</p>
                  </div>
                )}
                {currentUser.nip && (
                  <div className="bg-white rounded-lg p-3 shadow-sm">
                    <p className="text-xs text-gray-500">NIP</p>
                    <p className="text-sm font-bold text-gray-800">{currentUser.nip}</p>
                  </div>
                )}
                {currentUser.class && (
                  <div className="bg-white rounded-lg p-3 shadow-sm">
                    <p className="text-xs text-gray-500">Kelas</p>
                    <p className="text-sm font-bold text-gray-800">{currentUser.class}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Menu Items */}
            <div className="p-2">
              <button
                onClick={() => {
                  setIsOpen(false);
                  onChangePassword();
                }}
                className="w-full flex items-center space-x-3 px-4 py-3 rounded-xl hover:bg-gray-50 transition-colors text-left group"
              >
                <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center group-hover:bg-blue-200 transition-colors">
                  <Key className="w-5 h-5 text-blue-600" />
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-gray-800">Ubah Password</p>
                  <p className="text-xs text-gray-500">Ganti password akun Anda</p>
                </div>
              </button>

              <button
                onClick={() => {
                  setIsOpen(false);
                  onLogout();
                }}
                className="w-full flex items-center space-x-3 px-4 py-3 rounded-xl hover:bg-red-50 transition-colors text-left group mt-1"
              >
                <div className="w-10 h-10 rounded-lg bg-red-100 flex items-center justify-center group-hover:bg-red-200 transition-colors">
                  <LogOut className="w-5 h-5 text-red-600" />
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-gray-800">Logout</p>
                  <p className="text-xs text-gray-500">Keluar dari akun</p>
                </div>
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default ProfileDropdown;