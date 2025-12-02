const bcrypt = require('bcryptjs');

const password = 'admin123'; // Change this
bcrypt.hash(password, 10, (err, hash) => {
  if (err) {
    console.error('Error:', err);
  } else {
    console.log('Password:', password);
    console.log('Hash:', hash);
    console.log('\nCopy this hash to database:');
    console.log(hash);
  }
  process.exit();
});