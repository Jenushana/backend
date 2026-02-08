const { Op, fn, col } = require("sequelize");
const { Order, OrderDetails, Product, ProductImage, User, UserRole, Refund } = require("../models");

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

exports.getSummary = async (req, res) => {
    try {
        const now = new Date();
        const year = Number(req.query.year) || now.getFullYear();
        const start = new Date(year, 0, 1);
        const end = new Date(year + 1, 0, 1);

        // Orders (this year)
        const orders = await Order.findAll({
            where: { isActive: true, dateTime: { [Op.gte]: start, [Op.lt]: end } },
            include: [
                { model: User, as: "user" }
            ],
            order: [["dateTime", "DESC"]]
        });

        const totalOrders = orders.length;
        const totalRevenue = orders.reduce((sum, o) => sum + parseFloat(o.totalAmount || 0), 0);
        const paidRevenue = orders.reduce((sum, o) => sum + (o.isPaid ? parseFloat(o.totalAmount || 0) : 0), 0);
        const ordersByStatus = orders.reduce((acc, o) => {
            acc[o.status] = (acc[o.status] || 0) + 1;
            return acc;
        }, {});

        // Customers count
        const userRole = await UserRole.findOne({ where: { role: "USER" } });
        const totalCustomers = userRole
            ? await User.count({ where: { userRoleId: userRole.id, isActive: true } })
            : 0;

        // Refund stats (this year)
        const refunds = await Refund.findAll({
            where: { createdAt: { [Op.gte]: start, [Op.lt]: end } }
        });
        const refundsByStatus = refunds.reduce((acc, r) => {
            acc[r.status] = (acc[r.status] || 0) + 1;
            return acc;
        }, {});

        // Revenue by month (this year)
        const monthly = await Order.findAll({
            where: { isActive: true, dateTime: { [Op.gte]: start, [Op.lt]: end } },
            attributes: [
                [fn("MONTH", col("dateTime")), "month"],
                [fn("SUM", col("totalAmount")), "revenue"]
            ],
            group: [fn("MONTH", col("dateTime"))],
            raw: true
        });
        const revenueByMonth = MONTHS.map((name, idx) => {
            const row = monthly.find(r => Number(r.month) === idx + 1);
            return { name, revenue: row ? parseFloat(row.revenue || 0) : 0 };
        });

        // Top products (this year) – aggregate from OrderDetails (matching analytics approach)
        const details = await OrderDetails.findAll({
            include: [
                {
                    model: Order,
                    attributes: ["id", "dateTime"],
                    where: { isActive: true, dateTime: { [Op.gte]: start, [Op.lte]: end } },
                    required: true
                },
                {
                    model: Product,
                    where: { isActive: true },
                    required: true,
                    include: [{ 
                        model: ProductImage, 
                        as: "images", 
                        where: { isActive: true }, 
                        required: false 
                    }]
                }
            ]
        });

        const productAgg = new Map();
        for (const d of details) {
            const p = d.product || d.Product; // Try both lowercase and uppercase
            if (!p) continue;
            const id = p.id;
            const qty = Number(d.quantity || 0);
            const line = (parseFloat(d.pricePerUnit || 0) * qty) - parseFloat(d.discountAmount || 0);

            const prev = productAgg.get(id) || { id, name: p.productName, sales: 0, revenue: 0, image: null };
            prev.sales += qty;
            prev.revenue += line;
            if (!prev.image) {
                const images = p.images || (p.Images && Array.isArray(p.Images) ? p.Images : []);
                if (images && images.length > 0) {
                    prev.image = images[0].productImg || images[0].product_img;
                }
            }
            productAgg.set(id, prev);
        }

        const topProducts = Array.from(productAgg.values())
            .sort((a, b) => b.revenue - a.revenue)
            .slice(0, 8);

        // Recent orders (latest 5)
        const recentOrders = orders.slice(0, 5).map(o => ({
            id: o.id,
            status: o.status,
            totalAmount: parseFloat(o.totalAmount || 0),
            dateTime: o.dateTime,
            customer: o.user ? (o.user.fullName || o.user.emailAddress) : "Unknown"
        }));

        res.json({
            year,
            stats: {
                totalRevenue,
                paidRevenue,
                totalOrders,
                totalCustomers,
                ordersByStatus,
                refundsByStatus
            },
            revenueByMonth,
            topProducts,
            recentOrders
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

