import React, { useState, useEffect } from 'react';
import { 
  Home, 
  Calendar, 
  Award, 
  CheckCircle, 
  FileText, 
  Activity,
  BookOpen,
  TrendingUp,
  Clock,
  Download,
  Filter,
  Trophy,
  Target,
  Users,
  MapPin
} from 'lucide-react';
import { 
  collection, 
  getDocs, 
  query,
  where,
  orderBy,
  addDoc,
  updateDoc,
  doc
} from 'firebase/firestore';
import { db } from '../firebase/config';
import ProfileDropdown from './ProfileDropdown';
import ChangePasswordModal from './ChangePasswordModal';
import { useToast } from './ToastProvider';
import { logoutUser } from '../firebase/auth';
import { useNavigate } from 'react-router-dom';

const SiswaView = ({ currentUser }) => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [grades, setGrades] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [activities, setActivities] = useState([]);
  const [schedule, setSchedule] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSemester, setSelectedSemester] = useState('all');
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  
  const toast = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    loadStudentData();
  }, [currentUser.id]);

  const loadStudentData = async () => {
    setLoading(true);
    try {
      console.log('📚 Loading data for student:', currentUser.id);

      // Load grades for this student
      const gradesQuery = query(
        collection(db, 'grades'),
        where('student_id', '==', currentUser.id)
      );
      const gradesSnapshot = await getDocs(gradesQuery);
      const gradesData = gradesSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setGrades(gradesData);
      console.log('✅ Grades loaded:', gradesData.length);

      // Load attendance for this student
      const attendanceQuery = query(
        collection(db, 'attendance'),
        where('student_id', '==', currentUser.id)
      );
      const attendanceSnapshot = await getDocs(attendanceQuery);
      const attendanceData = attendanceSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setAttendance(attendanceData);
      console.log('✅ Attendance loaded:', attendanceData.length);

      // Load all activities
      const activitiesSnapshot = await getDocs(collection(db, 'activities'));
      const activitiesData = activitiesSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setActivities(activitiesData);
      console.log('✅ Activities loaded:', activitiesData.length);

      // Load schedule for student's class
      const scheduleQuery = currentUser.class 
        ? query(collection(db, 'schedule'), where('class', '==', currentUser.class))
        : query(collection(db, 'schedule'));
      const scheduleSnapshot = await getDocs(scheduleQuery);
      const scheduleData = scheduleSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setSchedule(scheduleData);
      console.log('✅ Schedule loaded:', scheduleData.length);

      // Load announcements
      const announcementsSnapshot = await getDocs(collection(db, 'announcements'));
      const announcementsData = announcementsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setAnnouncements(announcementsData);
      console.log('✅ Announcements loaded:', announcementsData.length);

      // Load subjects
      const subjectsSnapshot = await getDocs(collection(db, 'subjects'));
      const subjectsData = subjectsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setSubjects(subjectsData);
      console.log('✅ Subjects loaded:', subjectsData.length);

      toast.success('Data berhasil dimuat!');
    } catch (error) {
      console.error('❌ Error loading student data:', error);
      toast.error('Gagal memuat data: ' + error.message);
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

  const handleRegisterActivity = async (activityId) => {
    try {
      const activity = activities.find(a => a.id === activityId);
      if (!activity) {
        toast.error('Kegiatan tidak ditemukan!');
        return;
      }

      // Check if already registered
      if (activity.participants?.includes(currentUser.id)) {
        toast.warning('Anda sudah terdaftar di kegiatan ini!');
        return;
      }

      // Check if full
      if (activity.maxParticipants && activity.participants?.length >= activity.maxParticipants) {
        toast.error('Kuota peserta sudah penuh!');
        return;
      }

      // Add student to participants
      const updatedParticipants = [...(activity.participants || []), currentUser.id];
      await updateDoc(doc(db, 'activities', activityId), {
        participants: updatedParticipants
      });

      toast.success('Berhasil mendaftar kegiatan!');
      loadStudentData();
    } catch (error) {
      console.error('Error registering activity:', error);
      toast.error('Gagal mendaftar kegiatan!');
    }
  };

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: Home },
    { id: 'jadwal', label: 'Jadwal', icon: Calendar },
    { id: 'nilai', label: 'Nilai', icon: Award },
    { id: 'presensi', label: 'Presensi', icon: CheckCircle },
    { id: 'kegiatan', label: 'Kegiatan', icon: Activity },
    { id: 'pengumuman', label: 'Pengumuman', icon: FileText },
  ];

  // Calculate stats
  const calculateStats = () => {
    const totalNilai = grades.length;
    const avgGrade = grades.length > 0 
      ? grades.reduce((sum, g) => sum + (parseFloat(g.nilai) || 0), 0) / grades.length 
      : 0;
    
    const totalAttendance = attendance.length;
    const presentCount = attendance.filter(a => 
      a.status === 'hadir' || a.status === 'Hadir'
    ).length;
    const attendanceRate = totalAttendance > 0 ? (presentCount / totalAttendance) * 100 : 0;

    const registeredActivities = activities.filter(a => 
      a.participants?.includes(currentUser.id)
    ).length;

    return {
      totalNilai,
      avgGrade: Math.round(avgGrade * 10) / 10,
      attendanceRate: Math.round(attendanceRate),
      registeredActivities,
      presentCount,
      totalAttendance
    };
  };

  const stats = calculateStats();

  // Filter grades by semester
  const filteredGrades = selectedSemester === 'all' 
    ? grades 
    : grades.filter(g => g.semester === selectedSemester);

  const getGradeColor = (nilai) => {
    const n = parseFloat(nilai);
    if (n >= 90) return 'text-green-600';
    if (n >= 80) return 'text-blue-600';
    if (n >= 70) return 'text-yellow-600';
    if (n >= 60) return 'text-orange-600';
    return 'text-red-600';
  };

  const getGradeLetter = (nilai) => {
    const n = parseFloat(nilai);
    if (n >= 90) return 'A';
    if (n >= 80) return 'B';
    if (n >= 70) return 'C';
    if (n >= 60) return 'D';
    return 'E';
  };

  return (
    <div className="flex h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Sidebar */}
      <div className="w-64 bg-gradient-to-b from-green-600 via-green-700 to-green-800 text-white shadow-2xl">
        <div className="p-6 border-b border-green-500/30">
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
                  ? 'bg-white text-green-700 shadow-lg font-semibold'
                  : 'text-green-50 hover:bg-white/10'
              }`}
            >
              <item.icon className="w-5 h-5" />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="absolute bottom-0 w-64 p-4 bg-green-900/30">
          <div className="text-xs text-green-200 text-center">
            <p className="font-semibold">{currentUser.name}</p>
            <p className="text-green-300">NIS: {currentUser.nis}</p>
            <p className="text-green-300">Kelas: {currentUser.class || '-'}</p>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-auto">
        <div className="p-8">
          {loading ? (
            <LoadingState />
          ) : (
            <>
              {activeTab === 'dashboard' && (
                <DashboardTab 
                  currentUser={currentUser} 
                  stats={stats} 
                  grades={grades}
                  announcements={announcements}
                  activities={activities}
                  getGradeColor={getGradeColor}
                  getGradeLetter={getGradeLetter}
                />
              )}
              {activeTab === 'jadwal' && (
                <JadwalTab 
                  schedule={schedule} 
                  currentUser={currentUser}
                />
              )}
              {activeTab === 'nilai' && (
                <NilaiTab 
                  grades={filteredGrades} 
                  selectedSemester={selectedSemester}
                  setSelectedSemester={setSelectedSemester}
                  getGradeColor={getGradeColor}
                  getGradeLetter={getGradeLetter}
                  stats={stats}
                />
              )}
              {activeTab === 'presensi' && (
                <PresensiTab 
                  attendance={attendance} 
                  stats={stats}
                  currentUser={currentUser}
                />
              )}
              {activeTab === 'kegiatan' && (
                <KegiatanTab 
                  activities={activities} 
                  currentUser={currentUser}
                  onRegister={handleRegisterActivity}
                />
              )}
              {activeTab === 'pengumuman' && (
                <PengumumanTab 
                  announcements={announcements}
                />
              )}
            </>
          )}
        </div>
      </div>

      {/* Change Password Modal */}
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
      <div className="w-16 h-16 border-4 border-green-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
      <p className="text-gray-600 font-medium">Memuat data...</p>
    </div>
  </div>
);

// Dashboard Tab
const DashboardTab = ({ currentUser, stats, grades, announcements, activities, getGradeColor, getGradeLetter }) => {
  // Calculate GPA per semester
  const semester1Grades = grades.filter(g => g.semester === 'Ganjil');
  const semester2Grades = grades.filter(g => g.semester === 'Genap');
  
  const gpa1 = semester1Grades.length > 0
    ? semester1Grades.reduce((sum, g) => sum + parseFloat(g.nilai), 0) / semester1Grades.length
    : 0;
  
  const gpa2 = semester2Grades.length > 0
    ? semester2Grades.reduce((sum, g) => sum + parseFloat(g.nilai), 0) / semester2Grades.length
    : 0;

  // Achievement badges
  const badges = [];
  if (stats.avgGrade >= 90) badges.push({ title: '🏆 Nilai Sempurna', color: 'bg-yellow-100 text-yellow-700' });
  if (stats.avgGrade >= 85) badges.push({ title: '⭐ Prestasi Gemilang', color: 'bg-blue-100 text-blue-700' });
  if (stats.attendanceRate >= 95) badges.push({ title: '✅ Kehadiran Sempurna', color: 'bg-green-100 text-green-700' });
  if (stats.registeredActivities >= 3) badges.push({ title: '🎯 Aktif Berkegiatan', color: 'bg-purple-100 text-purple-700' });

  const myActivities = activities.filter(a => a.participants?.includes(currentUser.id));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold text-gray-800">Dashboard Siswa</h1>
          <p className="text-gray-600 mt-1">Selamat datang, {currentUser.name}!</p>
        </div>
        <div className="flex items-center space-x-2 px-4 py-2 bg-green-100 text-green-700 rounded-xl">
          <CheckCircle className="w-5 h-5" />
          <span className="font-semibold">Siswa Aktif</span>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Rata-rata Nilai"
          value={stats.avgGrade}
          suffix="/100"
          icon={Award}
          color="blue"
          trend={stats.avgGrade >= 80 ? "Baik Sekali" : stats.avgGrade >= 70 ? "Baik" : "Perlu Ditingkatkan"}
        />
        <StatCard
          title="Tingkat Kehadiran"
          value={stats.attendanceRate}
          suffix="%"
          icon={CheckCircle}
          color="green"
          trend={`${stats.presentCount}/${stats.totalAttendance} Hadir`}
        />
        <StatCard
          title="Total Mata Pelajaran"
          value={stats.totalNilai}
          icon={BookOpen}
          color="purple"
          trend="Semester Ini"
        />
        <StatCard
          title="Kegiatan Terdaftar"
          value={stats.registeredActivities}
          icon={Activity}
          color="orange"
          trend="Aktif"
        />
      </div>

      {/* Achievement Badges */}
      {badges.length > 0 && (
        <div className="bg-white rounded-2xl shadow-lg p-6">
          <div className="flex items-center space-x-2 mb-4">
            <Trophy className="w-6 h-6 text-yellow-600" />
            <h2 className="text-xl font-bold text-gray-800">Pencapaian Saya</h2>
          </div>
          <div className="flex flex-wrap gap-3">
            {badges.map((badge, i) => (
              <div
                key={i}
                className={`px-4 py-2 rounded-xl font-semibold ${badge.color} transition-all hover:scale-105`}
              >
                {badge.title}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* GPA Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-gradient-to-br from-blue-500 to-blue-700 rounded-2xl shadow-lg p-6 text-white">
          <p className="text-blue-100 mb-2">IPK Semester Ganjil</p>
          <p className="text-5xl font-bold">{gpa1.toFixed(2)}</p>
          <p className="text-sm text-blue-100 mt-2">{semester1Grades.length} mata pelajaran</p>
        </div>
        <div className="bg-gradient-to-br from-green-500 to-green-700 rounded-2xl shadow-lg p-6 text-white">
          <p className="text-green-100 mb-2">IPK Semester Genap</p>
          <p className="text-5xl font-bold">{gpa2.toFixed(2)}</p>
          <p className="text-sm text-green-100 mt-2">{semester2Grades.length} mata pelajaran</p>
        </div>
      </div>

      {/* Recent Activities & Announcements */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Grades */}
        <div className="bg-white rounded-2xl shadow-lg p-6">
          <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center space-x-2">
            <Award className="w-5 h-5" />
            <span>Nilai Terbaru</span>
          </h2>
          <div className="space-y-3">
            {grades.slice(0, 5).map((grade) => (
              <div key={grade.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors">
                <div className="flex-1">
                  <p className="font-semibold text-gray-800">{grade.subject_name}</p>
                  <p className="text-sm text-gray-600">Semester {grade.semester}</p>
                </div>
                <div className="text-right">
                  <p className={`text-2xl font-bold ${getGradeColor(grade.nilai)}`}>
                    {grade.nilai}
                  </p>
                  <p className="text-sm text-gray-600">{getGradeLetter(grade.nilai)}</p>
                </div>
              </div>
            ))}
            {grades.length === 0 && (
              <p className="text-center text-gray-500 py-8">Belum ada nilai</p>
            )}
          </div>
        </div>

        {/* Recent Announcements */}
        <div className="bg-white rounded-2xl shadow-lg p-6">
          <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center space-x-2">
            <FileText className="w-5 h-5" />
            <span>Pengumuman Terbaru</span>
          </h2>
          <div className="space-y-3">
            {announcements.slice(0, 5).map((announcement) => (
              <div key={announcement.id} className="p-3 bg-blue-50 rounded-xl border-l-4 border-blue-500">
                <h4 className="font-semibold text-gray-800">{announcement.title}</h4>
                <p className="text-sm text-gray-600 mt-1 line-clamp-2">
                  {announcement.content}
                </p>
                <p className="text-xs text-gray-500 mt-2">
                  {announcement.date || new Date(announcement.createdAt).toLocaleDateString('id-ID')}
                </p>
              </div>
            ))}
            {announcements.length === 0 && (
              <p className="text-center text-gray-500 py-8">Belum ada pengumuman</p>
            )}
          </div>
        </div>
      </div>

      {/* My Activities */}
      {myActivities.length > 0 && (
        <div className="bg-white rounded-2xl shadow-lg p-6">
          <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center space-x-2">
            <Activity className="w-5 h-5" />
            <span>Kegiatan Saya</span>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {myActivities.map((activity) => (
              <div key={activity.id} className="p-4 bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl border border-purple-200">
                <h4 className="font-semibold text-gray-800">{activity.title}</h4>
                <p className="text-sm text-gray-600 mt-1">{activity.description}</p>
                <div className="flex items-center space-x-4 mt-3 text-xs text-gray-500">
                  <span>📅 {activity.date || 'TBA'}</span>
                  <span>📍 {activity.location || '-'}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// Jadwal Tab
const JadwalTab = ({ schedule, currentUser }) => {
  const [selectedDay, setSelectedDay] = useState(new Date().getDay() || 1);
  
  const days = [
    { id: 1, name: 'Senin' },
    { id: 2, name: 'Selasa' },
    { id: 3, name: 'Rabu' },
    { id: 4, name: 'Kamis' },
    { id: 5, name: 'Jumat' },
    { id: 6, name: 'Sabtu' },
  ];

  const todaySchedule = schedule
    .filter(s => s.day == selectedDay)
    .sort((a, b) => {
      const timeA = a.time?.split('-')[0] || '00:00';
      const timeB = b.time?.split('-')[0] || '00:00';
      return timeA.localeCompare(timeB);
    });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-4xl font-bold text-gray-800">Jadwal Pelajaran</h1>
        <div className="px-4 py-2 bg-green-100 text-green-700 rounded-xl font-semibold">
          Kelas: {currentUser.class || '-'}
        </div>
      </div>

      {/* Day Selector */}
      <div className="flex space-x-2 overflow-x-auto pb-2">
        {days.map(day => (
          <button
            key={day.id}
            onClick={() => setSelectedDay(day.id)}
            className={`
              px-6 py-3 rounded-xl font-semibold whitespace-nowrap transition-all
              ${selectedDay === day.id
                ? 'bg-green-600 text-white shadow-lg scale-105'
                : 'bg-white text-gray-700 hover:bg-gray-50 shadow-md'
              }
            `}
          >
            {day.name}
          </button>
        ))}
      </div>

      {/* Schedule List */}
      <div className="space-y-4">
        {todaySchedule.length > 0 ? (
          todaySchedule.map((item, i) => (
            <div
              key={i}
              className="bg-white rounded-2xl shadow-lg p-6 hover:shadow-xl transition-all hover:scale-[1.02]"
            >
              <div className="flex items-center space-x-4">
                <div className="w-24 text-center">
                  <Clock className="w-6 h-6 mx-auto text-green-600 mb-1" />
                  <div className="text-sm font-bold text-gray-800">{item.time}</div>
                </div>
                <div className="flex-1">
                  <h3 className="text-xl font-bold text-gray-800">{item.subject}</h3>
                  <p className="text-gray-600">{item.teacher}</p>
                </div>
                <div className="text-right">
                  <span className="px-4 py-2 bg-green-100 text-green-700 rounded-xl text-sm font-semibold flex items-center space-x-2">
                    <MapPin className="w-4 h-4" />
                    <span>{item.room}</span>
                  </span>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
            <Calendar className="w-16 h-16 mx-auto text-gray-300 mb-4" />
            <p className="text-gray-500 font-medium">Tidak ada jadwal untuk hari ini</p>
          </div>
        )}
      </div>
    </div>
  );
};

// Nilai Tab
const NilaiTab = ({ grades, selectedSemester, setSelectedSemester, getGradeColor, getGradeLetter, stats }) => {
  const avgGrade = grades.length > 0
    ? grades.reduce((sum, g) => sum + parseFloat(g.nilai), 0) / grades.length
    : 0;

  // Group by subject
  const gradesBySubject = grades.reduce((acc, grade) => {
    const key = grade.subject_name;
    if (!acc[key]) acc[key] = [];
    acc[key].push(grade);
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h1 className="text-4xl font-bold text-gray-800">Daftar Nilai</h1>
        
        <div className="flex items-center space-x-3">
          <Filter className="w-5 h-5 text-gray-600" />
          <select
            value={selectedSemester}
            onChange={(e) => setSelectedSemester(e.target.value)}
            className="px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 font-semibold bg-white"
          >
            <option value="all">Semua Semester</option>
            <option value="Ganjil">Semester Ganjil</option>
            <option value="Genap">Semester Genap</option>
          </select>
        </div>
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-br from-green-500 to-green-700 rounded-2xl shadow-lg p-6 text-white">
          <p className="text-green-100 mb-2">Rata-rata Nilai</p>
          <p className="text-5xl font-bold">{avgGrade.toFixed(2)}</p>
          <p className="text-sm text-green-100 mt-2">{grades.length} nilai</p>
        </div>
        <div className="bg-gradient-to-br from-blue-500 to-blue-700 rounded-2xl shadow-lg p-6 text-white">
          <p className="text-blue-100 mb-2">Nilai Tertinggi</p>
          <p className="text-5xl font-bold">
            {grades.length > 0 ? Math.max(...grades.map(g => parseFloat(g.nilai))) : 0}
          </p>
          <p className="text-sm text-blue-100 mt-2">Best score</p>
        </div>
        <div className="bg-gradient-to-br from-purple-500 to-purple-700 rounded-2xl shadow-lg p-6 text-white">
          <p className="text-purple-100 mb-2">Total Mapel</p>
          <p className="text-5xl font-bold">{Object.keys(gradesBySubject).length}</p>
          <p className="text-sm text-purple-100 mt-2">mata pelajaran</p>
        </div>
      </div>

      {/* Grades Table */}
      <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
        <table className="w-full">
          <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
            <tr>
              <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">Mata Pelajaran</th>
              <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">Semester</th>
              <th className="px-6 py-4 text-center text-sm font-bold text-gray-700">Nilai</th>
              <th className="px-6 py-4 text-center text-sm font-bold text-gray-700">Grade</th>
              <th className="px-6 py-4 text-center text-sm font-bold text-gray-700">Predikat</th>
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
              grades.map((grade) => {
                const nilai = parseFloat(grade.nilai);
                return (
                  <tr key={grade.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 font-semibold text-gray-800">{grade.subject_name}</td>
                    <td className="px-6 py-4 text-gray-600">{grade.semester}</td>
                    <td className="px-6 py-4 text-center">
                      <span className={`text-2xl font-bold ${getGradeColor(nilai)}`}>
                        {grade.nilai}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className={`px-4 py-2 rounded-xl font-bold text-lg ${
                        nilai >= 90 ? 'bg-green-100 text-green-700' :
                        nilai >= 80 ? 'bg-blue-100 text-blue-700' :
                        nilai >= 70 ? 'bg-yellow-100 text-yellow-700' :
                        nilai >= 60 ? 'bg-orange-100 text-orange-700' :
                        'bg-red-100 text-red-700'
                      }`}>
                        {getGradeLetter(nilai)}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="text-sm font-semibold text-gray-600">
                        {nilai >= 90 ? 'Sangat Baik' :
                         nilai >= 80 ? 'Baik' :
                         nilai >= 70 ? 'Cukup' :
                         nilai >= 60 ? 'Kurang' :
                         'Sangat Kurang'}
                      </span>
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

// Presensi Tab
const PresensiTab = ({ attendance, stats, currentUser }) => {
  // Group by status
  const attendanceByStatus = attendance.reduce((acc, record) => {
    const status = record.status?.toLowerCase() || 'tidak diketahui';
    acc[status] = (acc[status] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <h1 className="text-4xl font-bold text-gray-800">Rekap Presensi</h1>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-gradient-to-br from-green-500 to-green-700 rounded-2xl shadow-lg p-6 text-white">
          <CheckCircle className="w-12 h-12 mb-4 opacity-80" />
          <p className="text-green-100 mb-2">Hadir</p>
          <p className="text-5xl font-bold">{attendanceByStatus['hadir'] || 0}</p>
        </div>
        <div className="bg-gradient-to-br from-blue-500 to-blue-700 rounded-2xl shadow-lg p-6 text-white">
          <Clock className="w-12 h-12 mb-4 opacity-80" />
          <p className="text-blue-100 mb-2">Izin</p>
          <p className="text-5xl font-bold">{attendanceByStatus['izin'] || 0}</p>
        </div>
        <div className="bg-gradient-to-br from-yellow-500 to-yellow-700 rounded-2xl shadow-lg p-6 text-white">
          <Activity className="w-12 h-12 mb-4 opacity-80" />
          <p className="text-yellow-100 mb-2">Sakit</p>
          <p className="text-5xl font-bold">{attendanceByStatus['sakit'] || 0}</p>
        </div>
        <div className="bg-gradient-to-br from-red-500 to-red-700 rounded-2xl shadow-lg p-6 text-white">
          <Target className="w-12 h-12 mb-4 opacity-80" />
          <p className="text-red-100 mb-2">Alpha</p>
          <p className="text-5xl font-bold">{attendanceByStatus['alpha'] || 0}</p>
        </div>
      </div>

      {/* Attendance Rate */}
      <div className="bg-white rounded-2xl shadow-lg p-6">
        <h2 className="text-xl font-bold text-gray-800 mb-4">Tingkat Kehadiran</h2>
        <div className="flex items-center space-x-6">
          <div className="flex-1">
            <div className="relative pt-1">
              <div className="flex mb-2 items-center justify-between">
                <div>
                  <span className="text-xs font-semibold inline-block py-1 px-2 uppercase rounded-full text-green-600 bg-green-200">
                    Progress
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-xs font-semibold inline-block text-green-600">
                    {stats.attendanceRate}%
                  </span>
                </div>
              </div>
              <div className="overflow-hidden h-4 mb-4 text-xs flex rounded-full bg-green-200">
                <div 
                  style={{ width: `${stats.attendanceRate}%` }}
                  className="shadow-none flex flex-col text-center whitespace-nowrap text-white justify-center bg-green-600 transition-all duration-500"
                ></div>
              </div>
            </div>
          </div>
          <div className="text-center">
            <p className="text-4xl font-bold text-green-600">{stats.attendanceRate}%</p>
            <p className="text-sm text-gray-600">dari {stats.totalAttendance} pertemuan</p>
          </div>
        </div>
      </div>

      {/* Attendance List */}
      <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
        <table className="w-full">
          <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
            <tr>
              <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">Tanggal</th>
              <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">Mata Pelajaran</th>
              <th className="px-6 py-4 text-center text-sm font-bold text-gray-700">Status</th>
              <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">Keterangan</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {attendance.length === 0 ? (
              <tr>
                <td colSpan="4" className="px-6 py-12 text-center">
                  <CheckCircle className="w-16 h-16 mx-auto text-gray-300 mb-4" />
                  <p className="text-gray-500 font-medium">Belum ada data presensi</p>
                </td>
              </tr>
            ) : (
              attendance.map((record) => {
                const status = record.status?.toLowerCase() || 'tidak diketahui';
                return (
                  <tr key={record.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 text-gray-600">
                      {record.date || new Date(record.createdAt).toLocaleDateString('id-ID')}
                    </td>
                    <td className="px-6 py-4 font-semibold text-gray-800">
                      {record.subject_name || '-'}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className={`px-4 py-2 rounded-xl font-bold ${
                        status === 'hadir'
                          ? 'bg-green-100 text-green-700'
                          : status === 'izin'
                          ? 'bg-blue-100 text-blue-700'
                          : status === 'sakit'
                          ? 'bg-yellow-100 text-yellow-700'
                          : 'bg-red-100 text-red-700'
                      }`}>
                        {status.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-gray-600">
                      {record.notes || '-'}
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

// Kegiatan Tab
const KegiatanTab = ({ activities, currentUser, onRegister }) => {
  const myActivities = activities.filter(a => a.participants?.includes(currentUser.id));
  const availableActivities = activities.filter(a => !a.participants?.includes(currentUser.id));

  return (
    <div className="space-y-6">
      <h1 className="text-4xl font-bold text-gray-800">Kegiatan Sekolah</h1>

      {/* My Activities */}
      {myActivities.length > 0 && (
        <div>
          <h2 className="text-2xl font-bold text-gray-700 mb-4">Kegiatan Saya ({myActivities.length})</h2>
          <div className="grid gap-6">
            {myActivities.map((activity) => (
              <div key={activity.id} className="bg-gradient-to-br from-green-50 to-blue-50 rounded-2xl shadow-lg p-6 border-2 border-green-300">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-2">
                      <h3 className="text-2xl font-bold text-gray-800">{activity.title}</h3>
                      <span className="px-3 py-1 bg-green-500 text-white rounded-full text-xs font-bold">
                        ✓ TERDAFTAR
                      </span>
                    </div>
                    <p className="text-gray-600 mb-4">{activity.description}</p>
                    <div className="flex flex-wrap gap-4 text-sm text-gray-600">
                      <div className="flex items-center space-x-2">
                        <Calendar className="w-4 h-4" />
                        <span>{activity.date || 'TBA'}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <MapPin className="w-4 h-4" />
                        <span>{activity.location || '-'}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Users className="w-4 h-4" />
                        <span>{activity.participants?.length || 0} peserta</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Available Activities */}
      {availableActivities.length > 0 && (
        <div>
          <h2 className="text-2xl font-bold text-gray-700 mb-4">Kegiatan Tersedia ({availableActivities.length})</h2>
          <div className="grid gap-6">
            {availableActivities.map((activity) => {
              const isFull = activity.maxParticipants && activity.participants?.length >= activity.maxParticipants;
              const isOpen = activity.status === 'open';

              return (
                <div key={activity.id} className="bg-white rounded-2xl shadow-lg p-6 hover:shadow-xl transition-shadow">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <h3 className="text-2xl font-bold text-gray-800 mb-2">{activity.title}</h3>
                      <p className="text-gray-600 mb-4">{activity.description}</p>
                      <div className="flex flex-wrap gap-4 text-sm text-gray-600">
                        <div className="flex items-center space-x-2">
                          <Calendar className="w-4 h-4" />
                          <span>{activity.date || 'TBA'}</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <MapPin className="w-4 h-4" />
                          <span>{activity.location || '-'}</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Users className="w-4 h-4" />
                          <span>
                            {activity.participants?.length || 0}
                            {activity.maxParticipants ? `/${activity.maxParticipants}` : ''} peserta
                          </span>
                        </div>
                      </div>
                    </div>
                    <span className={`px-4 py-2 rounded-xl font-semibold ${
                      isOpen ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'
                    }`}>
                      {activity.status?.toUpperCase() || 'DRAFT'}
                    </span>
                  </div>

                  {isOpen && (
                    <button
                      onClick={() => onRegister(activity.id)}
                      disabled={isFull}
                      className={`w-full px-6 py-3 rounded-xl font-semibold transition-all ${
                        isFull
                          ? 'bg-gray-200 text-gray-600 cursor-not-allowed'
                          : 'bg-green-600 text-white hover:bg-green-700 hover:shadow-lg'
                      }`}
                    >
                      {isFull ? '❌ Kuota Penuh' : '✓ Daftar Sekarang'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Empty State */}
      {activities.length === 0 && (
        <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
          <Activity className="w-16 h-16 mx-auto text-gray-300 mb-4" />
          <p className="text-gray-500 font-medium">Belum ada kegiatan tersedia</p>
        </div>
      )}
    </div>
  );
};

// Pengumuman Tab
const PengumumanTab = ({ announcements }) => {
  return (
    <div className="space-y-6">
      <h1 className="text-4xl font-bold text-gray-800">Pengumuman</h1>

      <div className="space-y-4">
        {announcements.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
            <FileText className="w-16 h-16 mx-auto text-gray-300 mb-4" />
            <p className="text-gray-500 font-medium">Belum ada pengumuman</p>
          </div>
        ) : (
          announcements.map((announcement) => (
            <div
              key={announcement.id}
              className={`bg-white rounded-2xl shadow-lg p-6 border-l-4 ${
                announcement.priority === 'high'
                  ? 'border-red-500'
                  : announcement.priority === 'medium'
                  ? 'border-yellow-500'
                  : 'border-blue-500'
              } hover:shadow-xl transition-shadow`}
            >
              <div className="flex items-start justify-between mb-3">
                <h3 className="text-2xl font-bold text-gray-800">{announcement.title}</h3>
                <span className={`px-3 py-1 rounded-lg text-xs font-bold ${
                  announcement.priority === 'high'
                    ? 'bg-red-100 text-red-700'
                    : announcement.priority === 'medium'
                    ? 'bg-yellow-100 text-yellow-700'
                    : 'bg-blue-100 text-blue-700'
                }`}>
                  {announcement.priority === 'high' ? '🔴 PENTING' : 
                   announcement.priority === 'medium' ? '🟡 PERHATIAN' : 
                   '🔵 INFO'}
                </span>
              </div>
              <p className="text-gray-600 mb-4 leading-relaxed whitespace-pre-line">
                {announcement.content}
              </p>
              <div className="flex items-center justify-between text-sm text-gray-500">
                <div className="flex items-center space-x-2">
                  <Users className="w-4 h-4" />
                  <span>{announcement.author || 'Admin'}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Calendar className="w-4 h-4" />
                  <span>{announcement.date || new Date(announcement.createdAt).toLocaleDateString('id-ID')}</span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

// Utility Components
const StatCard = ({ title, value, suffix = '', icon: Icon, color, trend }) => {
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
        {trend && (
          <span className="px-3 py-1 bg-white/20 backdrop-blur-sm rounded-lg text-xs font-semibold">
            {trend}
          </span>
        )}
      </div>
      <p className="text-sm opacity-90 mb-1">{title}</p>
      <p className="text-4xl font-bold">
        {value}{suffix}
      </p>
    </div>
  );
};

export default SiswaView;