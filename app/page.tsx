"use client";

import dynamic from "next/dynamic";

const HomePageClient = dynamic(() => import("../components/HomePageClient"), {
  ssr: false,
  loading: () => (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(90deg, #3b82f6 0%, #111827 100%)",
        color: "#fff",
      }}
    >
      Loading...
    </main>
  ),
});

export default function HomePage() {
  return <HomePageClient />;
}