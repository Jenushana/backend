const StoreSetting = require("../models/StoreSetting");

const seedStoreSettings = async () => {
    const settings = [
        {
            configKey: "REFUND_DAYS",
            configValue: "3",
            description: "Number of days allowed for refund after delivery"
        },
        {
            configKey: "LOW_STOCK_THRESHOLD",
            configValue: "10",
            description: "Quantity at or below which a product is considered low stock"
        }
    ];

    for (const s of settings) {
        await StoreSetting.findOrCreate({
            where: { configKey: s.configKey },
            defaults: s
        });
    }
    console.log("Store settings seeded");
};

module.exports = seedStoreSettings;
