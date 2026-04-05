"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { onAuthStateChanged, signInWithEmailAndPassword } from "firebase/auth";
import { useRouter, useSearchParams } from "next/navigation";
import { auth } from "../lib/firebase";

export default function LoginPageClient() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const redirectTo = searchParams.get("redirect") || "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        router.replace(redirectTo);
      } else {
        setChecking(false);
      }
    });

    return unsubscribe;
  }, [redirectTo, router]);

  const handleLogin = async () => {
    try {
      setLoading(true);
      setError("");

      if (!email.trim() || !password.trim()) {
        setError("Please enter email and password.");
        return;
      }

      await signInWithEmailAndPassword(auth, email.trim(), password);
      router.replace(redirectTo);
    } catch (err) {
      console.error(err);
      setError("Invalid email or password.");
    } finally {
      setLoading(false);
    }
  };

  if (checking) {
    return <div style={wrapStyle}>Checking login...</div>;
  }

  return (
    <div style={wrapStyle}>
      <div style={cardStyle}>
        <img
          src="/nexayra.png"
          alt="Nexayra"
          style={{ width: 180, marginBottom: 18 }}
        />

        <h1 style={{ marginTop: 0, color: "#1c2143" }}>Login</h1>
        <p style={{ color: "#5b6385", marginTop: 0 }}>
          Nexayra Arc General Contracting L.L.C.
        </p>

        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={inputStyle}
        />

        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={inputStyle}
        />

        {error ? <div style={errorStyle}>{error}</div> : null}

        <button onClick={handleLogin} disabled={loading} style={buttonStyle}>
          {loading ? "Logging in..." : "Login"}
        </button>
      </div>
    </div>
  );
}

const wrapStyle: CSSProperties = {
  minHeight: "100vh",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  background: "linear-gradient(90deg, #3b82f6 0%, #111827 100%)",
  padding: 20,
};

const cardStyle: CSSProperties = {
  width: "100%",
  maxWidth: 420,
  background: "#fff",
  borderRadius: 18,
  padding: 24,
  border: "1px solid #d9deea",
  boxShadow: "0 10px 30px rgba(0,0,0,0.08)",
};

const inputStyle: CSSProperties = {
  width: "100%",
  padding: "12px 14px",
  borderRadius: 10,
  border: "1px solid #c9d0e3",
  marginBottom: 12,
  color: "#1c2143",
};

const buttonStyle: CSSProperties = {
  width: "100%",
  padding: "12px 16px",
  background: "#1c2143",
  color: "#fff",
  border: "none",
  borderRadius: 10,
  fontWeight: 700,
  cursor: "pointer",
};

const errorStyle: CSSProperties = {
  marginBottom: 12,
  padding: "10px 12px",
  borderRadius: 10,
  background: "#fef2f2",
  color: "#991b1b",
  border: "1px solid #fecaca",
};