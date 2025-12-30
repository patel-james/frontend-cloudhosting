import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { AuthProvider } from "react-oidc-context";
import App from "./App.jsx";

const region = import.meta.env.VITE_AWS_REGION;
const userPoolId = import.meta.env.VITE_COGNITO_USER_POOL_ID;
const clientId = import.meta.env.VITE_COGNITO_CLIENT_ID;
const redirectUri = import.meta.env.VITE_REDIRECT_URI || `${window.location.origin}/`;

const oidcConfig = {
  // "authority" is the identity provider base that publishes the OIDC metadata.
  // For Cognito user pools, this endpoint is based on region + userPoolId.
  authority: `https://cognito-idp.${region}.amazonaws.com/${userPoolId}`,

  // The client/app identifier Cognito created for your frontend.
  client_id: clientId,

  // Where Cognito sends the browser after login.
  redirect_uri: redirectUri,

  // Where Cognito sends the browser after logout.
  post_logout_redirect_uri: redirectUri,

  // "code" flow is the modern secure flow for SPAs.
  response_type: "code",

  // Minimal scopes: openid is required; email is convenient for display.
  scope: "openid email",
};

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <AuthProvider {...oidcConfig}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </AuthProvider>
  </React.StrictMode>
);
