const { ShopDetails, StoreSetting } = require("../models");

exports.getSettings = async (req, res) => {
    try {
        const shop = await ShopDetails.findOne({ where: { isActive: true }, order: [["id", "ASC"]] });
        const settings = await StoreSetting.findAll();
        res.json({
            shopDetails: shop,
            storeSettings: settings
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.updateShopDetails = async (req, res) => {
    try {
        const payload = req.body;
        let shop = await ShopDetails.findOne({ where: { isActive: true }, order: [["id", "ASC"]] });
        if (!shop) {
            shop = await ShopDetails.create(payload);
        } else {
            await shop.update(payload);
        }
        res.json(shop);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.updateStoreSettings = async (req, res) => {
    try {
        const updates = req.body || [];
        if (!Array.isArray(updates)) {
            return res.status(400).json({ message: "Payload must be an array of settings" });
        }

        for (const s of updates) {
            if (!s.configKey) continue;
            await StoreSetting.upsert({
                configKey: s.configKey,
                configValue: String(s.configValue ?? ""),
                description: s.description || null
            });
        }

        const settings = await StoreSetting.findAll();
        res.json(settings);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.uploadLogo = async (req, res) => {
    try {
        if (!req.file || !req.file.path) {
            return res.status(400).json({ message: "Logo file is required" });
        }

        const logoUrl = req.file.path;

        let shop = await ShopDetails.findOne({
            where: { isActive: true },
            order: [["id", "ASC"]],
        });

        if (!shop) {
            // Create minimal shop record if none exists yet
            shop = await ShopDetails.create({
                name: "JS Mart",
                email: "no-reply@jsmart.local",
                phone: "0000000000",
                logoUrl,
                isActive: true,
            });
        } else {
            await shop.update({ logoUrl });
        }

        res.json(shop);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

