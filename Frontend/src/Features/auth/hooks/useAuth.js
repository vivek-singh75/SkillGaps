import { useContext, useEffect } from "react";
import { AuthContext } from "../services/auth.context";
import {
  register,
  verifyEmail,
  resendEmail,
  login,
  logout,
  getMe,
  deleteAccount,
  updateUserDetails,
  updateUserPassword,
  resendOTP,
  verifyOTP,
  verifyEmailForOTP,
  updatePassword,
} from "../services/auth.api";

export const useAuth = () => {
  const context = useContext(AuthContext);
  const {
    user,
    setUser,
    loading,
    setLoading,
    startButtonLoading,
    stopButtonLoading,
    isButtonLoading,
  } = context;

  const handleRegister = async ({ username, email, password }) => {
    setLoading(true);
    try {
      const data = await register(username, email, password);
      if (data?.user) {
        setUser(data.user);
      }
      return data;
    } catch (error) {
      console.error("Register error:", error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyEmail = async (token) => {
    setLoading(true);
    try {
      const response = await verifyEmail(token);
      return response;
    } catch (error) {
      console.error("Verify email error:", error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const handleResendEmail = async (email) => {
    setLoading(true);
    try {
      const response = await resendEmail(email);
      return response;
    } catch (error) {
      console.error("Resend email error:", error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async ({ email, password }) => {
    setLoading(true);
    try {
      const data = await login(email, password);
      if (data?.user) {
        setUser(data.user);
      }
      return data;
    } catch (error) {
      console.error("Login error:", error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const getUserAndSet = async () => {
      try {
        const data = await getMe();
        if (data?.user) {
          setUser(data.user);
        } else {
          setUser(null);
        }
      } catch (error) {
        console.error("Error while fetching current user:", error);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    getUserAndSet();
  }, [setUser, setLoading]);

  const handleLogout = async () => {
    setLoading(true);
    try {
      const data = await logout();
      setUser(null);
      return data;
    } catch (error) {
      console.error("Logout error:", error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateUserDetails = async (updatDetails) => {
    setLoading(true);
    try {
      const data = await updateUserDetails(updatDetails);
      if (data?.user) {
        setUser(data.user);
      }
      return data;
    } catch (error) {
      console.error("Update user details error:", error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateUserPassword = async (passwordData) => {
    setLoading(true);
    try {
      const data = await updateUserPassword(passwordData);
      return data;
    } catch (error) {
      console.error("Update user password error:", error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUserAccount = async (deletePassword) => {
    setLoading(true);
    try {
      const data = await deleteAccount(deletePassword);
      setUser(null);
      return data;
    } catch (error) {
      console.error("Delete account error:", error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // =====================
  // Reset Password Flow
  // =====================

  const handleVerifyEmailForOTP = async (email) => {
    setLoading(true);
    try {
      const data = await verifyEmailForOTP(email);
      return data;
    } catch (error) {
      console.error("Verify email for OTP error:", error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTPAuth = async (email, otp) => {
    setLoading(true);
    try {
      const data = await verifyOTP(email, otp);
      return data;
    } catch (error) {
      console.error("Verify OTP error:", error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const handleResendOTP = async (email) => {
    setLoading(true);
    try {
      const data = await resendOTP(email);
      return data;
    } catch (error) {
      console.error("Resend OTP error:", error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePassword = async (resetToken, email, newPassword) => {
    setLoading(true);
    try {
      const data = await updatePassword(resetToken, email, newPassword);
      return data;
    } catch (error) {
      console.error("Reset password error:", error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  return {
    user,
    loading,
    startButtonLoading,
    stopButtonLoading,
    isButtonLoading,
    handleLogin,
    handleRegister,
    handleVerifyEmail,
    handleResendEmail,
    handleLogout,
    handleUpdateUserDetails,
    handleUpdateUserPassword,
    handleDeleteUserAccount,
    handleVerifyEmailForOTP,
    handleVerifyOTPAuth,
    handleResendOTP,
    handleUpdatePassword,
  };
};