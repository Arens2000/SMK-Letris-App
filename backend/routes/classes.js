const express = require('express');
const router = express.Router();
const { auth } = require('../middleware/auth');

// GET /api/classes - Get all classes
router.get('/', auth, async (req, res) => {
  try {
    const db = req.app.get('db');
    
    const query = `
      SELECT 
        c.*,
        COUNT(DISTINCT u.id) as student_count,
        t.name as homeroom_teacher_name
      FROM classes c
      LEFT JOIN users u ON u.class = c.name AND u.role = 'siswa'
      LEFT JOIN users t ON c.homeroom_teacher_id = t.id
      GROUP BY c.id
      ORDER BY c.name ASC
    `;
    
    db.query(query, (err, results) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ message: 'Server error' });
      }
      
      res.json(results);
    });
  } catch (error) {
    console.error('Error fetching classes:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/classes/:id - Get single class
router.get('/:id', auth, async (req, res) => {
  try {
    const db = req.app.get('db');
    
    const query = `
      SELECT c.*, u.name as homeroom_teacher_name
      FROM classes c
      LEFT JOIN users u ON c.homeroom_teacher_id = u.id
      WHERE c.id = ?
    `;
    
    db.query(query, [req.params.id], (err, results) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ message: 'Server error' });
      }
      
      if (results.length === 0) {
        return res.status(404).json({ message: 'Kelas tidak ditemukan' });
      }
      
      res.json(results[0]);
    });
  } catch (error) {
    console.error('Error fetching class:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/classes/:id/students - Get students in a class
router.get('/:id/students', auth, async (req, res) => {
  try {
    const db = req.app.get('db');
    
    // Get class name first
    db.query('SELECT name FROM classes WHERE id = ?', [req.params.id], (err, classResults) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ message: 'Server error' });
      }
      
      if (classResults.length === 0) {
        return res.status(404).json({ message: 'Kelas tidak ditemukan' });
      }
      
      const className = classResults[0].name;
      
      // Get students
      const query = `
        SELECT id, username, name, id_number as nis, class, email
        FROM users
        WHERE class = ? AND role = 'siswa'
        ORDER BY name ASC
      `;
      
      db.query(query, [className], (err, students) => {
        if (err) {
          console.error('Database error:', err);
          return res.status(500).json({ message: 'Server error' });
        }
        
        // Add className to each student
        const studentsWithClass = students.map(s => ({
          ...s,
          className: className
        }));
        
        res.json(studentsWithClass);
      });
    });
  } catch (error) {
    console.error('Error fetching students:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;