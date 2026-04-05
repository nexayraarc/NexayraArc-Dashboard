"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { pdf } from "@react-pdf/renderer";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "../../lib/firebase";
import ReceiverCopyDocument, {
  type ReceiverCopyData,
} from "./ReceiverCopyDocument";

const DRAFT_KEY = "createReceiverCopyChequeReceiptV2";
const COUNTER_KEY = "receiverCopyCounterV2";

const buttonBaseClasses =
  "px-4 py-2 rounded-lg transition-all duration-200 font-semibold";

function formatTodayForReceipt(): string {
  const now = new Date();
  const day = String(now.getDate()).padStart(2, "0");
  const month = now.toLocaleString("en-US", { month: "long" });
  const year = now.getFullYear();
  return `${day}-${month}-${year}`;
}

function getNextReceiverCopyNumber(): string {
  if (typeof window === "undefined") return "RC-NEX-1001";

  const stored = localStorage.getItem(COUNTER_KEY);
  const nextNumber = stored ? Number(stored) : 1001;

  if (!Number.isFinite(nextNumber) || nextNumber <= 0) {
    return "RC-NEX-1001";
  }

  return `RC-NEX-${nextNumber}`;
}

function incrementReceiverCopyCounter() {
  if (typeof window === "undefined") return;
  const stored = localStorage.getItem(COUNTER_KEY);
  const current = stored ? Number(stored) : 1001;
  const next = Number.isFinite(current) && current > 0 ? current + 1 : 1002;
  localStorage.setItem(COUNTER_KEY, String(next));
}

function toNumber(value: string): number {
  const parsed = Number(String(value).replace(/,/g, "").trim());
  return Number.isFinite(parsed) ? parsed : 0;
}

function convertNumberToWords(num: number): string {
  const ones = [
    "",
    "One",
    "Two",
    "Three",
    "Four",
    "Five",
    "Six",
    "Seven",
    "Eight",
    "Nine",
  ];
  const teens = [
    "Ten",
    "Eleven",
    "Twelve",
    "Thirteen",
    "Fourteen",
    "Fifteen",
    "Sixteen",
    "Seventeen",
    "Eighteen",
    "Nineteen",
  ];
  const tens = [
    "",
    "",
    "Twenty",
    "Thirty",
    "Forty",
    "Fifty",
    "Sixty",
    "Seventy",
    "Eighty",
    "Ninety",
  ];
  const scales = ["", "Thousand", "Million", "Billion"];

  if (num === 0) return "Zero";

  const convertHundreds = (n: number): string => {
    let result = "";
    const hundred = Math.floor(n / 100);
    const remainder = n % 100;

    if (hundred > 0) result += `${ones[hundred]} Hundred`;

    if (remainder >= 20) {
      if (result) result += " ";
      result += tens[Math.floor(remainder / 10)];
      if (remainder % 10 > 0) result += ` ${ones[remainder % 10]}`;
    } else if (remainder >= 10) {
      if (result) result += " ";
      result += teens[remainder - 10];
    } else if (remainder > 0) {
      if (result) result += " ";
      result += ones[remainder];
    }

    return result;
  };

  const parts: string[] = [];
  let scaleIndex = 0;
  let value = num;

  while (value > 0) {
    const chunk = value % 1000;
    if (chunk !== 0) {
      const words = convertHundreds(chunk);
      parts.unshift(`${words}${scaleIndex > 0 ? ` ${scales[scaleIndex]}` : ""}`);
    }
    value = Math.floor(value / 1000);
    scaleIndex++;
  }

  return parts.join(" ").trim();
}

function amountToWords(amount: number): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const dirhams = Math.floor(safeAmount);
  const fils = Math.round((safeAmount - dirhams) * 100);

  let result = `${convertNumberToWords(dirhams)} Dirhams`;
  if (fils > 0) {
    result += ` and ${convertNumberToWords(fils)} Fils`;
  }

  return result;
}

