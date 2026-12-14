import api from "./axiosInstance.js";

export async function updateProfile({ name, email, phone, avatar }) {
  const { data } = await api.put("/me/update", { name, email, phone, avatar });
  return data;
}

export async function getProfile() {
  const { data } = await api.get("/me");
  return data;
}

export async function updatePassword({ currentPassword, newPassword }) {
  const { data } = await api.put("/password/update", {
    oldPassword: currentPassword,
    newPassword,
  });
  return data;
}
