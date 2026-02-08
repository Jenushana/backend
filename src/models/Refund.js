const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const Refund = sequelize.define("refunds", {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    orderId: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    productId: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    userId: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    quantity: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    refundAmount: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false
    },
    reason: {
        type: DataTypes.TEXT,
        allowNull: false
    },
    status: {
        type: DataTypes.ENUM('PENDING', 'APPROVED', 'REJECTED', 'COLLECTED', 'COMPLETED'),
        defaultValue: 'PENDING'
    },
    refundMethod: {
        type: DataTypes.ENUM('BANK', 'POINTS'),
        allowNull: false
    },
    adminComment: {
        type: DataTypes.TEXT
    },
    processedDate: {
        type: DataTypes.DATE
    }
});

module.exports = Refund;
