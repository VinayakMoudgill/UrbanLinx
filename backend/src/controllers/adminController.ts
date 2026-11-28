import { Request, Response } from "express";
import { fn, col } from "sequelize";
import { sequelize, User, Vendor, Order, Offering, Review, Category } from "../models";

export const listUsers = async (_req: Request, res: Response) => {
  const users = await User.findAll({
    attributes: { exclude: ["password", "refreshToken"] },
    order: [["createdAt", "DESC"]],
  });
  return res.json({ users });
};

export const listAllVendors = async (req: Request, res: Response) => {
  const where: any = {};
  if (req.query.verified === "true") where.isVerified = true;
  if (req.query.verified === "false") where.isVerified = false;
  const vendors = await Vendor.findAll({
    where,
    include: [
      { model: User, as: "user", attributes: ["id", "name", "email", "phone"] },
      { model: Category, as: "category" },
    ],
    order: [["createdAt", "DESC"]],
  });
  return res.json({ vendors });
};

export const setVendorVerification = async (req: Request, res: Response) => {
  const vendor = await Vendor.findByPk(req.params.id);
  if (!vendor) return res.status(404).json({ message: "Vendor not found" });
  const isVerified = req.body.isVerified !== false;
  await vendor.update({ isVerified });
  return res.json({ vendor });
};

// Deletes a user and everything that references them, explicitly and atomically,
// instead of relying on whatever ON DELETE rules the synced schema happens to have.
export const deleteUser = async (req: Request, res: Response) => {
  const user = await User.findByPk(req.params.id);
  if (!user) return res.status(404).json({ message: "User not found" });
  if (user.id === req.user!.id) return res.status(400).json({ message: "Cannot delete yourself" });
  if (user.role === "ADMIN") return res.status(400).json({ message: "Admin accounts cannot be deleted" });

  await sequelize.transaction(async (transaction) => {
    const vendor = await Vendor.findOne({ where: { userId: user.id }, transaction });
    if (vendor) {
      await Review.destroy({ where: { vendorId: vendor.id }, transaction });
      await Order.destroy({ where: { vendorId: vendor.id }, transaction });
      await Offering.destroy({ where: { vendorId: vendor.id }, transaction });
      await vendor.destroy({ transaction });
    }
    await Review.destroy({ where: { userId: user.id }, transaction });
    await Order.destroy({ where: { userId: user.id }, transaction });
    await user.destroy({ transaction });
  });
  return res.json({ message: "User deleted" });
};

export const analytics = async (_req: Request, res: Response) => {
  const [users, vendors, verifiedVendors, offerings, orders, reviews, statusCounts, revenue] =
    await Promise.all([
      User.count(),
      Vendor.count(),
      Vendor.count({ where: { isVerified: true } }),
      Offering.count({ where: { isAvailable: true } }),
      Order.count(),
      Review.count(),
      Order.findAll({ attributes: ["status", [fn("COUNT", col("id")), "count"]], group: ["status"], raw: true }),
      Order.sum("totalAmount", { where: { status: "COMPLETED" } }),
    ]);

  return res.json({
    users,
    vendors,
    verifiedVendors,
    pendingVendors: vendors - verifiedVendors,
    offerings,
    orders,
    reviews,
    ordersByStatus: (statusCounts as any[]).reduce((acc, r) => ({ ...acc, [r.status]: Number(r.count) }), {}),
    completedRevenue: Number(revenue || 0),
  });
};
