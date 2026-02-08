const { Promotion } = require("../models");

exports.save = async (req, res) => {
    try {
        const data = { ...req.body };
        if (req.file) {
            data.promotionImg = req.file.path;
        }
        const promotion = await Promotion.create(data);
        res.status(201).json(promotion);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.update = async (req, res) => {
    try {
        const data = { ...req.body };
        if (req.file) {
            data.promotionImg = req.file.path;
        }
        await Promotion.update(data, { where: { id: req.params.id } });
        res.json({ message: "Promotion updated" });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getAll = async (req, res) => {
    const promotions = await Promotion.findAll({ where: { isActive: true } });
    res.json(promotions);
};

exports.getById = async (req, res) => {
    const promotion = await Promotion.findByPk(req.params.id);
    res.json(promotion);
};

exports.getByLevel = async (req, res) => {
    const promotions = await Promotion.findAll({
        where: { level: req.params.level, isActive: true }
    });
    res.json(promotions);
};

exports.getByOrder = async (req, res) => {
    const promotions = await Promotion.findAll({
        where: { order: req.params.order, isActive: true }
    });
    res.json(promotions);
};

exports.delete = async (req, res) => {
    await Promotion.update({ isActive: false }, { where: { id: req.params.id } });
    res.json({ message: "Promotion deleted" });
};
