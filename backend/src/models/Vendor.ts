import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

interface VendorAttributes {
  id: number;
  userId: number;
  categoryId: number;
  businessName: string;
  description?: string | null;
  address: string;
  city: string;
  latitude?: number | null;
  longitude?: number | null;
  phone?: string | null;
  isVerified: boolean;
}

type VendorCreation = Optional<
  VendorAttributes,
  "id" | "description" | "latitude" | "longitude" | "phone" | "isVerified"
>;

export class Vendor extends Model<VendorAttributes, VendorCreation> implements VendorAttributes {
  declare id: number;
  declare userId: number;
  declare categoryId: number;
  declare businessName: string;
  declare description: string | null;
  declare address: string;
  declare city: string;
  declare latitude: number | null;
  declare longitude: number | null;
  declare phone: string | null;
  declare isVerified: boolean;
}

Vendor.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    userId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, unique: true },
    categoryId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    businessName: { type: DataTypes.STRING(150), allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: true },
    address: { type: DataTypes.STRING(255), allowNull: false },
    city: { type: DataTypes.STRING(100), allowNull: false },
    latitude: { type: DataTypes.DECIMAL(10, 7), allowNull: true },
    longitude: { type: DataTypes.DECIMAL(10, 7), allowNull: true },
    phone: { type: DataTypes.STRING(20), allowNull: true },
    isVerified: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  },
  { sequelize, tableName: "vendors" }
);
