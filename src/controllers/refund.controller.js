const { Refund, RefundTracking, Order, OrderDetails, Product, User, StoreSetting, OrderTracking, PaymentType, UserPoints, ProductImage, Notification } = require("../models");
const { Op } = require("sequelize");

exports.requestRefund = async (req, res) => {
    try {
        const { orderId, productId, quantity, reason, refundMethod } = req.body;
        const userId = req.userId;

        // 1. Fetch Order and Verify Ownership
        const order = await Order.findOne({
            where: { id: orderId, userId: userId },
            include: [{ model: PaymentType, as: "paymentType" }]
        });

        if (!order) return res.status(404).json({ message: "Order not found" });

        // Check refund method based on payment type
        if (order.paymentType.type === 'Cash on Delivery' && refundMethod !== 'POINTS') {
            return res.status(400).json({ message: "Refund for Cash on Delivery orders can only be provided in user points" });
        }
        if (!['BANK', 'POINTS'].includes(refundMethod)) {
            return res.status(400).json({ message: "Invalid refund method. Choose BANK or POINTS" });
        }

        // 2. Fetch Order Detail for specific product
        const detail = await OrderDetails.findOne({
            where: { orderId, productId }
        });

        if (!detail) return res.status(404).json({ message: "Product not found in this order" });
        if (quantity > detail.quantity) return res.status(400).json({ message: "Invalid quantity for refund" });

        // 3. Check if already refunded
        const existingRefund = await Refund.findOne({
            where: { orderId, productId, status: { [Op.ne]: 'REJECTED' } }
        });
        if (existingRefund) return res.status(400).json({ message: "Refund already requested or processed for this item" });

        // 4. Verification logic: Must be within Refund Period from Delivery Date
        const setting = await StoreSetting.findOne({ where: { configKey: 'REFUND_DAYS' } });
        const refundDays = parseInt(setting ? setting.configValue : '3');

        // Look for the 'DELIVERED' status in tracking
        const deliveryTrack = await OrderTracking.findOne({
            where: { orderId, orderStatus: 'DELIVERED' },
            order: [['createdAt', 'DESC']]
        });

        if (!deliveryTrack) {
            return res.status(400).json({ message: "Can only refund items that have been DELIVERED" });
        }

        const now = new Date();
        const deliveryDate = new Date(deliveryTrack.createdAt);
        const diffInDays = Math.ceil((now - deliveryDate) / (1000 * 60 * 60 * 24));

        if (diffInDays > refundDays) {
            return res.status(400).json({ message: `Refund period of ${refundDays} days has expired` });
        }

        // 5. Calculate Fair Refund Amount
        // Refund = (Effective Price * quantity)
        // Effective Price = (PricePerUnit) - (DiscountAmount / OverallQuantity)
        const pricePerUnit = parseFloat(detail.pricePerUnit);
        const totalDiscountOnItem = parseFloat(detail.discountAmount);
        const effectiveDiscountPerUnit = totalDiscountOnItem / detail.quantity;
        const refundAmount = (pricePerUnit - effectiveDiscountPerUnit) * quantity;

        // 6. Create Refund Request
        const refund = await Refund.create({
            orderId,
            productId,
            userId,
            quantity,
            refundAmount,
            reason,
            refundMethod,
            status: 'PENDING'
        });

        // Create initial tracking log for refund request
        await RefundTracking.create({
            refundId: refund.id,
            status: 'PENDING',
            note: 'Refund requested'
        });

        // Notify managers/admins about new refund request
        try {
            await Notification.create({
                userId: null,
                targetRole: "MANAGER",
                title: `Refund requested for Order #${orderId}`,
                message: `User requested refund for product ${productId} (qty: ${quantity}).`,
                type: "REFUND_REQUESTED",
            });
        } catch (notifError) {
            console.error("Failed to create refund request notification:", notifError);
        }

        res.status(201).json({
            message: "Refund request submitted successfully",
            refund
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.updateStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status, adminComment } = req.body;

        const refund = await Refund.findByPk(id);
        if (!refund) return res.status(404).json({ message: "Refund request not found" });

        // VALID TRANSITIONS:
        // PENDING -> APPROVED (Request approved)
        // APPROVED -> COLLECTED (Item picked up/at shop)
        // COLLECTED -> COMPLETED (Refund issued)
        // ANY -> REJECTED

        if (status === 'COMPLETED' && refund.status !== 'COMPLETED') {
            if (refund.status !== 'COLLECTED') {
                return res.status(400).json({ message: "Refund can only be completed after item is COLLECTED" });
            }

            // 1. Update Product Stock
            const product = await Product.findByPk(refund.productId);
            if (product) {
                await product.update({ quantity: product.quantity + refund.quantity });
            }

            // 2. Issue Refund in Points if applicable
            if (refund.refundMethod === 'POINTS') {
                const pointsRecord = await UserPoints.findOne({ where: { userId: refund.userId } });
                const pointsToAdd = Math.round(refund.refundAmount); // Assuming 1 point = 1 currency unit

                if (pointsRecord) {
                    await pointsRecord.update({ totalPoints: pointsRecord.totalPoints + pointsToAdd });
                } else {
                    await UserPoints.create({ userId: refund.userId, totalPoints: pointsToAdd });
                }
            }

            refund.processedDate = new Date();
        }

        if (status === 'COLLECTED' && refund.status !== 'APPROVED') {
            return res.status(400).json({ message: "Item can only be marked as collected after request is APPROVED" });
        }

        await refund.update({ status, adminComment });

        // Append tracking log for every status change
        await RefundTracking.create({
            refundId: refund.id,
            status,
            note: adminComment || null
        });

        // Notify customer about refund status change
        try {
            await Notification.create({
                userId: refund.userId,
                targetRole: null,
                title: `Your refund #${refund.id} status: ${status}`,
                message: adminComment || `Refund status updated to ${status}.`,
                type: "REFUND_STATUS",
            });
        } catch (notifError) {
            console.error("Failed to create refund status notification:", notifError);
        }

        res.json({ message: `Refund status updated to ${status}`, refund });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getAll = async (req, res) => {
    try {
        const refunds = await Refund.findAll({
            include: [
                { model: Order, as: 'order' },
                {
                    model: Product,
                    as: 'product',
                    include: [{ model: ProductImage, as: 'images' }]
                },
                { model: User, as: 'user' }
            ]
        });
        res.json(refunds);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getById = async (req, res) => {
    try {
        const refund = await Refund.findByPk(req.params.id, {
            include: [
                { model: Order, as: 'order' },
                {
                    model: Product,
                    as: 'product',
                    include: [{ model: ProductImage, as: 'images' }]
                },
                { model: User, as: 'user' }
            ]
        });
        res.json(refund);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getByUser = async (req, res) => {
    try {
        const refunds = await Refund.findAll({
            where: { userId: req.userId },
            include: [{ model: Product }]
        });
        res.json(refunds);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Manager: Update refund days
exports.updateSettings = async (req, res) => {
    try {
        const { refundDays } = req.body;
        await StoreSetting.update(
            { configValue: refundDays.toString() },
            { where: { configKey: 'REFUND_DAYS' } }
        );
        res.json({ message: "Refund window updated successfully" });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
