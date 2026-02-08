const { ProductCategory } = require("../models");
const { Op } = require("sequelize");

exports.save = async (req, res) => {
    try {
        const data = { ...req.body };
        if (req.file) {
            data.categoryImg = req.file.path;
        }
        const category = await ProductCategory.create(data);
        res.status(201).json(category);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.update = async (req, res) => {
    try {
        const data = { ...req.body };
        if (req.file) {
            data.categoryImg = req.file.path;
        }
        await ProductCategory.update(data, { where: { id: req.params.id } });
        res.json({ message: "Category updated" });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getAll = async (req, res) => {
    const categories = await ProductCategory.findAll({ where: { isActive: true } });
    res.json(categories);
};

exports.getById = async (req, res) => {
    const category = await ProductCategory.findByPk(req.params.id);
    res.json(category);
};

exports.search = async (req, res) => {
    const { query } = req.query;
    const categories = await ProductCategory.findAll({
        where: {
            category: { [Op.like]: `%${query}%` },
            isActive: true
        }
    });
    res.json(categories);
};

exports.delete = async (req, res) => {
    await ProductCategory.update({ isActive: false }, { where: { id: req.params.id } });
    res.json({ message: "Category deleted" });
};
