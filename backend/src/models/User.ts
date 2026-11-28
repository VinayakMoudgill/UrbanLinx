import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

export type UserRole = "CUSTOMER" | "VENDOR" | "ADMIN";

interface UserAttributes {
  id: number;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  phone?: string | null;
  address?: string | null;
  refreshToken?: string | null;
}

type UserCreation = Optional<UserAttributes, "id" | "phone" | "address" | "refreshToken">;

export class User extends Model<UserAttributes, UserCreation> implements UserAttributes {
  declare id: number;
  declare name: string;
  declare email: string;
  declare password: string;
  declare role: UserRole;
  declare phone: string | null;
  declare address: string | null;
  declare refreshToken: string | null;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;

  toSafeJSON() {
    const { password, refreshToken, ...rest } = this.get({ plain: true }) as any;
    return rest;
  }
}

User.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    name: { type: DataTypes.STRING(100), allowNull: false },
    email: { type: DataTypes.STRING(150), allowNull: false, unique: true, validate: { isEmail: true } },
    password: { type: DataTypes.STRING(255), allowNull: false },
    role: { type: DataTypes.ENUM("CUSTOMER", "VENDOR", "ADMIN"), allowNull: false, defaultValue: "CUSTOMER" },
    phone: { type: DataTypes.STRING(20), allowNull: true },
    address: { type: DataTypes.STRING(255), allowNull: true },
    refreshToken: { type: DataTypes.TEXT, allowNull: true },
  },
  { sequelize, tableName: "users" }
);
