import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

interface CategoryAttributes {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  icon?: string | null;
}

type CategoryCreation = Optional<CategoryAttributes, "id" | "description" | "icon">;

export class Category extends Model<CategoryAttributes, CategoryCreation> implements CategoryAttributes {
  declare id: number;
  declare name: string;
  declare slug: string;
  declare description: string | null;
  declare icon: string | null;
}

Category.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    name: { type: DataTypes.STRING(100), allowNull: false, unique: true },
    slug: { type: DataTypes.STRING(100), allowNull: false, unique: true },
    description: { type: DataTypes.STRING(255), allowNull: true },
    icon: { type: DataTypes.STRING(50), allowNull: true },
  },
  { sequelize, tableName: "categories" }
);
