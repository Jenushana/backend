const { OrderTracking, Order, UserPoints, PaymentType } = require("../models");
const { Op } = require("sequelize");

exports.save = async (req, res) => {
    try {
        const tracking = await OrderTracking.create(req.body);

        // Fetch order with payment type to check if COD
        const order = await Order.findByPk(req.body.orderId, {
            include: [{ model: PaymentType, as: "paymentType" }]
        });

        // Update Order status
        const updateData = { status: req.body.orderStatus };

        // If status is DELIVERED and payment is Cash on Delivery, mark as paid
        if (req.body.orderStatus === "DELIVERED" && order && order.paymentType) {
            const paymentTypeName = order.paymentType.type || "";
            if (paymentTypeName.toLowerCase().includes("cash on delivery") || 
                paymentTypeName.toLowerCase().includes("cod")) {
                updateData.isPaid = true;
            }
        }

        await Order.update(updateData, { where: { id: req.body.orderId } });

        // Add points if completed
        if (req.body.orderStatus === "COMPLETED" && order) {
            const pointsToAdd = Math.floor(order.totalAmount / 100);
            const [pointsRecord] = await UserPoints.findOrCreate({
                where: { userId: order.userId },
                defaults: { totalPoints: 0 }
            });
            await pointsRecord.increment('totalPoints', { by: pointsToAdd });
        }

        res.status(201).json(tracking);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.update = async (req, res) => {
    try {
        await OrderTracking.update(req.body, { where: { id: req.params.id } });

        if (req.body.orderStatus && req.body.orderId) {
            // Fetch order with payment type to check if COD
            const order = await Order.findByPk(req.body.orderId, {
                include: [{ model: PaymentType, as: "paymentType" }]
            });

            const updateData = { status: req.body.orderStatus };

            // If status is DELIVERED and payment is Cash on Delivery, mark as paid
            if (req.body.orderStatus === "DELIVERED" && order && order.paymentType) {
                const paymentTypeName = order.paymentType.type || "";
                if (paymentTypeName.toLowerCase().includes("cash on delivery") || 
                    paymentTypeName.toLowerCase().includes("cod")) {
                    updateData.isPaid = true;
                }
            }

            await Order.update(updateData, { where: { id: req.body.orderId } });
        }

        res.json({ message: "Order tracking updated" });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getAll = async (req, res) => {
    try {
        const trackings = await OrderTracking.findAll({ where: { isActive: true } });
        res.json(trackings);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getById = async (req, res) => {
    try {
        const tracking = await OrderTracking.findByPk(req.params.id);
        res.json(tracking);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getByOrderId = async (req, res) => {
    try {
        const trackings = await OrderTracking.findAll({
            where: { orderId: req.params.orderId, isActive: true },
            order: [['dateTime', 'DESC']]
        });
        res.json(trackings);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getByDateRange = async (req, res) => {
    try {
        const { start, end } = req.query;
        const trackings = await OrderTracking.findAll({
            where: {
                dateTime: {
                    [Op.between]: [new Date(start), new Date(end)]
                },
                isActive: true
            }
        });
        res.json(trackings);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getByOrderStatus = async (req, res) => {
    try {
        const trackings = await OrderTracking.findAll({
            where: { orderStatus: req.params.status, isActive: true }
        });
        res.json(trackings);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.delete = async (req, res) => {
    try {
        await OrderTracking.update({ isActive: false }, { where: { id: req.params.id } });
        res.json({ message: "Order tracking deleted" });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
