const { Product, ProductImage, ProductCategory, Brand, Notification, StoreSetting } = require("../models");
const { Op } = require("sequelize");
const { cloudinary } = require("../config/cloudinary");

// Create Product (without images)
exports.save = async (req, res) => {
    try {
        const { productName, productCategoryId, brandId, description, weight, price, isFeatured } = req.body;

        console.log("Saving product with categoryId:", productCategoryId);

        const category = await ProductCategory.findByPk(productCategoryId);
        if (!category) {
            return res.status(404).json({ message: "Category not found" });
        }

        if (category.isWeightBased && !weight) {
            return res.status(400).json({ message: "Weight is required for this category" });
        }

        const product = await Product.create({
            productName,
            productCategoryId,
            brandId,
            description,
            quantity: 0, // Enforce 0 initial stock, managed via batches
            weight: category.isWeightBased ? weight : null,
            price,
            isFeatured: isFeatured === 'true' || isFeatured === true || isFeatured === 1 || isFeatured === '1'
        });


        res.status(201).json(product);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.update = async (req, res) => {
    try {
        const { quantity, ...updateData } = req.body; // Remove quantity from update payload
        await Product.update(updateData, { where: { id: req.params.id } });
        res.json({ message: "Product updated" });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getAll = async (req, res) => {
    try {
        const products = await Product.findAll({
            where: { isActive: true },
            include: [
                { model: ProductImage, as: "images", where: { isActive: true }, required: false },
                { model: ProductCategory },
                { model: Brand, as: "brand" }
            ]
        });

        // Low stock auto-notifications for managers
        try {
            // Load low stock threshold (default 10)
            let threshold = 10;
            const setting = await StoreSetting.findOne({ where: { configKey: "LOW_STOCK_THRESHOLD" } });
            if (setting && setting.configValue) {
                const parsed = parseInt(setting.configValue, 10);
                if (!Number.isNaN(parsed)) threshold = parsed;
            }

            const lowStockProducts = products.filter(p => (p.quantity || 0) <= threshold);

            for (const p of lowStockProducts) {
                const productId = p.id;
                if (!productId) continue;

                const existing = await Notification.findOne({
                    where: {
                        type: "LOW_STOCK",
                        entityType: "PRODUCT",
                        entityId: productId,
                        isActive: true,
                        isRead: false,
                    }
                });

                if (!existing) {
                    await Notification.create({
                        userId: null,
                        targetRole: "MANAGER",
                        title: `Low stock: ${p.productName}`,
                        message: `Product #${productId} has only ${p.quantity} units left.`,
                        type: "LOW_STOCK",
                        entityType: "PRODUCT",
                        entityId: productId,
                    });
                }
            }
        } catch (notifError) {
            console.error("Failed to generate low stock notifications:", notifError);
        }

        res.json(products);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getAllPaginated = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const offset = (page - 1) * limit;

        const { count, rows } = await Product.findAndCountAll({
            where: { isActive: true },
            include: [
                { model: ProductImage, as: "images", where: { isActive: true }, required: false },
                { model: ProductCategory },
                { model: Brand, as: "brand" }
            ],
            limit: limit,
            offset: offset,
            distinct: true,
            order: [['createdAt', 'DESC']]
        });

        res.json({
            totalItems: count,
            products: rows,
            totalPages: Math.ceil(count / limit),
            currentPage: page
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getById = async (req, res) => {
    try {
        const product = await Product.findByPk(req.params.id, {
            include: [
                { model: ProductImage, as: "images", where: { isActive: true }, required: false },
                { model: ProductCategory },
                { model: Brand, as: "brand" }
            ]
        });
        res.json(product);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.search = async (req, res) => {
    const { query } = req.query;
    const products = await Product.findAll({
        where: {
            productName: { [Op.like]: `%${query}%` },
            isActive: true
        },
        include: [{ model: ProductImage, as: "images", required: false }]
    });
    res.json(products);
};

exports.getByBrand = async (req, res) => {
    const products = await Product.findAll({
        where: { brandId: req.params.brandId, isActive: true },
        include: [{ model: ProductImage, as: "images", required: false }]
    });
    res.json(products);
};

exports.getByCategory = async (req, res) => {
    const products = await Product.findAll({
        where: { productCategoryId: req.params.categoryId, isActive: true },
        include: [{ model: ProductImage, as: "images", required: false }]
    });
    res.json(products);
};

exports.getByPriceRange = async (req, res) => {
    const { min, max } = req.query;
    const products = await Product.findAll({
        where: {
            price: { [Op.between]: [min, max] },
            isActive: true
        },
        include: [{ model: ProductImage, as: "images", required: false }]
    });
    res.json(products);
};

exports.delete = async (req, res) => {
    await Product.update({ isActive: false }, { where: { id: req.params.id } });
    res.json({ message: "Product deleted" });
};

// Image Management
exports.saveImage = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: "No image file provided" });
        }
        const { productId } = req.params;
        const { isPrimary } = req.body;

        const image = await ProductImage.create({
            productId,
            productImg: req.file.path,
            isPrimary: isPrimary === 'true' || isPrimary === true
        });

        res.status(201).json(image);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
}

exports.updateImage = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: "No image file provided" });
        }
        await ProductImage.update({ productImg: req.file.path }, { where: { id: req.params.imageId } });
        res.json({ message: "Image updated" });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
}

exports.deleteImage = async (req, res) => {
    await ProductImage.update({ isActive: false }, { where: { id: req.params.imageId } });
    res.json({ message: "Image deleted" });
}
