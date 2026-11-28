import { Request, Response } from "express";
import { Order, Offering, Vendor, User, Review } from "../models";
import { OrderStatus } from "../models/Order";
import { createRazorpayOrder, verifyRazorpaySignature, isRazorpayConfigured } from "../utils/razorpay";

const orderInclude = [
  { model: Offering, as: "offering", attributes: ["id", "name", "type", "price", "imageUrl"] },
  { model: Vendor, as: "vendor", attributes: ["id", "businessName", "city", "phone"] },
  { model: User, as: "customer", attributes: ["id", "name", "email", "phone"] },
  { model: Review, as: "review" },
];

// Allowed state transitions, keyed by actor
const TRANSITIONS: Record<"VENDOR" | "CUSTOMER", Record<string, OrderStatus[]>> = {
  VENDOR: { PENDING: ["APPROVED", "REJECTED"], APPROVED: ["COMPLETED"] },
  CUSTOMER: { PENDING: ["CANCELLED"] },
};

export const createOrder = async (req: Request, res: Response) => {
  const { offeringId, quantity = 1, scheduledAt, notes, deliveryAddress } = req.body;
  if (!offeringId) return res.status(400).json({ message: "offeringId is required" });

  const offering = await Offering.findByPk(offeringId, { include: [{ model: Vendor, as: "vendor" }] });
  if (!offering || !offering.isAvailable) return res.status(404).json({ message: "Offering not available" });

  const vendor = (offering as any).vendor as Vendor;
  if (!vendor.isVerified) return res.status(400).json({ message: "Vendor is not verified yet" });
  if (vendor.userId === req.user!.id) return res.status(400).json({ message: "Cannot order your own offering" });

  if (offering.type === "SERVICE" && !scheduledAt) {
    return res.status(400).json({ message: "scheduledAt is required for service requests" });
  }
  if (scheduledAt) {
    const when = new Date(scheduledAt);
    if (Number.isNaN(when.getTime())) return res.status(400).json({ message: "scheduledAt is not a valid date" });
    if (when.getTime() < Date.now()) return res.status(400).json({ message: "scheduledAt must be in the future" });
  }

  const qty = Number(quantity);
  if (!Number.isInteger(qty) || qty < 1 || qty > 100) {
    return res.status(400).json({ message: "quantity must be a whole number between 1 and 100" });
  }
  const totalAmount = Number(offering.price) * qty;

  const order = await Order.create({
    userId: req.user!.id,
    vendorId: vendor.id,
    offeringId: offering.id,
    quantity: qty,
    totalAmount,
    scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
    notes,
    deliveryAddress,
  });

  const full = await Order.findByPk(order.id, { include: orderInclude });
  return res.status(201).json({ order: full });
};

export const myOrders = async (req: Request, res: Response) => {
  const orders = await Order.findAll({
    where: { userId: req.user!.id },
    include: orderInclude,
    order: [["createdAt", "DESC"]],
  });
  return res.json({ orders });
};

export const vendorOrders = async (req: Request, res: Response) => {
  const vendor = await Vendor.findOne({ where: { userId: req.user!.id } });
  if (!vendor) return res.status(404).json({ message: "No vendor profile" });
  const orders = await Order.findAll({
    where: { vendorId: vendor.id },
    include: orderInclude,
    order: [["createdAt", "DESC"]],
  });
  return res.json({ orders });
};

export const getOrder = async (req: Request, res: Response) => {
  const order = await Order.findByPk(req.params.id, { include: orderInclude });
  if (!order) return res.status(404).json({ message: "Order not found" });

  const isCustomer = order.userId === req.user!.id;
  const vendor = await Vendor.findOne({ where: { userId: req.user!.id } });
  const isVendor = vendor && vendor.id === order.vendorId;
  if (!isCustomer && !isVendor && req.user!.role !== "ADMIN") {
    return res.status(403).json({ message: "Not your order" });
  }
  return res.json({ order });
};

export const updateOrderStatus = async (req: Request, res: Response) => {
  const { status } = req.body as { status: OrderStatus };
  const order = await Order.findByPk(req.params.id);
  if (!order) return res.status(404).json({ message: "Order not found" });

  let actor: "VENDOR" | "CUSTOMER" | null = null;
  if (order.userId === req.user!.id) actor = "CUSTOMER";
  else {
    const vendor = await Vendor.findOne({ where: { userId: req.user!.id } });
    if (vendor && vendor.id === order.vendorId) actor = "VENDOR";
  }
  if (!actor) return res.status(403).json({ message: "Not your order" });

  const allowed = TRANSITIONS[actor][order.status] || [];
  if (!allowed.includes(status)) {
    return res.status(400).json({
      message: `Invalid transition ${order.status} -> ${status} for ${actor.toLowerCase()}`,
      allowed,
    });
  }

  await order.update({ status });
  const full = await Order.findByPk(order.id, { include: orderInclude });
  return res.json({ order: full });
};

// --- Razorpay ---
export const initiatePayment = async (req: Request, res: Response) => {
  const order = await Order.findByPk(req.params.id);
  if (!order) return res.status(404).json({ message: "Order not found" });
  if (order.userId !== req.user!.id) return res.status(403).json({ message: "Not your order" });
  if (order.paymentStatus === "PAID") return res.status(400).json({ message: "Already paid" });
  if (order.status !== "APPROVED" && order.status !== "COMPLETED") {
    return res.status(400).json({ message: "Payment is available only after the vendor approves the order" });
  }
  if (!isRazorpayConfigured()) {
    return res.status(503).json({ message: "Payments not configured on this server" });
  }

  const rpOrder = await createRazorpayOrder(Number(order.totalAmount), `order_${order.id}`);
  await order.update({ razorpayOrderId: rpOrder.id });
  return res.json({
    keyId: process.env.RAZORPAY_KEY_ID,
    razorpayOrderId: rpOrder.id,
    amount: rpOrder.amount,
    currency: rpOrder.currency,
  });
};

export const verifyPayment = async (req: Request, res: Response) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  const order = await Order.findByPk(req.params.id);
  if (!order) return res.status(404).json({ message: "Order not found" });
  if (order.userId !== req.user!.id) return res.status(403).json({ message: "Not your order" });
  if (order.paymentStatus === "PAID") return res.status(400).json({ message: "Already paid" });
  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return res.status(400).json({ message: "Missing payment details" });
  }
  if (order.razorpayOrderId !== razorpay_order_id) {
    return res.status(400).json({ message: "Order mismatch" });
  }
  const valid = verifyRazorpaySignature(razorpay_order_id, razorpay_payment_id, razorpay_signature);
  await order.update({
    paymentStatus: valid ? "PAID" : "FAILED",
    razorpayPaymentId: razorpay_payment_id,
  });
  if (!valid) return res.status(400).json({ message: "Payment signature invalid" });
  return res.json({ message: "Payment verified", order });
};
