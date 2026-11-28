import { Request, Response } from "express";
import { Op, fn, col } from "sequelize";
import { Vendor, User, Category, Offering, Review } from "../models";

const vendorInclude = [
  { model: User, as: "user", attributes: ["id", "name", "email"] },
  { model: Category, as: "category" },
];

export const listVendors = async (req: Request, res: Response) => {
  const { categoryId, city, q } = req.query;
  const where: any = {};
  if (categoryId) where.categoryId = Number(categoryId);
  if (city) where.city = { [Op.like]: `%${city}%` };
  if (q) where.businessName = { [Op.like]: `%${q}%` };
  where.isVerified = true; // unverified vendors are listed only in the admin panel

  const vendors = await Vendor.findAll({
    where,
    include: vendorInclude,
    order: [["businessName", "ASC"]],
  });

  const ids = vendors.map((v) => v.id);
  const ratings = ids.length
    ? await Review.findAll({
        attributes: ["vendorId", [fn("AVG", col("rating")), "avgRating"], [fn("COUNT", col("id")), "count"]],
        where: { vendorId: ids },
        group: ["vendorId"],
        raw: true,
      })
    : [];
  const ratingMap = new Map<number, any>();
  (ratings as any[]).forEach((r) => ratingMap.set(Number(r.vendorId), r));

  return res.json({
    vendors: vendors.map((v) => ({
      ...v.get({ plain: true }),
      avgRating: ratingMap.get(v.id) ? Number(ratingMap.get(v.id).avgRating).toFixed(1) : null,
      reviewCount: ratingMap.get(v.id) ? Number(ratingMap.get(v.id).count) : 0,
    })),
  });
};

export const getVendor = async (req: Request, res: Response) => {
  const vendor = await Vendor.findByPk(req.params.id, {
    include: [
      ...vendorInclude,
      { model: Offering, as: "offerings", where: { isAvailable: true }, required: false },
      {
        model: Review,
        as: "reviews",
        include: [{ model: User, as: "customer", attributes: ["id", "name"] }],
      },
    ],
  });
  if (!vendor) return res.status(404).json({ message: "Vendor not found" });
  return res.json({ vendor });
};

export const registerVendor = async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const existing = await Vendor.findOne({ where: { userId } });
  if (existing) return res.status(409).json({ message: "Vendor profile already exists" });

  const { businessName, categoryId, description, address, city, latitude, longitude, phone } = req.body;
  if (!businessName || !categoryId || !address || !city) {
    return res.status(400).json({ message: "businessName, categoryId, address and city are required" });
  }
  const category = await Category.findByPk(categoryId);
  if (!category) return res.status(400).json({ message: "Invalid categoryId" });

  const vendor = await Vendor.create({
    userId,
    businessName,
    categoryId,
    description,
    address,
    city,
    latitude,
    longitude,
    phone,
  });
  await User.update({ role: "VENDOR" }, { where: { id: userId } });
  return res.status(201).json({ vendor, message: "Vendor registered. Awaiting admin verification. Please log in again." });
};

export const myVendor = async (req: Request, res: Response) => {
  const vendor = await Vendor.findOne({
    where: { userId: req.user!.id },
    include: [...vendorInclude, { model: Offering, as: "offerings" }],
  });
  if (!vendor) return res.status(404).json({ message: "No vendor profile" });
  return res.json({ vendor });
};

export const updateMyVendor = async (req: Request, res: Response) => {
  const vendor = await Vendor.findOne({ where: { userId: req.user!.id } });
  if (!vendor) return res.status(404).json({ message: "No vendor profile" });
  const { businessName, categoryId, description, address, city, latitude, longitude, phone } = req.body;
  await vendor.update({
    businessName: businessName ?? vendor.businessName,
    categoryId: categoryId ?? vendor.categoryId,
    description: description ?? vendor.description,
    address: address ?? vendor.address,
    city: city ?? vendor.city,
    latitude: latitude ?? vendor.latitude,
    longitude: longitude ?? vendor.longitude,
    phone: phone ?? vendor.phone,
  });
  return res.json({ vendor });
};
