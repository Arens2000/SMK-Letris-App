const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { auth, authorize } = require('../middleware/auth');

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

// ==================== REGISTER ====================
router.post('/register', async (req, res) => {
  try {
    const db = req.app.get('db');
    const { name, email, id_number, nis, role, password } = req.body;

    console.log('📝 Registering new user:', { name, role });

    // Validation
    if (!name || !password) {
      return res.status(400).json({ error: 'Name and password are required' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Insert user
    const query = `
      INSERT INTO users (name, email, id_number, nis, role, password, createdAt, updatedAt)
      VALUES (?, ?, ?, ?, ?, ?, NOW(), NOW())
    `;

    db.query(
      query,
      [name, email || null, id_number || null, nis || null, role || 'siswa', hashedPassword],
      (err, result) => {
        if (err) {
          console.error('Database error:', err);
          if (err.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: 'User already exists' });
          }
          return res.status(500).json({ error: 'Server error' });
        }

        console.log('✅ User registered successfully');
        res.status(201).json({
          message: 'User registered successfully',
          userId: result.insertId
        });
      }
    );
  } catch (error) {
    console.error('Error registering user:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ==================== LOGIN ====================
router.post('/login', async (req, res) => {
  try {
    const db = req.app.get('db');
    const { username, password } = req.body;

    console.log('🔐 Login attempt:', username);

    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }

    // Find user by name (username)
    const query = 'SELECT * FROM users WHERE name = ?';

    db.query(query, [username], async (err, users) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ error: 'Server error' });
      }

      if (users.length === 0) {
        console.log('❌ User not found');
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const user = users[0];

      // Compare password
      const isValidPassword = await bcrypt.compare(password, user.password);

      if (!isValidPassword) {
        console.log('❌ Invalid password');
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      // Generate JWT token
      const token = jwt.sign(
        { id: user.id, role: user.role },
        JWT_SECRET,
        { expiresIn: '24h' }
      );

      console.log('✅ Login successful:', user.role);

      res.json({
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          id_number: user.id_number,
          nis: user.nis
        }
      });
    });
  } catch (error) {
    console.error('Error logging in:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ==================== GET CURRENT USER ====================
router.get('/me', auth, async (req, res) => {
  try {
    const db = req.app.get('db');

    const query = 'SELECT id, name, email, role, id_number, nis FROM users WHERE id = ?';

    db.query(query, [req.user.id], (err, users) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ error: 'Server error' });
      }

      if (users.length === 0) {
        return res.status(404).json({ error: 'User not found' });
      }

      res.json(users[0]);
    });
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ============================================
// ADMIN ROUTES - USER MANAGEMENT
// ============================================

// ==================== GET ALL USERS (Admin) ====================
router.get('/users', auth, authorize('admin'), async (req, res) => {
  try {
    const db = req.app.get('db');
    
    console.log('📊 Fetching all users (admin)');
    
    const query = `
      SELECT 
        id, 
        name, 
        email, 
        id_number, 
        nis, 
        role,
        createdAt,
        updatedAt
      FROM users
      ORDER BY role, name ASC
    `;
    
    db.query(query, (err, users) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ error: 'Server error' });
      }
      
      console.log(`✅ Found ${users.length} users`);
      res.json(users);
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ==================== UPDATE USER (Admin) ====================
router.put('/users/:userId', auth, authorize('admin'), async (req, res) => {
  try {
    const db = req.app.get('db');
    const { userId } = req.params;
    const { name, email, id_number, nis, role, password } = req.body;
    
    console.log('📝 Updating user:', userId, req.body);
    
    // Build update query dynamically
    let updates = [];
    let values = [];
    
    if (name) {
      updates.push('name = ?');
      values.push(name);
    }
    if (email !== undefined) {
      updates.push('email = ?');
      values.push(email || null);
    }
    if (id_number !== undefined) {
      updates.push('id_number = ?');
      values.push(id_number || null);
    }
    if (nis !== undefined) {
      updates.push('nis = ?');
      values.push(nis || null);
    }
    if (role) {
      updates.push('role = ?');
      values.push(role);
    }
    if (password) {
      const hashedPassword = await bcrypt.hash(password, 10);
      updates.push('password = ?');
      values.push(hashedPassword);
    }
    
    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }
    
    updates.push('updatedAt = NOW()');
    values.push(userId);
    
    const query = `UPDATE users SET ${updates.join(', ')} WHERE id = ?`;
    
    console.log('Query:', query);
    console.log('Values:', values);
    
    db.query(query, values, (err, result) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ error: 'Server error', details: err.message });
      }
      
      if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'User not found' });
      }
      
      console.log('✅ User updated successfully');
      res.json({ message: 'User updated successfully' });
    });
  } catch (error) {
    console.error('Error updating user:', error);
    res.status(500).json({ error: 'Server error', details: error.message });
  }
});

// ==================== DELETE USER (Admin) ====================
router.delete('/users/:userId', auth, authorize('admin'), async (req, res) => {
  try {
    const db = req.app.get('db');
    const { userId } = req.params;
    
    console.log('🗑️ Deleting user:', userId);
    
    // Prevent deleting yourself
    if (parseInt(userId) === req.user.id) {
      return res.status(400).json({ error: 'Cannot delete your own account' });
    }
    
    // Check if user exists
    db.query('SELECT id, role FROM users WHERE id = ?', [userId], (err, users) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ error: 'Server error' });
      }
      
      if (users.length === 0) {
        return res.status(404).json({ error: 'User not found' });
      }
      
      // Delete user (CASCADE will delete related records)
      db.query('DELETE FROM users WHERE id = ?', [userId], (err, result) => {
        if (err) {
          console.error('Database error:', err);
          return res.status(500).json({ error: 'Server error' });
        }
        
        console.log('✅ User deleted successfully');
        res.json({ message: 'User deleted successfully' });
      });
    });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ==================== RESET PASSWORD (Admin) ====================
router.put('/users/:userId/reset-password', auth, authorize('admin'), async (req, res) => {
  try {
    const db = req.app.get('db');
    const { userId } = req.params;
    const { password } = req.body;
    
    if (!password) {
      return res.status(400).json({ error: 'Password is required' });
    }
    
    console.log('🔑 Resetting password for user:', userId);
    
    const hashedPassword = await bcrypt.hash(password, 10);
    
    db.query(
      'UPDATE users SET password = ?, updatedAt = NOW() WHERE id = ?',
      [hashedPassword, userId],
      (err, result) => {
        if (err) {
          console.error('Database error:', err);
          return res.status(500).json({ error: 'Server error' });
        }
        
        if (result.affectedRows === 0) {
          return res.status(404).json({ error: 'User not found' });
        }
        
        console.log('✅ Password reset successfully');
        res.json({ message: 'Password reset successfully' });
      }
    );
  } catch (error) {
    console.error('Error resetting password:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;