import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

interface ReviewAttributes {
  id: number;
  orderId: number;
  userId: number;
  vendorId: number;
  rating: number;
  comment?: string | null;
}

type ReviewCreation = Optional<ReviewAttributes, "id" | "comment">;

export class Review extends Model<ReviewAttributes, ReviewCreation> implements ReviewAttributes {
  declare id: number;
  declare orderId: number;
  declare userId: number;
  declare vendorId: number;
  declare rating: number;
  declare comment: string | null;
}

Review.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    orderId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, unique: true },
    userId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    vendorId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    rating: { type: DataTypes.TINYINT.UNSIGNED, allowNull: false, validate: { min: 1, max: 5 } },
    comment: { type: DataTypes.TEXT, allowNull: true },
  },
  { sequelize, tableName: "reviews" }
);