export default function CreateReceiverCopy() {
  const [documentNo, setDocumentNo] = useState("");
  const [date, setDate] = useState("");
  const [receivedFrom, setReceivedFrom] = useState("");
  const [amount, setAmount] = useState("");
  const [chequeNumber, setChequeNumber] = useState("");
  const [bankName, setBankName] = useState("");
  const [chequeDate, setChequeDate] = useState("");
  const [purposeDescription, setPurposeDescription] = useState("");
  const [receivedBy, setReceivedBy] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [email, setEmail] = useState("");

  const [isWorking, setIsWorking] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const savedDraft = localStorage.getItem(DRAFT_KEY);

    if (!savedDraft) {
      setDocumentNo(getNextReceiverCopyNumber());
      setDate(formatTodayForReceipt());
      return;
    }

    try {
      const draft = JSON.parse(savedDraft);

      setDocumentNo(draft.documentNo ?? getNextReceiverCopyNumber());
      setDate(draft.date ?? formatTodayForReceipt());
      setReceivedFrom(draft.receivedFrom ?? "");
      setAmount(draft.amount ?? "");
      setChequeNumber(draft.chequeNumber ?? "");
      setBankName(draft.bankName ?? "");
      setChequeDate(draft.chequeDate ?? "");
      setPurposeDescription(draft.purposeDescription ?? "");
      setReceivedBy(draft.receivedBy ?? "");
      setCompanyName(draft.companyName ?? "");
      setContactNumber(draft.contactNumber ?? "");
      setEmail(draft.email ?? "");
    } catch (error) {
      console.error("Failed to restore receiver copy draft:", error);
      setDocumentNo(getNextReceiverCopyNumber());
      setDate(formatTodayForReceipt());
    }
  }, []);

  useEffect(() => {
    if (!documentNo || !date) return;

    localStorage.setItem(
      DRAFT_KEY,
      JSON.stringify({
        documentNo,
        date,
        receivedFrom,
        amount,
        chequeNumber,
        bankName,
        chequeDate,
        purposeDescription,
        receivedBy,
        companyName,
        contactNumber,
        email,
      })
    );
  }, [
    documentNo,
    date,
    receivedFrom,
    amount,
    chequeNumber,
    bankName,
    chequeDate,
    purposeDescription,
    receivedBy,
    companyName,
    contactNumber,
    email,
  ]);

  const amountInWords = useMemo(
    () => amountToWords(toNumber(amount)),
    [amount]
  );

  const validateForm = () => {
    if (!receivedFrom.trim()) return "Please enter Received From.";
    if (!amount.trim()) return "Please enter Amount.";
    if (!chequeNumber.trim()) return "Please enter Cheque Number.";
    if (!bankName.trim()) return "Please enter Bank Name.";
    if (!chequeDate.trim()) return "Please enter Cheque Date.";
    if (!purposeDescription.trim()) return "Please enter Purpose / Description.";
    if (!receivedBy.trim()) return "Please enter Received By.";
    if (!companyName.trim()) return "Please enter Company Name.";
    return "";
  };

  const buildData = (): ReceiverCopyData => ({
    documentNo: documentNo.trim(),
    date: date.trim(),
    receivedFrom: receivedFrom.trim(),
    amount: amount.trim(),
    chequeNumber: chequeNumber.trim(),
    bankName: bankName.trim(),
    chequeDate: chequeDate.trim(),
    purposeDescription: purposeDescription.trim(),
    receivedBy: receivedBy.trim(),
    companyName: companyName.trim(),
    contactNumber: contactNumber.trim(),
    email: email.trim(),
  });

  const saveReceiverCopy = async (data: ReceiverCopyData) => {
    const docId =
      data.documentNo.replace(/[^\w\-]/g, "_") || `RC_${Date.now()}`;

    await setDoc(
      doc(db, "receiverCopies", docId),
      {
        ...data,
        project: data.purposeDescription,
        reference: data.chequeNumber,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  };

  const resetAfterSuccess = () => {
    localStorage.removeItem(DRAFT_KEY);
    incrementReceiverCopyCounter();

    setDocumentNo(getNextReceiverCopyNumber());
    setDate(formatTodayForReceipt());
    setReceivedFrom("");
    setAmount("");
    setChequeNumber("");
    setBankName("");
    setChequeDate("");
    setPurposeDescription("");
    setReceivedBy("");
    setCompanyName("");
    setContactNumber("");
    setEmail("");
  };

  const handleGeneratePdf = async () => {
    const error = validateForm();
    if (error) {
      setMessage(error);
      return;
    }

    try {
      setIsWorking(true);
      setMessage("");

      const data = buildData();
      await saveReceiverCopy(data);

      const blob = await pdf(
        <ReceiverCopyDocument data={data} />
      ).toBlob();

      const file = new File([blob], `${data.documentNo}.pdf`, {
        type: "application/pdf",
      });

      const url = URL.createObjectURL(file);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = file.name;
      anchor.click();
      URL.revokeObjectURL(url);

      setMessage(`Receiver Copy ${data.documentNo} saved and downloaded.`);
      resetAfterSuccess();
    } catch (error) {
      console.error(error);
      setMessage("Failed to generate receiver copy PDF.");
    } finally {
      setIsWorking(false);
    }
  };

  const handleShare = async () => {
    const error = validateForm();
    if (error) {
      setMessage(error);
      return;
    }

    try {
      setIsWorking(true);
      setMessage("");

      const data = buildData();
      await saveReceiverCopy(data);

      const blob = await pdf(
        <ReceiverCopyDocument data={data} />
      ).toBlob();

      const pdfFile = new File([blob], `${data.documentNo}.pdf`, {
        type: "application/pdf",
      });

      const shareText = [
        `Cheque Receipt No: ${data.documentNo}`,
        `Received From: ${data.receivedFrom}`,
        `Amount: AED ${data.amount}`,
        `Cheque Number: ${data.chequeNumber}`,
      ].join("\n");

      if (navigator.share) {
        if (navigator.canShare?.({ files: [pdfFile] })) {
          await navigator.share({
            title: data.documentNo,
            text: shareText,
            files: [pdfFile],
          });
        } else {
          await navigator.share({
            title: data.documentNo,
            text: shareText,
          });
        }

        setMessage(`Receiver Copy ${data.documentNo} shared successfully.`);
        resetAfterSuccess();
        return;
      }

      await navigator.clipboard.writeText(shareText);
      setMessage("Receiver Copy summary copied to clipboard.");
    } catch (error) {
      console.error(error);
      setMessage("Failed to share receiver copy.");
    } finally {
      setIsWorking(false);
    }
  };

  return (
    <div style={outerCardStyle}>
      <div style={headerStyle}>
        <div>
          <h2 style={titleStyle}>Receivers Copy Draft</h2>
          <p style={subtitleStyle}>
            A cleaner one-page cheque receipt with vertically aligned fields,
            signature and stamp area, and Nexayra styling.
          </p>
        </div>
      </div>

      {message ? <div style={messageStyle}>{message}</div> : null}

      <div style={formCardStyle}>
        <FieldRow label="Receipt No" value={documentNo} readOnly />
        <FieldRow label="Date" value={date} readOnly />
        <FieldRow label="Received From" value={receivedFrom} onChange={setReceivedFrom} />
        <FieldRow label="Amount (AED)" value={amount} onChange={setAmount} />
        <ReadOnlyRow label="Amount in Words" value={amountInWords} />
        <FieldRow label="Cheque Number" value={chequeNumber} onChange={setChequeNumber} />
        <FieldRow label="Bank Name" value={bankName} onChange={setBankName} />
        <FieldRow label="Cheque Date" value={chequeDate} onChange={setChequeDate} />
        <FieldRow
          label="Purpose / Description"
          value={purposeDescription}
          onChange={setPurposeDescription}
          multiline
        />
        <FieldRow label="Received By" value={receivedBy} onChange={setReceivedBy} />
        <FieldRow label="Company Name" value={companyName} onChange={setCompanyName} />
        <FieldRow
          label="Contact Number (Optional)"
          value={contactNumber}
          onChange={setContactNumber}
        />
        <FieldRow
          label="Email (Optional)"
          value={email}
          onChange={setEmail}
        />
      </div>

      <div style={actionsWrapStyle}>
        <button
          onClick={handleGeneratePdf}
          disabled={isWorking}
          className={`${buttonBaseClasses} bg-[#1c2143] text-white shadow-lg hover:text-yellow-400 hover:scale-105 hover:shadow-md disabled:opacity-50`}
        >
          {isWorking ? "Working..." : "Generate PDF"}
        </button>

        <button
          onClick={handleShare}
          disabled={isWorking}
          className={`${buttonBaseClasses} bg-[#1c2143] text-white shadow-lg hover:text-yellow-400 hover:scale-105 hover:shadow-md disabled:opacity-50`}
        >
          Share
        </button>
      </div>
    </div>
  );
}

function FieldRow({
  label,
  value,
  onChange,
  readOnly = false,
  multiline = false,
}: {
  label: string;
  value: string;
  onChange?: (value: string) => void;
  readOnly?: boolean;
  multiline?: boolean;
}) {
  return (
    <div style={fieldRowStyle}>
      <div style={fieldLabelStyle}>{label}</div>
      <div style={fieldInputWrapStyle}>
        {multiline ? (
          <textarea
            value={value}
            readOnly={readOnly}
            onChange={(e) => onChange?.(e.target.value)}
            style={textareaStyle}
          />
        ) : (
          <input
            value={value}
            readOnly={readOnly}
            onChange={(e) => onChange?.(e.target.value)}
            style={inputStyle}
          />
        )}
      </div>
    </div>
  );
}

function ReadOnlyRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div style={fieldRowStyle}>
      <div style={fieldLabelStyle}>{label}</div>
      <div style={fieldInputWrapStyle}>
        <div style={readOnlyStyle}>{value || "-"}</div>
      </div>
    </div>
  );
}

