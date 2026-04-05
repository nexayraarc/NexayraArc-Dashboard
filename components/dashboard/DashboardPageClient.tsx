"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { useRouter } from "next/navigation";
import { auth } from "../../lib/firebase";
import DashboardHome from "./DashboardHome";
import DashboardTopBar from "./DashboardTopBar";

export default function DashboardPageClient() {
  const router = useRouter();
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);

      if (!firebaseUser) {
        router.replace("/login?redirect=/dashboard");
      }
    });

    return unsubscribe;
  }, [router]);

  const handleLogout = async () => {
    await signOut(auth);
    router.replace("/login");
  };

  if (!authReady) {
    return (
      <main style={loadingWrapStyle}>
        <div style={loadingCardStyle}>Loading dashboard...</div>
      </main>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <main style={pageStyle}>
      <DashboardTopBar userEmail={user.email} onLogout={handleLogout} />

      <div style={contentStyle}>
        <DashboardHome />
      </div>
    </main>
  );
}

const pageStyle: CSSProperties = {
  minHeight: "100vh",
  background: "linear-gradient(135deg, #2563eb 0%, #111827 100%)",
};

const contentStyle: CSSProperties = {
  padding: "28px 20px 32px",
};

const loadingWrapStyle: CSSProperties = {
  minHeight: "100vh",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  background: "linear-gradient(135deg, #2563eb 0%, #111827 100%)",
  padding: 20,
};

const loadingCardStyle: CSSProperties = {
  background: "#ffffff",
  color: "#1c2143",
  borderRadius: "18px",
  border: "1px solid #d9deea",
  padding: "20px 24px",
  boxShadow: "0 10px 30px rgba(0,0,0,0.08)",
  fontWeight: 800,
};