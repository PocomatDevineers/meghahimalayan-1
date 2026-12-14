import api from "./axiosInstance.js";

export async function getBusinessSettings() {
  const { data } = await api.get("/business-settings");
  return data;
}

export async function updateBusinessSettings(settingsData) {
  const { data } = await api.put("/admin/business-settings", settingsData);
  return data;
}
