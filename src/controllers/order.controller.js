const { sum } = require("sequelize");
const { Order, OrderDetails, Product, User, PaymentType, UserPoints, Offer, Coupon, CouponUsage, ShippingAddress, OrderTracking, Notification } = require("../models");
const { Op } = require("sequelize");

exports.save = async (req, res) => {
    try {
        const { details, couponCode, ...orderData } = req.body;
        orderData.userId = req.userId;

        // 1. Fetch all currently active offers
        const now = new Date();
        const activeOffers = await Offer.findAll({
            where: {
                isActive: true,
                startDate: { [Op.lte]: now },
                endDate: { [Op.gte]: now }
            }
        });

        let subtotal = 0;
        let totalDiscount = 0;
        const processedDetails = [];

        // 2. Pre-fetch products
        let productIds = details.map(d => d.productId);
        const potentialType4Offers = activeOffers.filter(o => o.offerTypeId === 4 && productIds.includes(o.productId));
        const freeProductIds = potentialType4Offers.map(o => o.freeProductId).filter(id => id != null);

        const allProductIds = [...new Set([...productIds, ...freeProductIds])];
        const products = await Product.findAll({ where: { id: allProductIds } });
        const productMap = products.reduce((map, p) => {
            map[p.id] = p;
            return map;
        }, {});

        // 3. Process items
        for (const item of details) {
            const product = productMap[item.productId];
            if (!product) throw new Error(`Product ${item.productId} not found`);
            if (product.quantity < item.quantity) throw new Error(`Insufficient stock for ${product.productName}`);

            const linePrice = parseFloat(product.price);
            let lineDiscount = 0;
            let appliedOfferId = null;

            const type2Offer = activeOffers.find(o => o.offerTypeId === 2 && o.productId === item.productId);
            if (type2Offer) {
                lineDiscount = (linePrice * item.quantity) * (parseFloat(type2Offer.discountPercentage) / 100);
                appliedOfferId = type2Offer.id;
            } else {
                const type1Offer = activeOffers.find(o => o.offerTypeId === 1 && o.productId === item.productId);
                if (type1Offer && item.quantity >= (type1Offer.buyQuantity + type1Offer.getQuantity)) {
                    const freeGroups = Math.floor(item.quantity / (type1Offer.buyQuantity + type1Offer.getQuantity));
                    lineDiscount = freeGroups * type1Offer.getQuantity * linePrice;
                    appliedOfferId = type1Offer.id;
                }
            }

            if (!appliedOfferId) {
                const type4FreebieOffer = activeOffers.find(o => o.offerTypeId === 4 && o.freeProductId === item.productId);
                if (type4FreebieOffer) {
                    const boughtTrigger = details.find(d => d.productId === type4FreebieOffer.productId);
                    if (boughtTrigger) {
                        const eligibleFreeQty = Math.floor(boughtTrigger.quantity / type4FreebieOffer.buyQuantity) * type4FreebieOffer.getQuantity;
                        const discountedQty = Math.min(item.quantity, eligibleFreeQty);
                        lineDiscount = discountedQty * linePrice;
                        appliedOfferId = type4FreebieOffer.id;
                    }
                }
            }

            subtotal += (linePrice * item.quantity);
            totalDiscount += lineDiscount;

            processedDetails.push({
                productId: item.productId,
                quantity: item.quantity,
                pricePerUnit: linePrice,
                discountAmount: lineDiscount,
                offerId: appliedOfferId
            });
        }

        // 4. Automatic Freebies
        for (const offer of potentialType4Offers) {
            const triggerInCart = details.find(d => d.productId === offer.productId);
            const freebieInCart = details.find(d => d.productId === offer.freeProductId);

            if (triggerInCart && !freebieInCart) {
                const freeProduct = productMap[offer.freeProductId];
                if (freeProduct && freeProduct.isActive) {
                    const freeQty = Math.floor(triggerInCart.quantity / offer.buyQuantity) * offer.getQuantity;
                    if (freeQty > 0) {
                        const actualFreeQty = Math.min(freeQty, freeProduct.quantity);
                        if (actualFreeQty > 0) {
                            const freePrice = parseFloat(freeProduct.price);
                            const freeDiscount = actualFreeQty * freePrice;

                            processedDetails.push({
                                productId: offer.freeProductId,
                                quantity: actualFreeQty,
                                pricePerUnit: freePrice,
                                discountAmount: freeDiscount,
                                offerId: offer.id
                            });

                            subtotal += (freePrice * actualFreeQty);
                            totalDiscount += freeDiscount;
                        }
                    }
                }
            }
        }

        // 5. Order-Level Offers (Type 3)
        const currentSubtotalAfterLineDiscounts = subtotal - totalDiscount;
        const type3Offer = activeOffers.find(o => o.offerTypeId === 3 && currentSubtotalAfterLineDiscounts >= parseFloat(o.minOrderAmount));
        if (type3Offer) {
            const extraDiscount = currentSubtotalAfterLineDiscounts * (parseFloat(type3Offer.discountPercentage) / 100);
            totalDiscount += extraDiscount;
        }

        // 5.5 Handle Coupon
        let appliedCoupon = null;
        let couponDiscount = 0;
        if (couponCode) {
            appliedCoupon = await Coupon.findOne({
                where: {
                    code: couponCode,
                    isActive: true,
                    startDate: { [Op.lte]: now },
                    expiryDate: { [Op.gte]: now }
                }
            });

            if (!appliedCoupon) throw new Error("Invalid or expired coupon code");
            if (appliedCoupon.usedCount >= appliedCoupon.usageLimit) throw new Error("Coupon limit reached");

            const usage = await CouponUsage.findOne({ where: { couponId: appliedCoupon.id, userId: req.userId } });
            if (usage) throw new Error("Coupon already used by you");

            const finalSubtotalForCoupon = subtotal - totalDiscount;
            if (finalSubtotalForCoupon < parseFloat(appliedCoupon.minOrderAmount)) {
                throw new Error(`Minimum amount for this coupon is $${appliedCoupon.minOrderAmount}`);
            }

            if (appliedCoupon.discountType === "PERCENTAGE") {
                couponDiscount = (finalSubtotalForCoupon * parseFloat(appliedCoupon.discountValue)) / 100;
                if (appliedCoupon.maxDiscountAmount && couponDiscount > parseFloat(appliedCoupon.maxDiscountAmount)) {
                    couponDiscount = parseFloat(appliedCoupon.maxDiscountAmount);
                }
            } else {
                couponDiscount = parseFloat(appliedCoupon.discountValue);
            }

            totalDiscount += couponDiscount;
            orderData.couponId = appliedCoupon.id;
            orderData.couponDiscount = couponDiscount;
        }

        // 6. Handle Points Redemption
        if (orderData.isPointsRedeemed) {
            const pointsRecord = await UserPoints.findOne({ where: { userId: req.userId } });
            if (pointsRecord && pointsRecord.totalPoints > 0) {
                const pointsValue = pointsRecord.totalPoints;
                totalDiscount += pointsValue;
                await pointsRecord.update({ totalPoints: 0 });
            }
        }

        // 7. Final Totals
        orderData.subtotal = subtotal;
        orderData.discount = totalDiscount;
        orderData.totalAmount = Math.max(0, subtotal - totalDiscount + (parseFloat(orderData.tax) || 0));

        // 8. Create Order and Update Stock
        const order = await Order.create(orderData);

        // Create initial tracking log for order placement
        await OrderTracking.create({
            orderId: order.id,
            orderStatus: order.status || 'PENDING'
        });
        const discountLogs = [];

        // 9. Save Details, Update Stock, and Prepare Logs
        for (const detail of processedDetails) {
            await OrderDetails.create({ ...detail, orderId: order.id });

            // Log Line-item Offer Discounts
            if (detail.offerId && detail.discountAmount > 0) {
                const offer = activeOffers.find(o => o.id === detail.offerId);
                discountLogs.push({
                    orderId: order.id,
                    userId: req.userId,
                    type: 'OFFER',
                    offerId: detail.offerId,
                    amount: detail.discountAmount,
                    description: `Offer applied: ${offer ? offer.name : 'Unknown Offer'}`
                });
            }

            const product = productMap[detail.productId];
            if (product) {
                await product.update({ quantity: product.quantity - detail.quantity });
            }
        }

        // Handle Coupon Finalization
        if (appliedCoupon) {
            // 1. Create Usage Record
            await CouponUsage.create({
                couponId: appliedCoupon.id,
                userId: req.userId,
                orderId: order.id
            });

            // 2. Increment usage count
            await appliedCoupon.increment('usedCount');

            // 3. Log Discount
            discountLogs.push({
                orderId: order.id,
                userId: req.userId,
                type: 'COUPON',
                amount: couponDiscount,
                description: `Coupon applied: ${appliedCoupon.code}`
            });
        }

        // Log Order-level Offer (Type 3)
        if (type3Offer) {
            const extraDiscount = (subtotal - (processedDetails.reduce((acc, d) => acc + d.discountAmount, 0))) * (parseFloat(type3Offer.discountPercentage) / 100);
            discountLogs.push({
                orderId: order.id,
                userId: req.userId,
                type: 'OFFER',
                offerId: type3Offer.id,
                amount: extraDiscount,
                description: `Order-level discount: ${type3Offer.name}`
            });
        }

        // Log Points Redemption
        if (orderData.isPointsRedeemed && pointsRecord && pointsRecord.totalPoints > 0) {
            // Note: pointsRecord was fetched earlier in the controller
            discountLogs.push({
                orderId: order.id,
                userId: req.userId,
                type: 'POINTS_REDEMPTION',
                amount: pointsValue,
                description: `Redeemed ${pointsValue} points`
            });
        }

        // Save all logs in bulk
        if (discountLogs.length > 0) {
            const { OrderDiscountLog } = require("../models");
            await OrderDiscountLog.bulkCreate(discountLogs);
        }

        // Create admin notification for new order
        try {
            await Notification.create({
                userId: null,
                targetRole: "MANAGER",
                title: `New order #${order.id} received`,
                message: `Order total: ${order.totalAmount}`,
                type: "ORDER_NEW",
            });
        } catch (notifError) {
            console.error("Failed to create order notification:", notifError);
        }

        res.status(201).json({
            message: "Order created successfully. Some free items may have been added automatically.",
            order: order,
            appliedDiscounts: totalDiscount,
            discountLogs: discountLogs
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.update = async (req, res) => {
    try {
        const { status } = req.body;
        
        // Fetch order with payment type to check if COD
        const order = await Order.findByPk(req.params.id, {
            include: [{ model: PaymentType, as: "paymentType" }]
        });

        const updateData = { ...req.body };

        // If status is DELIVERED and payment is Cash on Delivery, mark as paid
        if (status === "DELIVERED" && order && order.paymentType) {
            const paymentTypeName = order.paymentType.type || "";
            if (paymentTypeName.toLowerCase().includes("cash on delivery") || 
                paymentTypeName.toLowerCase().includes("cod")) {
                updateData.isPaid = true;
            }
        }

        await Order.update(updateData, { where: { id: req.params.id } });

        // If status is updated, also create a tracking record
        if (status) {
            await OrderTracking.create({
                orderId: req.params.id,
                orderStatus: status
            });

            // Create notifications for status change
            try {
                // Notify managers/admins
                await Notification.create({
                    userId: null,
                    targetRole: "MANAGER",
                    title: `Order #${order.id} status updated`,
                    message: `New status: ${status}`,
                    type: "ORDER_STATUS",
                });

                // Notify customer
                await Notification.create({
                    userId: order.userId,
                    targetRole: null,
                    title: `Your order #${order.id} is now ${status}`,
                    message: `Order status changed to ${status}.`,
                    type: "ORDER_STATUS",
                });
            } catch (notifError) {
                console.error("Failed to create order status notification:", notifError);
            }
        }

        res.json({ message: "Order updated successfully" });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getAll = async (req, res) => {
    try {
        const orders = await Order.findAll({
            where: { isActive: true },
            include: [
                {
                    model: OrderDetails,
                    as: "details",
                    include: [{ model: Product }]
                },
                { model: User, as: "user" },
                { model: PaymentType, as: "paymentType" },
                { model: ShippingAddress, as: "shippingAddress" }
            ]
        });
        res.json(orders);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getById = async (req, res) => {
    try {
        const order = await Order.findByPk(req.params.id, {
            include: [
                {
                    model: OrderDetails,
                    as: "details",
                    include: [{ model: Product }]
                },
                { model: User, as: "user" },
                { model: PaymentType, as: "paymentType" },
                { model: ShippingAddress, as: "shippingAddress" }
            ]
        });
        res.json(order);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getByStatus = async (req, res) => {
    try {
        const orders = await Order.findAll({
            where: { status: req.params.status, isActive: true },
            include: [{ model: OrderDetails, as: "details" }]
        });
        res.json(orders);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getByDateRange = async (req, res) => {
    try {
        const { start, end } = req.query;
        const orders = await Order.findAll({
            where: {
                dateTime: {
                    [Op.between]: [new Date(start), new Date(end)]
                },
                isActive: true
            },
            include: [{ model: OrderDetails, as: "details" }]
        });
        res.json(orders);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getByUserId = async (req, res) => {
    try {
        const orders = await Order.findAll({
            where: { userId: req.params.userId, isActive: true },
            include: [{ model: OrderDetails, as: "details" }]
        });
        res.json(orders);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.delete = async (req, res) => {
    try {
        await Order.update({ isActive: false }, { where: { id: req.params.id } });
        res.json({ message: "Order deleted" });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
