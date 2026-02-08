const { OrderDiscountLog, Order, User, Offer } = require("../models");

exports.getAll = async (req, res) => {
    try {
        const logs = await OrderDiscountLog.findAll({
            include: [
                { model: Order },
                { model: User },
                { model: Offer }
            ]
        });
        res.json(logs);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getByOrderId = async (req, res) => {
    try {
        const logs = await OrderDiscountLog.findAll({
            where: { orderId: req.params.orderId },
            include: [{ model: Offer }]
        });
        res.json(logs);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getByUserId = async (req, res) => {
    try {
        const logs = await OrderDiscountLog.findAll({
            where: { userId: req.params.userId },
            include: [{ model: Order }, { model: Offer }]
        });
        res.json(logs);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
