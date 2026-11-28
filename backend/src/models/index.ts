import { sequelize } from "../config/database";
import { User } from "./User";
import { Category } from "./Category";
import { Vendor } from "./Vendor";
import { Offering } from "./Offering";
import { Order } from "./Order";
import { Review } from "./Review";

// User -> Vendor
User.hasOne(Vendor, { foreignKey: "userId", as: "vendor" });
Vendor.belongsTo(User, { foreignKey: "userId", as: "user" });

// Category -> Vendor
Category.hasMany(Vendor, { foreignKey: "categoryId", as: "vendors" });
Vendor.belongsTo(Category, { foreignKey: "categoryId", as: "category" });

// Category -> Offering
Category.hasMany(Offering, { foreignKey: "categoryId", as: "offerings" });
Offering.belongsTo(Category, { foreignKey: "categoryId", as: "category" });

// Vendor -> Offering
Vendor.hasMany(Offering, { foreignKey: "vendorId", as: "offerings" });
Offering.belongsTo(Vendor, { foreignKey: "vendorId", as: "vendor" });

// User -> Order
User.hasMany(Order, { foreignKey: "userId", as: "orders" });
Order.belongsTo(User, { foreignKey: "userId", as: "customer" });

// Vendor -> Order
Vendor.hasMany(Order, { foreignKey: "vendorId", as: "orders" });
Order.belongsTo(Vendor, { foreignKey: "vendorId", as: "vendor" });

// Offering -> Order
Offering.hasMany(Order, { foreignKey: "offeringId", as: "orders" });
Order.belongsTo(Offering, { foreignKey: "offeringId", as: "offering" });

// Order -> Review (one per order)
Order.hasOne(Review, { foreignKey: "orderId", as: "review" });
Review.belongsTo(Order, { foreignKey: "orderId", as: "order" });

User.hasMany(Review, { foreignKey: "userId", as: "reviews" });
Review.belongsTo(User, { foreignKey: "userId", as: "customer" });

Vendor.hasMany(Review, { foreignKey: "vendorId", as: "reviews" });
Review.belongsTo(Vendor, { foreignKey: "vendorId", as: "vendor" });

export { sequelize, User, Category, Vendor, Offering, Order, Review };
