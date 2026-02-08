const { Offer, OfferType, Product } = require("../models");

exports.save = async (req, res) => {
    try {
        const data = { ...req.body };
        if (req.file) {
            data.bannerImg = req.file.path;
        }
        const offer = await Offer.create(data);
        res.status(201).json(offer);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.update = async (req, res) => {
    try {
        const data = { ...req.body };
        if (req.file) {
            data.bannerImg = req.file.path;
        }
        await Offer.update(data, { where: { id: req.params.id } });
        res.json({ message: "Offer updated successfully" });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getAll = async (req, res) => {
    try {
        const offers = await Offer.findAll({
            include: [
                { model: OfferType },
                { model: Product },
                { model: Product, as: 'freeProduct' }
            ]
        });
        res.json(offers);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getById = async (req, res) => {
    try {
        const offer = await Offer.findByPk(req.params.id, {
            include: [
                { model: OfferType },
                { model: Product },
                { model: Product, as: 'freeProduct' }
            ]
        });
        if (!offer) return res.status(404).json({ message: "Offer not found" });
        res.json(offer);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.delete = async (req, res) => {
    try {
        await Offer.update({ isActive: false }, { where: { id: req.params.id } });
        res.json({ message: "Offer deleted (deactivated)" });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getByOfferTypeId = async (req, res) => {
    try {
        const offers = await Offer.findAll({
            where: { offerTypeId: req.params.typeId, isActive: true },
            include: [
                { model: OfferType },
                { model: Product },
                { model: Product, as: 'freeProduct' }
            ]
        });
        res.json(offers);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getByProductId = async (req, res) => {
    try {
        const offers = await Offer.findAll({
            where: { productId: req.params.productId, isActive: true },
            include: [
                { model: OfferType },
                { model: Product },
                { model: Product, as: 'freeProduct' }
            ]
        });
        res.json(offers);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
