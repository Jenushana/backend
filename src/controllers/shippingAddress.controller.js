const { ShippingAddress } = require("../models");

exports.save = async (req, res) => {
    try {
        const userId = req.userId;
        const { isPrimary, ...addressData } = req.body;

        // If this is set as primary, unset other primary addresses for this user
        if (isPrimary === 'true' || isPrimary === true) {
            await ShippingAddress.update({ isPrimary: false }, { where: { userId } });
        }

        const address = await ShippingAddress.create({
            ...addressData,
            userId,
            isPrimary: isPrimary === 'true' || isPrimary === true
        });

        res.status(201).json(address);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.update = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.userId;
        const { isPrimary, ...addressData } = req.body;

        const address = await ShippingAddress.findOne({ where: { id, userId } });
        if (!address) return res.status(404).json({ message: "Address not found" });

        if (isPrimary === 'true' || isPrimary === true) {
            await ShippingAddress.update({ isPrimary: false }, { where: { userId } });
        }

        await address.update({
            ...addressData,
            isPrimary: isPrimary === 'true' || isPrimary === true
        });

        res.json({ message: "Address updated", address });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getByUser = async (req, res) => {
    try {
        const addresses = await ShippingAddress.findAll({
            where: { userId: req.userId, isActive: true },
            order: [['isPrimary', 'DESC'], ['createdAt', 'DESC']]
        });
        res.json(addresses);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getById = async (req, res) => {
    try {
        const address = await ShippingAddress.findOne({
            where: { id: req.params.id, userId: req.userId }
        });
        if (!address) return res.status(404).json({ message: "Address not found" });
        res.json(address);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.delete = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.userId;

        const address = await ShippingAddress.findOne({ where: { id, userId } });
        if (!address) return res.status(404).json({ message: "Address not found" });

        await address.update({ isActive: false });
        res.json({ message: "Address deleted" });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
