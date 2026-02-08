const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const StoreSetting = sequelize.define("store_settings", {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    configKey: {
        type: DataTypes.STRING,
        unique: true,
        allowNull: false
    },
    configValue: {
        type: DataTypes.STRING,
        allowNull: false
    },
    description: {
        type: DataTypes.STRING
    }
});

module.exports = StoreSetting;
