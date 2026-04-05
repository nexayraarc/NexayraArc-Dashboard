"use client";

import Link from "next/link";
import { useState, type CSSProperties } from "react";

interface ModuleCardProps {
  title: string;
  description: string;
  href: string;
  icon?: string;
  badge?: string;
}

const buttonBaseClasses =
  "px-4 py-2 rounded-lg transition-all duration-200 font-semibold";

export default function ModuleCard({
  title,
  description,
  href,
  icon = "📄",
  badge,
}: ModuleCardProps) {
  const [hovered, setHovered] = useState(false);

  return (
    <Link href={href} style={{ textDecoration: "none" }}>
      <div
        style={{
          ...cardStyle,
          transform: hovered ? "translateY(-6px)" : "translateY(0)",
          boxShadow: hovered
            ? "0 18px 40px rgba(0,0,0,0.16)"
            : "0 10px 25px rgba(0,0,0,0.08)",
          borderColor: hovered ? "#1c2143" : "#d9deea",
        }}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        <div style={topRowStyle}>
          <div style={iconWrapStyle}>{icon}</div>
          {badge ? <span style={badgeStyle}>{badge}</span> : null}
        </div>

        <div style={contentStyle}>
          <h3 style={titleStyle}>{title}</h3>
          <p style={descriptionStyle}>{description}</p>
        </div>

        <div style={footerStyle}>
          <span
            className={`${buttonBaseClasses} bg-[#1c2143] text-white shadow-lg hover:text-yellow-400 hover:scale-105 hover:shadow-md`}
            style={openButtonStyle}
          >
            Open
          </span>
        </div>
      </div>
    </Link>
  );
}

const cardStyle: CSSProperties = {
  background: "rgba(255,255,255,0.96)",
  border: "1px solid #d9deea",
  borderRadius: "22px",
  padding: "22px",
  minHeight: "220px",
  display: "flex",
  flexDirection: "column",
  justifyContent: "space-between",
  transition: "all 0.2s ease",
  cursor: "pointer",
  backdropFilter: "blur(10px)",
};

const topRowStyle: CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  marginBottom: "18px",
};

const iconWrapStyle: CSSProperties = {
  width: "54px",
  height: "54px",
  borderRadius: "16px",
  background: "linear-gradient(135deg, #eef2ff 0%, #dbeafe 100%)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  fontSize: "26px",
};

const badgeStyle: CSSProperties = {
  fontSize: "12px",
  fontWeight: 700,
  color: "#1c2143",
  background: "#eef2f8",
  border: "1px solid #d9deea",
  borderRadius: "999px",
  padding: "6px 10px",
};

const contentStyle: CSSProperties = {
  flex: 1,
};

const titleStyle: CSSProperties = {
  margin: "0 0 10px",
  color: "#1c2143",
  fontSize: "24px",
  fontWeight: 800,
};

const descriptionStyle: CSSProperties = {
  margin: 0,
  color: "#5b6385",
  fontSize: "14px",
  lineHeight: 1.6,
};

const footerStyle: CSSProperties = {
  marginTop: "24px",
};

const openButtonStyle: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
};