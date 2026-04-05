"use client";

import React, { useEffect, useState } from "react";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "../../lib/firebase";

interface HistoryQuotation {
  id: string;
  quotationNo: string;
  to: string;
  project: string;
  totalWithVat: number;
  createdAt?: unknown;
}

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

export default function QuotationHistory() {
  const [quotations, setQuotations] = useState<HistoryQuotation[]>([]);

  useEffect(() => {
    const q = query(collection(db, "quotations"), orderBy("createdAt", "desc"));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...(docSnap.data() as Omit<HistoryQuotation, "id">),
      }));
      setQuotations(data);
    });

    return unsubscribe;
  }, []);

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
        <h2 style={{ margin: 0, fontSize: "28px" }}>Quotation History</h2>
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
              <th style={thStyle}>Quotation No</th>
              <th style={thStyle}>To</th>
              <th style={thStyle}>Project</th>
              <th style={thStyle}>Total With VAT</th>
              <th style={thStyle}>Created At</th>
            </tr>
          </thead>
          <tbody>
            {quotations.length === 0 ? (
              <tr>
                <td style={tdStyle} colSpan={5}>
                  No quotations found.
                </td>
              </tr>
            ) : (
              quotations.map((quotation) => (
                <tr key={quotation.id}>
                  <td style={tdStyle}>{quotation.quotationNo || "-"}</td>
                  <td style={tdStyle}>{quotation.to || "-"}</td>
                  <td style={tdStyle}>{quotation.project || "-"}</td>
                  <td style={tdStyle}>
                    AED {Number(quotation.totalWithVat || 0).toFixed(2)}
                  </td>
                  <td style={tdStyle}>{formatDate(quotation.createdAt)}</td>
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