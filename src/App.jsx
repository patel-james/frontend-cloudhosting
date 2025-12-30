import React, { useEffect } from "react";
import { Routes, Route, Link, useNavigate } from "react-router-dom";
import { useAuth } from "react-oidc-context";
import Dashboard from "./pages/Dashboard.jsx";

function Home() {
  const auth = useAuth();
  const navigate = useNavigate();

  // If already logged in, send them to dashboard.
  useEffect(() => {
    if (auth.isAuthenticated) navigate("/dashboard");
  }, [auth.isAuthenticated, navigate]);

  if (auth.isLoading) return <div style={{ padding: 24 }}>Loading auth...</div>;
  if (auth.error) return <div style={{ padding: 24 }}>Auth error: {String(auth.error.message || auth.error)}</div>;

  return (
    <div style={{ padding: 24, fontFamily: "system-ui" }}>
      <h1>StorageBox</h1>
      <p>This is the frontend shell. Cognito handles sign-in, then we show the dashboard.</p>

      {!auth.isAuthenticated ? (
        <button onClick={() => auth.signinRedirect()}>Sign in</button>
      ) : (
        <div>
          <p>Signed in as: {auth.user?.profile?.email}</p>
          <Link to="/dashboard">Go to dashboard</Link>
        </div>
      )}
    </div>
  );
}



export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/dashboard" element={<Dashboard />} />
    </Routes>
  );
}
