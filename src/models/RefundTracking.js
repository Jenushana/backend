const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const RefundTracking = sequelize.define("refund_trackings", {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    refundId: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    dateTime: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW
    },
    status: {
        type: DataTypes.ENUM('PENDING', 'APPROVED', 'REJECTED', 'COLLECTED', 'COMPLETED'),
        allowNull: false
    },
    note: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true
    }
});

module.exports = RefundTracking;

