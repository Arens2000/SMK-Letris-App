const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const User = require('./User');

const Activity = sequelize.define('Activity', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  title: {
    type: DataTypes.STRING(200),
    allowNull: false
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: false
  },
  date: {
    type: DataTypes.DATEONLY,
    allowNull: false
  },
  time: {
    type: DataTypes.STRING(50),
    allowNull: false
  },
  location: {
    type: DataTypes.STRING(255),
    allowNull: true
  },
  status: {
    type: DataTypes.ENUM('Akan Datang', 'Sedang Berlangsung', 'Selesai', 'Dibatalkan'),
    defaultValue: 'Akan Datang'
  },
  maxParticipants: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  organizer: {
    type: DataTypes.STRING(100),
    allowNull: true
  },
  category: {
    type: DataTypes.ENUM('Akademik', 'Olahraga', 'Seni', 'Sosial', 'Lainnya'),
    defaultValue: 'Lainnya'
  },
  createdBy: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'users',
      key: 'id'
    }
  },
  participants: {
    type: DataTypes.JSON,
    allowNull: true,
    defaultValue: []
  }
}, {
  tableName: 'activities',
  timestamps: true
});

Activity.belongsTo(User, { foreignKey: 'createdBy', as: 'creator' });

module.exports = Activity;