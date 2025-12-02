// backend/routes/activities.js
// UPDATED - Menggunakan tabel relasi activity_participants

const express = require('express');
const router = express.Router();
const { auth } = require('../middleware/auth');

// ==================== GET ALL ACTIVITIES ====================
router.get('/', auth, async (req, res) => {
  try {
    const db = req.app.get('db');
    
    let query = `
      SELECT 
        a.*,
        COUNT(ap.id) as participant_count,
        u.name as teacher_name
      FROM activities a
      LEFT JOIN activity_participants ap ON a.id = ap.activity_id
      LEFT JOIN users u ON a.teacher_id = u.id
    `;
    
    // Filter by teacher if role is guru
    if (req.user.role === 'guru') {
      query += ` WHERE a.teacher_id = ?`;
      query += ` GROUP BY a.id ORDER BY a.date DESC`;
      
      db.query(query, [req.user.id], (err, results) => {
        if (err) {
          console.error('Database error:', err);
          return res.status(500).json({ message: 'Server error' });
        }
        res.json(results);
      });
    } else {
      query += ` GROUP BY a.id ORDER BY a.date DESC`;
      
      db.query(query, (err, results) => {
        if (err) {
          console.error('Database error:', err);
          return res.status(500).json({ message: 'Server error' });
        }
        res.json(results);
      });
    }
  } catch (error) {
    console.error('Error fetching activities:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// ==================== GET SINGLE ACTIVITY ====================
router.get('/:id', auth, async (req, res) => {
  try {
    const db = req.app.get('db');
    
    // Get activity details
    const activityQuery = `
      SELECT a.*, u.name as teacher_name
      FROM activities a
      LEFT JOIN users u ON a.teacher_id = u.id
      WHERE a.id = ?
    `;
    
    db.query(activityQuery, [req.params.id], (err, activityResults) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ message: 'Server error' });
      }
      
      if (activityResults.length === 0) {
        return res.status(404).json({ message: 'Kegiatan tidak ditemukan' });
      }
      
      const activity = activityResults[0];
      
      // Get participants
      const participantsQuery = `
        SELECT ap.student_id, u.name, u.nis
        FROM activity_participants ap
        JOIN users u ON ap.student_id = u.id
        WHERE ap.activity_id = ?
      `;
      
      db.query(participantsQuery, [req.params.id], (err, participants) => {
        if (err) {
          console.error('Database error:', err);
          return res.status(500).json({ message: 'Server error' });
        }
        
        activity.participants = participants;
        activity.participantIds = participants.map(p => p.student_id);
        
        res.json(activity);
      });
    });
  } catch (error) {
    console.error('Error fetching activity:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// ==================== CREATE ACTIVITY ====================
router.post('/', auth, async (req, res) => {
  try {
    const db = req.app.get('db');
    
    const { 
      title, 
      description, 
      date, 
      time, 
      location, 
      category, 
      maxParticipants,
      participantIds,
      classId 
    } = req.body;

    // Validation
    if (!title || !date || !time) {
      return res.status(400).json({ 
        message: 'Judul, tanggal, dan waktu wajib diisi' 
      });
    }

    if (!participantIds || participantIds.length === 0) {
      return res.status(400).json({ 
        message: 'Pilih minimal 1 peserta untuk kegiatan' 
      });
    }

    // Insert activity
    const insertActivityQuery = `
      INSERT INTO activities (
        title, description, date, time, location, 
        category, max_participants, class_id, teacher_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    
    const activityValues = [
      title,
      description || '',
      date,
      time,
      location || '',
      category || 'Akademik',
      maxParticipants || null,
      classId,
      req.user.id
    ];

    db.query(insertActivityQuery, activityValues, (err, result) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ message: 'Server error' });
      }
      
      const activityId = result.insertId;
      
      // Insert participants
      const participantValues = participantIds.map(studentId => 
        [activityId, studentId]
      );
      
      const insertParticipantsQuery = `
        INSERT INTO activity_participants (activity_id, student_id) 
        VALUES ?
      `;
      
      db.query(insertParticipantsQuery, [participantValues], (err) => {
        if (err) {
          console.error('Database error:', err);
          return res.status(500).json({ message: 'Server error' });
        }
        
        res.status(201).json({
          message: 'Kegiatan berhasil dibuat',
          activityId: activityId
        });
      });
    });
  } catch (error) {
    console.error('Error creating activity:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// ==================== UPDATE ACTIVITY ====================
router.put('/:id', auth, async (req, res) => {
  try {
    const db = req.app.get('db');
    const activityId = req.params.id;

    const checkQuery = `SELECT * FROM activities WHERE id = ?`;
    
    db.query(checkQuery, [activityId], (err, results) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ message: 'Server error' });
      }
      
      if (results.length === 0) {
        return res.status(404).json({ message: 'Kegiatan tidak ditemukan' });
      }
      
      const activity = results[0];
      
      if (req.user.role === 'guru' && activity.teacher_id !== req.user.id) {
        return res.status(403).json({ 
          message: 'Anda tidak memiliki akses untuk mengedit kegiatan ini' 
        });
      }

      const { 
        title, 
        description, 
        date, 
        time, 
        location, 
        category, 
        maxParticipants,
        participantIds 
      } = req.body;

      if (!title || !date || !time) {
        return res.status(400).json({ 
          message: 'Judul, tanggal, dan waktu wajib diisi' 
        });
      }

      if (!participantIds || participantIds.length === 0) {
        return res.status(400).json({ 
          message: 'Pilih minimal 1 peserta untuk kegiatan' 
        });
      }

      const updateActivityQuery = `
        UPDATE activities 
        SET title = ?, description = ?, date = ?, time = ?, 
            location = ?, category = ?, max_participants = ?,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `;
      
      const updateValues = [
        title,
        description || '',
        date,
        time,
        location || '',
        category || 'Akademik',
        maxParticipants || null,
        activityId
      ];

      db.query(updateActivityQuery, updateValues, (err) => {
        if (err) {
          console.error('Database error:', err);
          return res.status(500).json({ message: 'Server error' });
        }
        
        const deleteParticipantsQuery = `
          DELETE FROM activity_participants WHERE activity_id = ?
        `;
        
        db.query(deleteParticipantsQuery, [activityId], (err) => {
          if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ message: 'Server error' });
          }
          
          const participantValues = participantIds.map(studentId => 
            [activityId, studentId]
          );
          
          const insertParticipantsQuery = `
            INSERT INTO activity_participants (activity_id, student_id) 
            VALUES ?
          `;
          
          db.query(insertParticipantsQuery, [participantValues], (err) => {
            if (err) {
              console.error('Database error:', err);
              return res.status(500).json({ message: 'Server error' });
            }
            
            res.json({
              message: 'Kegiatan berhasil diperbarui'
            });
          });
        });
      });
    });
  } catch (error) {
    console.error('Error updating activity:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// ==================== DELETE ACTIVITY ====================
router.delete('/:id', auth, async (req, res) => {
  try {
    const db = req.app.get('db');
    const activityId = req.params.id;

    const checkQuery = `SELECT * FROM activities WHERE id = ?`;
    
    db.query(checkQuery, [activityId], (err, results) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ message: 'Server error' });
      }
      
      if (results.length === 0) {
        return res.status(404).json({ message: 'Kegiatan tidak ditemukan' });
      }
      
      const activity = results[0];
      
      if (req.user.role === 'guru' && activity.teacher_id !== req.user.id) {
        return res.status(403).json({ 
          message: 'Anda tidak memiliki akses untuk menghapus kegiatan ini' 
        });
      }

      const deleteQuery = `DELETE FROM activities WHERE id = ?`;
      
      db.query(deleteQuery, [activityId], (err) => {
        if (err) {
          console.error('Database error:', err);
          return res.status(500).json({ message: 'Server error' });
        }
        
        res.json({ message: 'Kegiatan berhasil dihapus' });
      });
    });
  } catch (error) {
    console.error('Error deleting activity:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// ==================== GET ACTIVITIES BY STUDENT ====================
router.get('/student/:studentId', auth, async (req, res) => {
  try {
    const db = req.app.get('db');
    
    const query = `
      SELECT a.*, u.name as teacher_name
      FROM activities a
      JOIN activity_participants ap ON a.id = ap.activity_id
      LEFT JOIN users u ON a.teacher_id = u.id
      WHERE ap.student_id = ?
      ORDER BY a.date DESC
    `;
    
    db.query(query, [req.params.studentId], (err, results) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ message: 'Server error' });
      }
      
      res.json(results);
    });
  } catch (error) {
    console.error('Error fetching student activities:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// ==================== GET ACTIVITIES BY CLASS ====================
router.get('/class/:classId', auth, async (req, res) => {
  try {
    const db = req.app.get('db');
    
    const query = `
      SELECT 
        a.*,
        COUNT(ap.id) as participant_count,
        u.name as teacher_name
      FROM activities a
      LEFT JOIN activity_participants ap ON a.id = ap.activity_id
      LEFT JOIN users u ON a.teacher_id = u.id
      WHERE a.class_id = ?
      GROUP BY a.id
      ORDER BY a.date DESC
    `;
    
    db.query(query, [req.params.classId], (err, results) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ message: 'Server error' });
      }
      
      res.json(results);
    });
  } catch (error) {
    console.error('Error fetching class activities:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;