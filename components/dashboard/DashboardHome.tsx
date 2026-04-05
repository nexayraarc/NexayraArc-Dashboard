"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "../../lib/firebase";
import ModuleCard from "./ModuleCard";

type ModuleKey = "quotation" | "lpo" | "receiver-copy";
type CompanyCounts = Record<string, number>;

type ModuleCompanyData = Record<ModuleKey, CompanyCounts>;

const buttonBaseClasses =
  "px-4 py-2 rounded-lg transition-all duration-200 font-semibold";

const colors = ["#2563eb", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"];

const emptyData: ModuleCompanyData = {
  quotation: {},
  lpo: {},
  "receiver-copy": {},
};

export default function DashboardHome() {
  const [selectedModule, setSelectedModule] = useState<ModuleKey>("lpo");
  const [companyData, setCompanyData] = useState<ModuleCompanyData>(emptyData);

  useEffect(() => {
    const unsubscribers = [
      onSnapshot(collection(db, "quotations"), (snapshot) => {
        const counts: CompanyCounts = {};
        snapshot.docs.forEach((docSnap) => {
          const raw = String(docSnap.data()?.to || "Unknown").trim();
          const company = raw || "Unknown";
          counts[company] = (counts[company] || 0) + 1;
        });

        setCompanyData((prev) => ({
          ...prev,
          quotation: counts,
        }));
      }),

      onSnapshot(collection(db, "lpos"), (snapshot) => {
        const counts: CompanyCounts = {};
        snapshot.docs.forEach((docSnap) => {
          const raw = String(docSnap.data()?.clientName || "Unknown").trim();
          const company = raw || "Unknown";
          counts[company] = (counts[company] || 0) + 1;
        });

        setCompanyData((prev) => ({
          ...prev,
          lpo: counts,
        }));
      }),

      onSnapshot(collection(db, "receiverCopies"), (snapshot) => {
        const counts: CompanyCounts = {};
        snapshot.docs.forEach((docSnap) => {
          const raw = String(docSnap.data()?.receivedBy || "Unknown").trim();
          const company = raw || "Unknown";
          counts[company] = (counts[company] || 0) + 1;
        });

        setCompanyData((prev) => ({
          ...prev,
          "receiver-copy": counts,
        }));
      }),
    ];

    return () => {
      unsubscribers.forEach((unsubscribe) => unsubscribe());
    };
  }, []);

  const chartMeta = useMemo(() => {
    const entries = Object.entries(companyData[selectedModule]).sort(
      (a, b) => b[1] - a[1]
    );

    const topEntries = entries.slice(0, 4);
    const otherTotal = entries.slice(4).reduce((sum, [, value]) => sum + value, 0);

    const finalEntries =
      otherTotal > 0 ? [...topEntries, ["Others", otherTotal] as [string, number]] : topEntries;

    const total = finalEntries.reduce((sum, [, value]) => sum + value, 0);

    if (total === 0) {
      return {
        total: 0,
        entries: [] as Array<{ label: string; value: number; color: string }>,
        background: "conic-gradient(#e5e7eb 0deg 360deg)",
      };
    }

    let currentDeg = 0;
    const gradientParts: string[] = [];
    const mappedEntries = finalEntries.map(([label, value], index) => {
      const color = colors[index % colors.length];
      const degrees = (value / total) * 360;
      const start = currentDeg;
      const end = currentDeg + degrees;
      gradientParts.push(`${color} ${start}deg ${end}deg`);
      currentDeg = end;

      return { label, value, color };
    });

    return {
      total,
      entries: mappedEntries,
      background: `conic-gradient(${gradientParts.join(", ")})`,
    };
  }, [companyData, selectedModule]);

  const selectedLabel =
    selectedModule === "lpo"
      ? "LPO"
      : selectedModule === "quotation"
      ? "Quotation"
      : "Receiver Copy";

  return (
    <div style={pageWrapStyle}>
      <div style={heroCardStyle}>
        <div style={heroTextWrapStyle}>
          <p style={eyebrowStyle}>Nexayra Arc Workspace</p>
          <h1 style={heroTitleStyle}>Operations Dashboard</h1>
          <p style={heroDescriptionStyle}>
            Manage your commercial documents in one place. Create, store, review,
            and share Receiver Copies, Quotations, and LPOs through a clean
            workflow built for your team.
          </p>
        </div>

        <div style={heroStatsWrapStyle}>
          <div style={chartSelectorWrapStyle}>
            <button
              onClick={() => setSelectedModule("quotation")}
              className={`${buttonBaseClasses} ${
                selectedModule === "quotation"
                  ? "bg-[#1c2143] text-white shadow-lg"
                  : "text-[#1c2143] hover:text-yellow-500 hover:scale-105 hover:shadow-md"
              }`}
            >
              Quotation
            </button>

            <button
              onClick={() => setSelectedModule("lpo")}
              className={`${buttonBaseClasses} ${
                selectedModule === "lpo"
                  ? "bg-[#1c2143] text-white shadow-lg"
                  : "text-[#1c2143] hover:text-yellow-500 hover:scale-105 hover:shadow-md"
              }`}
            >
              LPO
            </button>

            <button
              onClick={() => setSelectedModule("receiver-copy")}
              className={`${buttonBaseClasses} ${
                selectedModule === "receiver-copy"
                  ? "bg-[#1c2143] text-white shadow-lg"
                  : "text-[#1c2143] hover:text-yellow-500 hover:scale-105 hover:shadow-md"
              }`}
            >
              Receiver Copy
            </button>
          </div>

          <div style={chartCardStyle}>
            <div style={chartLeftStyle}>
              <div style={{ ...pieStyle, background: chartMeta.background }}>
                <div style={pieCenterStyle}>
                  <span style={pieCenterLabelStyle}>Total</span>
                  <strong style={pieCenterValueStyle}>{chartMeta.total}</strong>
                </div>
              </div>
            </div>

            <div style={chartRightStyle}>
              <h3 style={chartTitleStyle}>{selectedLabel} by Company</h3>
              <p style={chartSubtitleStyle}>
                Number of documents taken by each company.
              </p>

              <div style={legendWrapStyle}>
                {chartMeta.entries.length === 0 ? (
                  <div style={emptyLegendStyle}>No data available yet.</div>
                ) : (
                  chartMeta.entries.map((entry) => (
                    <div key={entry.label} style={legendItemStyle}>
                      <div
                        style={{
                          ...legendColorStyle,
                          background: entry.color,
                        }}
                      />
                      <div style={legendTextWrapStyle}>
                        <span style={legendLabelStyle}>{entry.label}</span>
                        <strong style={legendValueStyle}>{entry.value}</strong>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div style={sectionHeaderStyle}>
        <div>
          <h2 style={sectionTitleStyle}>Document Modules</h2>
          <p style={sectionSubtitleStyle}>
            Choose a workspace to create new files or review history.
          </p>
        </div>
      </div>

      <div style={gridStyle}>
        <ModuleCard
          title="Receiver Copy"
          description="Create and manage receiver copy documents with a dedicated create flow and history view."
          href="/?module=receiver-copy"
          icon="📥"
          badge="New"
        />

        <ModuleCard
          title="Quotation"
          description="Prepare editable quotations following your company proposal format, annexures, pricing, and commercial terms."
          href="/?module=quotation"
          icon="💼"
          badge="Proposal"
        />

        <ModuleCard
          title="LPO"
          description="Generate, store, approve, and share Local Purchase Orders with PDF export and approval workflows."
          href="/?module=lpo"
          icon="🧾"
          badge="Active"
        />
      </div>
    </div>
  );
}

const pageWrapStyle: CSSProperties = {
  maxWidth: "1200px",
  margin: "0 auto",
};

const heroCardStyle: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "1.4fr 1fr",
  gap: "18px",
  background: "rgba(255,255,255,0.96)",
  border: "1px solid #d9deea",
  borderRadius: "28px",
  padding: "28px",
  boxShadow: "0 16px 38px rgba(0,0,0,0.10)",
  marginBottom: "24px",
  backdropFilter: "blur(10px)",
};

const heroTextWrapStyle: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  justifyContent: "center",
};

const eyebrowStyle: CSSProperties = {
  margin: 0,
  color: "#2563eb",
  fontWeight: 800,
  fontSize: "13px",
  letterSpacing: "0.08em",
  textTransform: "uppercase",
};

const heroTitleStyle: CSSProperties = {
  margin: "10px 0 12px",
  color: "#1c2143",
  fontSize: "38px",
  lineHeight: 1.1,
  fontWeight: 900,
};

const heroDescriptionStyle: CSSProperties = {
  margin: 0,
  color: "#5b6385",
  fontSize: "15px",
  lineHeight: 1.7,
  maxWidth: "700px",
};

const heroStatsWrapStyle: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: "14px",
};

const chartSelectorWrapStyle: CSSProperties = {
  display: "flex",
  flexWrap: "wrap",
  gap: "10px",
};

const chartCardStyle: CSSProperties = {
  background: "linear-gradient(135deg, #f8fbff 0%, #eef2ff 100%)",
  border: "1px solid #d9deea",
  borderRadius: "22px",
  padding: "18px",
  display: "grid",
  gridTemplateColumns: "180px 1fr",
  gap: "18px",
  alignItems: "center",
  minHeight: "250px",
};

const chartLeftStyle: CSSProperties = {
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
};

const pieStyle: CSSProperties = {
  width: "160px",
  height: "160px",
  borderRadius: "50%",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
};

const pieCenterStyle: CSSProperties = {
  width: "88px",
  height: "88px",
  borderRadius: "50%",
  background: "#ffffff",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  boxShadow: "inset 0 0 0 1px #d9deea",
};

const pieCenterLabelStyle: CSSProperties = {
  fontSize: "11px",
  color: "#5b6385",
  fontWeight: 700,
  textTransform: "uppercase",
};

const pieCenterValueStyle: CSSProperties = {
  fontSize: "24px",
  color: "#1c2143",
  fontWeight: 900,
};

const chartRightStyle: CSSProperties = {
  display: "flex",
  flexDirection: "column",
};

const chartTitleStyle: CSSProperties = {
  margin: 0,
  color: "#1c2143",
  fontSize: "24px",
  fontWeight: 900,
};

const chartSubtitleStyle: CSSProperties = {
  margin: "6px 0 14px",
  color: "#5b6385",
  fontSize: "14px",
};

const legendWrapStyle: CSSProperties = {
  display: "grid",
  gap: "10px",
};

const legendItemStyle: CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: "10px",
  background: "rgba(255,255,255,0.8)",
  border: "1px solid #d9deea",
  borderRadius: "14px",
  padding: "10px 12px",
};

const legendColorStyle: CSSProperties = {
  width: "12px",
  height: "12px",
  borderRadius: "999px",
};

const legendTextWrapStyle: CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  flex: 1,
  gap: "10px",
};

const legendLabelStyle: CSSProperties = {
  color: "#5b6385",
  fontSize: "13px",
  fontWeight: 700,
};

const legendValueStyle: CSSProperties = {
  color: "#1c2143",
  fontSize: "14px",
  fontWeight: 900,
};

const emptyLegendStyle: CSSProperties = {
  padding: "12px 14px",
  background: "rgba(255,255,255,0.8)",
  border: "1px solid #d9deea",
  borderRadius: "14px",
  color: "#5b6385",
  fontWeight: 700,
};

const sectionHeaderStyle: CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  marginBottom: "16px",
};

const sectionTitleStyle: CSSProperties = {
  margin: 0,
  color: "#ffffff",
  fontSize: "28px",
  fontWeight: 900,
};

const sectionSubtitleStyle: CSSProperties = {
  margin: "6px 0 0",
  color: "rgba(255,255,255,0.78)",
  fontSize: "14px",
};

const gridStyle: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
  gap: "18px",
};