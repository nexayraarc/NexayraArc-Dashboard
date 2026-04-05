"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { pdf } from "@react-pdf/renderer";
import {
  EmailAuthProvider,
  reauthenticateWithCredential,
} from "firebase/auth";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { auth, db } from "../lib/firebase";
import LpoDocument, { type LpoPdfData } from "./LpoDocument";

interface Props {
  lpoId: string;
  onBackToCreate: () => void;
}

export default function LpoApprovalView({ lpoId, onBackToCreate }: Props) {
  const [lpo, setLpo] = useState<LpoPdfData | null>(null);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState("");

  const [showApproveModal, setShowApproveModal] = useState(false);
  const [password, setPassword] = useState("");
  const [approvedByInput, setApprovedByInput] = useState("");
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    const fetchLpo = async () => {
      try {
        setLoading(true);
        const snap = await getDoc(doc(db, "lpos", lpoId));

        if (!snap.exists()) {
          setLpo(null);
          setMessage("LPO not found.");
          return;
        }

        setLpo(snap.data() as LpoPdfData);
      } catch (error) {
        console.error(error);
        setMessage("Failed to load the LPO.");
      } finally {
        setLoading(false);
      }
    };

    void fetchLpo();
  }, [lpoId]);

  const downloadPdf = async (source: LpoPdfData) => {
    const logoUrl = `${window.location.origin}/nexayra.png`;
    const blob = await pdf(<LpoDocument lpoData={source} logo={logoUrl} />).toBlob();

    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `LPO-${source.nxrNo}${source.approved ? "-APPROVED" : ""}.pdf`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const handleOpenApproveModal = () => {
    const currentUser = auth.currentUser;
    setPassword("");
    setAuthError("");
    setApprovedByInput(currentUser?.displayName || currentUser?.email || "");
    setShowApproveModal(true);
  };

  const handleApprove = async () => {
    if (!lpo) return;

    try {
      setWorking(true);
      setAuthError("");
      setMessage("");

      const currentUser = auth.currentUser;

      if (!currentUser || !currentUser.email) {
        setAuthError("You must be logged in to approve.");
        return;
      }

      if (!password.trim()) {
        setAuthError("Please enter your password.");
        return;
      }

      if (!approvedByInput.trim()) {
        setAuthError("Please enter Approved By.");
        return;
      }

      const credential = EmailAuthProvider.credential(
        currentUser.email,
        password
      );

      await reauthenticateWithCredential(currentUser, credential);

      const approvedAt = new Date().toISOString();

      const updatedLpo: LpoPdfData = {
        ...lpo,
        approved: true,
        approvedAt,
        approvedBy: approvedByInput.trim(),
      };

      await updateDoc(doc(db, "lpos", lpoId), {
        approved: true,
        approvedAt,
        approvedBy: approvedByInput.trim(),
        updatedAt: approvedAt,
      });

      setLpo(updatedLpo);
      setShowApproveModal(false);
      await downloadPdf(updatedLpo);
      setMessage("LPO approved. Approved PDF downloaded.");
    } catch (error) {
      console.error(error);
      setAuthError("Authentication failed. Please check your password.");
    } finally {
      setWorking(false);
    }
  };

  const handleDownload = async () => {
    if (!lpo) return;

    try {
      setWorking(true);
      await downloadPdf(lpo);
    } catch (error) {
      console.error(error);
      setMessage("Failed to download the PDF.");
    } finally {
      setWorking(false);
    }
  };

  if (loading) {
    return <div style={cardStyle}>Loading LPO...</div>;
  }

  if (!lpo) {
    return <div style={cardStyle}>{message || "LPO not found."}</div>;
  }

  return (
    <>
      <div style={cardStyle}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
          <h2 style={{ marginTop: 0, color: "#1c2143" }}>
            LPO #{lpo.nxrNo} Approval
          </h2>

          <button onClick={onBackToCreate} style={backBtn}>
            Back to Create LPO
          </button>
        </div>

        <div style={gridStyle}>
          <div style={infoBoxStyle}>
            <strong>Client</strong>
            <div>{lpo.clientName || "-"}</div>
          </div>

          <div style={infoBoxStyle}>
            <strong>Project</strong>
            <div>{lpo.project || "-"}</div>
          </div>

          <div style={infoBoxStyle}>
            <strong>Vendor</strong>
            <div>{lpo.vendorName || "-"}</div>
          </div>

          <div style={infoBoxStyle}>
            <strong>Total</strong>
            <div>AED {lpo.total.toFixed(2)}</div>
          </div>

          <div style={infoBoxStyle}>
            <strong>Status</strong>
            <div>{lpo.approved ? "Approved" : "Pending Approval"}</div>
          </div>

          <div style={infoBoxStyle}>
            <strong>Payment Terms</strong>
            <div>{lpo.paymentTerms}</div>
          </div>
        </div>

        {message ? <div style={messageStyle}>{message}</div> : null}

        <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
          <button onClick={handleDownload} disabled={working} style={primaryBtn}>
            Download PDF
          </button>

          <button
            onClick={handleOpenApproveModal}
            disabled={working || lpo.approved}
            style={{
              ...approveBtn,
              opacity: lpo.approved ? 0.6 : 1,
              cursor: lpo.approved ? "default" : "pointer",
            }}
          >
            {lpo.approved ? "Already Approved" : "APPROVE"}
          </button>
        </div>
      </div>

      {showApproveModal ? (
        <div style={modalOverlayStyle}>
          <div style={modalCardStyle}>
            <h3 style={{ marginTop: 0, color: "#1c2143" }}>Approve LPO</h3>

            <input
              type="text"
              value={auth.currentUser?.email || ""}
              readOnly
              style={{ ...modalInputStyle, background: "#f7f9fc" }}
            />

            <input
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={modalInputStyle}
            />

            <input
              type="text"
              placeholder="Approved By"
              value={approvedByInput}
              onChange={(e) => setApprovedByInput(e.target.value)}
              style={modalInputStyle}
            />

            {authError ? <div style={authErrorStyle}>{authError}</div> : null}

            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
              <button
                onClick={() => {
                  setShowApproveModal(false);
                  setAuthError("");
                }}
                style={cancelBtn}
                disabled={working}
              >
                Cancel
              </button>

              <button onClick={handleApprove} style={approveBtn} disabled={working}>
                {working ? "Checking..." : "Authenticate & Approve"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

const cardStyle: CSSProperties = {
  maxWidth: "950px",
  margin: "0 auto",
  background: "white",
  padding: "24px",
  borderRadius: "18px",
  border: "1px solid #d9deea",
  boxShadow: "0 10px 30px rgba(0,0,0,0.08)",
};

const gridStyle: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
  gap: "12px",
  marginBottom: "18px",
};

const infoBoxStyle: CSSProperties = {
  background: "#f7f9fc",
  border: "1px solid #d9deea",
  borderRadius: "12px",
  padding: "14px",
  color: "#1c2143",
};

const primaryBtn: CSSProperties = {
  padding: "12px 18px",
  background: "#1c2143",
  color: "white",
  borderRadius: "10px",
  border: "none",
  fontWeight: 700,
};

const approveBtn: CSSProperties = {
  padding: "12px 18px",
  background: "#0f766e",
  color: "white",
  borderRadius: "10px",
  border: "none",
  fontWeight: 700,
};

const cancelBtn: CSSProperties = {
  padding: "12px 18px",
  background: "#e5e7eb",
  color: "#1c2143",
  borderRadius: "10px",
  border: "none",
  fontWeight: 700,
};

const backBtn: CSSProperties = {
  padding: "12px 18px",
  background: "#f5f7fb",
  color: "#1c2143",
  borderRadius: "10px",
  border: "1px solid #c9d0e3",
  fontWeight: 700,
};

const messageStyle: CSSProperties = {
  marginBottom: "16px",
  padding: "12px 14px",
  borderRadius: "10px",
  background: "#eef6ff",
  color: "#1c2143",
  border: "1px solid #bfd7ff",
};

const modalOverlayStyle: CSSProperties = {
  position: "fixed",
  inset: 0,
  background: "rgba(0,0,0,0.45)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  zIndex: 9999,
  padding: "20px",
};

const modalCardStyle: CSSProperties = {
  width: "100%",
  maxWidth: "420px",
  background: "white",
  borderRadius: "18px",
  padding: "22px",
  boxShadow: "0 20px 50px rgba(0,0,0,0.2)",
};

const modalInputStyle: CSSProperties = {
  width: "100%",
  padding: "12px 14px",
  borderRadius: "10px",
  border: "1px solid #c9d0e3",
  color: "#1c2143",
  background: "#fff",
  marginBottom: "12px",
};

const authErrorStyle: CSSProperties = {
  marginBottom: "12px",
  padding: "10px 12px",
  borderRadius: "10px",
  background: "#fef2f2",
  color: "#991b1b",
  border: "1px solid #fecaca",
};