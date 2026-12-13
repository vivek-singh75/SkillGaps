import React, { useEffect, useState } from "react";
import { useAuth } from "../hooks/useAuth";
import "../../../style/Profile.scss";
import { useNavigate } from "react-router-dom";

const Profile = () => {
  const navigate = useNavigate();
  const {
    user,
    handleUpdateUserDetails,
    handleUpdateUserPassword,
    handleDeleteUserAccount
  } = useAuth();

  const [isEditing, setIsEditing] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const [profileData, setProfileData] = useState({
    username: user?.username || "",
    email: user?.email || "",
  });

  useEffect(() => {
    if (!isEditing) {
      setProfileData({
        username: user?.username || "",
        email: user?.email || "",
      });
    }
  }, [user, isEditing]);

  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [deletePassword, setDeletePassword] = useState("");
  const [showDeletePassword, setShowDeletePassword] = useState(false);

  // Page & modal feedback states
  const [profileError, setProfileError] = useState("");
  const [profileMessage, setProfileMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [deleteError, setDeleteError] = useState("");

  const username = user?.username || "User";
  const firstLetter = username.charAt(0).toUpperCase();

  const getErrorMessage = (error, fallback) => {
    return (
      error?.response?.data?.message ||
      error?.message ||
      fallback
    );
  };

  /* =====================================================
     PROFILE
  ===================================================== */

  const handleProfileChange = (e) => {
    const { name, value } = e.target;

    setProfileData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (profileError) setProfileError("");
    if (profileMessage) setProfileMessage("");
  };

  const handleEdit = () => {
    setProfileData({
      username: user?.username || "",
      email: user?.email || "",
    });
    setProfileError("");
    setProfileMessage("");
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setProfileData({
      username: user?.username || "",
      email: user?.email || "",
    });
    setProfileError("");
    setProfileMessage("");
    setIsEditing(false);
  };

  const handleSaveProfile = async () => {
    setProfileError("");
    setProfileMessage("");

    const cleanUsername = profileData.username.trim();

    if (!cleanUsername) {
      setProfileError("Please enter a username.");
      return;
    }

    if (cleanUsername.length < 3 || cleanUsername.length > 20) {
      setProfileError("Username must be between 3 and 20 characters.");
      return;
    }

    try {
      const response = await handleUpdateUserDetails({
        ...profileData,
        username: cleanUsername,
      });

      setProfileMessage(
        response?.message || "Profile updated successfully."
      );
      setIsEditing(false);
    } catch (error) {
      console.error("Profile update failed:", error);
      setProfileError(
        getErrorMessage(error, "Failed to update profile. Please try again.")
      );
    }
  };

  /* =====================================================
     PASSWORD
  ===================================================== */

  const handlePasswordChange = (e) => {
    const { name, value } = e.target;

    setPasswordData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (passwordError) setPasswordError("");
    if (passwordMessage) setPasswordMessage("");
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();

    setPasswordError("");
    setPasswordMessage("");

    if (!passwordData.currentPassword) {
      setPasswordError("Please enter your current password.");
      return;
    }

    if (!passwordData.newPassword) {
      setPasswordError("Please enter a new password.");
      return;
    }

    if (passwordData.newPassword.length < 6) {
      setPasswordError("New password must be at least 6 characters.");
      return;
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setPasswordError("New password and confirm password do not match.");
      return;
    }

    try {
      const response = await handleUpdateUserPassword(passwordData);

      setPasswordData({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });

      setPasswordMessage(
        response?.message || "Password changed successfully."
      );
    } catch (error) {
      console.error("Password change failed:", error);
      setPasswordError(
        getErrorMessage(error, "Failed to change password. Please try again.")
      );
    }
  };

  /* =====================================================
     DELETE ACCOUNT
  ===================================================== */

  const openDeleteModal = () => {
    setDeletePassword("");
    setShowDeletePassword(false);
    setDeleteError("");
    setShowDeleteModal(true);
  };

  const closeDeleteModal = () => {
    setDeletePassword("");
    setShowDeletePassword(false);
    setDeleteError("");
    setShowDeleteModal(false);
  };

  const handleDeleteAccount = async () => {
    setDeleteError("");

    if (!deletePassword.trim()) {
      setDeleteError("Please enter your password to delete your account.");
      return;
    }

    try {
      await handleDeleteUserAccount(deletePassword);
      closeDeleteModal();
      navigate("/");
    } catch (error) {
      console.error("Account deletion failed:", error);
      setDeleteError(
        getErrorMessage(
          error,
          "Unable to delete account. Please check your password."
        )
      );
    }
  };

  return (
    <main className="profile-page">
      {/* =================================================
          PAGE HEADER
      ================================================= */}

      <header className="profile-header">
        <span className="profile-label">ACCOUNT SETTINGS</span>

        <h1>
          Your <span>Profile</span>
        </h1>

        <p>Manage your account, security and personal information.</p>
      </header>

      {/* =================================================
          CENTERED CONTENT
      ================================================= */}

      <div className="profile-container">
        {/* =================================================
            PROFILE OVERVIEW
        ================================================= */}

        <section className="profile-card profile-overview">
          <div className="profile-overview-content">
            <div className="profile-avatar">{firstLetter}</div>

            <div className="profile-identity">
              <h2>{username}</h2>

              <p>{user?.email || "No email available"}</p>

              <span className="account-status">
                <span></span>
                Active Account
              </span>
            </div>
          </div>

          {!isEditing && (
            <button
              type="button"
              className="edit-button"
              onClick={handleEdit}
            >
              <span>✎</span>
              Edit Profile
            </button>
          )}
        </section>

        {/* =================================================
            PERSONAL INFORMATION
        ================================================= */}

        <section className="profile-card">
          <div className="card-header">
            <div>
              <h2>Personal Information</h2>

              <p>Update your basic account information.</p>
            </div>
          </div>

          {profileError && (
            <div className="reset-alert reset-error" role="alert">
              {profileError}
            </div>
          )}

          {profileMessage && (
            <div className="reset-alert reset-success" role="status">
              {profileMessage}
            </div>
          )}

          <div className="profile-fields">
            {/* USERNAME */}

            <div className="input-group">
              <label htmlFor="username">Username</label>

              {isEditing ? (
                <input
                  id="username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  value={profileData.username}
                  onChange={handleProfileChange}
                  placeholder="Enter username"
                />
              ) : (
                <div className="readonly-field">
                  {user?.username || "Not available"}
                </div>
              )}
            </div>

            {/* EMAIL */}

            <div className="input-group">
              <label htmlFor="email">
                Email Address <b>(Change Not Allowed)</b>
              </label>

              {isEditing ? (
                <input
                  disabled
                  id="email"
                  name="email"
                  type="email"
                  value={profileData.email}
                  onChange={handleProfileChange}
                  placeholder="Enter email"
                />
              ) : (
                <div className="readonly-field">
                  {user?.email || "Not available"}
                </div>
              )}
            </div>
          </div>

          {isEditing && (
            <div className="form-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={handleCancelEdit}
              >
                Cancel
              </button>

              <button
                type="button"
                className="primary-button"
                onClick={handleSaveProfile}
              >
                Save Changes
              </button>
            </div>
          )}
        </section>

        {/* =================================================
            PASSWORD & SECURITY
        ================================================= */}

        <section className="profile-card">
          <div className="card-header security-header">
            <div className="section-icon">🔒</div>

            <div>
              <h2>Password & Security</h2>

              <p>Change your password to keep your account secure.</p>
            </div>
          </div>

          {passwordError && (
            <div className="reset-alert reset-error" role="alert">
              {passwordError}
            </div>
          )}

          {passwordMessage && (
            <div className="reset-alert reset-success" role="status">
              {passwordMessage}
            </div>
          )}

          <form
            className="password-form"
            onSubmit={handleChangePassword}
          >
            <input
              type="text"
              name="username"
              value={user?.email || user?.username || ""}
              autoComplete="username"
              readOnly
              tabIndex={-1}
              aria-hidden="true"
              style={{ display: "none" }}
            />

            {/* CURRENT PASSWORD */}

            <div className="input-group">
              <label htmlFor="currentPassword">Current Password</label>

              <div className="password-wrapper">
                <input
                  id="currentPassword"
                  name="currentPassword"
                  type={showPassword ? "text" : "password"}
                  value={passwordData.currentPassword}
                  onChange={handlePasswordChange}
                  placeholder="Enter current password"
                  autoComplete="current-password"
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            {/* NEW PASSWORD */}

            <div className="input-group">
              <label htmlFor="newPassword">New Password</label>

              <input
                id="newPassword"
                name="newPassword"
                type={showPassword ? "text" : "password"}
                value={passwordData.newPassword}
                onChange={handlePasswordChange}
                placeholder="Enter new password"
                autoComplete="new-password"
              />

              <span className="input-hint">Minimum 6 characters.</span>
            </div>

            {/* CONFIRM PASSWORD */}

            <div className="input-group">
              <label htmlFor="confirmPassword">Confirm New Password</label>

              <input
                id="confirmPassword"
                name="confirmPassword"
                type={showPassword ? "text" : "password"}
                value={passwordData.confirmPassword}
                onChange={handlePasswordChange}
                placeholder="Confirm new password"
                autoComplete="new-password"
              />
            </div>

            <div className="password-actions">
              <button
                type="submit"
                className="primary-button"
              >
                Change Password
              </button>
            </div>
          </form>
        </section>

        {/* =================================================
            DANGER ZONE
        ================================================= */}

        <section className="danger-zone">
          <div className="danger-content">
            <div className="danger-icon">!</div>

            <div>
              <h2>Delete Account</h2>

              <p>
                Permanently delete your account and all associated interview
                reports and data.
              </p>
            </div>
          </div>

          <button
            type="button"
            className="delete-button"
            onClick={openDeleteModal}
          >
            Delete Account
          </button>
        </section>
      </div>

      {/* =================================================
          DELETE ACCOUNT MODAL
      ================================================= */}

      {showDeleteModal && (
        <div className="delete-modal-overlay">
          <div className="delete-modal">
            <div className="modal-warning-icon">!</div>

            <h2>Delete Account?</h2>

            <p>
              This action will permanently delete your account, interview
              reports and associated data.
            </p>

            <p className="modal-warning">This action cannot be undone.</p>

            {deleteError && (
              <div className="reset-alert reset-error" role="alert">
                {deleteError}
              </div>
            )}

            {/* PASSWORD */}

            <div className="delete-password-group">
              <label htmlFor="deletePassword">
                Enter your password to continue
              </label>

              <div className="delete-password-wrapper">
                <input
                  id="deletePassword"
                  type={showDeletePassword ? "text" : "password"}
                  value={deletePassword}
                  onChange={(e) => {
                    setDeletePassword(e.target.value);
                    if (deleteError) setDeleteError("");
                  }}
                  placeholder="Enter your current password"
                  autoComplete="current-password"
                />

                <button
                  type="button"
                  onClick={() => setShowDeletePassword((prev) => !prev)}
                >
                  {showDeletePassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            {/* MODAL ACTIONS */}

            <div className="modal-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={closeDeleteModal}
              >
                Cancel
              </button>

              <button
                type="button"
                className="modal-delete-button"
                onClick={handleDeleteAccount}
                disabled={!deletePassword.trim()}
              >
                Delete My Account
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};

export default Profile;