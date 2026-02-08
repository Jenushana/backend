const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api/users", require("./routes/user.routes"));
app.use("/api/user-roles", require("./routes/userRole.routes"));
app.use("/api/product-categories", require("./routes/productCategory.routes"));
app.use("/api/brands", require("./routes/brand.routes"));
app.use("/api/products", require("./routes/product.routes"));
app.use("/api/promotions", require("./routes/promotion.routes"));
app.use("/api/payment-types", require("./routes/paymentType.routes"));
app.use("/api/orders", require("./routes/order.routes"));
app.use("/api/order-tracking", require("./routes/orderTracking.routes"));
app.use("/api/user-points", require("./routes/userPoints.routes"));
app.use("/api/offers", require("./routes/offer.routes"));
app.use("/api/offer-types", require("./routes/offerType.routes"));
app.use("/api/order-discount-logs", require("./routes/orderDiscountLog.routes"));
app.use("/api/refunds", require("./routes/refund.routes"));
app.use("/api/refund-tracking", require("./routes/refundTracking.routes"));
app.use("/api/shipping-addresses", require("./routes/shippingAddress.routes"));
app.use("/api/stock-batches", require("./routes/stockBatch.routes"));
app.use("/api/stock-logs", require("./routes/stockLog.routes"));
app.use("/api/coupons", require("./routes/coupon.routes"));
app.use("/api/suppliers", require("./routes/supplier.routes"));
app.use("/api/dashboard", require("./routes/dashboard.routes"));
app.use("/api/analytics", require("./routes/analytics.routes"));
app.use("/api/settings", require("./routes/settings.routes"));
app.use("/api/notifications", require("./routes/notification.routes"));



app.get("/", (req, res) => {
  res.send("JS-Mart Backend API is running...");
});

module.exports = app;
