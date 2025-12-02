import React, { useState, useEffect } from 'react';
import { 
  Home, 
  Users, 
  BookOpen, 
  Calendar, 
  Activity,
  Award,
  Plus,
  Search,
  Edit,
  Trash2,
  Download,
  X,
  Check,
  Clock,
  AlertCircle
} from 'lucide-react';
import { 
  collection, 
  query, 
  where, 
  getDocs, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc 
} from 'firebase/firestore';
import { db } from '../firebase/config';
import ProfileDropdown from './ProfileDropdown';
import ChangePasswordModal from './ChangePasswordModal';
import { useToast } from './ToastProvider';
import { logoutUser } from '../firebase/auth';
import { useNavigate } from 'react-router-dom';

const GuruView = ({ currentUser }) => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [grades, setGrades] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Modal states
  const [showGradeModal, setShowGradeModal] = useState(false);
  const [showAttendanceModal, setShowAttendanceModal] = useState(false);
  const [showActivityModal, setShowActivityModal] = useState(false);
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [editingGrade, setEditingGrade] = useState(null);

  // Toast and navigation
  const toast = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    loadTeacherData();
  }, [currentUser]);

  const loadTeacherData = async () => {
    setLoading(true);
    try {
      // Load Classes
      const classesQuery = query(
        collection(db, 'classes'),
        where('teacher_id', '==', currentUser.id)
      );
      const classesSnapshot = await getDocs(classesQuery);
      const classesData = classesSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setClasses(classesData);

      // Load Subjects
      const subjectsQuery = query(
        collection(db, 'subjects'),
        where('teacher_id', '==', currentUser.id)
      );
      const subjectsSnapshot = await getDocs(subjectsQuery);
      const subjectsData = subjectsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setSubjects(subjectsData);

      // Load Students
      const studentsQuery = query(
        collection(db, 'users'),
        where('role', '==', 'siswa')
      );
      const studentsSnapshot = await getDocs(studentsQuery);
      const studentsData = studentsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setStudents(studentsData);

      // Load Grades
      const gradesSnapshot = await getDocs(collection(db, 'grades'));
      const gradesData = gradesSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setGrades(gradesData);

    } catch (error) {
      console.error('Error loading teacher data:', error);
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

  const handleAddGrade = async (gradeData) => {
    try {
      await addDoc(collection(db, 'grades'), {
        ...gradeData,
        teacher_id: currentUser.id,
        createdAt: new Date().toISOString()
      });
      toast.success('Nilai berhasil ditambahkan!');
      setShowGradeModal(false);
      loadTeacherData();
    } catch (error) {
      console.error('Error adding grade:', error);
      toast.error('Gagal menambahkan nilai!');
    }
  };

  const handleUpdateGrade = async (gradeId, gradeData) => {
    try {
      await updateDoc(doc(db, 'grades', gradeId), {
        ...gradeData,
        updatedAt: new Date().toISOString()
      });
      toast.success('Nilai berhasil diupdate!');
      setShowGradeModal(false);
      setEditingGrade(null);
      loadTeacherData();
    } catch (error) {
      console.error('Error updating grade:', error);
      toast.error('Gagal mengupdate nilai!');
    }
  };

  const handleDeleteGrade = async (gradeId) => {
    if (!window.confirm('Yakin ingin menghapus nilai ini?')) return;
    
    try {
      await deleteDoc(doc(db, 'grades', gradeId));
      toast.success('Nilai berhasil dihapus!');
      loadTeacherData();
    } catch (error) {
      console.error('Error deleting grade:', error);
      toast.error('Gagal menghapus nilai!');
    }
  };

  const handleAddAttendance = async (attendanceData) => {
    try {
      await addDoc(collection(db, 'attendance'), {
        ...attendanceData,
        teacher_id: currentUser.id,
        createdAt: new Date().toISOString()
      });
      toast.success('Presensi berhasil disimpan!');
      setShowAttendanceModal(false);
      loadTeacherData();
    } catch (error) {
      console.error('Error adding attendance:', error);
      toast.error('Gagal menyimpan presensi!');
    }
  };

  const handleCreateActivity = async (activityData) => {
    try {
      await addDoc(collection(db, 'activities'), {
        ...activityData,
        createdBy: currentUser.id,
        participants: [],
        status: 'open',
        createdAt: new Date().toISOString()
      });
      toast.success('Kegiatan berhasil dibuat!');
      setShowActivityModal(false);
      loadTeacherData();
    } catch (error) {
      console.error('Error creating activity:', error);
      toast.error('Gagal membuat kegiatan!');
    }
  };

  const exportToCSV = () => {
    const csvData = grades.map(g => 
      `${g.student_name},${g.subject_name},${g.semester},${g.nilai}`
    ).join('\n');
    
    const blob = new Blob([`Nama Siswa,Mata Pelajaran,Semester,Nilai\n${csvData}`], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'daftar_nilai.csv';
    a.click();
    toast.success('File berhasil diexport!');
  };

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: Home },
    { id: 'siswa', label: 'Siswa', icon: Users },
    { id: 'nilai', label: 'Nilai', icon: Award },
    { id: 'presensi', label: 'Presensi', icon: Calendar },
    { id: 'kegiatan', label: 'Kegiatan', icon: Activity },
  ];

  const filteredStudents = students.filter(s =>
    s.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.nis?.includes(searchTerm)
  );

  const calculateStats = () => {
    const totalStudents = students.length;
    const totalGrades = grades.length;
    const avgGrade = grades.length > 0
      ? grades.reduce((sum, g) => sum + (g.nilai || 0), 0) / grades.length
      : 0;
    const totalSubjects = subjects.length;

    return {
      totalStudents,
      totalGrades,
      avgGrade: Math.round(avgGrade * 10) / 10,
      totalSubjects
    };
  };

  const stats = calculateStats();

  return (
    <div className="flex h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Sidebar */}
      <div className="w-64 bg-gradient-to-b from-blue-600 via-blue-700 to-blue-800 text-white shadow-2xl">
        <div className="p-6 border-b border-blue-500/30">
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
                  ? 'bg-white text-blue-700 shadow-lg font-semibold'
                  : 'text-blue-50 hover:bg-white/10'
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
              {activeTab === 'dashboard' && <DashboardTab stats={stats} currentUser={currentUser} subjects={subjects} classes={classes} />}
              {activeTab === 'siswa' && <SiswaTab students={filteredStudents} searchTerm={searchTerm} setSearchTerm={setSearchTerm} />}
              {activeTab === 'nilai' && <NilaiTab grades={grades} onAdd={() => setShowGradeModal(true)} onEdit={(grade) => { setEditingGrade(grade); setShowGradeModal(true); }} onDelete={handleDeleteGrade} onExport={exportToCSV} />}
              {activeTab === 'presensi' && <PresensiTab onAdd={() => setShowAttendanceModal(true)} />}
              {activeTab === 'kegiatan' && <KegiatanTab onCreate={() => setShowActivityModal(true)} />}
            </>
          )}
        </div>
      </div>

      {/* Modals */}
      {showGradeModal && (
        <GradeModal
          students={students}
          subjects={subjects}
          editingGrade={editingGrade}
          onClose={() => { setShowGradeModal(false); setEditingGrade(null); }}
          onSave={editingGrade ? handleUpdateGrade : handleAddGrade}
        />
      )}

      {showAttendanceModal && (
        <AttendanceModal
          students={students}
          subjects={subjects}
          onClose={() => setShowAttendanceModal(false)}
          onSave={handleAddAttendance}
        />
      )}

      {showActivityModal && (
        <ActivityModal
          onClose={() => setShowActivityModal(false)}
          onSave={handleCreateActivity}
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
      <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
      <p className="text-gray-600 font-medium">Loading data...</p>
    </div>
  </div>
);

// Dashboard Tab
const DashboardTab = ({ stats, currentUser, subjects, classes }) => {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-4xl font-bold text-gray-800">Dashboard Guru</h1>
        <div className="flex items-center space-x-2 px-4 py-2 bg-blue-100 text-blue-700 rounded-xl">
          <Check className="w-5 h-5" />
          <span className="font-semibold">Aktif</span>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Siswa"
          value={stats.totalStudents}
          icon={Users}
          color="blue"
        />
        <StatCard
          title="Total Nilai"
          value={stats.totalGrades}
          icon={Award}
          color="green"
        />
        <StatCard
          title="Rata-rata Nilai"
          value={stats.avgGrade}
          icon={BookOpen}
          color="purple"
        />
        <StatCard
          title="Mata Pelajaran"
          value={stats.totalSubjects}
          icon={BookOpen}
          color="orange"
        />
      </div>

      {/* Quick Info */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl shadow-lg p-6">
          <h2 className="text-xl font-bold text-gray-800 mb-4">Mata Pelajaran Saya</h2>
          <div className="space-y-3">
            {subjects.slice(0, 5).map((subject) => (
              <div key={subject.id} className="flex items-center justify-between p-3 bg-blue-50 rounded-xl">
                <span className="font-semibold text-gray-800">{subject.name}</span>
                <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-lg text-sm font-bold">
                  {subject.code}
                </span>
              </div>
            ))}
            {subjects.length === 0 && (
              <p className="text-center text-gray-500 py-8">Belum ada mata pelajaran</p>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6">
          <h2 className="text-xl font-bold text-gray-800 mb-4">Kelas Saya</h2>
          <div className="space-y-3">
            {classes.slice(0, 5).map((cls) => (
              <div key={cls.id} className="flex items-center justify-between p-3 bg-green-50 rounded-xl">
                <span className="font-semibold text-gray-800">{cls.name}</span>
                <span className="px-3 py-1 bg-green-100 text-green-700 rounded-lg text-sm font-bold">
                  Kelas {cls.grade_level}
                </span>
              </div>
            ))}
            {classes.length === 0 && (
              <p className="text-center text-gray-500 py-8">Belum ada kelas</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// Siswa Tab
const SiswaTab = ({ students, searchTerm, setSearchTerm }) => {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-4xl font-bold text-gray-800">Daftar Siswa</h1>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          placeholder="Cari siswa (nama atau NIS)..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* Students Table */}
      <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
        <table className="w-full">
          <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
            <tr>
              <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">Nama</th>
              <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">NIS</th>
              <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">Kelas</th>
              <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">Email</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {students.length === 0 ? (
              <tr>
                <td colSpan="4" className="px-6 py-12 text-center">
                  <Users className="w-16 h-16 mx-auto text-gray-300 mb-4" />
                  <p className="text-gray-500 font-medium">Tidak ada siswa ditemukan</p>
                </td>
              </tr>
            ) : (
              students.map((student) => (
                <tr key={student.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 font-semibold text-gray-800">{student.name}</td>
                  <td className="px-6 py-4 text-gray-600">{student.nis}</td>
                  <td className="px-6 py-4 text-gray-600">{student.class || '-'}</td>
                  <td className="px-6 py-4 text-gray-600">{student.email}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// Nilai Tab
const NilaiTab = ({ grades, onAdd, onEdit, onDelete, onExport }) => {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h1 className="text-4xl font-bold text-gray-800">Manajemen Nilai</h1>
        
        <div className="flex items-center space-x-3">
          <button
            onClick={onExport}
            className="px-4 py-3 bg-green-600 text-white rounded-xl hover:bg-green-700 transition-colors flex items-center space-x-2 shadow-lg"
          >
            <Download className="w-5 h-5" />
            <span>Export Excel</span>
          </button>
          <button
            onClick={onAdd}
            className="px-4 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors flex items-center space-x-2 shadow-lg"
          >
            <Plus className="w-5 h-5" />
            <span>Tambah Nilai</span>
          </button>
        </div>
      </div>

      {/* Grades Table */}
      <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
        <table className="w-full">
          <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
            <tr>
              <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">Nama Siswa</th>
              <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">Mata Pelajaran</th>
              <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">Semester</th>
              <th className="px-6 py-4 text-center text-sm font-bold text-gray-700">Nilai</th>
              <th className="px-6 py-4 text-center text-sm font-bold text-gray-700">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {grades.length === 0 ? (
              <tr>
                <td colSpan="5" className="px-6 py-12 text-center">
                  <Award className="w-16 h-16 mx-auto text-gray-300 mb-4" />
                  <p className="text-gray-500 font-medium">Belum ada nilai</p>
                </td>
              </tr>
            ) : (
              grades.map((grade) => (
                <tr key={grade.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 font-semibold text-gray-800">{grade.student_name}</td>
                  <td className="px-6 py-4 text-gray-600">{grade.subject_name}</td>
                  <td className="px-6 py-4 text-gray-600">{grade.semester}</td>
                  <td className="px-6 py-4 text-center">
                    <span className="text-2xl font-bold text-blue-600">{grade.nilai}</span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-center space-x-2">
                      <button
                        onClick={() => onEdit(grade)}
                        className="p-2 bg-yellow-100 text-yellow-700 rounded-lg hover:bg-yellow-200 transition-colors"
                        title="Edit"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onDelete(grade.id)}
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

// Presensi Tab
const PresensiTab = ({ onAdd }) => {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-4xl font-bold text-gray-800">Input Presensi</h1>
        <button
          onClick={onAdd}
          className="px-4 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors flex items-center space-x-2 shadow-lg"
        >
          <Plus className="w-5 h-5" />
          <span>Input Presensi</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
        <Calendar className="w-24 h-24 mx-auto text-gray-300 mb-4" />
        <p className="text-gray-600 text-lg mb-4">Klik tombol "Input Presensi" untuk mulai mencatat kehadiran siswa</p>
      </div>
    </div>
  );
};

// Kegiatan Tab
const KegiatanTab = ({ onCreate }) => {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-4xl font-bold text-gray-800">Kegiatan</h1>
        <button
          onClick={onCreate}
          className="px-4 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors flex items-center space-x-2 shadow-lg"
        >
          <Plus className="w-5 h-5" />
          <span>Buat Kegiatan</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
        <Activity className="w-24 h-24 mx-auto text-gray-300 mb-4" />
        <p className="text-gray-600 text-lg mb-4">Buat kegiatan baru untuk siswa</p>
      </div>
    </div>
  );
};

// Grade Modal
const GradeModal = ({ students, subjects, editingGrade, onClose, onSave }) => {
  const [formData, setFormData] = useState(editingGrade || {
    student_id: '',
    student_name: '',
    subject_id: '',
    subject_name: '',
    semester: '',
    nilai: ''
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.student_id || !formData.subject_id || !formData.semester || !formData.nilai) {
      alert('Mohon lengkapi semua field!');
      return;
    }

    const selectedStudent = students.find(s => s.id === formData.student_id);
    const selectedSubject = subjects.find(s => s.id === formData.subject_id);

    const gradeData = {
      ...formData,
      student_name: selectedStudent?.name || formData.student_name,
      subject_name: selectedSubject?.name || formData.subject_name,
      nilai: parseFloat(formData.nilai)
    };

    if (editingGrade) {
      onSave(editingGrade.id, gradeData);
    } else {
      onSave(gradeData);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-800">
            {editingGrade ? 'Edit Nilai' : 'Tambah Nilai'}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Siswa *</label>
            <select
              value={formData.student_id}
              onChange={(e) => setFormData({...formData, student_id: e.target.value})}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            >
              <option value="">Pilih Siswa</option>
              {students.map((student) => (
                <option key={student.id} value={student.id}>{student.name} - {student.nis}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Mata Pelajaran *</label>
            <select
              value={formData.subject_id}
              onChange={(e) => setFormData({...formData, subject_id: e.target.value})}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            >
              <option value="">Pilih Mata Pelajaran</option>
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>{subject.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Semester *</label>
            <select
              value={formData.semester}
              onChange={(e) => setFormData({...formData, semester: e.target.value})}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            >
              <option value="">Pilih Semester</option>
              <option value="Ganjil">Ganjil</option>
              <option value="Genap">Genap</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Nilai (0-100) *</label>
            <input
              type="number"
              min="0"
              max="100"
              value={formData.nilai}
              onChange={(e) => setFormData({...formData, nilai: e.target.value})}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Contoh: 85"
              required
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
              className="flex-1 px-4 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors font-semibold"
            >
              {editingGrade ? 'Update' : 'Simpan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Attendance Modal
const AttendanceModal = ({ students, subjects, onClose, onSave }) => {
  const [formData, setFormData] = useState({
    student_id: '',
    subject_id: '',
    date: new Date().toISOString().split('T')[0],
    status: 'hadir',
    notes: ''
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.student_id || !formData.subject_id) {
      alert('Mohon lengkapi field wajib!');
      return;
    }
    onSave(formData);
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-800">Input Presensi</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Siswa *</label>
            <select
              value={formData.student_id}
              onChange={(e) => setFormData({...formData, student_id: e.target.value})}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            >
              <option value="">Pilih Siswa</option>
              {students.map((student) => (
                <option key={student.id} value={student.id}>{student.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Mata Pelajaran *</label>
            <select
              value={formData.subject_id}
              onChange={(e) => setFormData({...formData, subject_id: e.target.value})}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            >
              <option value="">Pilih Mata Pelajaran</option>
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>{subject.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Tanggal *</label>
            <input
              type="date"
              value={formData.date}
              onChange={(e) => setFormData({...formData, date: e.target.value})}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Status *</label>
            <select
              value={formData.status}
              onChange={(e) => setFormData({...formData, status: e.target.value})}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            >
              <option value="hadir">Hadir</option>
              <option value="izin">Izin</option>
              <option value="sakit">Sakit</option>
              <option value="alpha">Alpha</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Catatan</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({...formData, notes: e.target.value})}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              rows="3"
              placeholder="Catatan tambahan (opsional)"
            ></textarea>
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
              className="flex-1 px-4 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors font-semibold"
            >
              Simpan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Activity Modal
const ActivityModal = ({ onClose, onSave }) => {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    date: '',
    location: '',
    maxParticipants: ''
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.title || !formData.description) {
      alert('Mohon lengkapi field wajib!');
      return;
    }
    onSave({
      ...formData,
      maxParticipants: parseInt(formData.maxParticipants) || 0
    });
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-800">Buat Kegiatan</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Judul Kegiatan *</label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({...formData, title: e.target.value})}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Contoh: Lomba Futsal"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Deskripsi *</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({...formData, description: e.target.value})}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              rows="3"
              placeholder="Deskripsi kegiatan..."
              required
            ></textarea>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Tanggal</label>
            <input
              type="date"
              value={formData.date}
              onChange={(e) => setFormData({...formData, date: e.target.value})}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Lokasi</label>
            <input
              type="text"
              value={formData.location}
              onChange={(e) => setFormData({...formData, location: e.target.value})}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Contoh: Lapangan Sekolah"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Maks. Peserta</label>
            <input
              type="number"
              value={formData.maxParticipants}
              onChange={(e) => setFormData({...formData, maxParticipants: e.target.value})}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Contoh: 50"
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
              className="flex-1 px-4 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors font-semibold"
            >
              Buat Kegiatan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Utility Components
const StatCard = ({ title, value, icon: Icon, color }) => {
  const colorClasses = {
    blue: 'from-blue-500 to-blue-600',
    green: 'from-green-500 to-green-600',
    purple: 'from-purple-500 to-purple-600',
    orange: 'from-orange-500 to-orange-600'
  };

  return (
    <div className={`bg-gradient-to-br ${colorClasses[color]} rounded-2xl shadow-lg p-6 text-white hover:shadow-xl transition-all transform hover:-translate-y-1`}>
      <div className="flex items-center justify-between mb-4">
        <Icon className="w-10 h-10 opacity-80" />
      </div>
      <p className="text-sm opacity-90 mb-1">{title}</p>
      <p className="text-4xl font-bold">{value}</p>
    </div>
  );
};

export default GuruView;