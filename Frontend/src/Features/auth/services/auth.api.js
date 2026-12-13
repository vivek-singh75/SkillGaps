import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,
});

export async function register(username, email, password) {
  const response = await api.post("/api/auth/register", {
    username,
    email,
    password,
  });

  return response.data;
}

export async function resendEmail(email) {
  try {
    const response = await api.post("/api/auth/resendEmail", {
      email,
    });

    return response.data;
  } catch (error) {
    console.error("Error in resend email:", error);
    throw error;
  }
}

// ==================
// Reset Password Flow
// ==================

export async function verifyEmailForOTP(email) {
  try {
    const response = await api.post("/api/reset/verifyEmail", {
      email,
    });

    return response.data;
  } catch (error) {
    console.error("Error in verify email for OTP:", error);
    throw error;
  }
}

export async function verifyOTP(email, otp) {
  try {
    const response = await api.post("/api/reset/verifyOTP", {
      email,
      otp,
    });

    return response.data;
  } catch (error) {
    console.error("Error in verify OTP:", error);
    throw error;
  }
}

export async function resendOTP(email) {
  try {
    const response = await api.post("/api/reset/resendOTP", {
      email,
    });

    return response.data;
  } catch (error) {
    console.error("Error in resend OTP:", error);
    throw error;
  }
}

export async function updatePassword(resetToken, email, newPassword) {
  try {
    const response = await api.patch("/api/reset/updatePassword", {
      resetToken,
      email,
      newPassword,
    });

    return response.data;
  } catch (error) {
    console.error("Error in update password:", error);
    throw error;
  }
}

// ==================
// Auth & Account Flow
// ==================

export async function verifyEmail(token) {
  try {
    const response = await api.get(
      `/api/auth/verifyEmail?token=${encodeURIComponent(token)}`
    );

    return response.data;
  } catch (error) {
    console.error("Error in verify email:", error);
    throw error;
  }
}

export async function login(email, password) {
  try {
    const response = await api.post("/api/auth/login", {
      email,
      password,
    });

    return response.data;
  } catch (error) {
    console.error("Error in login API call:", error);
    throw error;
  }
}

export async function logout() {
  try {
    const response = await api.get("/api/auth/logout");

    return response.data;
  } catch (error) {
    console.error("Error in logout API call:", error);
    throw error;
  }
}

export async function getMe() {
  const response = await api.get("/api/auth/getMe");
  return response.data;
}

export async function updateUserDetails(updatDetails) {
  const response = await api.patch("/api/auth/updatDetails", {
    username: updatDetails.username,
    email: updatDetails.email,
  });

  return response.data;
}

export async function updateUserPassword(passwordData) {
  const response = await api.patch("/api/auth/updatepass", {
    currentPassword: passwordData.currentPassword,
    confirmPassword: passwordData.confirmPassword,
    newPassword: passwordData.newPassword,
  });

  return response.data;
}

export async function deleteAccount(deletePassword) {
  const response = await api.delete("/api/auth/delete", {
    data: {
      password: deletePassword,
    },
  });

  return response.data;
}