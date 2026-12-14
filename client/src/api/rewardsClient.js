import api from "./axiosInstance.js";

export async function getBalance() {
  const { data } = await api.get("/rewards/balance");
  return data;
}

export async function getCatalog(maxPoints) {
  const params = maxPoints ? { maxPoints } : {};
  const { data } = await api.get("/rewards/catalog", { params });
  return data;
}

// shippingInfo shape: { name, address, city, state, pincode, phoneNo }
export async function redeemProduct(productId, shippingInfo) {
  const { data } = await api.post("/rewards/redeem", { productId, shippingInfo });
  return data;
}

export async function getRedeemPreview(points, subtotal) {
  const { data } = await api.get("/rewards/redeem-preview", {
    params: { points, subtotal },
  });
  return data;
}

export async function getHistory(type) {
  const params = type && type !== "all" ? { type } : {};
  const { data } = await api.get("/rewards/history", { params });
  return data;
}
