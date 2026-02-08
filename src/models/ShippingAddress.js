const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const ShippingAddress = sequelize.define("shipping_addresses", {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    userId: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    addressLine1: {
        type: DataTypes.STRING,
        allowNull: false
    },
    addressLine2: {
        type: DataTypes.STRING
    },
    city: {
        type: DataTypes.STRING,
        allowNull: false
    },
    state: {
        type: DataTypes.STRING
    },
    postalCode: {
        type: DataTypes.STRING
    },
    country: {
        type: DataTypes.STRING,
        defaultValue: "Sri Lanka"
    },
    isPrimary: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true
    }
});

module.exports = ShippingAddress;
