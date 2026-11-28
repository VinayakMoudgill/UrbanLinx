import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

export type OrderStatus = "PENDING" | "APPROVED" | "REJECTED" | "COMPLETED" | "CANCELLED";
export type PaymentStatus = "UNPAID" | "PAID" | "FAILED";

interface OrderAttributes {
  id: number;
  userId: number;
  vendorId: number;
  offeringId: number;
  quantity: number;
  totalAmount: number;
  status: OrderStatus;
  scheduledAt?: Date | null;
  notes?: string | null;
  deliveryAddress?: string | null;
  paymentStatus: PaymentStatus;
  razorpayOrderId?: string | null;
  razorpayPaymentId?: string | null;
}

type OrderCreation = Optional<
  OrderAttributes,
  | "id"
  | "quantity"
  | "status"
  | "scheduledAt"
  | "notes"
  | "deliveryAddress"
  | "paymentStatus"
  | "razorpayOrderId"
  | "razorpayPaymentId"
>;

export class Order extends Model<OrderAttributes, OrderCreation> implements OrderAttributes {
  declare id: number;
  declare userId: number;
  declare vendorId: number;
  declare offeringId: number;
  declare quantity: number;
  declare totalAmount: number;
  declare status: OrderStatus;
  declare scheduledAt: Date | null;
  declare notes: string | null;
  declare deliveryAddress: string | null;
  declare paymentStatus: PaymentStatus;
  declare razorpayOrderId: string | null;
  declare razorpayPaymentId: string | null;
}

Order.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    userId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    vendorId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    offeringId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    quantity: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 },
    totalAmount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    status: {
      type: DataTypes.ENUM("PENDING", "APPROVED", "REJECTED", "COMPLETED", "CANCELLED"),
      allowNull: false,
      defaultValue: "PENDING",
    },
    scheduledAt: { type: DataTypes.DATE, allowNull: true },
    notes: { type: DataTypes.TEXT, allowNull: true },
    deliveryAddress: { type: DataTypes.STRING(255), allowNull: true },
    paymentStatus: { type: DataTypes.ENUM("UNPAID", "PAID", "FAILED"), allowNull: false, defaultValue: "UNPAID" },
    razorpayOrderId: { type: DataTypes.STRING(100), allowNull: true },
    razorpayPaymentId: { type: DataTypes.STRING(100), allowNull: true },
  },
  { sequelize, tableName: "orders" }
);
