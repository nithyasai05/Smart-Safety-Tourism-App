// const mongoose = require('mongoose');

// const userSchema = new mongoose.Schema({
//     name: { type: String, required: true },
//     email: { type: String, required: true, unique: true },
//     password: { type: String, required: true },
//     role: { type: String, enum: ['tourist', 'admin'], default: 'tourist' },
//     createdAt: { type: Date, default: Date.now }
// });

// module.exports = mongoose.model('User', userSchema);

import { DataTypes } from "sequelize";
import { sequelize } from "../config/database.js";
import bcrypt from "bcryptjs";

const User = sequelize.define(
  "User",
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.STRING, allowNull: false },
    email: { type: DataTypes.STRING, allowNull: false, unique: true },
    password: { type: DataTypes.STRING, allowNull: false },
    phone: { type: DataTypes.STRING, allowNull: false },
    emergencyContact: { type: DataTypes.STRING, allowNull: false },
    role: { type: DataTypes.STRING, defaultValue: "tourist" },
    digitalId: { type: DataTypes.STRING, unique: true },
    lastLocationLatitude: { type: DataTypes.FLOAT },
    lastLocationLongitude: { type: DataTypes.FLOAT },
    lastLocationAccuracy: { type: DataTypes.FLOAT },
    lastLocationTimestamp: { type: DataTypes.DATE },
    lastLocationUpdateTime: { type: DataTypes.DATE },
    demoToken: { type: DataTypes.STRING },
    tokenExpires: { type: DataTypes.DATE },
    isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
    enableToken: { type: DataTypes.STRING },
    enableTokenExpires: { type: DataTypes.DATE },
    lastSmsSid: { type: DataTypes.STRING },
    lastSmsStatus: { type: DataTypes.STRING },
    lastSmsTo: { type: DataTypes.STRING },
    lastSmsErrorCode: { type: DataTypes.INTEGER },
    lastSmsErrorMessage: { type: DataTypes.TEXT },
    lastSmsUpdatedAt: { type: DataTypes.DATE },
    blockchainTokenId: { type: DataTypes.INTEGER },
    blockchainTxHash: { type: DataTypes.STRING },
    blockchainContractAddress: { type: DataTypes.STRING },
    panicEvents: { type: DataTypes.JSON },
    panicButtonEnabled: { type: DataTypes.BOOLEAN, defaultValue: true },
    panicButtonSettings: { type: DataTypes.JSON }, // Store as JSON for nested object
    assignedGuideId: {
      type: DataTypes.INTEGER,
      references: { model: "Users", key: "id" },
    },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    hooks: {
      beforeCreate: async (user) => {
        if (user.password) {
          const salt = await bcrypt.genSalt(10);
          user.password = await bcrypt.hash(user.password, salt);
        }
      },
      beforeUpdate: async (user) => {
        if (user.changed("password")) {
          const salt = await bcrypt.genSalt(10);
          user.password = await bcrypt.hash(user.password, salt);
        }
      },
    },
  },
);

// Instance method for password comparison
User.prototype.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

export default User;