const outerCardStyle: CSSProperties = {
  maxWidth: "980px",
  margin: "0 auto",
};

const headerStyle: CSSProperties = {
  marginBottom: "18px",
};

const titleStyle: CSSProperties = {
  margin: 0,
  color: "#ffffff",
  fontSize: "30px",
  fontWeight: 900,
};

const subtitleStyle: CSSProperties = {
  margin: "8px 0 0",
  color: "rgba(255,255,255,0.85)",
  lineHeight: 1.6,
  maxWidth: "760px",
};

const formCardStyle: CSSProperties = {
  background: "#ffffff",
  border: "1px solid #d8dde8",
  borderRadius: "14px",
  padding: "22px",
  marginBottom: "18px",
  boxShadow: "0 8px 22px rgba(0,0,0,0.06)",
};

const fieldRowStyle: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "220px 1fr",
  gap: "14px",
  alignItems: "start",
  marginBottom: "14px",
};

const fieldLabelStyle: CSSProperties = {
  color: "#1c2143",
  fontWeight: 800,
  fontSize: "14px",
  paddingTop: "10px",
};

const fieldInputWrapStyle: CSSProperties = {
  width: "100%",
};

const inputStyle: CSSProperties = {
  width: "100%",
  minHeight: "44px",
  padding: "10px 12px",
  borderRadius: "10px",
  border: "1px solid #cbd5e1",
  color: "#1c2143",
  background: "#ffffff",
  boxSizing: "border-box",
};

const textareaStyle: CSSProperties = {
  width: "100%",
  minHeight: "90px",
  padding: "10px 12px",
  borderRadius: "10px",
  border: "1px solid #cbd5e1",
  color: "#1c2143",
  background: "#ffffff",
  resize: "vertical",
  fontFamily: "inherit",
  boxSizing: "border-box",
};

const readOnlyStyle: CSSProperties = {
  width: "100%",
  minHeight: "44px",
  padding: "10px 12px",
  borderRadius: "10px",
  border: "1px solid #cbd5e1",
  color: "#1c2143",
  background: "#f8fbff",
  boxSizing: "border-box",
  lineHeight: 1.5,
};

const actionsWrapStyle: CSSProperties = {
  display: "flex",
  justifyContent: "flex-end",
  gap: "10px",
  flexWrap: "wrap",
};

const messageStyle: CSSProperties = {
  marginBottom: "16px",
  padding: "12px 14px",
  borderRadius: "10px",
  background: "#eef6ff",
  color: "#1c2143",
  border: "1px solid #bfd7ff",
};  