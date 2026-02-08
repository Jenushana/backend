const { Op, fn, col, literal } = require("sequelize");
const {
    Order,
    OrderDetails,
    Product,
    ProductCategory,
    PaymentType,
    Refund,
    User,
    UserRole
} = require("../models");

function getRangeWindow(range) {
    const now = new Date();
    switch (range) {
        case "24h":
            return { start: new Date(now.getTime() - 24 * 60 * 60 * 1000), end: now, bucket: "hour" };
        case "7d":
            return { start: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000), end: now, bucket: "day" };
        case "30d":
            return { start: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000), end: now, bucket: "day" };
        case "1y":
            return { start: new Date(now.getFullYear(), now.getMonth() - 11, 1), end: now, bucket: "month" };
        default:
            return { start: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000), end: now, bucket: "day" };
    }
}

exports.getSummary = async (req, res) => {
    try {
        const range = String(req.query.range || "7d");
        const { start, end, bucket } = getRangeWindow(range);

        const orders = await Order.findAll({
            where: { isActive: true, dateTime: { [Op.gte]: start, [Op.lte]: end } },
            include: [
                { model: PaymentType, as: "paymentType" }
            ],
            order: [["dateTime", "DESC"]]
        });

        const totalOrders = orders.length;
        const grossRevenue = orders.reduce((sum, o) => sum + parseFloat(o.totalAmount || 0), 0);
        const totalDiscount = orders.reduce((sum, o) => sum + parseFloat(o.discount || 0), 0);
        const netRevenue = grossRevenue; // totalAmount is already after discount/tax per your order.save()
        const aov = totalOrders > 0 ? netRevenue / totalOrders : 0;

        const ordersByStatus = orders.reduce((acc, o) => {
            acc[o.status] = (acc[o.status] || 0) + 1;
            return acc;
        }, {});

        const paymentMix = orders.reduce((acc, o) => {
            const name = o.paymentType?.type || "Unknown";
            acc[name] = (acc[name] || 0) + 1;
            return acc;
        }, {});

        const refunds = await Refund.findAll({
            where: { createdAt: { [Op.gte]: start, [Op.lte]: end } }
        });
        const refundCount = refunds.length;
        const refundedAmount = refunds
            .filter(r => r.status === "COMPLETED")
            .reduce((sum, r) => sum + parseFloat(r.refundAmount || 0), 0);
        const refundRate = totalOrders > 0 ? (refundCount / totalOrders) * 100 : 0;

        // Customer split: new vs returning (based on first ever order date)
        // Treat ANY user who has an account as a potential customer, regardless of role.
        const totalCustomers = await User.count({ where: { isActive: true } });

        const firstOrders = await Order.findAll({
            attributes: [
                "userId",
                [fn("MIN", col("dateTime")), "firstOrderDate"]
            ],
            where: { isActive: true },
            group: ["userId"],
            raw: true
        });
        const newCustomers = firstOrders.filter(r => {
            const d = new Date(r.firstOrderDate);
            return d >= start && d <= end;
        }).length;
        const activeCustomers = [...new Set(orders.map(o => o.userId))].length;
        const returningCustomers = Math.max(0, activeCustomers - newCustomers);
        const repeatRate = activeCustomers > 0 ? (returningCustomers / activeCustomers) * 100 : 0;

        // Category share: based on sales revenue across order details within window
        const details = await OrderDetails.findAll({
            include: [
                {
                    model: Order,
                    attributes: ["id", "dateTime"],
                    where: { isActive: true, dateTime: { [Op.gte]: start, [Op.lte]: end } },
                    include: [{ model: User, as: "user", attributes: ["id", "fullName", "emailAddress"] }]
                },
                {
                    model: Product,
                    attributes: ["id", "productName", "productCategoryId"],
                    include: [{ model: ProductCategory, attributes: ["id", "category"] }]
                }
            ]
        });

        const catAgg = new Map();
        for (const d of details) {
            const product = d.product;
            const category = product?.product_category?.category || "Uncategorized";
            const line = (parseFloat(d.pricePerUnit || 0) * Number(d.quantity || 0)) - parseFloat(d.discountAmount || 0);
            catAgg.set(category, (catAgg.get(category) || 0) + line);
        }
        const catTotal = Array.from(catAgg.values()).reduce((s, v) => s + v, 0) || 0;
        const categoryShare = Array.from(catAgg.entries())
            .map(([name, value]) => ({
                name,
                value: catTotal > 0 ? Math.round((value / catTotal) * 1000) / 10 : 0
            }))
            .sort((a, b) => b.value - a.value)
            .slice(0, 8);

        // Top products (by revenue) + Top customers (by spend)
        const productAgg = new Map();
        const customerAgg = new Map();

        for (const d of details) {
            const qty = Number(d.quantity || 0);
            const unitPrice = parseFloat(d.pricePerUnit || 0);
            const grossLine = unitPrice * qty;
            const discountLine = parseFloat(d.discountAmount || 0);
            const netLine = grossLine - discountLine;

            const product = d.product;
            if (product) {
                const prev = productAgg.get(product.id) || {
                    id: product.id,
                    name: product.productName,
                    sold: 0,
                    revenue: 0,
                    grossRevenue: 0,
                    totalDiscount: 0,
                    minUnitPrice: unitPrice,
                    maxUnitPrice: unitPrice,
                    unitPriceSum: 0
                };
                prev.sold += qty;
                prev.revenue += netLine;
                prev.grossRevenue += grossLine;
                prev.totalDiscount += discountLine;
                prev.minUnitPrice = Math.min(prev.minUnitPrice, unitPrice);
                prev.maxUnitPrice = Math.max(prev.maxUnitPrice, unitPrice);
                prev.unitPriceSum += unitPrice * qty; // weighted
                productAgg.set(product.id, prev);
            }

            const user = d.order?.user;
            if (user) {
                const prev = customerAgg.get(user.id) || {
                    userId: user.id,
                    name: user.fullName || user.emailAddress,
                    email: user.emailAddress,
                    orders: new Set(),
                    spend: 0,
                    lastOrderDate: null
                };
                prev.orders.add(d.orderId);
                prev.spend += netLine;
                const orderDate = d.order?.dateTime ? new Date(d.order.dateTime) : null;
                if (orderDate && (!prev.lastOrderDate || orderDate > prev.lastOrderDate)) {
                    prev.lastOrderDate = orderDate;
                }
                customerAgg.set(user.id, prev);
            }
        }

        const topProducts = Array.from(productAgg.values())
            .map(p => ({
                id: p.id,
                name: p.name,
                sold: p.sold,
                avgUnitPrice: p.sold > 0 ? p.unitPriceSum / p.sold : 0,
                minUnitPrice: p.minUnitPrice || 0,
                maxUnitPrice: p.maxUnitPrice || 0,
                totalDiscount: p.totalDiscount,
                revenue: p.revenue
            }))
            .sort((a, b) => b.revenue - a.revenue)
            .slice(0, 10);

        const topCustomers = Array.from(customerAgg.values())
            .map(c => ({
                userId: c.userId,
                name: c.name,
                email: c.email,
                orders: c.orders.size,
                spend: c.spend,
                aov: c.orders.size > 0 ? c.spend / c.orders.size : 0,
                lastOrderDate: c.lastOrderDate ? c.lastOrderDate.toISOString() : null
            }))
            .sort((a, b) => b.spend - a.spend)
            .slice(0, 10);

        // Time series (revenue + orders)
        const bucketExpr =
            bucket === "hour"
                ? fn("HOUR", col("dateTime"))
                : bucket === "month"
                    ? fn("MONTH", col("dateTime"))
                    : fn("DATE", col("dateTime"));

        const seriesRaw = await Order.findAll({
            where: { isActive: true, dateTime: { [Op.gte]: start, [Op.lte]: end } },
            attributes: [
                [bucketExpr, "bucket"],
                [fn("SUM", col("totalAmount")), "revenue"],
                [fn("COUNT", col("id")), "orders"]
            ],
            group: [bucketExpr],
            order: [[bucketExpr, "ASC"]],
            raw: true
        });

        const series = seriesRaw.map(r => ({
            name: String(r.bucket),
            revenue: parseFloat(r.revenue || 0),
            orders: Number(r.orders || 0)
        }));

        res.json({
            range,
            window: { start, end, bucket },
            metrics: {
                netRevenue,
                grossRevenue,
                totalDiscount,
                totalOrders,
                aov,
                refundRate,
                refundedAmount,
                totalCustomers,
                activeCustomers,
                newCustomers,
                returningCustomers,
                repeatRate
            },
            breakdowns: {
                ordersByStatus,
                paymentMix,
                categoryShare
            },
            series,
            topProducts,
            topCustomers
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

