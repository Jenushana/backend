const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const OrderDiscountLog = sequelize.define("order_discount_logs", {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    orderId: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    userId: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    type: {
        type: DataTypes.ENUM('OFFER', 'POINTS_REDEMPTION'),
        allowNull: false
    },
    offerId: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    amount: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false
    },
    description: {
        type: DataTypes.STRING
    }
});

module.exports = OrderDiscountLog;
