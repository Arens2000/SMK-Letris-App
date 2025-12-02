const express = require('express');
const router = express.Router();
const { auth, authorize } = require('../middleware/auth');

// ==================== CREATE SURVEY (Guru) - FINAL FIX ====================
router.post('/create', auth, authorize('guru', 'admin'), async (req, res) => {
  try {
    const db = req.app.get('db');
    
    if (!db) {
      console.error('❌ Database connection not found');
      return res.status(500).json({ error: 'Database tidak terhubung' });
    }

    const { title, description, questions, classId, startDate, endDate } = req.body;
    const teacherId = req.user.id;

    console.log('📝 Creating survey:');
    console.log('  - Title:', title);
    console.log('  - Teacher ID:', teacherId);
    console.log('  - Questions:', questions?.length || 0);
    console.log('  - Class ID:', classId || 'all');

    // Enhanced Validation
    if (!title || title.trim() === '') {
      console.error('❌ Validation failed: Title is required');
      return res.status(400).json({ error: 'Judul survei wajib diisi' });
    }

    if (!Array.isArray(questions)) {
      console.error('❌ Validation failed: Questions must be array');
      return res.status(400).json({ error: 'Format pertanyaan tidak valid' });
    }

    if (questions.length === 0) {
      console.error('❌ Validation failed: At least 1 question required');
      return res.status(400).json({ error: 'Tambahkan minimal 1 pertanyaan' });
    }

    // Validate each question
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      
      if (!q.text || q.text.trim() === '') {
        console.error(`❌ Question ${i + 1} has no text`);
        return res.status(400).json({ error: `Pertanyaan ${i + 1} tidak boleh kosong` });
      }
      
      if (!q.type || !['multiple_choice', 'text', 'rating'].includes(q.type)) {
        console.error(`❌ Question ${i + 1} has invalid type:`, q.type);
        return res.status(400).json({ error: `Tipe pertanyaan ${i + 1} tidak valid` });
      }

      if (q.type === 'multiple_choice') {
        if (!Array.isArray(q.options) || q.options.length < 2) {
          console.error(`❌ Question ${i + 1} multiple_choice needs at least 2 options`);
          return res.status(400).json({ error: `Pertanyaan ${i + 1} harus punya minimal 2 pilihan` });
        }
      }
    }

    console.log('✅ Validation passed');

    // Insert survey - FIXED: Column names match table structure
    const surveyQuery = `
      INSERT INTO surveys (title, description, teacher_id, class_id, start_date, end_date, is_active)
      VALUES (?, ?, ?, ?, ?, ?, TRUE)
    `;

    const surveyValues = [
      title.trim(),
      description?.trim() || null,
      teacherId,
      classId || null,
      startDate || null,
      endDate || null
    ];

    console.log('📤 Inserting survey...');

    db.query(surveyQuery, surveyValues, (err, result) => {
      if (err) {
        console.error('❌ Database error inserting survey:', err);
        return res.status(500).json({ 
          error: 'Gagal menyimpan survei',
          details: err.message
        });
      }

      const surveyId = result.insertId;
      console.log('✅ Survey created with ID:', surveyId);

      // Prepare questions for bulk insert - FIXED: Match column count
      const questionValues = questions.map((q, index) => {
        const options = q.type === 'multiple_choice' && Array.isArray(q.options) 
          ? JSON.stringify(q.options.filter(opt => opt && opt.trim() !== ''))
          : null;

        return [
          surveyId,
          q.text.trim(),
          q.type,
          options,
          q.isRequired !== false ? 1 : 0,
          index
        ];
      });

      console.log('📤 Inserting questions...');
      console.log('Questions data:', questionValues);

      // FIXED: Remove createdAt from INSERT (handled by DEFAULT CURRENT_TIMESTAMP)
      const questionsQuery = `
        INSERT INTO survey_questions 
        (survey_id, question_text, question_type, options, is_required, order_index)
        VALUES ?
      `;

      db.query(questionsQuery, [questionValues], (err, result) => {
        if (err) {
          console.error('❌ Database error inserting questions:', err);
          
          // Rollback: delete survey if questions failed
          db.query('DELETE FROM surveys WHERE id = ?', [surveyId], (rollbackErr) => {
            if (rollbackErr) {
              console.error('❌ Rollback failed:', rollbackErr);
            } else {
              console.log('✅ Survey rolled back');
            }
          });

          return res.status(500).json({ 
            error: 'Gagal menyimpan pertanyaan',
            details: err.message
          });
        }

        console.log(`✅ Survey created successfully!`);
        console.log(`   - Survey ID: ${surveyId}`);
        console.log(`   - Questions: ${result.affectedRows}`);

        res.status(201).json({
          success: true,
          message: 'Survei berhasil dibuat!',
          surveyId: surveyId,
          questionsCount: result.affectedRows
        });
      });
    });
  } catch (error) {
    console.error('❌ Unexpected error creating survey:', error);
    res.status(500).json({ 
      error: 'Server error',
      details: error.message 
    });
  }
});

