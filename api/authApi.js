import axiosClient from "./axiosClient";

const authApi = {
  register(data) {
    return axiosClient.post("/api/auth/register", data);
  },

  login(data) {
    return axiosClient.post("/api/auth/login", data);
  },

  verifyOTP(data) {
    return axiosClient.post("/api/auth/verify-otp", data);
  },
};

export default authApi;