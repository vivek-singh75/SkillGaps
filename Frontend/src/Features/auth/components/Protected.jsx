import React from "react";
import { Navigate } from "react-router-dom";

import { useAuth } from "../hooks/useAuth";
import Loading from "./loadingAnimation/Loading";

const Protected = ({ children }) => {
  const { loading, user } = useAuth();

  if (loading) {
    return (
      <main>
        <Loading />
      </main>
    );
  }

  const hasValidUser = Boolean(
    user && (user._id || user.id || user.email || user.username)
  );

  if (!hasValidUser) {
    return <Navigate to="/login" replace />;
  }

  return children ?? null;
};

export default Protected;