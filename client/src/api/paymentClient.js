import api from "./axiosInstance.js";

// POST /api/v1/payment/esewa/initiate  →  { success, url, payload }
export async function initiateEsewaPayment(orderId) {
  const { data } = await api.post("/payment/esewa/initiate", { orderId });
  return data;
}

// POST /api/v1/payment/khalti/initiate  →  { success, paymentUrl, pidx }
export async function initiateKhaltiPayment(orderId) {
  const { data } = await api.post("/payment/khalti/initiate", { orderId });
  return data;
}

// GET /api/v1/payment/bank-transfer/details
export async function getBankTransferDetails() {
  const { data } = await api.get("/payment/bank-transfer/details");
  return data;
}

// POST /api/v1/payment/bank-transfer/submit
export async function submitBankTransfer(payload) {
  const { data } = await api.post("/payment/bank-transfer/submit", payload);
  return data;
}

/**
 * eSewa v2 requires a browser form POST with signed fields.
 * Build a temporary <form> and submit it to navigate to eSewa's page.
 */
export function redirectToEsewa(url, payload) {
  const form = document.createElement("form");
  form.method = "POST";
  form.action = url;

  Object.entries(payload).forEach(([key, value]) => {
    const input = document.createElement("input");
    input.type  = "hidden";
    input.name  = key;
    input.value = value;
    form.appendChild(input);
  });

  document.body.appendChild(form);
  form.submit();
}

/** Khalti is a plain redirect. */
export function redirectToKhalti(paymentUrl) {
  window.location.href = paymentUrl;
}
