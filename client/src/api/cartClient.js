import api from "./axiosInstance.js";

export async function getCart() {
  const { data } = await api.get("/cart");
  return data;
}

export async function addToCart(productId, quantity = 1, prescription = undefined, variant = undefined) {
  const payload = { productId, quantity };
  if (prescription) payload.prescription = prescription;
  if (variant)       payload.variant      = variant;
  const { data } = await api.post("/cart", payload);
  return data;
}

export async function updateCartItem(itemId, quantity) {
  const { data } = await api.put(`/cart/${itemId}`, { quantity });
  return data;
}

export async function removeCartItem(itemId) {
  const { data } = await api.delete(`/cart/${itemId}`);
  return data;
}

export async function clearCartApi() {
  const { data } = await api.delete("/cart");
  return data;
}

export async function applyCoupon(couponCode) {
  const { data } = await api.post("/cart/coupon", { couponCode });
  return data;
}

export async function removeCoupon() {
  const { data } = await api.delete("/cart/coupon");
  return data;
}

export async function getActiveCoupons() {
  const { data } = await api.get("/coupons/active");
  return data;
}
