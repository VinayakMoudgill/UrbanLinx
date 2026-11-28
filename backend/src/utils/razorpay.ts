import Razorpay from "razorpay";
import crypto from "crypto";

let client: Razorpay | null = null;

export const isRazorpayConfigured = () =>
  Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);

export const getRazorpay = () => {
  if (!isRazorpayConfigured()) throw new Error("Razorpay is not configured");
  if (!client) {
    client = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID as string,
      key_secret: process.env.RAZORPAY_KEY_SECRET as string,
    });
  }
  return client;
};

export const createRazorpayOrder = async (amountInr: number, receipt: string) => {
  const rp = getRazorpay();
  return rp.orders.create({
    amount: Math.round(amountInr * 100),
    currency: "INR",
    receipt,
  });
};

export const verifyRazorpaySignature = (orderId: string, paymentId: string, signature: string) => {
  const expected = crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET as string)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");
  return expected === signature;
};
