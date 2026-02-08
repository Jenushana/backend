const { Supplier } = require("../models");
const { Op } = require("sequelize");

exports.save = async (req, res) => {
    try {
        const supplier = await Supplier.create(req.body);
        res.status(201).json(supplier);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.update = async (req, res) => {
    try {
        await Supplier.update(req.body, { where: { id: req.params.id } });
        res.json({ message: "Supplier updated" });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getAll = async (req, res) => {
    try {
        const suppliers = await Supplier.findAll({ where: { isActive: true } });
        res.json(suppliers);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getById = async (req, res) => {
    try {
        const supplier = await Supplier.findByPk(req.params.id);
        if (!supplier) return res.status(404).json({ message: "Supplier not found" });
        res.json(supplier);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.search = async (req, res) => {
    try {
        const { query } = req.query;
        const suppliers = await Supplier.findAll({
            where: {
                name: { [Op.like]: `%${query}%` },
                isActive: true
            }
        });
        res.json(suppliers);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.delete = async (req, res) => {
    try {
        await Supplier.update({ isActive: false }, { where: { id: req.params.id } });
        res.json({ message: "Supplier deleted" });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
