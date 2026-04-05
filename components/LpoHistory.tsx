"use client";

import React, { useEffect, useState } from "react";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { useRouter } from "next/navigation";
import { db } from "../lib/firebase";

interface HistoryLpo {
  id: string;
  nxrNo: number;
  clientName: string;
  project: string;
  total: number;
  approved?: boolean;
  createdAt?: unknown;
  shareLink?: string;
}

const buttonBaseClasses =
  "px-4 py-2 rounded-lg transition-all duration-200 font-semibold";

function formatDate(value: unknown) {
  if (!value) return "-";

  if (typeof value === "string") {
    return new Date(value).toLocaleString();
  }

  if (value instanceof Date) {
    return value.toLocaleString();
  }

  if (
    typeof value === "object" &&
    value !== null &&
    "toDate" in value &&
    typeof (value as { toDate: () => Date }).toDate === "function"
  ) {
    return (value as { toDate: () => Date }).toDate().toLocaleString();
  }

  return "-";
}

export default function LpoHistory() {
  const [lpos, setLpos] = useState<HistoryLpo[]>([]);
  const router = useRouter();

  useEffect(() => {
    const q = query(collection(db, "lpos"), orderBy("createdAt", "desc"));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...(docSnap.data() as Omit<HistoryLpo, "id">),
      }));
      setLpos(data);
    });

    return unsubscribe;
  }, []);

  const copyApprovalLink = async (id: string) => {
    const link = `${window.location.origin}/?lpo=${id}`;
    await navigator.clipboard.writeText(link);
    alert("Approval link copied.");
  };

  return (
    <div
      style={{
        maxWidth: "1150px",
        margin: "0 auto",
        background: "white",
        borderRadius: "18px",
        border: "1px solid #d9deea",
        boxShadow: "0 10px 30px rgba(0,0,0,0.08)",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          padding: "20px 24px",
          borderBottom: "1px solid #e5eaf5",
          color: "#1c2143",
        }}
      >
        <h2 style={{ margin: 0, fontSize: "28px" }}>LPO History</h2>
      </div>

      <div style={{ overflowX: "auto" }}>
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            color: "#1c2143",
          }}
        >
          <thead style={{ background: "#f7f9fc" }}>
            <tr>
              <th style={thStyle}>PO Number</th>
              <th style={thStyle}>Client</th>
              <th style={thStyle}>Project</th>
              <th style={thStyle}>Amount</th>
              <th style={thStyle}>Status</th>
              <th style={thStyle}>Created At</th>
              <th style={thStyle}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {lpos.length === 0 ? (
              <tr>
                <td style={tdStyle} colSpan={7}>
                  No LPOs found.
                </td>
              </tr>
            ) : (
              lpos.map((lpo) => (
                <tr key={lpo.id}>
                  <td style={tdStyle}>LPO-{lpo.nxrNo}</td>
                  <td style={tdStyle}>{lpo.clientName || "-"}</td>
                  <td style={tdStyle}>{lpo.project || "-"}</td>
                  <td style={tdStyle}>AED {Number(lpo.total || 0).toFixed(2)}</td>
                  <td style={tdStyle}>
                    {lpo.approved ? "Approved" : "Pending Approval"}
                  </td>
                  <td style={tdStyle}>{formatDate(lpo.createdAt)}</td>
                  <td style={tdStyle}>
                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                      <button
                        onClick={() => router.push(`/?lpo=${lpo.id}`)}
                        className={`${buttonBaseClasses} bg-[#1c2143] text-white shadow-lg hover:text-yellow-400 hover:scale-105 hover:shadow-md`}
                      >
                        Open
                      </button>
                      <button
                        onClick={() => copyApprovalLink(lpo.id)}
                        className={`${buttonBaseClasses} bg-[#1c2143] text-white shadow-lg hover:text-yellow-400 hover:scale-105 hover:shadow-md`}
                      >
                        Copy Approval Link
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const thStyle: React.CSSProperties = {
  padding: "14px 12px",
  textAlign: "left",
  borderBottom: "1px solid #e5eaf5",
  fontSize: "14px",
};

const tdStyle: React.CSSProperties = {
  padding: "14px 12px",
  borderBottom: "1px solid #eef2f8",
  fontSize: "14px",
};