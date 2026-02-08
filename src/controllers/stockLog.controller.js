const { StockLog, Product, StockBatch, User, Supplier, ProductImage, Brand, Notification } = require("../models");

exports.getAll = async (req, res) => {
    try {
        const logs = await StockLog.findAll({
            include: [
                {
                    model: Product,
                    as: 'product',
                    attributes: ['productName'],
                    include: [
                        { model: ProductImage, as: 'images', attributes: ['productImg'] },
                        { model: Brand, as: 'brand', attributes: ['brand'] }
                    ]
                },
                { model: StockBatch, as: 'stockBatch', attributes: ['batchNumber'] },
                { model: User, as: 'performer', attributes: ['emailAddress'] },
                { model: Supplier, as: 'supplier', attributes: ['name'] }
            ],
            order: [['createdAt', 'DESC']]
        });
        res.json(logs);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getPaginated = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const offset = (page - 1) * limit;

        const { count, rows } = await StockLog.findAndCountAll({
            distinct: true,
            include: [
                {
                    model: Product,
                    as: 'product',
                    attributes: ['productName'],
                    include: [
                        { model: ProductImage, as: 'images', attributes: ['productImg'] },
                        { model: Brand, as: 'brand', attributes: ['brand'] }
                    ]
                },
                { model: StockBatch, as: 'stockBatch', attributes: ['batchNumber'] },
                { model: User, as: 'performer', attributes: ['emailAddress'] },
                { model: Supplier, as: 'supplier', attributes: ['name'] }
            ],
            order: [['createdAt', 'DESC']],
            limit,
            offset
        });

        res.json({
            logs: rows,
            currentPage: page,
            totalPages: Math.ceil(count / limit),
            totalItems: count,
            itemsPerPage: limit
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.adjustStock = async (req, res) => {
    try {
        const { productId, stockBatchId, type, quantity, reason, supplierId } = req.body;
        const userId = req.userId; // from verifyToken
        const evidencePhoto = req.file ? req.file.path : null;

        // Get user role
        const user = await User.findByPk(userId);
        if (!user) return res.status(404).json({ message: "User not found" });

        const product = await Product.findByPk(productId);
        if (!product) return res.status(404).json({ message: "Product not found" });

        const batch = stockBatchId ? await StockBatch.findByPk(stockBatchId) : null;
        if (stockBatchId && !batch) return res.status(404).json({ message: "Batch not found" });

        const previousQuantity = batch ? batch.quantity : product.quantity;
        let newQuantity;
        let approvalStatus = 'APPROVED'; // Default for admin
        let shouldUpdateStock = true;

        // Check if user is manager - requires approval for removals
        if (user.userRoleId === 2 && ['REMOVE', 'EXPIRED', 'DAMAGED', 'ADJUSTMENT'].includes(type)) {
            approvalStatus = 'PENDING';
            shouldUpdateStock = false; // Don't update stock until approved
        }

        // Calculate new quantity
        if (type === 'ADD') {
            newQuantity = previousQuantity + parseInt(quantity);
        } else if (['REMOVE', 'EXPIRED', 'DAMAGED', 'ADJUSTMENT'].includes(type)) {
            newQuantity = previousQuantity - parseInt(quantity);
            if (newQuantity < 0) return res.status(400).json({ message: "Insufficient stock" });
        }

        // Only update stock if approved (admin) or if it's an ADD operation
        if (shouldUpdateStock) {
            if (type === 'ADD') {
                await Product.increment('quantity', { by: parseInt(quantity), where: { id: productId } });
                if (batch) await StockBatch.increment('quantity', { by: parseInt(quantity), where: { id: stockBatchId } });
            } else if (['REMOVE', 'EXPIRED', 'DAMAGED', 'ADJUSTMENT'].includes(type)) {
                await Product.decrement('quantity', { by: parseInt(quantity), where: { id: productId } });
                if (batch) {
                    if (batch.quantity < parseInt(quantity)) {
                        return res.status(400).json({ message: "Insufficient stock in this batch" });
                    }
                    await StockBatch.decrement('quantity', { by: parseInt(quantity), where: { id: stockBatchId } });
                }
            }
        }

        const log = await StockLog.create({
            productId,
            stockBatchId,
            type,
            quantity: parseInt(quantity),
            previousQuantity,
            newQuantity,
            reason,
            userId,
            evidencePhoto,
            approvalStatus,
            approvedBy: approvalStatus === 'APPROVED' ? userId : null,
            approvedAt: approvalStatus === 'APPROVED' ? new Date() : null,
            supplierId: type === 'ADD' ? supplierId : null
        });

        // If a manager creates a removal-type log that requires approval, notify admins
        try {
            if (approvalStatus === 'PENDING') {
                const existing = await Notification.findOne({
                    where: {
                        type: "STOCK_PENDING_APPROVAL",
                        entityType: "STOCK_LOG",
                        entityId: log.id,
                        isActive: true,
                    }
                });

                if (!existing) {
                    await Notification.create({
                        userId: null,
                        targetRole: "ADMIN",
                        title: `Stock removal pending approval`,
                        message: `Request #${log.id} for product ${product.productName} (${type}, qty: ${quantity}).`,
                        type: "STOCK_PENDING_APPROVAL",
                        entityType: "STOCK_LOG",
                        entityId: log.id,
                    });
                }
            }
        } catch (notifError) {
            console.error("Failed to create stock approval notification:", notifError);
        }

        res.status(201).json(log);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getPendingApprovals = async (req, res) => {
    try {
        const logs = await StockLog.findAll({
            where: { approvalStatus: 'PENDING' },
            include: [
                {
                    model: Product,
                    as: 'product',
                    attributes: ['productName'],
                    include: [
                        { model: ProductImage, as: 'images', attributes: ['productImg'] },
                        { model: Brand, as: 'brand', attributes: ['brand'] }
                    ]
                },
                { model: StockBatch, as: 'stockBatch', attributes: ['batchNumber'] },
                { model: User, as: 'performer', attributes: ['emailAddress'] },
                { model: Supplier, as: 'supplier', attributes: ['name'] }
            ],
            order: [['createdAt', 'DESC']]
        });
        res.json(logs);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.approveRemoval = async (req, res) => {
    try {
        const { id } = req.params;
        const { approved } = req.body; // true or false
        const adminId = req.userId;

        const log = await StockLog.findByPk(id, {
            include: [{ model: Product }, { model: StockBatch }]
        });

        if (!log) return res.status(404).json({ message: "Log not found" });
        if (log.approvalStatus !== 'PENDING') {
            return res.status(400).json({ message: "This request has already been processed" });
        }

        if (approved) {
            // Approve and update stock
            const product = log.Product;
            const batch = log.StockBatch;

            await Product.decrement('quantity', { by: log.quantity, where: { id: log.productId } });
            if (batch) {
                await StockBatch.decrement('quantity', { by: log.quantity, where: { id: log.stockBatchId } });
            }

            await log.update({
                approvalStatus: 'APPROVED',
                approvedBy: adminId,
                approvedAt: new Date()
            });

            res.json({ message: "Removal approved and stock updated", log });
        } else {
            // Reject
            await log.update({
                approvalStatus: 'REJECTED',
                approvedBy: adminId,
                approvedAt: new Date()
            });

            res.json({ message: "Removal rejected", log });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
