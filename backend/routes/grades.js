const express = require('express');
const router = express.Router();
const { auth, authorize } = require('../middleware/auth');

// ==================== GET ALL SUBJECTS ====================
router.get('/subjects', auth, async (req, res) => {
  try {
    const db = req.app.get('db');
    
    const query = `
      SELECT 
        s.id,
        s.name,
        s.code,
        s.credits,
        s.teacher_id,
        u.name as teacher_name
      FROM subjects s
      LEFT JOIN users u ON s.teacher_id = u.id
      ORDER BY s.name ASC
    `;

    db.query(query, (err, subjects) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ error: 'Server error' });
      }
      res.json(subjects);
    });
  } catch (error) {
    console.error('Error fetching subjects:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ==================== GET GRADES BY CLASS (Guru) ====================
router.get('/class/:classId', auth, authorize('guru', 'admin'), async (req, res) => {
  try {
    const db = req.app.get('db');
    const { classId } = req.params;
    const { semester, academic_year } = req.query;

    console.log('📊 Fetching grades for class:', classId, semester, academic_year);

    const query = `
      SELECT 
        g.id,
        g.student_id,
        u.name as student_name,
        u.nis,
        s.id as subject_id,
        s.name as subject_name,
        s.code as subject_code,
        g.tugas,
        g.uts,
        g.uas,
        g.final_score,
        g.grade_letter,
        g.semester,
        g.academic_year,
        g.notes
      FROM grades g
      JOIN users u ON g.student_id = u.id
      JOIN subjects s ON g.subject_id = s.id
      WHERE g.class_id = ?
        AND g.semester = ?
        AND g.academic_year = ?
      ORDER BY u.name ASC, s.name ASC
    `;

    db.query(query, [classId, semester || '1', academic_year || '2024/2025'], (err, grades) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ error: 'Server error' });
      }

      console.log(`✅ Found ${grades.length} grades`);
      res.json(grades);
    });
  } catch (error) {
    console.error('Error fetching grades:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ==================== GET STUDENT GRADES (Siswa) ====================
router.get('/student/:studentId', auth, async (req, res) => {
  try {
    const db = req.app.get('db');
    const { studentId } = req.params;
    const { semester, academic_year } = req.query;

    // Verify student is accessing their own data or admin/guru
    if (req.user.role === 'siswa' && req.user.id !== parseInt(studentId)) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    console.log('📊 Fetching grades for student:', studentId);

    const query = `
      SELECT 
        g.id,
        s.name as subject_name,
        s.code as subject_code,
        g.tugas,
        g.uts,
        g.uas,
        g.final_score,
        g.grade_letter,
        g.semester,
        g.academic_year,
        g.notes,
        u.name as teacher_name
      FROM grades g
      JOIN subjects s ON g.subject_id = s.id
      LEFT JOIN users u ON g.teacher_id = u.id
      WHERE g.student_id = ?
        AND g.semester = ?
        AND g.academic_year = ?
      ORDER BY s.name ASC
    `;

    db.query(query, [studentId, semester || '1', academic_year || '2024/2025'], (err, grades) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ error: 'Server error' });
      }

      console.log(`✅ Found ${grades.length} grades for student`);
      res.json(grades);
    });
  } catch (error) {
    console.error('Error fetching student grades:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ==================== INPUT/UPDATE GRADE (Guru) ====================
router.post('/input', auth, authorize('guru', 'admin'), async (req, res) => {
  try {
    const db = req.app.get('db');
    const { 
      student_id, 
      subject_id, 
      class_id,
      semester, 
      academic_year,
      tugas, 
      uts, 
      uas,
      notes 
    } = req.body;
    const teacher_id = req.user.id;

    console.log('📝 Input/Update grade:', { student_id, subject_id, semester });

    // Validation
    if (!student_id || !subject_id || !class_id || !semester || !academic_year) {
      return res.status(400).json({ error: 'Data tidak lengkap' });
    }

    // Check if grade already exists
    const checkQuery = `
      SELECT id FROM grades 
      WHERE student_id = ? 
        AND subject_id = ? 
        AND semester = ? 
        AND academic_year = ?
    `;

    db.query(checkQuery, [student_id, subject_id, semester, academic_year], (err, existing) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ error: 'Server error' });
      }

      if (existing.length > 0) {
        // UPDATE existing grade
        const updateQuery = `
          UPDATE grades 
          SET tugas = ?, 
              uts = ?, 
              uas = ?,
              notes = ?,
              teacher_id = ?,
              updatedAt = NOW()
          WHERE id = ?
        `;

        db.query(updateQuery, [tugas, uts, uas, notes, teacher_id, existing[0].id], (err, result) => {
          if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ error: 'Gagal update nilai' });
          }

          console.log('✅ Grade updated successfully');
          res.json({ message: 'Nilai berhasil diupdate!', id: existing[0].id });
        });
      } else {
        // INSERT new grade
        const insertQuery = `
          INSERT INTO grades 
          (student_id, subject_id, class_id, semester, academic_year, tugas, uts, uas, teacher_id, notes)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;

        db.query(insertQuery, [student_id, subject_id, class_id, semester, academic_year, tugas, uts, uas, teacher_id, notes], (err, result) => {
          if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ error: 'Gagal menyimpan nilai' });
          }

          console.log('✅ Grade inserted successfully');
          res.status(201).json({ message: 'Nilai berhasil disimpan!', id: result.insertId });
        });
      }
    });
  } catch (error) {
    console.error('Error input grade:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ==================== DELETE GRADE (Guru) ====================
router.delete('/:gradeId', auth, authorize('guru', 'admin'), async (req, res) => {
  try {
    const db = req.app.get('db');
    const { gradeId } = req.params;

    console.log('🗑️ Deleting grade:', gradeId);

    const query = 'DELETE FROM grades WHERE id = ?';

    db.query(query, [gradeId], (err, result) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ error: 'Gagal menghapus nilai' });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'Nilai tidak ditemukan' });
      }

      console.log('✅ Grade deleted successfully');
      res.json({ message: 'Nilai berhasil dihapus!' });
    });
  } catch (error) {
    console.error('Error deleting grade:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ==================== GET GRADE STATISTICS (Guru) ====================
router.get('/statistics/:classId', auth, authorize('guru', 'admin'), async (req, res) => {
  try {
    const db = req.app.get('db');
    const { classId } = req.params;
    const { semester, academic_year } = req.query;

    console.log('📈 Fetching statistics for class:', classId);

    const query = `
      SELECT 
        s.name as subject_name,
        COUNT(g.id) as total_students,
        ROUND(AVG(g.final_score), 2) as average_score,
        MAX(g.final_score) as highest_score,
        MIN(g.final_score) as lowest_score,
        SUM(CASE WHEN g.grade_letter = 'A' THEN 1 ELSE 0 END) as grade_A,
        SUM(CASE WHEN g.grade_letter = 'B' THEN 1 ELSE 0 END) as grade_B,
        SUM(CASE WHEN g.grade_letter = 'C' THEN 1 ELSE 0 END) as grade_C,
        SUM(CASE WHEN g.grade_letter = 'D' THEN 1 ELSE 0 END) as grade_D,
        SUM(CASE WHEN g.grade_letter = 'E' THEN 1 ELSE 0 END) as grade_E
      FROM grades g
      JOIN subjects s ON g.subject_id = s.id
      WHERE g.class_id = ?
        AND g.semester = ?
        AND g.academic_year = ?
      GROUP BY s.id, s.name
      ORDER BY s.name ASC
    `;

    db.query(query, [classId, semester || '1', academic_year || '2024/2025'], (err, stats) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ error: 'Server error' });
      }

      console.log(`✅ Statistics fetched for ${stats.length} subjects`);
      res.json(stats);
    });
  } catch (error) {
    console.error('Error fetching statistics:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ==================== BULK INPUT GRADES (Guru) ====================
router.post('/bulk-input', auth, authorize('guru', 'admin'), async (req, res) => {
  try {
    const db = req.app.get('db');
    const { grades } = req.body; // Array of grade objects
    const teacher_id = req.user.id;

    console.log('📝 Bulk input grades:', grades.length);

    if (!Array.isArray(grades) || grades.length === 0) {
      return res.status(400).json({ error: 'Data grades tidak valid' });
    }

    let processed = 0;
    let errors = [];

    grades.forEach((grade, index) => {
      const { student_id, subject_id, class_id, semester, academic_year, tugas, uts, uas, notes } = grade;

      // Check if exists
      const checkQuery = `
        SELECT id FROM grades 
        WHERE student_id = ? AND subject_id = ? AND semester = ? AND academic_year = ?
      `;

      db.query(checkQuery, [student_id, subject_id, semester, academic_year], (err, existing) => {
        if (err) {
          errors.push({ index, error: err.message });
        } else if (existing.length > 0) {
          // Update
          const updateQuery = `
            UPDATE grades 
            SET tugas = ?, uts = ?, uas = ?, notes = ?, teacher_id = ?, updatedAt = NOW()
            WHERE id = ?
          `;
          db.query(updateQuery, [tugas, uts, uas, notes, teacher_id, existing[0].id], (err) => {
            if (err) errors.push({ index, error: err.message });
          });
        } else {
          // Insert
          const insertQuery = `
            INSERT INTO grades 
            (student_id, subject_id, class_id, semester, academic_year, tugas, uts, uas, teacher_id, notes)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `;
          db.query(insertQuery, [student_id, subject_id, class_id, semester, academic_year, tugas, uts, uas, teacher_id, notes], (err) => {
            if (err) errors.push({ index, error: err.message });
          });
        }

        processed++;
        if (processed === grades.length) {
          if (errors.length > 0) {
            console.log(`⚠️ Bulk input completed with ${errors.length} errors`);
            res.status(207).json({ message: 'Sebagian nilai berhasil disimpan', errors });
          } else {
            console.log('✅ Bulk input completed successfully');
            res.json({ message: `${grades.length} nilai berhasil disimpan!` });
          }
        }
      });
    });
  } catch (error) {
    console.error('Error bulk input grades:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ============================================
// ADMIN ROUTES - SUBJECT MANAGEMENT
// ============================================

// ==================== CREATE SUBJECT (Admin/Guru) ====================
router.post('/subjects', auth, authorize('admin', 'guru'), async (req, res) => {
  try {
    const db = req.app.get('db');
    const { name, code, credits, teacher_id } = req.body;
    
    console.log('📝 Creating subject:', { name, code });
    
    if (!name || !code) {
      return res.status(400).json({ error: 'Name and code are required' });
    }
    
    const query = `
      INSERT INTO subjects (name, code, credits, teacher_id, createdAt, updatedAt)
      VALUES (?, ?, ?, ?, NOW(), NOW())
    `;
    
    db.query(
      query,
      [name, code, credits || 2, teacher_id || null],
      (err, result) => {
        if (err) {
          console.error('Database error:', err);
          if (err.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: 'Subject code already exists' });
          }
          return res.status(500).json({ error: 'Server error' });
        }
        
        console.log('✅ Subject created successfully');
        res.status(201).json({
          message: 'Subject created successfully',
          subjectId: result.insertId
        });
      }
    );
  } catch (error) {
    console.error('Error creating subject:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ==================== UPDATE SUBJECT (Admin/Guru) ====================
router.put('/subjects/:subjectId', auth, authorize('admin', 'guru'), async (req, res) => {
  try {
    const db = req.app.get('db');
    const { subjectId } = req.params;
    const { name, code, credits, teacher_id } = req.body;
    
    console.log('📝 Updating subject:', subjectId);
    
    const query = `
      UPDATE subjects 
      SET name = ?, 
          code = ?, 
          credits = ?, 
          teacher_id = ?,
          updatedAt = NOW()
      WHERE id = ?
    `;
    
    db.query(
      query,
      [name, code, credits || 2, teacher_id || null, subjectId],
      (err, result) => {
        if (err) {
          console.error('Database error:', err);
          return res.status(500).json({ error: 'Server error' });
        }
        
        if (result.affectedRows === 0) {
          return res.status(404).json({ error: 'Subject not found' });
        }
        
        console.log('✅ Subject updated successfully');
        res.json({ message: 'Subject updated successfully' });
      }
    );
  } catch (error) {
    console.error('Error updating subject:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ==================== DELETE SUBJECT (Admin) ====================
router.delete('/subjects/:subjectId', auth, authorize('admin'), async (req, res) => {
  try {
    const db = req.app.get('db');
    const { subjectId } = req.params;
    
    console.log('🗑️ Deleting subject:', subjectId);
    
    db.query('DELETE FROM subjects WHERE id = ?', [subjectId], (err, result) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ error: 'Server error' });
      }
      
      if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'Subject not found' });
      }
      
      console.log('✅ Subject deleted successfully');
      res.json({ message: 'Subject deleted successfully' });
    });
  } catch (error) {
    console.error('Error deleting subject:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;