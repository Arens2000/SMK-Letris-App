const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const User = require('./User');

const Grade = sequelize.define('Grade', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  userId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'users',
      key: 'id'
    }
  },
  subject: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  semester: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      min: 1,
      max: 2
    }
  },
  task: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: true,
    validate: {
      min: 0,
      max: 100
    }
  },
  uts: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: true,
    validate: {
      min: 0,
      max: 100
    }
  },
  uas: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: true,
    validate: {
      min: 0,
      max: 100
    }
  },
  final: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: true
  },
  grade: {
    type: DataTypes.ENUM('A', 'B', 'C', 'D', 'E'),
    allowNull: true
  },
  year: {
    type: DataTypes.INTEGER,
    allowNull: false
  }
}, {
  tableName: 'grades',
  timestamps: true,
  hooks: {
    beforeSave: (grade) => {
      if (grade.task && grade.uts && grade.uas) {
        grade.final = ((grade.task * 0.3) + (grade.uts * 0.3) + (grade.uas * 0.4)).toFixed(2);
        
        if (grade.final >= 90) grade.grade = 'A';
        else if (grade.final >= 80) grade.grade = 'B';
        else if (grade.final >= 70) grade.grade = 'C';
        else if (grade.final >= 60) grade.grade = 'D';
        else grade.grade = 'E';
      }
    }
  }
});

Grade.belongsTo(User, { foreignKey: 'userId' });

module.exports = Grade;