const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const StockBatch = sequelize.define("stock_batches", {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    productId: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    batchNumber: {
        type: DataTypes.STRING,
        allowNull: false
    },
    quantity: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0
    },
    initialQuantity: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    purchasePrice: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false
    },
    sellingPrice: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false
    },
    expiryDate: {
        type: DataTypes.DATEONLY,
        allowNull: true
    },
    manufactureDate: {
        type: DataTypes.DATEONLY,
        allowNull: true
    },
    supplierId: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true
    }
});

module.exports = StockBatch;
