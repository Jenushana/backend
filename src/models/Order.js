const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const Order = sequelize.define("orders", {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    dateTime: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW
    },
    userId: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    subtotal: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false
    },
    discount: {
        type: DataTypes.DECIMAL(10, 2),
        defaultValue: 0.00
    },
    tax: {
        type: DataTypes.DECIMAL(10, 2),
        defaultValue: 0.00
    },
    totalAmount: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false
    },
    paymentTypeId: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    isPaid: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    shippingAddressId: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    status: {
        type: DataTypes.STRING,
        defaultValue: "PENDING" // PENDING, PROCESSING, SHIPPED, DELIVERED, CANCELLED, COMPLETED
    },
    isPointsRedeemed: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    couponId: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    couponDiscount: {
        type: DataTypes.DECIMAL(10, 2),
        defaultValue: 0.00
    },
    isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true
    }
});

module.exports = Order;
