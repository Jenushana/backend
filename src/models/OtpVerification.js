const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const OtpVerification = sequelize.define("otp_verifications", {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  emailAddress: {
    type: DataTypes.STRING,
    allowNull: false
  },
  otp: {
    type: DataTypes.STRING,
    allowNull: false
  },
  type: {
    type: DataTypes.ENUM("EMAIL_VERIFY", "FORGOT_PASSWORD"),
    allowNull: false
  },
  expiresAt: {
    type: DataTypes.DATE,
    allowNull: false
  },
  isUsed: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  }
});

module.exports = OtpVerification;
