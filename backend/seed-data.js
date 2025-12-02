require('dotenv').config();
const { connectDB, sequelize } = require('./config/database');
const User = require('./models/User');
const Grade = require('./models/Grade');
const Activity = require('./models/Activity');
const Attendance = require('./models/Attendance');

const seedData = async () => {
  try {
    await connectDB();
    
    console.log('🌱 Starting comprehensive data seeding...');
    
    // Disable foreign key checks
    await sequelize.query('SET FOREIGN_KEY_CHECKS = 0');
    
    // Clear existing data
    await Attendance.destroy({ where: {}, force: true });
    await Grade.destroy({ where: {}, force: true });
    await Activity.destroy({ where: {}, force: true });
    await User.destroy({ where: { role: 'siswa' }, force: true });
    
    // Re-enable foreign key checks
    await sequelize.query('SET FOREIGN_KEY_CHECKS = 1');
    
    console.log('🗑️  Old data cleared');
    
    // Create multiple students
    console.log('👥 Creating students...');
    const classes = ['X TKJ 1', 'X TKJ 2', 'XI TKJ 1', 'XI TKJ 2', 'XII TKJ 1', 'XII TKJ 2'];
    const studentNames = [
      'Ahmad Fauzi', 'Budi Santoso', 'Citra Dewi', 'Dimas Prasetyo', 'Eka Putri',
      'Fajar Ramadhan', 'Gita Sari', 'Hendra Wijaya', 'Indah Permata', 'Joko Widodo',
      'Kartika Sari', 'Linda Safitri', 'Muhammad Rizki', 'Nur Azizah', 'Omar Abdullah',
      'Putri Ayu', 'Qori Rahman', 'Rina Wati', 'Siti Aisyah', 'Taufik Hidayat'
    ];
    
    const students = [];
    let studentCounter = 1;
    
    for (const className of classes) {
      for (let i = 0; i < 5; i++) {
        const student = await User.create({
          username: `siswa${studentCounter}`,
          password: 'siswa123',
          name: studentNames[(studentCounter - 1) % studentNames.length],
          role: 'siswa',
          id_number: `SMK2023${String(studentCounter).padStart(3, '0')}`,
          class: className,
          email: `siswa${studentCounter}@smkletris2.com`
        });
        students.push(student);
        studentCounter++;
      }
    }
    
    console.log(`✅ Created ${students.length} students`);
    
    // Find guru
    const guru = await User.findOne({ where: { username: 'guru' } });
    
    // Add grades for all students
    console.log('📊 Adding grades...');
    const subjects = ['Pemrograman Web', 'Basis Data', 'Jaringan Komputer', 'Matematika', 'Bahasa Indonesia'];
    
    for (const student of students) {
      for (const subject of subjects) {
        const task = Math.floor(Math.random() * 21) + 70; // 70-90
        const uts = Math.floor(Math.random() * 21) + 70;
        const uas = Math.floor(Math.random() * 21) + 70;
        
        await Grade.create({
          userId: student.id,
          subject: subject,
          semester: 1,
          task: task,
          uts: uts,
          uas: uas,
          year: 2024
        });
      }
    }
    
    console.log(`✅ Added grades for ${students.length} students`);
    
    // Add attendance records
    console.log('📋 Adding attendance records...');
    const dates = [];
    for (let i = 20; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      dates.push(date.toISOString().split('T')[0]);
    }
    
    for (const student of students) {
      for (const date of dates) {
        const statuses = ['Hadir', 'Hadir', 'Hadir', 'Hadir', 'Izin', 'Sakit', 'Alpha'];
        const randomStatus = statuses[Math.floor(Math.random() * statuses.length)];
        
        await Attendance.create({
          userId: student.id,
          date: date,
          status: randomStatus,
          subject: subjects[Math.floor(Math.random() * subjects.length)],
          teacher: guru ? guru.name : 'Budi Santoso, S.Kom',
          location: 'SMK Letris 2 Indonesia',
          recordedBy: guru ? guru.id : null
        });
      }
    }
    
    console.log(`✅ Added attendance records for ${students.length} students`);
    
    // Add activities
    console.log('📅 Adding activities...');
    await Activity.bulkCreate([
      {
        title: 'Kerja Bakti Sekolah',
        description: 'Membersihkan lingkungan sekolah bersama-sama',
        date: '2024-11-15',
        time: '08:00 - 10:00',
        status: 'Selesai',
        category: 'Sosial',
        location: 'Area Sekolah',
        createdBy: students[0].id
      },
      {
        title: 'Workshop Coding',
        description: 'Belajar pemrograman web modern dengan React dan Node.js',
        date: '2024-12-20',
        time: '13:00 - 15:00',
        status: 'Akan Datang',
        category: 'Akademik',
        location: 'Lab Komputer',
        maxParticipants: 30,
        createdBy: guru ? guru.id : students[0].id
      },
      {
        title: 'Turnamen Futsal',
        description: 'Kompetisi futsal antar kelas tingkat sekolah',
        date: '2024-12-22',
        time: '15:00 - 17:00',
        status: 'Akan Datang',
        category: 'Olahraga',
        location: 'Lapangan Futsal',
        maxParticipants: 50,
        createdBy: students[0].id
      },
      {
        title: 'Lomba Poster Digital',
        description: 'Membuat poster bertema lingkungan hidup',
        date: '2024-12-25',
        time: '10:00 - 12:00',
        status: 'Akan Datang',
        category: 'Seni',
        location: 'Ruang Multimedia',
        createdBy: students[0].id
      },
      {
        title: 'Pelatihan Networking',
        description: 'Workshop konfigurasi router dan switch',
        date: '2024-12-28',
        time: '09:00 - 12:00',
        status: 'Akan Datang',
        category: 'Akademik',
        location: 'Lab Jaringan',
        maxParticipants: 25,
        createdBy: guru ? guru.id : students[0].id
      },
    ]);
    
    console.log('✅ Activities added');
    
    console.log('🎉 Comprehensive data seeding completed!');
    console.log('');
    console.log('📊 Summary:');
    console.log(`   - Students: ${students.length} across ${classes.length} classes`);
    console.log(`   - Grades: ${students.length * subjects.length} entries`);
    console.log(`   - Attendance: ${students.length * dates.length} records`);
    console.log(`   - Activities: 5 events`);
    console.log('');
    console.log('✅ Login credentials:');
    console.log('   Siswa: siswa1-siswa30 | Password: siswa123');
    console.log('   Guru: guru | Password: guru123');
    console.log('   Admin: admin | Password: admin123');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding error:', error);
    process.exit(1);
  }
};

seedData();