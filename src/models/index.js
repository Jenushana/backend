const sequelize = require("../config/database");
const seedRoles = require("../seed/role.seed");
const seedOfferTypes = require("../seed/offerType.seed");

const UserRole = require("./UserRole");
const User = require("./User");
const ProductCategory = require("./ProductCategory");
const Brand = require("./Brand");
const Product = require("./Product");
const ProductImage = require("./ProductImage");
const Promotion = require("./Promotion");
const OtpVerification = require("./OtpVerification");
const PaymentType = require("./PaymentType");
const Order = require("./Order");
const OrderDetails = require("./OrderDetails");
const OrderTracking = require("./OrderTracking");
const UserPoints = require("./UserPoints");
const OfferType = require("./OfferType");
const Offer = require("./Offer");
const OrderDiscountLog = require("./OrderDiscountLog");
const Refund = require("./Refund");
const RefundTracking = require("./RefundTracking");
const StoreSetting = require("./StoreSetting");
const ShopDetails = require("./ShopDetails");
const ShippingAddress = require("./ShippingAddress");
const StockBatch = require("./StockBatch");
const StockLog = require("./StockLog");
const Supplier = require("./Supplier");
const Notification = require("./Notification");

const Coupon = require("./Coupon");
const CouponUsage = require("./CouponUsage");

const seedStoreSettings = require("../seed/storeSetting.seed");

// Product Associations
Product.belongsTo(ProductCategory, { foreignKey: "productCategoryId" });
ProductCategory.hasMany(Product, { foreignKey: "productCategoryId" });

Product.belongsTo(Brand, { foreignKey: "brandId", as: "brand" });
Brand.hasMany(Product, { foreignKey: "brandId" });

Product.hasMany(ProductImage, { foreignKey: "productId", as: "images" });
ProductImage.belongsTo(Product, { foreignKey: "productId" });

// Stock Batch Associations
Product.hasMany(StockBatch, { foreignKey: "productId", as: "batches" });
StockBatch.belongsTo(Product, { foreignKey: "productId" });

// Stock Log Associations
Product.hasMany(StockLog, { foreignKey: "productId", as: "stockLogs" });
StockLog.belongsTo(Product, { foreignKey: "productId", as: "product" });

StockBatch.hasMany(StockLog, { foreignKey: "stockBatchId", as: "logs" });
StockLog.belongsTo(StockBatch, { foreignKey: "stockBatchId", as: "stockBatch" });

StockLog.belongsTo(User, { foreignKey: "userId", as: "performer" });

// Supplier Associations
Supplier.hasMany(StockBatch, { foreignKey: "supplierId", as: "batches" });
StockBatch.belongsTo(Supplier, { foreignKey: "supplierId", as: "supplier" });

Supplier.hasMany(StockLog, { foreignKey: "supplierId", as: "logs" });
StockLog.belongsTo(Supplier, { foreignKey: "supplierId", as: "supplier" });



// User Associations
User.belongsTo(UserRole, { foreignKey: "userRoleId", as: "userRole" });
UserRole.hasMany(User, { foreignKey: "userRoleId", as: "users" });

// Order Associations
Order.belongsTo(User, { foreignKey: "userId", as: "user" });
User.hasMany(Order, { foreignKey: "userId" });

Order.belongsTo(PaymentType, { foreignKey: "paymentTypeId", as: "paymentType" });
PaymentType.hasMany(Order, { foreignKey: "paymentTypeId" });

Order.hasMany(OrderDetails, { foreignKey: "orderId", as: "details" });
OrderDetails.belongsTo(Order, { foreignKey: "orderId" });

OrderDetails.belongsTo(Product, { foreignKey: "productId" });
Product.hasMany(OrderDetails, { foreignKey: "productId" });

Order.hasMany(OrderTracking, { foreignKey: "orderId", as: "tracking" });
OrderTracking.belongsTo(Order, { foreignKey: "orderId" });

User.hasOne(UserPoints, { foreignKey: "userId" });
UserPoints.belongsTo(User, { foreignKey: "userId" });

// Shipping Address Associations
User.hasMany(ShippingAddress, { foreignKey: "userId" });
ShippingAddress.belongsTo(User, { foreignKey: "userId" });

Order.belongsTo(ShippingAddress, { foreignKey: "shippingAddressId", as: "shippingAddress" });
ShippingAddress.hasMany(Order, { foreignKey: "shippingAddressId" });

// Offer Associations
Offer.belongsTo(OfferType, { foreignKey: "offerTypeId" });
OfferType.hasMany(Offer, { foreignKey: "offerTypeId" });

Offer.belongsTo(Product, { foreignKey: "productId" });
Product.hasMany(Offer, { foreignKey: "productId" });

Offer.belongsTo(Product, { foreignKey: "freeProductId", as: "freeProduct" });

OrderDetails.belongsTo(Offer, { foreignKey: "offerId" });
Offer.hasMany(OrderDetails, { foreignKey: "offerId" });

// Discount Log Associations
OrderDiscountLog.belongsTo(Order, { foreignKey: "orderId" });
Order.hasMany(OrderDiscountLog, { foreignKey: "orderId" });

OrderDiscountLog.belongsTo(User, { foreignKey: "userId" });
OrderDiscountLog.belongsTo(Offer, { foreignKey: "offerId" });

// Refund Associations
Refund.belongsTo(Order, { foreignKey: "orderId", as: "order" });
Order.hasMany(Refund, { foreignKey: "orderId" });

Refund.belongsTo(Product, { foreignKey: "productId", as: "product" });
Refund.belongsTo(User, { foreignKey: "userId", as: "user" });
User.hasMany(Refund, { foreignKey: "userId" });

Refund.hasMany(RefundTracking, { foreignKey: "refundId", as: "tracking" });
RefundTracking.belongsTo(Refund, { foreignKey: "refundId", as: "refund" });

// Coupon Associations
Coupon.hasMany(CouponUsage, { foreignKey: "couponId" });
CouponUsage.belongsTo(Coupon, { foreignKey: "couponId" });

User.hasMany(CouponUsage, { foreignKey: "userId" });
CouponUsage.belongsTo(User, { foreignKey: "userId" });

Order.hasOne(CouponUsage, { foreignKey: "orderId" });
CouponUsage.belongsTo(Order, { foreignKey: "orderId" });

Order.belongsTo(Coupon, { foreignKey: "couponId" });
Coupon.hasMany(Order, { foreignKey: "couponId" });

// Notification Associations
Notification.belongsTo(User, { foreignKey: "userId", as: "user" });
User.hasMany(Notification, { foreignKey: "userId", as: "notifications" });


const connectDB = async () => {
  try {
    await sequelize.authenticate();
    console.log("MySQL Connected");

    await sequelize.sync({ alter: true });

    await seedRoles();
    await seedOfferTypes();
    await seedStoreSettings();

    console.log("Database synced & seeds completed");
  } catch (error) {
    console.error("DB Connection Error:", error);
  }
};

module.exports = {
  sequelize,
  connectDB,
  User,
  UserRole,
  ProductCategory,
  Brand,
  Product,
  ProductImage,
  Promotion,
  OtpVerification,
  PaymentType,
  Order,
  OrderDetails,
  OrderTracking,
  UserPoints,
  OfferType,
  Offer,
  OrderDiscountLog,
  Refund,
  RefundTracking,
  StoreSetting,
  ShopDetails,
  ShippingAddress,
  StockBatch,
  StockLog,
  Coupon,
  CouponUsage,
  Supplier,
  Notification,
  StoreSetting
};



