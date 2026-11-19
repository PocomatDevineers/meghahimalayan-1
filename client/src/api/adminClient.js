import api from "./axiosInstance.js";

const get  = (url, params)  => api.get(url,  { params }).then((r) => r.data);
const post = (url, body)    => api.post(url, body).then((r) => r.data);
const put  = (url, body)    => api.put(url,  body).then((r) => r.data);
const del  = (url, body)    => api.delete(url, body ? { data: body } : undefined).then((r) => r.data);
const patch = (url, body)   => api.patch(url, body).then((r) => r.data);

// ── Dashboard / Analytics ────────────────────────────────────────────────────
export const getDashboardStats = () => get("/admin/dashboard");
export const getAnalytics      = () => get("/admin/analytics");
export const getTopCustomers   = () => get("/admin/customers/top");

// ── Orders ───────────────────────────────────────────────────────────────────
export const getAllOrders = (page = 1, limit = 100, status) => {
  const params = { page, limit };
  if (status && status !== "All") params.status = status;
  return get("/admin/orders", params);
};
export const getAdminOrder    = (id)           => get(`/admin/order/${id}`);
export const updateOrderStatus = (id, status)  => put(`/admin/order/${id}`, { status });
export const deleteOrder       = (id)          => del(`/admin/order/${id}`);

// ── Products ─────────────────────────────────────────────────────────────────
export const getAdminProducts = (page, limit, filters = {}) => {
  const params = {};
  if (page  !== undefined) params.page  = page;
  if (limit !== undefined) params.limit = limit;
  if (filters.category && filters.category !== "All") params.category = filters.category;
  if (filters.keyword) params.keyword = filters.keyword;
  return get("/admin/products", params);
};
export const createProduct = (productData)        => post("/admin/product/create", productData);
export const updateProduct = (id, productData)    => put(`/admin/product/${id}`,   productData);
export const deleteProduct = (id)                 => del(`/admin/product/${id}`);

// ── Users ─────────────────────────────────────────────────────────────────────
export const getUsers = (page, limit) => {
  const params = {};
  if (page  !== undefined) params.page  = page;
  if (limit !== undefined) params.limit = limit;
  return get("/admin/users", params);
};
export const getSingleUser  = (id)        => get(`/admin/user/${id}`);
export const updateUserRole = (id, role)  => put(`/admin/user/${id}`, { role });
export const deleteUser     = (id)        => del(`/admin/user/${id}`);

// ── Coupons ───────────────────────────────────────────────────────────────────
export const getCoupons    = ()                  => get("/admin/coupons");
export const createCoupon  = (couponData)        => post("/admin/coupons",        couponData);
export const updateCoupon  = (id, couponData)    => put(`/admin/coupon/${id}`,    couponData);
export const deleteCoupon  = (id)                => del(`/admin/coupon/${id}`);

// ── Messages ─────────────────────────────────────────────────────────────────
export const getMessages          = ()            => get("/admin/messages");
export const updateMessageStatus  = (id, status)  => put(`/admin/message/${id}`, { status });
export const deleteMessage        = (id)          => del(`/admin/message/${id}`);

// ── Returns ───────────────────────────────────────────────────────────────────
export const getAllReturns       = (params = {})  => get("/admin/returns", params);
export const getAdminReturnById = (id)            => get(`/admin/returns/${id}`);
export const updateReturnStatus = (id, payload)   => put(`/admin/returns/${id}`,        payload);
export const processReturnRefund = (id, payload)  => put(`/admin/returns/${id}/refund`, payload);
export const deleteReturn        = (id)           => del(`/admin/returns/${id}`);

// ── Bank Transfer Review ─────────────────────────────────────────────────────
// Backend expects { approve: boolean, note } — see paymentController.js
export const reviewBankTransfer = (id, approve, note = "") =>
  patch(`/payment/bank-transfer/${id}/review`, { approve, note });

// ── Media Library ─────────────────────────────────────────────────────────────
export const getMediaFolders   = (path = "")          => get("/admin/media/folders", { path });
export const createMediaFolder = (path)                => post("/admin/media/folders",       { path });
export const deleteMediaFolder = (path)                => del("/admin/media/folders",        { path });
export const getMediaAssets    = (folder = "", cursor = "") => {
  const params = { folder };
  if (cursor) params.cursor = cursor;
  return get("/admin/media/assets", params);
};
export const uploadMediaAssets = (folder, images)      => post("/admin/media/assets",        { folder, images });
export const deleteMediaAsset  = (publicId)            => del("/admin/media/assets",         { publicId });
export const moveMediaAsset    = (publicId, toFolder)  => put("/admin/media/assets/move",    { publicId, toFolder });
