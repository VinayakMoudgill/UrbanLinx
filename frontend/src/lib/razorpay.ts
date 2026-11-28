import { api } from "./api";

declare global {
  interface Window {
    Razorpay: any;
  }
}

const loadScript = () =>
  new Promise<boolean>((resolve) => {
    if (typeof window === "undefined") return resolve(false);
    if (window.Razorpay) return resolve(true);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });

export async function payForOrder(orderId: number, user: { name: string; email: string; phone?: string | null }) {
  const ok = await loadScript();
  if (!ok) throw new Error("Could not load Razorpay checkout");

  const init = await api<{ keyId: string; razorpayOrderId: string; amount: number; currency: string }>(
    `/orders/${orderId}/pay`,
    { method: "POST" }
  );

  return new Promise<void>((resolve, reject) => {
    const rzp = new window.Razorpay({
      key: init.keyId,
      amount: init.amount,
      currency: init.currency,
      name: "UrbanLinx",
      description: `Order #${orderId}`,
      order_id: init.razorpayOrderId,
      prefill: { name: user.name, email: user.email, contact: user.phone || "" },
      theme: { color: "#2d6849" },
      handler: async (resp: any) => {
        try {
          await api(`/orders/${orderId}/verify-payment`, { method: "POST", body: resp });
          resolve();
        } catch (e) {
          reject(e);
        }
      },
      modal: { ondismiss: () => reject(new Error("Payment cancelled")) },
    });
    rzp.open();
  });
}
