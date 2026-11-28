import { Request, Response } from "express";
import { Op } from "sequelize";
import { Offering, Vendor, Category } from "../models";

const offeringInclude = [
  { model: Vendor, as: "vendor", attributes: ["id", "businessName", "city", "isVerified", "latitude", "longitude"] },
  { model: Category, as: "category" },
];

export const listOfferings = async (req: Request, res: Response) => {
  const { categoryId, vendorId, type, q, minPrice, maxPrice } = req.query;
  const where: any = { isAvailable: true };
  if (categoryId) where.categoryId = Number(categoryId);
  if (vendorId) where.vendorId = Number(vendorId);
  if (type === "PRODUCT" || type === "SERVICE") where.type = type;
  if (q) where.name = { [Op.like]: `%${q}%` };
  if (minPrice || maxPrice) {
    where.price = {};
    if (minPrice) where.price[Op.gte] = Number(minPrice);
    if (maxPrice) where.price[Op.lte] = Number(maxPrice);
  }

  const offerings = await Offering.findAll({
    where,
    include: [
      { ...offeringInclude[0], where: { isVerified: true } },
      offeringInclude[1],
    ],
    order: [["createdAt", "DESC"]],
  });
  return res.json({ offerings });
};

export const getOffering = async (req: Request, res: Response) => {
  const offering = await Offering.findByPk(req.params.id, { include: offeringInclude });
  // Hidden offerings and offerings of unverified vendors are not public
  if (!offering || !offering.isAvailable || !(offering as any).vendor?.isVerified) {
    return res.status(404).json({ message: "Offering not found" });
  }
  return res.json({ offering });
};

const validPrice = (p: unknown) => p !== "" && p !== null && Number.isFinite(Number(p)) && Number(p) >= 0;

const validCategory = async (id: unknown) => id === undefined || id === null || Boolean(await Category.findByPk(Number(id)));

const getOwnedVendor = async (userId: number) => Vendor.findOne({ where: { userId } });

export const createOffering = async (req: Request, res: Response) => {
  const vendor = await getOwnedVendor(req.user!.id);
  if (!vendor) return res.status(404).json({ message: "No vendor profile" });

  const { name, description, type, price, imageUrl, categoryId } = req.body;
  if (!name || !type || price === undefined) {
    return res.status(400).json({ message: "name, type and price are required" });
  }
  if (type !== "PRODUCT" && type !== "SERVICE") {
    return res.status(400).json({ message: "type must be PRODUCT or SERVICE" });
  }
  if (!validPrice(price)) return res.status(400).json({ message: "price must be a non-negative number" });
  if (!(await validCategory(categoryId))) return res.status(400).json({ message: "Invalid categoryId" });
  const offering = await Offering.create({
    vendorId: vendor.id,
    categoryId: categoryId ?? vendor.categoryId,
    name,
    description,
    type,
    price: Number(price),
    imageUrl,
  });
  return res.status(201).json({ offering });
};

export const updateOffering = async (req: Request, res: Response) => {
  const vendor = await getOwnedVendor(req.user!.id);
  if (!vendor) return res.status(404).json({ message: "No vendor profile" });

  const offering = await Offering.findByPk(req.params.id);
  if (!offering) return res.status(404).json({ message: "Offering not found" });
  if (offering.vendorId !== vendor.id) return res.status(403).json({ message: "Not your offering" });

  const { name, description, type, price, imageUrl, isAvailable, categoryId } = req.body;
  if (type !== undefined && type !== "PRODUCT" && type !== "SERVICE") {
    return res.status(400).json({ message: "type must be PRODUCT or SERVICE" });
  }
  if (price !== undefined && !validPrice(price)) {
    return res.status(400).json({ message: "price must be a non-negative number" });
  }
  if (!(await validCategory(categoryId))) return res.status(400).json({ message: "Invalid categoryId" });
  await offering.update({
    name: name ?? offering.name,
    description: description ?? offering.description,
    type: type ?? offering.type,
    price: price !== undefined ? Number(price) : offering.price,
    imageUrl: imageUrl ?? offering.imageUrl,
    isAvailable: isAvailable ?? offering.isAvailable,
    categoryId: categoryId ?? offering.categoryId,
  });
  return res.json({ offering });
};

export const deleteOffering = async (req: Request, res: Response) => {
  const vendor = await getOwnedVendor(req.user!.id);
  if (!vendor) return res.status(404).json({ message: "No vendor profile" });

  const offering = await Offering.findByPk(req.params.id);
  if (!offering) return res.status(404).json({ message: "Offering not found" });
  if (offering.vendorId !== vendor.id) return res.status(403).json({ message: "Not your offering" });

  await offering.update({ isAvailable: false });
  return res.json({ message: "Offering removed" });
};
