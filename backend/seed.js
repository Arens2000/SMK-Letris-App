require('dotenv').config();
const { connectDB, sequelize } = require('./config/database');
const User = require('./models/User');

const seedUsers = async () => {
  try {
    await connectDB();
    
    console.log('🌱 Starting seeding process...');
    
    // Disable foreign key checks
    await sequelize.query('SET FOREIGN_KEY_CHECKS = 0');
    console.log('🔓 Foreign key checks disabled');
    
    // Clear existing users
    await User.destroy({ where: {}, force: true, truncate: true });
    console.log('🗑️  Old data cleared');
    
    // Re-enable foreign key checks
    await sequelize.query('SET FOREIGN_KEY_CHECKS = 1');
    console.log('🔒 Foreign key checks enabled');
    
    // Create users
    const users = [
      // ADMIN
      {
        username: 'admin',
        password: 'admin123',
        name: 'Administrator System',
        role: 'admin',
        id_number: 'ADM001',
        department: 'Tata Usaha',
        email: 'admin@smkletris2.com'
      },
      
      // GURU
      {
        username: 'guru',
        password: 'guru123',
        name: 'Budi Santoso, S.Kom',
        role: 'guru',
        id_number: 'GR001',
        subject: 'Pemrograman Web',
        department: 'RPL',
        email: 'budi@smkletris2.com'
      },
      
      // SISWA
      {
        username: 'siswa1',
        password: 'siswa123',
        name: 'Ahmad Fauzi',
        role: 'siswa',
        id_number: 'S001',
        class: 'X RPL 1',
        email: 'ahmad@smkletris2.com'
      },
      {
        username: 'siswa2',
        password: 'siswa123',
        name: 'Siti Nurhaliza',
        role: 'siswa',
        id_number: 'S002',
        class: 'X RPL 1',
        email: 'siti@smkletris2.com'
      },
      {
        username: 'siswa3',
        password: 'siswa123',
        name: 'Budi Hartono',
        role: 'siswa',
        id_number: 'S003',
        class: 'X RPL 1',
        email: 'budih@smkletris2.com'
      },
      {
        username: 'siswa4',
        password: 'siswa123',
        name: 'Dewi Lestari',
        role: 'siswa',
        id_number: 'S004',
        class: 'X RPL 1',
        email: 'dewi@smkletris2.com'
      },
      {
        username: 'siswa5',
        password: 'siswa123',
        name: 'Eko Prasetyo',
        role: 'siswa',
        id_number: 'S005',
        class: 'X RPL 1',
        email: 'eko@smkletris2.com'
      },
      {
        username: 'siswa6',
        password: 'siswa123',
        name: 'Fitri Handayani',
        role: 'siswa',
        id_number: 'S006',
        class: 'X RPL 1',
        email: 'fitri@smkletris2.com'
      },
      {
        username: 'siswa7',
        password: 'siswa123',
        name: 'Gunawan Wijaya',
        role: 'siswa',
        id_number: 'S007',
        class: 'X RPL 1',
        email: 'gunawan@smkletris2.com'
      },
      {
        username: 'siswa8',
        password: 'siswa123',
        name: 'Hana Pratiwi',
        role: 'siswa',
        id_number: 'S008',
        class: 'X RPL 1',
        email: 'hana@smkletris2.com'
      }
    ];

    console.log('\n📝 Creating users...\n');

    for (const userData of users) {
      try {
        const user = await User.create(userData);
        console.log(`✅ Created ${user.role.padEnd(6)} → ${user.username.padEnd(10)} | ${user.name}`);
      } catch (err) {
        console.error(`❌ Failed to create ${userData.username}:`, err.message);
      }
    }

    // Verify created users
    const count = await User.count();
    console.log(`\n📊 Total users in database: ${count}`);

    // Show login credentials
    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('🔑 LOGIN CREDENTIALS');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('Admin  → username: admin   | password: admin123');
    console.log('Guru   → username: guru    | password: guru123');
    console.log('Siswa  → username: siswa1  | password: siswa123');
    console.log('       → username: siswa2  | password: siswa123');
    console.log('       → username: siswa3-8 | password: siswa123');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

    console.log('\n🎉 Seeding completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Seeding error:', error.message);
    console.error(error);
    process.exit(1);
  }
};

seedUsers();