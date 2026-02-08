const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const Offer = sequelize.define("offers", {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    offerTypeId: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    name: {
        type: DataTypes.STRING,
        allowNull: false
    },
    description: {
        type: DataTypes.TEXT
    },
    productId: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    minOrderAmount: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: true
    },
    discountPercentage: {
        type: DataTypes.DECIMAL(5, 2),
        allowNull: true
    },
    discountAmount: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: true
    },
    buyQuantity: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    getQuantity: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    freeProductId: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    startDate: {
        type: DataTypes.DATE,
        allowNull: false
    },
    endDate: {
        type: DataTypes.DATE,
        allowNull: false
    },
    isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true
    },
    bannerImg: {
        type: DataTypes.STRING,
        allowNull: true
    }
});

module.exports = Offer;
