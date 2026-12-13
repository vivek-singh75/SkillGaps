import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { useAuth } from "../hooks/useAuth";
import Loading from "../components/loadingAnimation/Loading";
import "../../../style/Register.scss";

// =====================================
// REGISTER COMPONENT
// =====================================

const Register = () => {
  const {
    loading,
    handleRegister,
    handleResendEmail
  } = useAuth();

  // =====================================
  // REGISTER STATES
  // =====================================

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [registerError, setRegisterError] = useState("");
  const [registerMessage, setRegisterMessage] = useState("");

  // =====================================
  // RESEND EMAIL STATES
  // =====================================

  const [showResendPopup, setShowResendPopup] = useState(false);
  const [resendEmail, setResendEmail] = useState("");
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState("");
  const [resendError, setResendError] = useState("");
  const [remainingResends, setRemainingResends] = useState(3);
  const [cooldown, setCooldown] = useState(0);

  // =====================================
  // COOLDOWN TIMER
  // =====================================

  useEffect(() => {
    if (cooldown <= 0) {
      return;
    }

    const timer = setInterval(() => {
      setCooldown((previous) => {
        if (previous <= 1) {
          clearInterval(timer);
          return 0;
        }
        return previous - 1;
      });
    }, 1000);

    return () => {
      clearInterval(timer);
    };
  }, [cooldown]);

  // =====================================
  // REGISTER FORM
  // =====================================

  const formHandler = async (e) => {
    e.preventDefault();

    if (loading) {
      return;
    }

    setRegisterError("");
    setRegisterMessage("");

    const cleanUsername = username.trim();
    const cleanEmail = email.trim();
    const cleanPassword = password.trim();

    // =====================================
    // USERNAME VALIDATION
    // =====================================

    if (!cleanUsername) {
      setRegisterError("Please enter your username.");
      return;
    }

    if (cleanUsername.length < 3) {
      setRegisterError("Username must be at least 3 characters.");
      return;
    }

    if (cleanUsername.length > 20) {
      setRegisterError("Username must not exceed 20 characters.");
      return;
    }

    // =====================================
    // EMAIL VALIDATION
    // =====================================

    if (!cleanEmail) {
      setRegisterError("Please enter your email.");
      return;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(cleanEmail)) {
      setRegisterError("Please enter a valid email address.");
      return;
    }

    // =====================================
    // PASSWORD VALIDATION
    // =====================================

    if (!cleanPassword) {
      setRegisterError("Please enter your password.");
      return;
    }

    if (cleanPassword.length < 6) {
      setRegisterError("Password must be at least 6 characters.");
      return;
    }

    // =====================================
    // REGISTER
    // =====================================

    try {
      const response = await handleRegister({
        username: cleanUsername,
        email: cleanEmail,
        password: cleanPassword
      });

      setRegisterMessage(
        response?.message ||
          "Account created successfully. Please check your email and verify your account."
      );
    } catch (error) {
      console.error("Registration failed:", error);

      setRegisterError(
        error?.response?.data?.message ||
          error?.message ||
          "Registration failed. Please try again."
      );
    }
  };

  // =====================================
  // OPEN RESEND POPUP
  // =====================================

  const openResendPopup = () => {
    setResendEmail(email);
    setResendMessage("");
    setResendError("");
    setShowResendPopup(true);
  };

  // =====================================
  // CLOSE RESEND POPUP
  // =====================================

  const closeResendPopup = () => {
    if (resending) {
      return;
    }

    setShowResendPopup(false);
    setResendMessage("");
    setResendError("");
  };

  // =====================================
  // RESEND EMAIL
  // =====================================

  const resendHandler = async (e) => {
    e.preventDefault();

    if (resending || cooldown > 0) {
      return;
    }

    if (remainingResends <= 0) {
      setResendError("You have reached the maximum resend limit.");
      return;
    }

    setResendMessage("");
    setResendError("");

    const cleanEmail = resendEmail.trim();

    if (!cleanEmail) {
      setResendError("Please enter your email address.");
      return;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(cleanEmail)) {
      setResendError("Please enter a valid email address.");
      return;
    }

    try {
      setResending(true);

      const response = await handleResendEmail(cleanEmail);

      setResendMessage(
        response?.message || "Verification email sent successfully."
      );

      if (typeof response?.remainingResends === "number") {
        setRemainingResends(response.remainingResends);
      } else {
        setRemainingResends((previous) => Math.max(previous - 1, 0));
      }

      setCooldown(response?.cooldownSeconds || 60);
    } catch (error) {
      console.error("Resend email failed:", error);

      const errorData = error?.response?.data;

      setResendError(
        errorData?.message ||
          "Unable to send verification email. Please try again."
      );

      if (typeof errorData?.remainingSeconds === "number") {
        setCooldown(errorData.remainingSeconds);
      }

      if (typeof errorData?.remainingResends === "number") {
        setRemainingResends(errorData.remainingResends);
      }
    } finally {
      setResending(false);
    }
  };

  // =====================================
  // SHOW AND HIDE PASSWORD
  // =====================================

  const handleShowPass = () => {
    setShowPassword((prev) => !prev);
  };

  // =====================================
  // LOADING
  // =====================================

  if (loading) {
    return (
      <main>
        <Loading />
      </main>
    );
  }

  // =====================================
  // UI
  // =====================================

  return (
    <main>
      <div className="form-Container">
        <h1 className="top-heading">Register</h1>

        {registerError && (
          <p className="resend-error" role="alert">
            {registerError}
          </p>
        )}

        {registerMessage && (
          <p className="resend-success" role="status">
            {registerMessage}
          </p>
        )}

        <form onSubmit={formHandler}>
          {/* USERNAME */}

          <div className="input-group">
            <label htmlFor="username">Username</label>

            <input
              id="username"
              name="username"
              type="text"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                if (registerError) setRegisterError("");
                if (registerMessage) setRegisterMessage("");
              }}
              placeholder="Enter your username"
              autoComplete="username"
              minLength={3}
              maxLength={30}
              required
            />
          </div>

          {/* EMAIL */}

          <div className="input-group">
            <label htmlFor="email">Email</label>

            <input
              id="email"
              name="email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (registerError) setRegisterError("");
                if (registerMessage) setRegisterMessage("");
              }}
              placeholder="Enter your email"
              autoComplete="email"
              required
            />
          </div>

          {/* PASSWORD */}

          <div className="input-group">
            <label htmlFor="password">Password</label>

            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (registerError) setRegisterError("");
                if (registerMessage) setRegisterMessage("");
              }}
              placeholder="Enter your Password"
              autoComplete="new-password"
              minLength={6}
              required
            />

            <button
              type="button"
              className="showHide"
              onClick={handleShowPass}
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>

          {/* REGISTER BUTTON */}

          <button
            type="submit"
            className="button primary-button"
            disabled={loading}
          >
            Register
          </button>
        </form>

        {/* RESEND EMAIL */}

        <div className="resend-section">
          <p>Didn't receive the verification email?</p>

          <button
            type="button"
            className="resend-email-button"
            onClick={openResendPopup}
          >
            Resend Verification Email
          </button>
        </div>

        {/* LOGIN */}

        <p>
          Already have an Account <Link to="/login">Login</Link>
        </p>
      </div>

      {/* ===================================
          RESEND EMAIL MODAL
      =================================== */}

      {showResendPopup && (
        <div
          className="resend-modal-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              closeResendPopup();
            }
          }}
        >
          <div className="resend-modal">
            <button
              type="button"
              className="modal-close"
              onClick={closeResendPopup}
              disabled={resending}
            >
              ×
            </button>

            <h2>Resend Verification Email</h2>

            <p>
              Enter your email address to receive a new verification link.
            </p>

            <form onSubmit={resendHandler}>
              <div className="input-group">
                <label htmlFor="resend-email">Email</label>

                <input
                  id="resend-email"
                  name="resend-email"
                  type="email"
                  value={resendEmail}
                  onChange={(e) => {
                    setResendEmail(e.target.value);
                    setResendError("");
                    setResendMessage("");
                  }}
                  placeholder="Enter your email"
                  autoComplete="email"
                  required
                />
              </div>

              {resendError && (
                <p className="resend-error">{resendError}</p>
              )}

              {resendMessage && (
                <p className="resend-success">{resendMessage}</p>
              )}

              <p className="resend-limit">
                Resends remaining: <strong>{remainingResends}</strong>
              </p>

              {cooldown > 0 && (
                <p className="resend-cooldown">
                  You can resend again in <strong>{cooldown}s</strong>
                </p>
              )}

              <button
                type="submit"
                className="button primary-button"
                disabled={
                  resending ||
                  cooldown > 0 ||
                  remainingResends <= 0
                }
              >
                {resending
                  ? "Sending..."
                  : cooldown > 0
                    ? `Resend in ${cooldown}s`
                    : remainingResends <= 0
                      ? "Resend Limit Reached"
                      : "Send Verification Email"}
              </button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
};

export default Register;