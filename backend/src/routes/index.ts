import { Router } from "express";
import { authenticate, authorize, optionalAuthenticate } from "../middleware/auth";
import * as auth from "../controllers/authController";
import * as category from "../controllers/categoryController";
import * as vendor from "../controllers/vendorController";
import * as offering from "../controllers/offeringController";
import * as order from "../controllers/orderController";
import * as review from "../controllers/reviewController";
import * as admin from "../controllers/adminController";
import * as chat from "../controllers/chatController";

const router = Router();

// Auth
router.post("/auth/register", auth.register);
router.post("/auth/login", auth.login);
router.post("/auth/refresh", auth.refresh);
router.post("/auth/logout", auth.logout);
router.get("/auth/me", authenticate, auth.me);
router.put("/auth/me", authenticate, auth.updateProfile);

// Categories
router.get("/categories", category.listCategories);
router.post("/categories", authenticate, authorize("ADMIN"), category.createCategory);
router.put("/categories/:id", authenticate, authorize("ADMIN"), category.updateCategory);
router.delete("/categories/:id", authenticate, authorize("ADMIN"), category.deleteCategory);

// Vendors (public + owner)
router.get("/vendors", vendor.listVendors);
router.get("/vendors/me", authenticate, authorize("VENDOR"), vendor.myVendor);
router.put("/vendors/me", authenticate, authorize("VENDOR"), vendor.updateMyVendor);
router.post("/vendors/register", authenticate, authorize("CUSTOMER", "VENDOR"), vendor.registerVendor);
router.get("/vendors/:id", vendor.getVendor);
router.get("/vendors/:vendorId/reviews", review.vendorReviews);

// Offerings
router.get("/offerings", offering.listOfferings);
router.get("/offerings/:id", offering.getOffering);
router.post("/offerings", authenticate, authorize("VENDOR"), offering.createOffering);
router.put("/offerings/:id", authenticate, authorize("VENDOR"), offering.updateOffering);
router.delete("/offerings/:id", authenticate, authorize("VENDOR"), offering.deleteOffering);

// Orders
router.post("/orders", authenticate, authorize("CUSTOMER", "VENDOR"), order.createOrder);
router.get("/orders/mine", authenticate, order.myOrders);
router.get("/orders/vendor", authenticate, authorize("VENDOR"), order.vendorOrders);
router.get("/orders/:id", authenticate, order.getOrder);
router.patch("/orders/:id/status", authenticate, order.updateOrderStatus);
router.post("/orders/:id/pay", authenticate, order.initiatePayment);
router.post("/orders/:id/verify-payment", authenticate, order.verifyPayment);

// Reviews
router.post("/reviews", authenticate, authorize("CUSTOMER", "VENDOR"), review.createReview);

// Admin
router.get("/admin/users", authenticate, authorize("ADMIN"), admin.listUsers);
router.delete("/admin/users/:id", authenticate, authorize("ADMIN"), admin.deleteUser);
router.get("/admin/vendors", authenticate, authorize("ADMIN"), admin.listAllVendors);
router.patch("/admin/vendors/:id/verify", authenticate, authorize("ADMIN"), admin.setVendorVerification);
router.get("/admin/analytics", authenticate, authorize("ADMIN"), admin.analytics);

// Chatbot (guests allowed; logged-in users get answers about their own orders)
router.post("/chat", optionalAuthenticate, chat.chat);

export default router;
