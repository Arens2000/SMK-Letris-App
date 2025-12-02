const express = require('express');
const router = express.Router();
const { auth, authorize } = require('../middleware/auth');
const User = require('../models/User');

// ==================== SUBMIT ATTENDANCE ====================
router.post('/', auth, authorize('guru', 'admin'), async (req, res) => {
  try {
    const db = req.app.get('db');
    const { classId, date, attendance } = req.body;

    console.log('📝 Attendance submission:', { classId, date, attendanceCount: attendance?.length });

    // Validation
    if (!classId) {
      return res.status(400).json({ error: 'Class ID wajib diisi' });
    }

    if (!date) {
      return res.status(400).json({ error: 'Tanggal wajib diisi' });
    }

    if (!attendance || !Array.isArray(attendance) || attendance.length === 0) {
      return res.status(400).json({ error: 'Data absensi wajib diisi' });
    }

    // Check if attendance already exists for this date and class
    const checkQuery = `
      SELECT id FROM attendance 
      WHERE class_id = ? AND date = ? 
      LIMIT 1
    `;

    db.query(checkQuery, [classId, date], (err, existing) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ error: 'Server error', message: err.message });
      }

      if (existing && existing.length > 0) {
        // Update existing attendance - delete old records first
        const deleteOldQuery = `DELETE FROM attendance WHERE class_id = ? AND date = ?`;
        
        db.query(deleteOldQuery, [classId, date], (err) => {
          if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ error: 'Server error' });
          }

          // Insert new attendance records
          insertAttendanceRecords(db, classId, date, attendance, req.user.id, res);
        });
      } else {
        // Insert new attendance records
        insertAttendanceRecords(db, classId, date, attendance, req.user.id, res);
      }
    });
  } catch (error) {
    console.error('Error submitting attendance:', error);
    res.status(500).json({ error: 'Server error', message: error.message });
  }
});

// Helper function to insert attendance records
function insertAttendanceRecords(db, classId, date, attendance, teacherId, res) {
  const values = attendance.map(att => [
    classId,
    att.studentId,
    date,
    att.status,
    teacherId
  ]);

  const insertQuery = `
    INSERT INTO attendance (class_id, student_id, date, status, teacher_id)
    VALUES ?
  `;

  db.query(insertQuery, [values], (err, result) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Server error', message: err.message });
    }

    console.log(`✅ Attendance saved: ${result.affectedRows} records`);
    res.status(201).json({
      message: 'Absensi berhasil disimpan',
      recordsAffected: result.affectedRows
    });
  });
}

// ==================== GET ATTENDANCE BY CLASS ====================
router.get('/:classId', auth, async (req, res) => {
  try {
    const db = req.app.get('db');
    const { classId } = req.params;
    const { date } = req.query;

    let query = `
      SELECT 
        a.id,
        a.date,
        a.status,
        u.id as student_id,
        u.name as student_name,
        u.id_number as nis,
        t.name as teacher_name
      FROM attendance a
      JOIN users u ON a.student_id = u.id
      LEFT JOIN users t ON a.teacher_id = t.id
      WHERE a.class_id = ?
    `;

    const params = [classId];

    if (date) {
      query += ` AND a.date = ?`;
      params.push(date);
    }

    query += ` ORDER BY a.date DESC, u.name ASC`;

    db.query(query, params, (err, results) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ error: 'Server error' });
      }

      res.json(results);
    });
  } catch (error) {
    console.error('Error fetching attendance:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ==================== GET ATTENDANCE STATS ====================
router.get('/stats/summary', auth, async (req, res) => {
  try {
    const db = req.app.get('db');
    const { classId, startDate, endDate } = req.query;

    let whereClause = '';
    const params = [];

    if (classId) {
      whereClause = 'WHERE a.class_id = ?';
      params.push(classId);
    }

    if (startDate && endDate) {
      whereClause += whereClause ? ' AND ' : 'WHERE ';
      whereClause += 'a.date BETWEEN ? AND ?';
      params.push(startDate, endDate);
    }

    const query = `
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN a.status = 'hadir' THEN 1 ELSE 0 END) as hadir,
        SUM(CASE WHEN a.status = 'izin' THEN 1 ELSE 0 END) as izin,
        SUM(CASE WHEN a.status = 'sakit' THEN 1 ELSE 0 END) as sakit,
        SUM(CASE WHEN a.status = 'alpha' THEN 1 ELSE 0 END) as alpha
      FROM attendance a
      ${whereClause}
    `;

    db.query(query, params, (err, results) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ error: 'Server error' });
      }

      const stats = results[0];
      const percentage = stats.total > 0 
        ? ((stats.hadir / stats.total) * 100).toFixed(1) 
        : 0;

      res.json({
        ...stats,
        percentage
      });
    });
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ==================== GET STUDENTS BY CLASS (using Sequelize) ====================
router.get('/students/:className', auth, authorize('guru', 'admin'), async (req, res) => {
  try {
    const students = await User.findAll({
      where: { 
        class: req.params.className,
        role: 'siswa'
      },
      attributes: ['id', 'name', 'id_number', 'class'],
      order: [['name', 'ASC']]
    });
    
    res.json(students);
  } catch (error) {
    console.error('Error fetching students:', error);
    res.status(400).json({ error: error.message });
  }
});

// ==================== GET ALL CLASSES (using Sequelize) ====================
router.get('/classes/list', auth, authorize('guru', 'admin'), async (req, res) => {
  try {
    const classes = await User.findAll({
      where: { role: 'siswa' },
      attributes: [[User.sequelize.fn('DISTINCT', User.sequelize.col('class')), 'class']],
      order: [['class', 'ASC']],
      raw: true
    });
    
    const classList = classes.map(c => c.class).filter(Boolean);
    res.json(classList);
  } catch (error) {
    console.error('Error fetching classes:', error);
    res.status(400).json({ error: error.message });
  }
});

// ==================== EXPORT EXCEL ====================
router.get('/export/excel/:classId', auth, async (req, res) => {
  try {
    // TODO: Implement Excel export using exceljs or xlsx library
    res.status(501).json({ 
      error: 'Excel export not implemented yet',
      hint: 'Install exceljs: npm install exceljs'
    });
  } catch (error) {
    console.error('Error exporting Excel:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ==================== EXPORT PDF ====================
router.get('/export/pdf/:classId', auth, async (req, res) => {
  try {
    // TODO: Implement PDF export using pdfkit library
    res.status(501).json({ 
      error: 'PDF export not implemented yet',
      hint: 'Install pdfkit: npm install pdfkit'
    });
  } catch (error) {
    console.error('Error exporting PDF:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;