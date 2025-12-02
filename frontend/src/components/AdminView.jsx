import React, { useState, useEffect } from 'react';
import { 
  Home, 
  Users, 
  BookOpen, 
  School,
  Settings,
  Activity,
  BarChart,
  Plus,
  Search,
  Edit,
  Trash2,
  Download,
  Upload,
  X,
  Eye,
  Filter,
  TrendingUp,
  TrendingDown,
  AlertCircle,
  CheckCircle,
  Clock,
  Shield
} from 'lucide-react';
import { 
  collection, 
  getDocs, 
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  setDoc,
  query,
  where,
  orderBy
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../firebase/config';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from '../firebase/storage';
import ProfileDropdown from './ProfileDropdown';
import ChangePasswordModal from './ChangePasswordModal';
import { useToast } from './ToastProvider';
import { logoutUser } from '../firebase/auth';
import { useNavigate } from 'react-router-dom';

const AdminView = ({ currentUser }) => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [users, setUsers] = useState([]);
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [activities, setActivities] = useState([]);
  const [grades, setGrades] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Modal states
  const [showUserModal, setShowUserModal] = useState(false);
  const [showClassModal, setShowClassModal] = useState(false);
  const [showSubjectModal, setShowSubjectModal] = useState(false);
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  // Toast and navigation
  const toast = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    loadAdminData();
  }, []);

  const loadAdminData = async () => {
    setLoading(true);
    try {
      // Load Users
      const usersSnapshot = await getDocs(collection(db, 'users'));
      const usersData = usersSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setUsers(usersData);

      // Load Classes
      const classesSnapshot = await getDocs(collection(db, 'classes'));
      const classesData = classesSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setClasses(classesData);

      // Load Subjects
      const subjectsSnapshot = await getDocs(collection(db, 'subjects'));
      const subjectsData = subjectsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setSubjects(subjectsData);

      // Load Activities
      const activitiesSnapshot = await getDocs(collection(db, 'activities'));
      const activitiesData = activitiesSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setActivities(activitiesData);

      // Load Grades
      const gradesSnapshot = await getDocs(collection(db, 'grades'));
      const gradesData = gradesSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setGrades(gradesData);

      // Load Attendance
      const attendanceSnapshot = await getDocs(collection(db, 'attendance'));
      const attendanceData = attendanceSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setAttendance(attendanceData);

    } catch (error) {
      console.error('Error loading admin data:', error);
      toast.error('Gagal memuat data!');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logoutUser();
      toast.success('Berhasil logout!');
      navigate('/login');
    } catch (error) {
      console.error('Logout error:', error);
      toast.error('Gagal logout!');
    }
  };

  // USER MANAGEMENT
  const handleAddUser = async (userData) => {
    try {
      // Check if email already exists
      const emailQuery = query(collection(db, 'users'), where('email', '==', userData.email));
      const emailSnapshot = await getDocs(emailQuery);
      
      if (!emailSnapshot.empty) {
        toast.error('Email sudah digunakan! Gunakan email lain.');
        return;
      }

      // Create auth user
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        userData.email,
        userData.password
      );

      // Get the UID from Auth
      const uid = userCredential.user.uid;
      
      console.log('✅ User created in Auth, UID:', uid);

      // Upload profile picture if provided
      let photoURL = null;
      if (userData.selectedFile) {
        try {
          const storageRef = ref(storage, `profile-pictures/${uid}`);
          await uploadBytes(storageRef, userData.selectedFile);
          photoURL = await getDownloadURL(storageRef);
          console.log('✅ Profile picture uploaded');
        } catch (uploadError) {
          console.error('Error uploading photo:', uploadError);
          toast.warning('User dibuat tapi foto gagal diupload');
        }
      }

      // Add to Firestore using Auth UID as document ID
      await setDoc(doc(db, 'users', uid), {
        name: userData.name,
        email: userData.email,
        role: userData.role,
        nis: userData.nis || '',
        nip: userData.nip || '',
        class: userData.class || '',
        photoURL: photoURL || '',
        createdAt: new Date().toISOString()
      });
      
      console.log('✅ User data saved to Firestore');

      toast.success('User berhasil ditambahkan!');
      setShowUserModal(false);
      loadAdminData();
    } catch (error) {
      console.error('❌ Error adding user:', error);
      
      // Better error messages
      if (error.code === 'auth/email-already-in-use') {
        toast.error('Email sudah terdaftar di sistem! Gunakan email lain.');
      } else if (error.code === 'auth/weak-password') {
        toast.error('Password terlalu lemah! Minimal 6 karakter.');
      } else if (error.code === 'auth/invalid-email') {
        toast.error('Format email tidak valid!');
      } else {
        toast.error('Gagal menambahkan user: ' + error.message);
      }
    }
  };

  const handleUpdateUser = async (userId, userData) => {
    try {
      // Upload new profile picture if provided
      let photoURL = userData.photoURL;
      if (userData.selectedFile) {
        try {
          const storageRef = ref(storage, `profile-pictures/${userId}`);
          await uploadBytes(storageRef, userData.selectedFile);
          photoURL = await getDownloadURL(storageRef);
        } catch (uploadError) {
          console.error('Error uploading photo:', uploadError);
        }
      }

      const updateData = { ...userData };
      delete updateData.selectedFile;
      delete updateData.password;

      await updateDoc(doc(db, 'users', userId), {
        ...updateData,
        photoURL: photoURL || userData.photoURL || '',
        updatedAt: new Date().toISOString()
      });
      
      toast.success('User berhasil diupdate!');
      setShowUserModal(false);
      setEditingItem(null);
      loadAdminData();
    } catch (error) {
      console.error('Error updating user:', error);
      toast.error('Gagal mengupdate user!');
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm('Yakin ingin menghapus user ini?')) return;
    try {
      await deleteDoc(doc(db, 'users', userId));
      toast.success('User berhasil dihapus!');
      loadAdminData();
    } catch (error) {
      console.error('Error deleting user:', error);
      toast.error('Gagal menghapus user!');
    }
  };

  // CLASS MANAGEMENT
  const handleAddClass = async (classData) => {
    try {
      await addDoc(collection(db, 'classes'), {
        ...classData,
        createdAt: new Date().toISOString()
      });
      toast.success('Kelas berhasil ditambahkan!');
      setShowClassModal(false);
      loadAdminData();
    } catch (error) {
      console.error('Error adding class:', error);
      toast.error('Gagal menambahkan kelas!');
    }
  };

  const handleUpdateClass = async (classId, classData) => {
    try {
      await updateDoc(doc(db, 'classes', classId), {
        ...classData,
        updatedAt: new Date().toISOString()
      });
      toast.success('Kelas berhasil diupdate!');
      setShowClassModal(false);
      setEditingItem(null);
      loadAdminData();
    } catch (error) {
      console.error('Error updating class:', error);
      toast.error('Gagal mengupdate kelas!');
    }
  };

  const handleDeleteClass = async (classId) => {
    if (!window.confirm('Yakin ingin menghapus kelas ini?')) return;
    try {
      await deleteDoc(doc(db, 'classes', classId));
      toast.success('Kelas berhasil dihapus!');
      loadAdminData();
    } catch (error) {
      console.error('Error deleting class:', error);
      toast.error('Gagal menghapus kelas!');
    }
  };

  // SUBJECT MANAGEMENT
  const handleAddSubject = async (subjectData) => {
    try {
      await addDoc(collection(db, 'subjects'), {
        ...subjectData,
        createdAt: new Date().toISOString()
      });
      toast.success('Mata pelajaran berhasil ditambahkan!');
      setShowSubjectModal(false);
      loadAdminData();
    } catch (error) {
      console.error('Error adding subject:', error);
      toast.error('Gagal menambahkan mata pelajaran!');
    }
  };

  const handleUpdateSubject = async (subjectId, subjectData) => {
    try {
      await updateDoc(doc(db, 'subjects', subjectId), {
        ...subjectData,
        updatedAt: new Date().toISOString()
      });
      toast.success('Mata pelajaran berhasil diupdate!');
      setShowSubjectModal(false);
      setEditingItem(null);
      loadAdminData();
    } catch (error) {
      console.error('Error updating subject:', error);
      toast.error('Gagal mengupdate mata pelajaran!');
    }
  };

  const handleDeleteSubject = async (subjectId) => {
    if (!window.confirm('Yakin ingin menghapus mata pelajaran ini?')) return;
    try {
      await deleteDoc(doc(db, 'subjects', subjectId));
      toast.success('Mata pelajaran berhasil dihapus!');
      loadAdminData();
    } catch (error) {
      console.error('Error deleting subject:', error);
      toast.error('Gagal menghapus mata pelajaran!');
    }
  };

  // EXPORT FUNCTIONS
  const exportUsersToCSV = () => {
    const csvData = users.map(u => 
      `${u.name},${u.email},${u.role},${u.nis || '-'},${u.nip || '-'}`
    ).join('\n');
    
    const blob = new Blob([`Nama,Email,Role,NIS,NIP\n${csvData}`], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'data_users.csv';
    a.click();
    toast.success('File berhasil diexport!');
  };

  const exportGradesToCSV = () => {
    const csvData = grades.map(g => 
      `${g.student_name},${g.subject_name},${g.semester},${g.nilai}`
    ).join('\n');
    
    const blob = new Blob([`Nama Siswa,Mata Pelajaran,Semester,Nilai\n${csvData}`], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'data_nilai.csv';
    a.click();
    toast.success('File berhasil diexport!');
  };

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: Home },
    { id: 'users', label: 'Manajemen User', icon: Users },
    { id: 'classes', label: 'Manajemen Kelas', icon: School },
    { id: 'subjects', label: 'Mata Pelajaran', icon: BookOpen },
    { id: 'activities', label: 'Kegiatan', icon: Activity },
    { id: 'reports', label: 'Laporan', icon: BarChart },
  ];

  const filteredUsers = users.filter(u =>
    u.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.nis?.includes(searchTerm) ||
    u.nip?.includes(searchTerm)
  );

  const calculateStats = () => {
    const totalUsers = users.length;
    const totalStudents = users.filter(u => u.role === 'siswa').length;
    const totalTeachers = users.filter(u => u.role === 'guru').length;
    const totalClasses = classes.length;
    const totalSubjects = subjects.length;
    const totalActivities = activities.length;

    return {
      totalUsers,
      totalStudents,
      totalTeachers,
      totalClasses,
      totalSubjects,
      totalActivities
    };
  };

  const stats = calculateStats();

  return (
    <div className="flex h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Sidebar */}
      <div className="w-64 bg-gradient-to-b from-red-600 via-red-700 to-red-800 text-white shadow-2xl">
        <div className="p-6 border-b border-red-500/30">
          <ProfileDropdown
            currentUser={currentUser}
            onLogout={handleLogout}
            onChangePassword={() => setShowChangePasswordModal(true)}
          />
        </div>
        
        <nav className="mt-2 px-2">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-all duration-200 mb-1 ${
                activeTab === item.id
                  ? 'bg-white text-red-700 shadow-lg font-semibold'
                  : 'text-red-50 hover:bg-white/10'
              }`}
            >
              <item.icon className="w-5 h-5" />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-auto">
        <div className="p-8">
          {loading ? (
            <LoadingState />
          ) : (
            <>
              {activeTab === 'dashboard' && <DashboardTab stats={stats} />}
              {activeTab === 'users' && (
                <UsersTab 
                  users={filteredUsers}
                  searchTerm={searchTerm}
                  setSearchTerm={setSearchTerm}
                  onAdd={() => setShowUserModal(true)}
                  onEdit={(user) => { setEditingItem(user); setShowUserModal(true); }}
                  onDelete={handleDeleteUser}
                  onExport={exportUsersToCSV}
                />
              )}
              {activeTab === 'classes' && (
                <ClassesTab
                  classes={classes}
                  teachers={users.filter(u => u.role === 'guru')}
                  onAdd={() => setShowClassModal(true)}
                  onEdit={(cls) => { setEditingItem(cls); setShowClassModal(true); }}
                  onDelete={handleDeleteClass}
                />
              )}
              {activeTab === 'subjects' && (
                <SubjectsTab
                  subjects={subjects}
                  teachers={users.filter(u => u.role === 'guru')}
                  onAdd={() => setShowSubjectModal(true)}
                  onEdit={(subject) => { setEditingItem(subject); setShowSubjectModal(true); }}
                  onDelete={handleDeleteSubject}
                />
              )}
              {activeTab === 'activities' && <ActivitiesTab activities={activities} />}
              {activeTab === 'reports' && <ReportsTab grades={grades} onExport={exportGradesToCSV} />}
            </>
          )}
        </div>
      </div>

      {/* Modals */}
      {showUserModal && (
        <UserModal
          editingUser={editingItem}
          onClose={() => { setShowUserModal(false); setEditingItem(null); }}
          onSave={editingItem ? handleUpdateUser : handleAddUser}
        />
      )}

      {showClassModal && (
        <ClassModal
          editingClass={editingItem}
          teachers={users.filter(u => u.role === 'guru')}
          onClose={() => { setShowClassModal(false); setEditingItem(null); }}
          onSave={editingItem ? handleUpdateClass : handleAddClass}
        />
      )}

      {showSubjectModal && (
        <SubjectModal
          editingSubject={editingItem}
          teachers={users.filter(u => u.role === 'guru')}
          onClose={() => { setShowSubjectModal(false); setEditingItem(null); }}
          onSave={editingItem ? handleUpdateSubject : handleAddSubject}
        />
      )}

      {showChangePasswordModal && (
        <ChangePasswordModal
          onClose={() => setShowChangePasswordModal(false)}
        />
      )}
    </div>
  );
};

// Loading State
const LoadingState = () => (
  <div className="flex items-center justify-center h-96">
    <div className="text-center">
      <div className="w-16 h-16 border-4 border-red-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
      <p className="text-gray-600 font-medium">Loading data...</p>
    </div>
  </div>
);

// Dashboard Tab
const DashboardTab = ({ stats }) => {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-4xl font-bold text-gray-800">Dashboard Admin</h1>
        <div className="flex items-center space-x-2 px-4 py-2 bg-red-100 text-red-700 rounded-xl">
          <Shield className="w-5 h-5" />
          <span className="font-semibold">Administrator</span>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <StatCard
          title="Total User"
          value={stats.totalUsers}
          icon={Users}
          color="blue"
          trend="Terdaftar"
        />
        <StatCard
          title="Total Siswa"
          value={stats.totalStudents}
          icon={Users}
          color="green"
          trend="Aktif"
        />
        <StatCard
          title="Total Guru"
          value={stats.totalTeachers}
          icon={Users}
          color="purple"
          trend="Mengajar"
        />
        <StatCard
          title="Total Kelas"
          value={stats.totalClasses}
          icon={School}
          color="orange"
          trend="Tersedia"
        />
        <StatCard
          title="Mata Pelajaran"
          value={stats.totalSubjects}
          icon={BookOpen}
          color="pink"
          trend="Aktif"
        />
        <StatCard
          title="Kegiatan"
          value={stats.totalActivities}
          icon={Activity}
          color="indigo"
          trend="Berlangsung"
        />
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-2xl shadow-lg p-6">
        <h2 className="text-xl font-bold text-gray-800 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <button className="p-4 bg-blue-50 hover:bg-blue-100 rounded-xl transition-colors text-center">
            <Users className="w-8 h-8 mx-auto text-blue-600 mb-2" />
            <p className="text-sm font-semibold text-gray-700">Tambah User</p>
          </button>
          <button className="p-4 bg-green-50 hover:bg-green-100 rounded-xl transition-colors text-center">
            <School className="w-8 h-8 mx-auto text-green-600 mb-2" />
            <p className="text-sm font-semibold text-gray-700">Tambah Kelas</p>
          </button>
          <button className="p-4 bg-purple-50 hover:bg-purple-100 rounded-xl transition-colors text-center">
            <BookOpen className="w-8 h-8 mx-auto text-purple-600 mb-2" />
            <p className="text-sm font-semibold text-gray-700">Tambah Mapel</p>
          </button>
          <button className="p-4 bg-orange-50 hover:bg-orange-100 rounded-xl transition-colors text-center">
            <BarChart className="w-8 h-8 mx-auto text-orange-600 mb-2" />
            <p className="text-sm font-semibold text-gray-700">Lihat Laporan</p>
          </button>
        </div>
      </div>
    </div>
  );
};

// Users Tab
const UsersTab = ({ users, searchTerm, setSearchTerm, onAdd, onEdit, onDelete, onExport }) => {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h1 className="text-4xl font-bold text-gray-800">Manajemen User</h1>
        
        <div className="flex items-center space-x-3">
          <button
            onClick={onExport}
            className="px-4 py-3 bg-green-600 text-white rounded-xl hover:bg-green-700 transition-colors flex items-center space-x-2 shadow-lg"
          >
            <Download className="w-5 h-5" />
            <span>Export</span>
          </button>
          <button
            onClick={onAdd}
            className="px-4 py-3 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors flex items-center space-x-2 shadow-lg"
          >
            <Plus className="w-5 h-5" />
            <span>Tambah User</span>
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          placeholder="Cari user (nama, email, NIS, NIP)..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500"
        />
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
        <table className="w-full">
          <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
            <tr>
              <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">Nama</th>
              <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">Email</th>
              <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">Role</th>
              <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">NIS/NIP</th>
              <th className="px-6 py-4 text-center text-sm font-bold text-gray-700">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {users.length === 0 ? (
              <tr>
                <td colSpan="5" className="px-6 py-12 text-center">
                  <Users className="w-16 h-16 mx-auto text-gray-300 mb-4" />
                  <p className="text-gray-500 font-medium">Tidak ada user ditemukan</p>
                </td>
              </tr>
            ) : (
              users.map((user) => (
                <tr key={user.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-3">
                      {user.photoURL ? (
                        <img
                          src={user.photoURL}
                          alt={user.name}
                          className="w-10 h-10 rounded-full object-cover border-2 border-gray-200"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-red-400 to-red-600 flex items-center justify-center text-white font-bold">
                          {user.name?.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <span className="font-semibold text-gray-800">{user.name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-gray-600">{user.email}</td>
                  <td className="px-6 py-4">
                    <span className={`px-3 py-1 rounded-lg text-xs font-bold ${
                      user.role === 'admin' ? 'bg-red-100 text-red-700' :
                      user.role === 'guru' ? 'bg-blue-100 text-blue-700' :
                      'bg-green-100 text-green-700'
                    }`}>
                      {user.role?.toUpperCase()}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-gray-600">{user.nis || user.nip || '-'}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-center space-x-2">
                      <button
                        onClick={() => onEdit(user)}
                        className="p-2 bg-yellow-100 text-yellow-700 rounded-lg hover:bg-yellow-200 transition-colors"
                        title="Edit"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onDelete(user.id)}
                        className="p-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors"
                        title="Hapus"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// Classes Tab
const ClassesTab = ({ classes, teachers, onAdd, onEdit, onDelete }) => {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-4xl font-bold text-gray-800">Manajemen Kelas</h1>
        <button
          onClick={onAdd}
          className="px-4 py-3 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors flex items-center space-x-2 shadow-lg"
        >
          <Plus className="w-5 h-5" />
          <span>Tambah Kelas</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {classes.length === 0 ? (
          <div className="col-span-3 bg-white rounded-2xl shadow-lg p-12 text-center">
            <School className="w-16 h-16 mx-auto text-gray-300 mb-4" />
            <p className="text-gray-500 font-medium">Belum ada kelas</p>
          </div>
        ) : (
          classes.map((cls) => {
            const teacher = teachers.find(t => t.id === cls.teacher_id);
            return (
              <div key={cls.id} className="bg-white rounded-2xl shadow-lg p-6 hover:shadow-xl transition-shadow">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-2xl font-bold text-gray-800">{cls.name}</h3>
                    <p className="text-gray-600">Tingkat {cls.grade_level}</p>
                  </div>
                  <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-lg text-sm font-bold">
                    {cls.student_count || 0} Siswa
                  </span>
                </div>
                <div className="space-y-2 mb-4">
                  <p className="text-sm text-gray-600">
                    <span className="font-semibold">Wali Kelas:</span> {teacher?.name || '-'}
                  </p>
                  <p className="text-sm text-gray-600">
                    <span className="font-semibold">Ruangan:</span> {cls.room || '-'}
                  </p>
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={() => onEdit(cls)}
                    className="flex-1 px-3 py-2 bg-yellow-100 text-yellow-700 rounded-lg hover:bg-yellow-200 transition-colors text-sm font-semibold"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => onDelete(cls.id)}
                    className="flex-1 px-3 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors text-sm font-semibold"
                  >
                    Hapus
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

// Subjects Tab
const SubjectsTab = ({ subjects, teachers, onAdd, onEdit, onDelete }) => {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-4xl font-bold text-gray-800">Mata Pelajaran</h1>
        <button
          onClick={onAdd}
          className="px-4 py-3 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors flex items-center space-x-2 shadow-lg"
        >
          <Plus className="w-5 h-5" />
          <span>Tambah Mapel</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
        <table className="w-full">
          <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
            <tr>
              <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">Kode</th>
              <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">Nama Mapel</th>
              <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">Guru Pengajar</th>
              <th className="px-6 py-4 text-center text-sm font-bold text-gray-700">SKS</th>
              <th className="px-6 py-4 text-center text-sm font-bold text-gray-700">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {subjects.length === 0 ? (
              <tr>
                <td colSpan="5" className="px-6 py-12 text-center">
                  <BookOpen className="w-16 h-16 mx-auto text-gray-300 mb-4" />
                  <p className="text-gray-500 font-medium">Belum ada mata pelajaran</p>
                </td>
              </tr>
            ) : (
              subjects.map((subject) => {
                const teacher = teachers.find(t => t.id === subject.teacher_id);
                return (
                  <tr key={subject.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <span className="px-3 py-1 bg-purple-100 text-purple-700 rounded-lg font-bold">
                        {subject.code}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-semibold text-gray-800">{subject.name}</td>
                    <td className="px-6 py-4 text-gray-600">{teacher?.name || '-'}</td>
                    <td className="px-6 py-4 text-center font-semibold">{subject.credits || 2}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-center space-x-2">
                        <button
                          onClick={() => onEdit(subject)}
                          className="p-2 bg-yellow-100 text-yellow-700 rounded-lg hover:bg-yellow-200 transition-colors"
                          title="Edit"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => onDelete(subject.id)}
                          className="p-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors"
                          title="Hapus"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// Activities Tab
const ActivitiesTab = ({ activities }) => {
  return (
    <div className="space-y-6">
      <h1 className="text-4xl font-bold text-gray-800">Kegiatan Sekolah</h1>

      <div className="grid gap-6">
        {activities.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
            <Activity className="w-16 h-16 mx-auto text-gray-300 mb-4" />
            <p className="text-gray-500 font-medium">Belum ada kegiatan</p>
          </div>
        ) : (
          activities.map((activity) => (
            <div key={activity.id} className="bg-white rounded-2xl shadow-lg p-6">
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <h3 className="text-2xl font-bold text-gray-800 mb-2">{activity.title}</h3>
                  <p className="text-gray-600">{activity.description}</p>
                </div>
                <span className={`px-3 py-1 rounded-lg text-xs font-bold ${
                  activity.status === 'open' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'
                }`}>
                  {activity.status?.toUpperCase()}
                </span>
              </div>
              <div className="flex items-center space-x-4 text-sm text-gray-600">
                <span>📅 {activity.date || 'TBA'}</span>
                <span>👥 {activity.participants?.length || 0} peserta</span>
                <span>📍 {activity.location || '-'}</span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

// Reports Tab
const ReportsTab = ({ grades, onExport }) => {
  const totalGrades = grades.length;
  const avgGrade = grades.length > 0
    ? grades.reduce((sum, g) => sum + (g.nilai || 0), 0) / grades.length
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-4xl font-bold text-gray-800">Laporan</h1>
        <button
          onClick={onExport}
          className="px-4 py-3 bg-green-600 text-white rounded-xl hover:bg-green-700 transition-colors flex items-center space-x-2 shadow-lg"
        >
          <Download className="w-5 h-5" />
          <span>Export Nilai</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-gradient-to-br from-blue-500 to-blue-700 rounded-2xl shadow-lg p-6 text-white">
          <BarChart className="w-12 h-12 mb-4 opacity-80" />
          <p className="text-blue-100 mb-2">Total Nilai Tercatat</p>
          <p className="text-5xl font-bold">{totalGrades}</p>
        </div>
        <div className="bg-gradient-to-br from-green-500 to-green-700 rounded-2xl shadow-lg p-6 text-white">
          <TrendingUp className="w-12 h-12 mb-4 opacity-80" />
          <p className="text-green-100 mb-2">Rata-rata Nilai</p>
          <p className="text-5xl font-bold">{avgGrade.toFixed(2)}</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-lg p-6">
        <h2 className="text-xl font-bold text-gray-800 mb-4">Statistik Nilai</h2>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-gray-600">Nilai A (90-100)</span>
            <span className="text-2xl font-bold text-green-600">
              {grades.filter(g => g.nilai >= 90).length}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-gray-600">Nilai B (80-89)</span>
            <span className="text-2xl font-bold text-blue-600">
              {grades.filter(g => g.nilai >= 80 && g.nilai < 90).length}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-gray-600">Nilai C (70-79)</span>
            <span className="text-2xl font-bold text-yellow-600">
              {grades.filter(g => g.nilai >= 70 && g.nilai < 80).length}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-gray-600">Nilai D (60-69)</span>
            <span className="text-2xl font-bold text-orange-600">
              {grades.filter(g => g.nilai >= 60 && g.nilai < 70).length}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-gray-600">Nilai E (&lt;60)</span>
            <span className="text-2xl font-bold text-red-600">
              {grades.filter(g => g.nilai < 60).length}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

// User Modal with Profile Picture Upload
const UserModal = ({ editingUser, onClose, onSave }) => {
  const [formData, setFormData] = useState(editingUser || {
    name: '',
    email: '',
    password: '',
    role: 'siswa',
    nis: '',
    nip: '',
    class: '',
    photoURL: ''
  });

  const [selectedFile, setSelectedFile] = useState(null);
  const [previewURL, setPreviewURL] = useState(editingUser?.photoURL || null);
  const toast = useToast();

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error('Ukuran file maksimal 5MB!');
        return;
      }
      if (!file.type.startsWith('image/')) {
        toast.error('File harus berupa gambar!');
        return;
      }
      setSelectedFile(file);
      setPreviewURL(URL.createObjectURL(file));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.name || !formData.email || (!editingUser && !formData.password)) {
      toast.error('Mohon lengkapi semua field wajib!');
      return;
    }

    const submitData = {
      ...formData,
      selectedFile: selectedFile
    };

    if (editingUser) {
      const { password, ...updateData } = submitData;
      onSave(editingUser.id, updateData);
    } else {
      onSave(submitData);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full p-8 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-800">
            {editingUser ? 'Edit User' : 'Tambah User'}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Profile Picture Upload */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Foto Profil
            </label>
            <div className="flex items-center space-x-4">
              {/* Preview */}
              {previewURL && (
                <div className="relative">
                  <img
                    src={previewURL}
                    alt="Preview"
                    className="w-20 h-20 rounded-full object-cover border-4 border-gray-200 shadow-lg"
                  />
                  {selectedFile && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedFile(null);
                        setPreviewURL(editingUser?.photoURL || null);
                      }}
                      className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600 transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              )}
              
              {/* Upload Button */}
              <label className="flex-1 px-4 py-3 bg-gradient-to-r from-blue-50 to-purple-50 border-2 border-dashed border-blue-300 rounded-xl hover:from-blue-100 hover:to-purple-100 transition-all cursor-pointer text-center group">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileSelect}
                  className="hidden"
                />
                <div className="flex items-center justify-center space-x-2">
                  <Upload className="w-5 h-5 text-blue-600 group-hover:scale-110 transition-transform" />
                  <span className="text-sm font-semibold text-blue-700">
                    {selectedFile ? 'Ganti Foto' : previewURL ? 'Ubah Foto' : 'Pilih Foto'}
                  </span>
                </div>
              </label>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Format: JPG, PNG • Maksimal: 5MB • Rekomendasi: 400x400px
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-semibold text-gray-700 mb-2">Nama Lengkap *</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500"
                placeholder="Contoh: Ahmad Fauzi"
                required
              />
            </div>

            <div className="col-span-2">
              <label className="block text-sm font-semibold text-gray-700 mb-2">Email *</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500"
                placeholder="Contoh: ahmad@smk.com"
                required
              />
            </div>

            {!editingUser && (
              <div className="col-span-2">
                <label className="block text-sm font-semibold text-gray-700 mb-2">Password *</label>
                <input
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({...formData, password: e.target.value})}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500"
                  placeholder="Minimal 6 karakter"
                  required
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Role *</label>
              <select
                value={formData.role}
                onChange={(e) => setFormData({...formData, role: e.target.value})}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500"
                required
              >
                <option value="siswa">Siswa</option>
                <option value="guru">Guru</option>
                <option value="admin">Admin</option>
              </select>
            </div>

            {formData.role === 'siswa' && (
              <>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">NIS</label>
                  <input
                    type="text"
                    value={formData.nis}
                    onChange={(e) => setFormData({...formData, nis: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500"
                    placeholder="Contoh: 2024001"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Kelas</label>
                  <input
                    type="text"
                    value={formData.class}
                    onChange={(e) => setFormData({...formData, class: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500"
                    placeholder="Contoh: XII RPL 1"
                  />
                </div>
              </>
            )}

            {formData.role === 'guru' && (
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">NIP</label>
                <input
                  type="text"
                  value={formData.nip}
                  onChange={(e) => setFormData({...formData, nip: e.target.value})}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500"
                  placeholder="Contoh: 198501012010011001"
                />
              </div>
            )}
          </div>

          <div className="flex space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-3 bg-gray-200 text-gray-700 rounded-xl hover:bg-gray-300 transition-colors font-semibold"
            >
              Batal
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-3 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors font-semibold"
            >
              {editingUser ? 'Update' : 'Simpan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Class Modal
const ClassModal = ({ editingClass, teachers, onClose, onSave }) => {
  const [formData, setFormData] = useState(editingClass || {
    name: '',
    grade_level: '10',
    teacher_id: '',
    room: ''
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.name || !formData.grade_level) {
      alert('Mohon lengkapi field wajib!');
      return;
    }

    if (editingClass) {
      onSave(editingClass.id, formData);
    } else {
      onSave(formData);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-800">
            {editingClass ? 'Edit Kelas' : 'Tambah Kelas'}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Nama Kelas *</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500"
              placeholder="Contoh: XII RPL 1"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Tingkat *</label>
            <select
              value={formData.grade_level}
              onChange={(e) => setFormData({...formData, grade_level: e.target.value})}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500"
              required
            >
              <option value="10">Kelas 10</option>
              <option value="11">Kelas 11</option>
              <option value="12">Kelas 12</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Wali Kelas</label>
            <select
              value={formData.teacher_id}
              onChange={(e) => setFormData({...formData, teacher_id: e.target.value})}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500"
            >
              <option value="">Pilih Wali Kelas</option>
              {teachers.map((teacher) => (
                <option key={teacher.id} value={teacher.id}>{teacher.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Ruangan</label>
            <input
              type="text"
              value={formData.room}
              onChange={(e) => setFormData({...formData, room: e.target.value})}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500"
              placeholder="Contoh: Lab Komputer 1"
            />
          </div>

          <div className="flex space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-3 bg-gray-200 text-gray-700 rounded-xl hover:bg-gray-300 transition-colors font-semibold"
            >
              Batal
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-3 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors font-semibold"
            >
              {editingClass ? 'Update' : 'Simpan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Subject Modal
const SubjectModal = ({ editingSubject, teachers, onClose, onSave }) => {
  const [formData, setFormData] = useState(editingSubject || {
    code: '',
    name: '',
    teacher_id: '',
    credits: 2
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.code || !formData.name) {
      alert('Mohon lengkapi field wajib!');
      return;
    }

    if (editingSubject) {
      onSave(editingSubject.id, formData);
    } else {
      onSave(formData);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-800">
            {editingSubject ? 'Edit Mata Pelajaran' : 'Tambah Mata Pelajaran'}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Kode Mapel *</label>
            <input
              type="text"
              value={formData.code}
              onChange={(e) => setFormData({...formData, code: e.target.value})}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500"
              placeholder="Contoh: MAT"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Nama Mapel *</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500"
              placeholder="Contoh: Matematika"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Guru Pengajar</label>
            <select
              value={formData.teacher_id}
              onChange={(e) => setFormData({...formData, teacher_id: e.target.value})}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500"
            >
              <option value="">Pilih Guru</option>
              {teachers.map((teacher) => (
                <option key={teacher.id} value={teacher.id}>{teacher.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">SKS</label>
            <input
              type="number"
              value={formData.credits}
              onChange={(e) => setFormData({...formData, credits: parseInt(e.target.value)})}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500"
              min="1"
              max="6"
            />
          </div>

          <div className="flex space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-3 bg-gray-200 text-gray-700 rounded-xl hover:bg-gray-300 transition-colors font-semibold"
            >
              Batal
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-3 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors font-semibold"
            >
              {editingSubject ? 'Update' : 'Simpan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Utility Components
const StatCard = ({ title, value, icon: Icon, color, trend }) => {
  const colorClasses = {
    blue: 'from-blue-500 to-blue-600',
    green: 'from-green-500 to-green-600',
    purple: 'from-purple-500 to-purple-600',
    orange: 'from-orange-500 to-orange-600',
    pink: 'from-pink-500 to-pink-600',
    indigo: 'from-indigo-500 to-indigo-600'
  };

  return (
    <div className={`bg-gradient-to-br ${colorClasses[color]} rounded-2xl shadow-lg p-6 text-white hover:shadow-xl transition-all transform hover:-translate-y-1`}>
      <div className="flex items-center justify-between mb-4">
        <Icon className="w-10 h-10 opacity-80" />
        {trend && (
          <span className="px-3 py-1 bg-white/20 backdrop-blur-sm rounded-lg text-xs font-semibold">
            {trend}
          </span>
        )}
      </div>
      <p className="text-sm opacity-90 mb-1">{title}</p>
      <p className="text-4xl font-bold">{value}</p>
    </div>
  );
};

export default AdminView;