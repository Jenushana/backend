const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const PaymentType = sequelize.define("payment_types", {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    type: {
        type: DataTypes.STRING,
        allowNull: false
    },
    isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true
    }
});

module.exports = PaymentType;
