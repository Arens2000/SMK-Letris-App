const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const User = require('./User');

const Attendance = sequelize.define('Attendance', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  userId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'student_id'
  },
  date: {
    type: DataTypes.DATEONLY,
    allowNull: false
  },
  status: {
    type: DataTypes.ENUM('hadir', 'izin', 'sakit', 'alpha'),
    allowNull: false,
    defaultValue: 'hadir'
  },
  teacher: {
    type: DataTypes.STRING(100)
  },
  recordedBy: {
    type: DataTypes.INTEGER,
    field: 'teacher_id'
  },
  notes: {
    type: DataTypes.TEXT
  }
}, {
  tableName: 'attendance',
  timestamps: true
});

// Associations
Attendance.belongsTo(User, { as: 'student', foreignKey: 'userId' });
Attendance.belongsTo(User, { as: 'recorder', foreignKey: 'recordedBy' });

module.exports = Attendance;