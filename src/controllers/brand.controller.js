const { Brand } = require("../models");
const { Op } = require("sequelize");

exports.save = async (req, res) => {
    try {
        const data = { ...req.body };
        if (req.file) {
            data.brandImg = req.file.path;
        }
        const brand = await Brand.create(data);
        res.status(201).json(brand);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.update = async (req, res) => {
    try {
        const data = { ...req.body };
        if (req.file) {
            data.brandImg = req.file.path;
        }
        await Brand.update(data, { where: { id: req.params.id } });
        res.json({ message: "Brand updated" });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getAll = async (req, res) => {
    try {
        const brands = await Brand.findAll({ where: { isActive: true } });
        res.json(brands);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getById = async (req, res) => {
    try {
        const brand = await Brand.findByPk(req.params.id);
        if (!brand) return res.status(404).json({ message: "Brand not found" });
        res.json(brand);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.search = async (req, res) => {
    try {
        const { query } = req.query;
        const brands = await Brand.findAll({
            where: {
                brand: { [Op.like]: `%${query}%` },
                isActive: true
            }
        });
        res.json(brands);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.delete = async (req, res) => {
    try {
        await Brand.update({ isActive: false }, { where: { id: req.params.id } });
        res.json({ message: "Brand deleted" });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
