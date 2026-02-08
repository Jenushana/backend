const { StockBatch, Product, StockLog, Supplier, Notification } = require("../models");


exports.addBatch = async (req, res) => {
    try {
        console.log('Add Batch Body:', req.body);
        const { productId, batchNumber, quantity, purchasePrice, sellingPrice, expiryDate, manufactureDate, supplierId } = req.body;

        const product = await Product.findByPk(productId);
        if (!product) {
            return res.status(404).json({ message: "Product not found" });
        }

        const batch = await StockBatch.create({
            productId,
            batchNumber,
            quantity,
            initialQuantity: quantity,
            purchasePrice,
            sellingPrice,
            expiryDate,
            manufactureDate,
            supplierId
        });

        // Update product total quantity
        await Product.increment('quantity', { by: quantity, where: { id: productId } });

        // Update product price to the latest batch selling price
        if (sellingPrice) {
            await Product.update({ price: sellingPrice }, { where: { id: productId } });
        }

        // Create Stock Log
        await StockLog.create({
            productId,
            stockBatchId: batch.id,
            type: 'ADD',
            quantity,
            previousQuantity: product.quantity - quantity, // Product was already incremented
            newQuantity: product.quantity,
            reason: `Direct Batch Addition: ${batchNumber}`,
            userId: req.userId,
            supplierId: supplierId
        });

        res.status(201).json(batch);

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getAll = async (req, res) => {
    try {
        const batches = await StockBatch.findAll({
            include: [{ model: Product }, { model: Supplier, as: 'supplier' }],
            order: [['createdAt', 'DESC']]
        });

        // Create notifications for expired batches that still have quantity
        try {
            const now = new Date();
            for (const batch of batches) {
                if (!batch.expiryDate || !batch.quantity || batch.quantity <= 0) continue;

                const expiry = new Date(batch.expiryDate);
                if (expiry > now) continue;

                const existing = await Notification.findOne({
                    where: {
                        type: "BATCH_EXPIRED",
                        entityType: "STOCK_BATCH",
                        entityId: batch.id,
                        isActive: true,
                        isRead: false,
                    }
                });

                if (!existing) {
                    await Notification.create({
                        userId: null,
                        targetRole: "MANAGER",
                        title: `Expired batch: ${batch.batchNumber}`,
                        message: `Batch ${batch.batchNumber} for product ${batch.Product?.productName || batch.productId} has expired with ${batch.quantity} units remaining.`,
                        type: "BATCH_EXPIRED",
                        entityType: "STOCK_BATCH",
                        entityId: batch.id,
                    });
                }
            }
        } catch (notifError) {
            console.error("Failed to generate batch expiry notifications:", notifError);
        }

        res.json(batches);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getByProductId = async (req, res) => {
    try {
        const batches = await StockBatch.findAll({
            where: { productId: req.params.productId },
            order: [['createdAt', 'DESC']]
        });
        res.json(batches);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.update = async (req, res) => {
    try {
        const { id } = req.params;
        const { quantity, sellingPrice } = req.body;

        const oldBatch = await StockBatch.findByPk(id, { include: [Product] });

        if (!oldBatch) {
            return res.status(404).json({ message: "Batch not found" });
        }

        const quantityDiff = quantity - oldBatch.quantity;

        await StockBatch.update(req.body, { where: { id } });

        // Update product total quantity if batch quantity changed
        if (quantityDiff !== 0) {
            if (quantityDiff > 0) {
                await Product.increment('quantity', { by: quantityDiff, where: { id: oldBatch.productId } });
            } else {
                await Product.decrement('quantity', { by: Math.abs(quantityDiff), where: { id: oldBatch.productId } });
            }

            // Create Stock Log for adjustment
            await StockLog.create({
                productId: oldBatch.productId,
                stockBatchId: id,
                type: quantityDiff > 0 ? 'ADD' : 'REMOVE',
                quantity: Math.abs(quantityDiff),
                previousQuantity: oldBatch.product?.quantity || 0, // Fallback if not loaded
                newQuantity: (oldBatch.product?.quantity || 0) + quantityDiff,
                reason: `Manual Batch Quantity Update: ${oldBatch.batchNumber}`,
                userId: req.userId
            });
        }


        // Update product price if latest batch price changed
        if (sellingPrice) {
            await Product.update({ price: sellingPrice }, { where: { id: oldBatch.productId } });
        }

        res.json({ message: "Batch updated" });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.delete = async (req, res) => {
    try {
        const { id } = req.params;
        const batch = await StockBatch.findByPk(id, { include: [Product] });

        if (!batch) {
            return res.status(404).json({ message: "Batch not found" });
        }

        // Deduct quantity from product before deleting batch (or marking inactive)
        await Product.decrement('quantity', { by: batch.quantity, where: { id: batch.productId } });

        await StockBatch.update({ isActive: false, quantity: 0 }, { where: { id } });

        // Create Stock Log for deletion/removal
        await StockLog.create({
            productId: batch.productId,
            stockBatchId: id,
            type: 'REMOVE',
            quantity: batch.quantity,
            previousQuantity: batch.product?.quantity || 0,
            newQuantity: (batch.product?.quantity || 0) - batch.quantity,
            reason: `Batch Deletion/Deactivation: ${batch.batchNumber}`,
            userId: req.userId
        });

        res.json({ message: "Batch deleted and stock adjusted" });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
