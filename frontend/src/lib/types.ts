export type Role = "CUSTOMER" | "VENDOR" | "ADMIN";
export type OrderStatus = "PENDING" | "APPROVED" | "REJECTED" | "COMPLETED" | "CANCELLED";
export type OfferingType = "PRODUCT" | "SERVICE";

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  phone?: string | null;
  address?: string | null;
  vendor?: Vendor | null;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  icon?: string | null;
}

export interface Vendor {
  id: number;
  userId: number;
  categoryId: number;
  businessName: string;
  description?: string | null;
  address: string;
  city: string;
  latitude?: number | string | null;
  longitude?: number | string | null;
  phone?: string | null;
  isVerified: boolean;
  category?: Category;
  user?: { id: number; name: string; email: string; phone?: string };
  offerings?: Offering[];
  reviews?: Review[];
  avgRating?: string | null;
  reviewCount?: number;
  createdAt?: string;
}

export interface Offering {
  id: number;
  vendorId: number;
  categoryId: number;
  name: string;
  description?: string | null;
  type: OfferingType;
  price: number | string;
  imageUrl?: string | null;
  isAvailable: boolean;
  vendor?: Vendor;
  category?: Category;
}

export interface Review {
  id: number;
  orderId: number;
  userId: number;
  vendorId: number;
  rating: number;
  comment?: string | null;
  customer?: { id: number; name: string };
  createdAt?: string;
}

export interface Order {
  id: number;
  userId: number;
  vendorId: number;
  offeringId: number;
  quantity: number;
  totalAmount: number | string;
  status: OrderStatus;
  scheduledAt?: string | null;
  notes?: string | null;
  deliveryAddress?: string | null;
  paymentStatus: "UNPAID" | "PAID" | "FAILED";
  offering?: Offering;
  vendor?: Vendor;
  customer?: { id: number; name: string; email: string; phone?: string };
  review?: Review | null;
  createdAt: string;
}
