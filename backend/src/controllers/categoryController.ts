import { Request, Response } from "express";
import { Category, Vendor, Offering } from "../models";

const slugify = (s: string) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

export const listCategories = async (_req: Request, res: Response) => {
  const categories = await Category.findAll({ order: [["name", "ASC"]] });
  return res.json({ categories });
};

export const createCategory = async (req: Request, res: Response) => {
  const { name, description, icon } = req.body;
  if (!name) return res.status(400).json({ message: "name is required" });
  const slug = slugify(name);
  const existing = await Category.findOne({ where: { slug } });
  if (existing) return res.status(409).json({ message: "Category already exists" });
  const category = await Category.create({ name, slug, description, icon });
  return res.status(201).json({ category });
};

export const updateCategory = async (req: Request, res: Response) => {
  const category = await Category.findByPk(req.params.id);
  if (!category) return res.status(404).json({ message: "Category not found" });
  const { name, description, icon } = req.body;
  await category.update({
    name: name ?? category.name,
    slug: name ? slugify(name) : category.slug,
    description: description ?? category.description,
    icon: icon ?? category.icon,
  });
  return res.json({ category });
};

export const deleteCategory = async (req: Request, res: Response) => {
  const category = await Category.findByPk(req.params.id);
  if (!category) return res.status(404).json({ message: "Category not found" });
  const [vendors, offerings] = await Promise.all([
    Vendor.count({ where: { categoryId: category.id } }),
    Offering.count({ where: { categoryId: category.id } }),
  ]);
  if (vendors || offerings) {
    return res.status(409).json({ message: "Category is in use by vendors or offerings and cannot be deleted" });
  }
  await category.destroy();
  return res.json({ message: "Category deleted" });
};
