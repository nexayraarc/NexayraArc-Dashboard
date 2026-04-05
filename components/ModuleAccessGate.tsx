"use client";

import { useState, type CSSProperties } from "react";
import {
  EmailAuthProvider,
  reauthenticateWithCredential,
} from "firebase/auth";
import { auth } from "../lib/firebase";

const buttonBaseClasses =
  "px-4 py-2 rounded-lg transition-all duration-200 font-semibold";

interface Props {
  moduleKey: "lpo" | "quotation" | "receiver-copy";
  moduleLabel: string;
  onAuthenticated: () => void;
}

export default function ModuleAccessGate({
  moduleKey,
  moduleLabel,
  onAuthenticated,
}: Props) {
  const [password, setPassword] = useState("");
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");

  const handleUnlock = async () => {
    try {
      setWorking(true);
      setError("");

      const user = auth.currentUser;

      if (!user || !user.email) {
        setError("You must be logged in to access this module.");
        return;
      }

      if (!password.trim()) {
        setError("Please enter your password.");
        return;
      }

      const credential = EmailAuthProvider.credential(
        user.email,
        password.trim()
      );

      await reauthenticateWithCredential(user, credential);

      sessionStorage.setItem(`module_access_${moduleKey}`, String(Date.now()));
      onAuthenticated();
    } catch (err) {
      console.error(err);
      setError("Authentication failed. Please check your password.");
    } finally {
      setWorking(false);
    }
  };

  return (
    <div style={wrapStyle}>
      <div style={cardStyle}>
        <div style={badgeStyle}>Protected Module</div>
        <h2 style={titleStyle}>Authenticate to Open {moduleLabel}</h2>
        <p style={subtitleStyle}>
          For added control, please confirm your account password before entering
          this module.
        </p>

        <div style={infoBoxStyle}>
          <div style={infoLabelStyle}>Signed in as</div>
          <div style={infoValueStyle}>{auth.currentUser?.email || "User"}</div>
        </div>

        <input
          type="password"
          placeholder="Enter password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={inputStyle}
        />

        {error ? <div style={errorStyle}>{error}</div> : null}

        <div style={actionRowStyle}>
          <button
            onClick={handleUnlock}
            disabled={working}
            className={`${buttonBaseClasses} bg-[#1c2143] text-white shadow-lg hover:text-yellow-400 hover:scale-105 hover:shadow-md disabled:opacity-50`}
          >
            {working ? "Authenticating..." : "Unlock Module"}
          </button>
        </div>
      </div>
    </div>
  );
}

const wrapStyle: CSSProperties = {
  maxWidth: "1150px",
  margin: "0 auto",
};

const cardStyle: CSSProperties = {
  background: "#ffffff",
  border: "1px solid #d9deea",
  borderRadius: "20px",
  padding: "28px",
  boxShadow: "0 12px 32px rgba(0,0,0,0.08)",
};

const badgeStyle: CSSProperties = {
  display: "inline-flex",
  padding: "6px 10px",
  borderRadius: "999px",
  background: "#eef2ff",
  color: "#1c2143",
  fontWeight: 800,
  fontSize: "12px",
  marginBottom: "14px",
};

const titleStyle: CSSProperties = {
  margin: 0,
  color: "#1c2143",
  fontSize: "28px",
  fontWeight: 900,
};

const subtitleStyle: CSSProperties = {
  margin: "10px 0 18px",
  color: "#64748b",
  lineHeight: 1.6,
  maxWidth: "720px",
};

const infoBoxStyle: CSSProperties = {
  border: "1px solid #d9deea",
  background: "#f8fbff",
  borderRadius: "14px",
  padding: "12px 14px",
  marginBottom: "14px",
};

const infoLabelStyle: CSSProperties = {
  fontSize: "12px",
  color: "#64748b",
  marginBottom: "4px",
};

const infoValueStyle: CSSProperties = {
  color: "#1c2143",
  fontWeight: 800,
};

const inputStyle: CSSProperties = {
  width: "100%",
  maxWidth: "420px",
  padding: "12px 14px",
  borderRadius: "12px",
  border: "1px solid #cbd5e1",
  color: "#1c2143",
  background: "#fff",
};

const errorStyle: CSSProperties = {
  marginTop: "12px",
  padding: "12px 14px",
  borderRadius: "12px",
  background: "#fef2f2",
  color: "#991b1b",
  border: "1px solid #fecaca",
};

const actionRowStyle: CSSProperties = {
  marginTop: "18px",
  display: "flex",
  justifyContent: "flex-start",
};