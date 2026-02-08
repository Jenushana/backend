const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const StockLog = sequelize.define("StockLog", {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
    },
    productId: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },
    stockBatchId: {
        type: DataTypes.INTEGER,
        allowNull: true,
    },
    type: {
        type: DataTypes.ENUM('ADD', 'REMOVE', 'ADJUSTMENT', 'SALE', 'RETURN', 'EXPIRED', 'DAMAGED'),
        allowNull: false,
    },
    quantity: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },
    previousQuantity: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },
    newQuantity: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },
    reason: {
        type: DataTypes.STRING,
        allowNull: true,
    },
    userId: {
        type: DataTypes.INTEGER,
        allowNull: true, // System or User performed
    },
    evidencePhoto: {
        type: DataTypes.STRING,
        allowNull: true, // Photo evidence for removal
    },
    approvalStatus: {
        type: DataTypes.ENUM('PENDING', 'APPROVED', 'REJECTED'),
        defaultValue: 'APPROVED', // Auto-approved for admin, pending for manager
        allowNull: false,
    },
    approvedBy: {
        type: DataTypes.INTEGER,
        allowNull: true, // Admin who approved
    },
    approvedAt: {
        type: DataTypes.DATE,
        allowNull: true,
    },
    supplierId: {
        type: DataTypes.INTEGER,
        allowNull: true,
    }
}, {
    timestamps: true,
});

module.exports = StockLog;
