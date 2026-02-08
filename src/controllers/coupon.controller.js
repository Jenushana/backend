const { Coupon, CouponUsage } = require("../models");
const { Op } = require("sequelize");

exports.save = async (req, res) => {
    try {
        const coupon = await Coupon.create(req.body);
        res.status(201).json(coupon);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getAll = async (req, res) => {
    try {
        const coupons = await Coupon.findAll({ where: { isActive: true } });
        res.json(coupons);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getById = async (req, res) => {
    try {
        const coupon = await Coupon.findByPk(req.params.id);
        if (!coupon) return res.status(404).json({ message: "Coupon not found" });
        res.json(coupon);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.update = async (req, res) => {
    try {
        await Coupon.update(req.body, { where: { id: req.params.id } });
        res.json({ message: "Coupon updated" });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.delete = async (req, res) => {
    try {
        await Coupon.update({ isActive: false }, { where: { id: req.params.id } });
        res.json({ message: "Coupon deactivated" });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.validate = async (req, res) => {
    try {
        const { code, amount } = req.body;
        const userId = req.user.id;
        const now = new Date();

        const coupon = await Coupon.findOne({
            where: {
                code,
                isActive: true,
                startDate: { [Op.lte]: now },
                expiryDate: { [Op.gte]: now }
            }
        });

        if (!coupon) {
            return res.status(400).json({ valid: false, message: "Invalid or expired coupon code" });
        }

        if (coupon.usedCount >= coupon.usageLimit) {
            return res.status(400).json({ valid: false, message: "Coupon usage limit reached" });
        }

        const usage = await CouponUsage.findOne({
            where: { couponId: coupon.id, userId }
        });

        if (usage) {
            return res.status(400).json({ valid: false, message: "You have already used this coupon" });
        }

        if (parseFloat(amount) < parseFloat(coupon.minOrderAmount)) {
            return res.status(400).json({
                valid: false,
                message: `Minimum order amount for this coupon is $${coupon.minOrderAmount}`
            });
        }

        let discount = 0;
        if (coupon.discountType === "PERCENTAGE") {
            discount = (parseFloat(amount) * parseFloat(coupon.discountValue)) / 100;
            if (coupon.maxDiscountAmount && discount > parseFloat(coupon.maxDiscountAmount)) {
                discount = parseFloat(coupon.maxDiscountAmount);
            }
        } else {
            discount = parseFloat(coupon.discountValue);
        }

        res.json({
            valid: true,
            discount,
            couponId: coupon.id,
            message: "Coupon applied successfully"
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
