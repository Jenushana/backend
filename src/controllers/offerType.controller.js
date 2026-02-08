const { OfferType } = require("../models");

exports.getAll = async (req, res) => {
    try {
        const offerTypes = await OfferType.findAll({ where: { isActive: true } });
        res.json(offerTypes);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getById = async (req, res) => {
    try {
        const offerType = await OfferType.findByPk(req.params.id);
        if (!offerType) return res.status(404).json({ message: "Offer type not found" });
        res.json(offerType);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
