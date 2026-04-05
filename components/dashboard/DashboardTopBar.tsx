"use client";

type DashboardTopBarProps = {
  userEmail?: string | null;
  onLogout?: () => void;
};

const buttonBaseClasses =
  "px-4 py-2 rounded-lg transition-all duration-200 font-semibold";

export default function DashboardTopBar({
  userEmail,
  onLogout,
}: DashboardTopBarProps) {
  return (
    <nav style={navStyle}>
      <div style={leftWrapStyle}>
        <img src="/nexayra.png" alt="Nexayra Logo" style={logoStyle} />
      </div>

      <div style={rightWrapStyle}>
        <div style={userPillStyle}>
          <span style={userPillLabelStyle}>Signed in as</span>
          <span style={userPillValueStyle}>{userEmail || "User"}</span>
        </div>

        <button
          onClick={onLogout}
          className={`${buttonBaseClasses} bg-red-600 text-white shadow-lg hover:text-yellow-300 hover:scale-105 hover:shadow-md`}
        >
          Logout
        </button>
      </div>
    </nav>
  );
}

const navStyle: React.CSSProperties = {
  position: "sticky",
  top: 0,
  zIndex: 50,
  width: "100%",
  background: "#ffffff",
  borderBottom: "1px solid rgba(217,222,234,0.9)",
  boxShadow: "0 8px 22px rgba(0,0,0,0.08)",
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  padding: "12px 24px",
  minHeight: "72px",
};

const leftWrapStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: "14px",
};

const logoStyle: React.CSSProperties = {
  height: "44px",
  width: "auto",
  display: "block",
};

const rightWrapStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: "12px",
};

const userPillStyle: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  justifyContent: "center",
  padding: "10px 14px",
  borderRadius: "14px",
  background: "#f8fbff",
  border: "1px solid #d9deea",
  minWidth: "220px",
};

const userPillLabelStyle: React.CSSProperties = {
  fontSize: "11px",
  color: "#5b6385",
  fontWeight: 700,
  textTransform: "uppercase",
  letterSpacing: "0.04em",
};

const userPillValueStyle: React.CSSProperties = {
  fontSize: "14px",
  color: "#1c2143",
  fontWeight: 800,
  marginTop: "2px",
};