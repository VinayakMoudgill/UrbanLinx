import dotenv from "dotenv";
dotenv.config();
import bcrypt from "bcryptjs";
import { sequelize, User, Category, Vendor, Offering } from "./models";

const run = async () => {
  await sequelize.authenticate();
  await sequelize.sync();

  const hash = (p: string) => bcrypt.hash(p, 10);

  const [admin] = await User.findOrCreate({
    where: { email: "admin@urbanlinx.local" },
    defaults: { name: "Admin", email: "admin@urbanlinx.local", password: await hash("admin123"), role: "ADMIN" },
  });

  const categoryData = [
    { name: "Plumbing", slug: "plumbing", icon: "🔧", description: "Repairs, fittings and installations" },
    { name: "Electrician", slug: "electrician", icon: "⚡", description: "Wiring, appliances and lighting" },
    { name: "Groceries", slug: "groceries", icon: "🥬", description: "Fresh produce and daily essentials" },
    { name: "Bakery", slug: "bakery", icon: "🎂", description: "Breads, cakes and pastries" },
    { name: "Home Cleaning", slug: "home-cleaning", icon: "🧹", description: "Deep cleaning and housekeeping" },
    { name: "Tailoring", slug: "tailoring", icon: "🧵", description: "Stitching and alterations" },
  ];
  const categories: Record<string, Category> = {};
  for (const c of categoryData) {
    const [cat] = await Category.findOrCreate({ where: { slug: c.slug }, defaults: c });
    if (cat.icon !== c.icon) await cat.update({ icon: c.icon });
    categories[c.slug] = cat;
  }

  const vendorSeeds = [
    {
      user: { name: "Ravi Plumbing Works", email: "ravi@urbanlinx.local" },
      vendor: {
        businessName: "Ravi Plumbing Works",
        categorySlug: "plumbing",
        description: "20 years of trusted plumbing service in Patiala.",
        address: "Shop 12, Leela Bhawan Market",
        city: "Patiala",
        latitude: 30.3398,
        longitude: 76.3869,
        phone: "9876500001",
      },
      offerings: [
        { name: "Tap / Faucet Repair", type: "SERVICE", price: 299, description: "Fix leaking or broken taps" },
        { name: "Bathroom Fitting Installation", type: "SERVICE", price: 1499, description: "Complete fitting install" },
        { name: "PVC Pipe (10 ft)", type: "PRODUCT", price: 350, description: "High quality PVC pipe" },
      ],
    },
    {
      user: { name: "Sharma Bakers", email: "sharma@urbanlinx.local" },
      vendor: {
        businessName: "Sharma Bakers",
        categorySlug: "bakery",
        description: "Fresh cakes and breads baked daily.",
        address: "Near Tripuri Chowk",
        city: "Patiala",
        latitude: 30.3319,
        longitude: 76.4033,
        phone: "9876500002",
      },
      offerings: [
        { name: "Chocolate Truffle Cake (1kg)", type: "PRODUCT", price: 650, description: "Rich chocolate cake" },
        { name: "Whole Wheat Bread", type: "PRODUCT", price: 45, description: "Freshly baked, 400g" },
        { name: "Custom Cake Order", type: "SERVICE", price: 1200, description: "Design your own cake, 2 day notice" },
      ],
    },
    {
      user: { name: "SparkFix Electricals", email: "sparkfix@urbanlinx.local" },
      vendor: {
        businessName: "SparkFix Electricals",
        categorySlug: "electrician",
        description: "Certified electricians for home and office.",
        address: "Model Town, Sector 4",
        city: "Patiala",
        latitude: 30.3489,
        longitude: 76.3742,
        phone: "9876500003",
      },
      offerings: [
        { name: "Fan Installation", type: "SERVICE", price: 249, description: "Ceiling fan install" },
        { name: "Wiring Inspection", type: "SERVICE", price: 499, description: "Full home wiring check" },
        { name: "LED Bulb 9W (Pack of 4)", type: "PRODUCT", price: 320, description: "Energy efficient" },
      ],
    },
  ];

  for (const s of vendorSeeds) {
    const [u] = await User.findOrCreate({
      where: { email: s.user.email },
      defaults: { ...s.user, password: await hash("vendor123"), role: "VENDOR" },
    });
    const { categorySlug, ...vdata } = s.vendor;
    const [v] = await Vendor.findOrCreate({
      where: { userId: u.id },
      defaults: { ...vdata, userId: u.id, categoryId: categories[categorySlug].id, isVerified: true },
    });
    for (const o of s.offerings) {
      await Offering.findOrCreate({
        where: { vendorId: v.id, name: o.name },
        defaults: { ...o, type: o.type as "PRODUCT" | "SERVICE", vendorId: v.id, categoryId: v.categoryId },
      });
    }
  }

  await User.findOrCreate({
    where: { email: "customer@urbanlinx.local" },
    defaults: {
      name: "Demo Customer",
      email: "customer@urbanlinx.local",
      password: await hash("customer123"),
      role: "CUSTOMER",
      address: "Thapar University, Patiala",
      phone: "9876500010",
    },
  });

  console.log("Seed complete.");
  console.log("Admin:    admin@urbanlinx.local / admin123");
  console.log("Vendor:   ravi@urbanlinx.local / vendor123");
  console.log("Customer: customer@urbanlinx.local / customer123");
  await sequelize.close();
};

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
