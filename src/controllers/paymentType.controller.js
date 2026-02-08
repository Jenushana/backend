const { PaymentType } = require("../models");

exports.save = async (req, res) => {
    try {
        const paymentType = await PaymentType.create(req.body);
        res.status(201).json(paymentType);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.update = async (req, res) => {
    try {
        await PaymentType.update(req.body, { where: { id: req.params.id } });
        res.json({ message: "Payment type updated" });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getAll = async (req, res) => {
    try {
        const types = await PaymentType.findAll({ where: { isActive: true } });
        res.json(types);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getById = async (req, res) => {
    try {
        const type = await PaymentType.findByPk(req.params.id);
        res.json(type);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.delete = async (req, res) => {
    try {
        await PaymentType.update({ isActive: false }, { where: { id: req.params.id } });
        res.json({ message: "Payment type deleted" });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
