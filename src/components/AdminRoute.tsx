import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

// Nested inside ProtectedRoute, so by the time this renders the user is
// already known to be authenticated — this only adds the role check on top,
// same split of responsibility as the backend's authenticate + authorize("admin").
const AdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();

  if (user?.role !== "admin") {
    return <Navigate to="/all" replace />;
  }

  return <>{children}</>;
};

export default AdminRoute;
