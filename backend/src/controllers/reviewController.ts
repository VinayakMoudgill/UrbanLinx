import { Request, Response } from "express";
import { Review, Order, User } from "../models";

export const createReview = async (req: Request, res: Response) => {
  const { orderId, rating, comment } = req.body;
  if (!orderId || rating === undefined) {
    return res.status(400).json({ message: "orderId and rating are required" });
  }
  const r = Number(rating);
  if (!Number.isInteger(r) || r < 1 || r > 5) {
    return res.status(400).json({ message: "rating must be an integer 1-5" });
  }

  const order = await Order.findByPk(orderId);
  if (!order) return res.status(404).json({ message: "Order not found" });
  if (order.userId !== req.user!.id) return res.status(403).json({ message: "Not your order" });
  if (order.status !== "COMPLETED") {
    return res.status(400).json({ message: "Only completed orders can be reviewed" });
  }

  const existing = await Review.findOne({ where: { orderId } });
  if (existing) return res.status(409).json({ message: "Order already reviewed" });

  const review = await Review.create({
    orderId,
    userId: req.user!.id,
    vendorId: order.vendorId,
    rating: r,
    comment,
  });
  return res.status(201).json({ review });
};

export const vendorReviews = async (req: Request, res: Response) => {
  const reviews = await Review.findAll({
    where: { vendorId: req.params.vendorId },
    include: [{ model: User, as: "customer", attributes: ["id", "name"] }],
    order: [["createdAt", "DESC"]],
  });
  return res.json({ reviews });
};
