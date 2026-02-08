const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const CouponUsage = sequelize.define("coupon_usages", {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    couponId: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    userId: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    orderId: {
        type: DataTypes.INTEGER,
        allowNull: false
    }
});

module.exports = CouponUsage;
