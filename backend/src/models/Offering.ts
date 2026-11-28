import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

export type OfferingType = "PRODUCT" | "SERVICE";

interface OfferingAttributes {
  id: number;
  vendorId: number;
  categoryId: number;
  name: string;
  description?: string | null;
  type: OfferingType;
  price: number;
  imageUrl?: string | null;
  isAvailable: boolean;
}

type OfferingCreation = Optional<OfferingAttributes, "id" | "description" | "imageUrl" | "isAvailable">;

export class Offering extends Model<OfferingAttributes, OfferingCreation> implements OfferingAttributes {
  declare id: number;
  declare vendorId: number;
  declare categoryId: number;
  declare name: string;
  declare description: string | null;
  declare type: OfferingType;
  declare price: number;
  declare imageUrl: string | null;
  declare isAvailable: boolean;
}

Offering.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    vendorId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    categoryId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    name: { type: DataTypes.STRING(150), allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: true },
    type: { type: DataTypes.ENUM("PRODUCT", "SERVICE"), allowNull: false },
    price: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    imageUrl: { type: DataTypes.STRING(500), allowNull: true },
    isAvailable: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
  },
  { sequelize, tableName: "offerings" }
);
