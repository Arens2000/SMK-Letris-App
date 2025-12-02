const express = require('express');
const router = express.Router();
const ExcelJS = require('exceljs');
const PDFDocument = require('pdfkit');
const Attendance = require('../models/Attendance');
const Grade = require('../models/Grade');
const User = require('../models/User');
const { auth, authorize } = require('../middleware/auth');
const { Op } = require('sequelize');

// Export attendance to Excel
router.get('/attendance/excel', auth, authorize('guru', 'admin'), async (req, res) => {
  try {
    const { startDate, endDate, class: className } = req.query;
    
    let whereClause = {};
    if (startDate && endDate) {
      whereClause.date = { [Op.between]: [startDate, endDate] };
    }
    
    let studentWhere = { role: 'siswa' };
    if (className) studentWhere.class = className;
    
    const students = await User.findAll({
      where: studentWhere,
      attributes: ['id']
    });
    
    if (students.length > 0) {
      whereClause.userId = students.map(s => s.id);
    }
    
    const attendances = await Attendance.findAll({
      where: whereClause,
      include: [{ model: User, as: 'student', attributes: ['id', 'name', 'class', 'id_number'] }],
      order: [['date', 'DESC']]
    });
    
    // Create Excel
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Rekap Absensi');
    
    // Header
    worksheet.columns = [
      { header: 'No', key: 'no', width: 5 },
      { header: 'NIS', key: 'id_number', width: 15 },
      { header: 'Nama', key: 'name', width: 30 },
      { header: 'Kelas', key: 'class', width: 15 },
      { header: 'Tanggal', key: 'date', width: 15 },
      { header: 'Status', key: 'status', width: 10 },
      { header: 'Mata Pelajaran', key: 'subject', width: 20 },
      { header: 'Keterangan', key: 'notes', width: 30 }
    ];
    
    // Style header
    worksheet.getRow(1).font = { bold: true };
    worksheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: '4472C4' }
    };
    worksheet.getRow(1).font = { color: { argb: 'FFFFFF' }, bold: true };
    
    // Data
    attendances.forEach((att, index) => {
      worksheet.addRow({
        no: index + 1,
        id_number: att.student.id_number,
        name: att.student.name,
        class: att.student.class,
        date: att.date,
        status: att.status,
        subject: att.subject,
        notes: att.notes || '-'
      });
    });
    
    // Send file
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=Rekap_Absensi_${new Date().toISOString().split('T')[0]}.xlsx`);
    
    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Export attendance to PDF
router.get('/attendance/pdf', auth, authorize('guru', 'admin'), async (req, res) => {
  try {
    const { startDate, endDate, class: className } = req.query;
    
    let whereClause = {};
    if (startDate && endDate) {
      whereClause.date = { [Op.between]: [startDate, endDate] };
    }
    
    let studentWhere = { role: 'siswa' };
    if (className) studentWhere.class = className;
    
    const students = await User.findAll({
      where: studentWhere,
      attributes: ['id']
    });
    
    if (students.length > 0) {
      whereClause.userId = students.map(s => s.id);
    }
    
    const attendances = await Attendance.findAll({
      where: whereClause,
      include: [{ model: User, as: 'student', attributes: ['id', 'name', 'class', 'id_number'] }],
      order: [['date', 'DESC']]
    });
    
    // Create PDF
    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=Rekap_Absensi_${new Date().toISOString().split('T')[0]}.pdf`);
    
    doc.pipe(res);
    
    // Header
    doc.fontSize(20).text('SMK LETRIS 2 INDONESIA', { align: 'center' });
    doc.fontSize(16).text('REKAP ABSENSI SISWA', { align: 'center' });
    doc.moveDown();
    
    if (startDate && endDate) {
      doc.fontSize(10).text(`Periode: ${startDate} s/d ${endDate}`, { align: 'center' });
    }
    if (className) {
      doc.fontSize(10).text(`Kelas: ${className}`, { align: 'center' });
    }
    
    doc.moveDown(2);
    
    // Table
    const tableTop = doc.y;
    const col1 = 50;
    const col2 = 100;
    const col3 = 250;
    const col4 = 350;
    const col5 = 420;
    const col6 = 480;
    
    // Table header
    doc.fontSize(9).font('Helvetica-Bold');
    doc.text('No', col1, tableTop);
    doc.text('NIS', col2, tableTop);
    doc.text('Nama', col3, tableTop);
    doc.text('Tanggal', col4, tableTop);
    doc.text('Status', col5, tableTop);
    
    doc.moveTo(col1, tableTop + 15).lineTo(550, tableTop + 15).stroke();
    
    // Table data
    doc.font('Helvetica');
    let y = tableTop + 20;
    
    attendances.forEach((att, index) => {
      if (y > 700) {
        doc.addPage();
        y = 50;
      }
      
      doc.text(index + 1, col1, y);
      doc.text(att.student.id_number, col2, y);
      doc.text(att.student.name.substring(0, 20), col3, y);
      doc.text(att.date, col4, y);
      doc.text(att.status, col5, y);
      
      y += 20;
    });
    
    // Footer
    doc.fontSize(8).text(`Dicetak pada: ${new Date().toLocaleString('id-ID')}`, 50, 750);
    
    doc.end();
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Export grades to Excel
router.get('/grades/excel', auth, authorize('guru', 'admin'), async (req, res) => {
  try {
    const { semester, year, class: className } = req.query;
    
    let where = {};
    if (semester) where.semester = semester;
    if (year) where.year = year;
    
    if (className) {
      const students = await User.findAll({
        where: { class: className, role: 'siswa' },
        attributes: ['id']
      });
      where.userId = students.map(s => s.id);
    }
    
    const grades = await Grade.findAll({
      where,
      include: [{ model: User, attributes: ['id', 'name', 'class', 'id_number'] }],
      order: [['subject', 'ASC']]
    });
    
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Rekap Nilai');
    
    worksheet.columns = [
      { header: 'No', key: 'no', width: 5 },
      { header: 'NIS', key: 'id_number', width: 15 },
      { header: 'Nama', key: 'name', width: 30 },
      { header: 'Kelas', key: 'class', width: 15 },
      { header: 'Mata Pelajaran', key: 'subject', width: 25 },
      { header: 'Tugas', key: 'task', width: 10 },
      { header: 'UTS', key: 'uts', width: 10 },
      { header: 'UAS', key: 'uas', width: 10 },
      { header: 'Nilai Akhir', key: 'final', width: 12 },
      { header: 'Grade', key: 'grade', width: 8 }
    ];
    
    worksheet.getRow(1).font = { bold: true };
    worksheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: '4472C4' }
    };
    worksheet.getRow(1).font = { color: { argb: 'FFFFFF' }, bold: true };
    
    grades.forEach((grade, index) => {
      worksheet.addRow({
        no: index + 1,
        id_number: grade.User.id_number,
        name: grade.User.name,
        class: grade.User.class,
        subject: grade.subject,
        task: grade.task,
        uts: grade.uts,
        uas: grade.uas,
        final: grade.final,
        grade: grade.grade
      });
    });
    
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=Rekap_Nilai_${new Date().toISOString().split('T')[0]}.xlsx`);
    
    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

module.exports = router;