// ==================== GET ALL ACTIVE SURVEYS (Siswa) ====================
router.get('/', auth, async (req, res) => {
  try {
    const db = req.app.get('db');
    const userId = req.user.id;

    console.log('📝 Fetching surveys for student:', userId);

    const surveysQuery = `
      SELECT 
        s.id,
        s.title,
        s.description,
        s.start_date,
        s.end_date,
        (SELECT COUNT(DISTINCT student_id) 
         FROM survey_responses 
         WHERE survey_id = s.id) as total_responses,
        (SELECT COUNT(*) 
         FROM survey_responses 
         WHERE survey_id = s.id AND student_id = ?) as has_submitted
      FROM surveys s
      WHERE s.is_active = TRUE
        AND (s.start_date IS NULL OR s.start_date <= CURDATE())
        AND (s.end_date IS NULL OR s.end_date >= CURDATE())
      ORDER BY s.createdAt DESC
    `;

    db.query(surveysQuery, [userId], (err, surveys) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ error: 'Server error' });
      }

      let completed = 0;
      const surveysWithQuestions = [];

      if (surveys.length === 0) {
        return res.json([]);
      }

      surveys.forEach((survey, index) => {
        if (survey.has_submitted > 0) {
          completed++;
          if (completed === surveys.length) {
            res.json(surveysWithQuestions);
          }
          return;
        }

        const questionsQuery = `
          SELECT 
            id,
            question_text as text,
            question_type as type,
            options,
            is_required,
            order_index
          FROM survey_questions
          WHERE survey_id = ?
          ORDER BY order_index ASC
        `;

        db.query(questionsQuery, [survey.id], (err, questions) => {
          if (err) {
            console.error('Database error:', err);
          } else {
            questions = questions.map(q => ({
              ...q,
              options: q.options ? JSON.parse(q.options) : null
            }));

            surveysWithQuestions.push({
              ...survey,
              questions: questions
            });
          }

          completed++;
          if (completed === surveys.length) {
            console.log(`✅ Found ${surveysWithQuestions.length} surveys for student`);
            res.json(surveysWithQuestions);
          }
        });
      });
    });
  } catch (error) {
    console.error('Error fetching surveys:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ==================== SUBMIT SURVEY RESPONSES ====================
router.post('/submit', auth, async (req, res) => {
  try {
    const db = req.app.get('db');
    const { surveyId, responses } = req.body;
    const studentId = req.user.id;

    console.log('📝 Submitting survey:', { surveyId, studentId, responseCount: Object.keys(responses).length });

    if (!surveyId || !responses) {
      return res.status(400).json({ error: 'Survey ID dan responses wajib diisi' });
    }

    const checkQuery = `
      SELECT COUNT(*) as count 
      FROM survey_responses 
      WHERE survey_id = ? AND student_id = ?
    `;

    db.query(checkQuery, [surveyId, studentId], (err, result) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ error: 'Server error' });
      }

      if (result[0].count > 0) {
        return res.status(400).json({ error: 'Anda sudah mengisi survei ini' });
      }

      const values = [];
      for (const [questionId, answer] of Object.entries(responses)) {
        values.push([surveyId, studentId, questionId, String(answer)]);
      }

      if (values.length === 0) {
        return res.status(400).json({ error: 'Tidak ada jawaban yang dikirim' });
      }

      const insertQuery = `
        INSERT INTO survey_responses (survey_id, student_id, question_id, answer)
        VALUES ?
      `;

      db.query(insertQuery, [values], (err, result) => {
        if (err) {
          console.error('Database error:', err);
          return res.status(500).json({ error: 'Gagal menyimpan jawaban' });
        }

        console.log(`✅ Survey submitted: ${result.affectedRows} responses saved`);
        res.status(201).json({
          message: 'Survei berhasil dikirim!',
          responsesCount: result.affectedRows
        });
      });
    });
  } catch (error) {
    console.error('Error submitting survey:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ==================== GET SURVEY STATISTICS (Guru) ====================
router.get('/stats/:classId', auth, authorize('guru', 'admin'), async (req, res) => {
  try {
    const db = req.app.get('db');
    const { classId } = req.params;

    console.log('📊 Fetching survey stats for class:', classId);

    db.query('SELECT name FROM classes WHERE id = ?', [classId], (err, classResult) => {
      if (err || classResult.length === 0) {
        return res.json([]);
      }

      const className = classResult[0].name;

      const surveysQuery = `
        SELECT DISTINCT
          s.id,
          s.title,
          s.description,
          COUNT(DISTINCT sr.student_id) as total_respondents
        FROM surveys s
        LEFT JOIN survey_responses sr ON s.id = sr.survey_id
        LEFT JOIN users u ON sr.student_id = u.id
        WHERE u.class = ? OR sr.student_id IS NULL
        GROUP BY s.id
        ORDER BY s.createdAt DESC
      `;

      db.query(surveysQuery, [className], (err, surveys) => {
        if (err) {
          console.error('Database error:', err);
          return res.status(500).json({ error: 'Server error' });
        }

        if (surveys.length === 0) {
          return res.json([]);
        }

        let completed = 0;
        const surveyStats = [];

        surveys.forEach(survey => {
          const questionsQuery = `
            SELECT 
              sq.id,
              sq.question_text,
              sq.question_type,
              sq.options
            FROM survey_questions sq
            WHERE sq.survey_id = ?
            ORDER BY sq.order_index
          `;

          db.query(questionsQuery, [survey.id], (err, questions) => {
            if (err) {
              console.error('Database error:', err);
              completed++;
              if (completed === surveys.length) {
                res.json(surveyStats);
              }
              return;
            }

            let questionsCompleted = 0;
            const questionsWithStats = [];

            if (questions.length === 0) {
              completed++;
              if (completed === surveys.length) {
                res.json(surveyStats);
              }
              return;
            }

            questions.forEach(question => {
              const responsesQuery = `
                SELECT sr.answer, COUNT(*) as count
                FROM survey_responses sr
                JOIN users u ON sr.student_id = u.id
                WHERE sr.question_id = ? AND u.class = ?
                GROUP BY sr.answer
              `;

              db.query(responsesQuery, [question.id, className], (err, responses) => {
                if (err) {
                  console.error('Database error:', err);
                } else {
                  const total = responses.reduce((sum, r) => sum + r.count, 0);
                  
                  questionsWithStats.push({
                    question: question.question_text,
                    type: question.question_type,
                    responses: responses.map(r => ({
                      option: r.answer,
                      count: r.count,
                      percentage: total > 0 ? Math.round((r.count / total) * 100) : 0
                    }))
                  });
                }

                questionsCompleted++;
                if (questionsCompleted === questions.length) {
                  surveyStats.push({
                    surveyTitle: survey.title,
                    totalRespondents: survey.total_respondents,
                    questions: questionsWithStats
                  });

                  completed++;
                  if (completed === surveys.length) {
                    console.log(`✅ Fetched stats for ${surveyStats.length} surveys`);
                    res.json(surveyStats);
                  }
                }
              });
            });
          });
        });
      });
    });
  } catch (error) {
    console.error('Error fetching survey stats:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;