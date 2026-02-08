const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const OrderTracking = sequelize.define("order_trackings", {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    orderId: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    dateTime: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW
    },
    orderStatus: {
        type: DataTypes.STRING,
        allowNull: false
    },
    isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true
    }
});

module.exports = OrderTracking;
