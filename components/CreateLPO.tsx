"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { auth } from "../lib/firebase";
import type { LpoItem, LpoPdfData } from "./LpoDocument";

type PaymentPreset = "15" | "30" | "60" | "90" | "custom";
type DeliveryPreset = "Days" | "Weeks" | "Months" | "custom";

const DRAFT_KEY = "createLpoDraftV7";

const makeEmptyItem = (): LpoItem => ({
  description: "",
  qty: "1",
  uom: "Nos",
  amount: "",
  discount: "0",
});

type LpoCreatePayload = Omit<
  LpoPdfData,
  "nxrNo" | "approved" | "approvedAt" | "approvedBy" | "shareLink"
>;

type CreateLpoApiResponse = {
  ok: boolean;
  message?: string;
  lpo?: LpoPdfData;
};

async function parseJsonResponse<T>(response: Response): Promise<T> {
  const contentType = response.headers.get("content-type") || "";
  const rawText = await response.text();

  if (!contentType.includes("application/json")) {
    console.error("Non-JSON API response:", rawText);
    throw new Error(
      "The API returned HTML instead of JSON. Check the server route, Firebase Admin setup, and environment variables."
    );
  }

  try {
    return JSON.parse(rawText) as T;
  } catch (error) {
    console.error("JSON parse error:", error, rawText);
    throw new Error("The API returned invalid JSON.");
  }
}

export default function CreateLPO() {
  const [nxrNo, setNxrNo] = useState<number | null>(null);

  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [project, setProject] = useState("");
  const [siteLocation, setSiteLocation] = useState("");
  const [contact, setContact] = useState("");
  const [reference, setReference] = useState("");

  const [vendorName, setVendorName] = useState("");
  const [vendorAddress, setVendorAddress] = useState("");
  const [vendorPhone, setVendorPhone] = useState("");
  const [vendorTRN, setVendorTRN] = useState("");

  const [paymentPreset, setPaymentPreset] = useState<PaymentPreset>("30");
  const [customPaymentDays, setCustomPaymentDays] = useState("");

  const [deliveryNumber, setDeliveryNumber] = useState("");
  const [deliveryPreset, setDeliveryPreset] = useState<DeliveryPreset>("Days");
  const [customDeliveryTime, setCustomDeliveryTime] = useState("");

  const [requestedBy, setRequestedBy] = useState("");
  const [preparedBy, setPreparedBy] = useState("");

  const [items, setItems] = useState<LpoItem[]>([makeEmptyItem()]);
  const [attachments, setAttachments] = useState<File[]>([]);

  const [isWorking, setIsWorking] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const savedDraft = localStorage.getItem(DRAFT_KEY);
    if (!savedDraft) return;

    try {
      const draft = JSON.parse(savedDraft);

      setClientName(draft.clientName ?? "");
      setClientPhone(draft.clientPhone ?? "");
      setProject(draft.project ?? "");
      setSiteLocation(draft.siteLocation ?? "");
      setContact(draft.contact ?? "");
      setReference(draft.reference ?? "");

      setVendorName(draft.vendorName ?? "");
      setVendorAddress(draft.vendorAddress ?? "");
      setVendorPhone(draft.vendorPhone ?? "");
      setVendorTRN(draft.vendorTRN ?? "");

      setPaymentPreset(draft.paymentPreset ?? "30");
      setCustomPaymentDays(draft.customPaymentDays ?? "");

      setDeliveryNumber(draft.deliveryNumber ?? "");
      setDeliveryPreset(draft.deliveryPreset ?? "Days");
      setCustomDeliveryTime(draft.customDeliveryTime ?? "");

      setRequestedBy(draft.requestedBy ?? "");
      setPreparedBy(draft.preparedBy ?? "");

      if (Array.isArray(draft.items) && draft.items.length > 0) {
        setItems(draft.items);
      }
    } catch (error) {
      console.error("Failed to restore draft", error);
    }
  }, []);

  useEffect(() => {
    const draft = {
      clientName,
      clientPhone,
      project,
      siteLocation,
      contact,
      reference,
      vendorName,
      vendorAddress,
      vendorPhone,
      vendorTRN,
      paymentPreset,
      customPaymentDays,
      deliveryNumber,
      deliveryPreset,
      customDeliveryTime,
      requestedBy,
      preparedBy,
      items,
    };

    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  }, [
    clientName,
    clientPhone,
    project,
    siteLocation,
    contact,
    reference,
    vendorName,
    vendorAddress,
    vendorPhone,
    vendorTRN,
    paymentPreset,
    customPaymentDays,
    deliveryNumber,
    deliveryPreset,
    customDeliveryTime,
    requestedBy,
    preparedBy,
    items,
  ]);

  const paymentTerms = useMemo(() => {
    if (paymentPreset === "custom") {
      return customPaymentDays.trim()
        ? `${customPaymentDays.trim()} days Credit`
        : "";
    }
    return `${paymentPreset} days Credit`;
  }, [paymentPreset, customPaymentDays]);

  const resolvedDelivery = useMemo(() => {
    if (deliveryPreset === "custom") {
      const customText = customDeliveryTime.trim();
      return {
        deliveryPreset: "",
        deliveryterms:
          deliveryNumber.trim() && customText
            ? `${deliveryNumber.trim()} ${customText}`
            : customText,
      };
    }

    return {
      deliveryPreset,
      deliveryterms: deliveryPreset.toLowerCase(),
    };
  }, [deliveryNumber, deliveryPreset, customDeliveryTime]);

  const getItemNumbers = (item: LpoItem) => {
    const qty = Number(item.qty || 0);
    const unitPrice = Number(item.amount || 0);
    const discountPercent = Math.max(0, Number(item.discount || 0));

    const gross = qty * unitPrice;
    const discountAmount = gross * (discountPercent / 100);
    const subtotal = gross - discountAmount;
    const vat = subtotal * 0.05;
    const total = subtotal + vat;

    return {
      discountAmount,
      subtotal,
      vat,
      total,
    };
  };

  const totals = useMemo(() => {
    return items.reduce(
      (acc, item) => {
        const row = getItemNumbers(item);
        acc.discountAmount += row.discountAmount;
        acc.subtotal += row.subtotal;
        acc.vat += row.vat;
        acc.total += row.total;
        return acc;
      },
      { discountAmount: 0, subtotal: 0, vat: 0, total: 0 }
    );
  }, [items]);

  const addItemRow = () => {
    setItems((prev) => [...prev, makeEmptyItem()]);
  };

  const removeItemRow = (index: number) => {
    setItems((prev) => {
      if (prev.length === 1) return prev;
      return prev.filter((_, i) => i !== index);
    });
  };

  const updateItem = (index: number, field: keyof LpoItem, value: string) => {
    setItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    );
  };

  const handleAttachments = (files: FileList | null) => {
    if (!files) return;
    setAttachments((prev) => [...prev, ...Array.from(files)]);
  };

  const removeAttachment = (index: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
  };

  const buildLpoPayload = (): LpoCreatePayload => ({
    clientName: clientName.trim(),
    clientPhone: clientPhone.trim(),
    project: project.trim(),
    siteLocation: siteLocation.trim(),
    contact: contact.trim(),
    reference: reference.trim(),

    vendorName: vendorName.trim(),
    vendorAddress: vendorAddress.trim(),
    vendorPhone: vendorPhone.trim(),
    vendorTRN: vendorTRN.trim(),

    items,
    totalDiscount: Number(totals.discountAmount.toFixed(2)),
    subtotal: Number(totals.subtotal.toFixed(2)),
    vat: Number(totals.vat.toFixed(2)),
    total: Number(totals.total.toFixed(2)),

    paymentTerms,
    deliveryterms: resolvedDelivery.deliveryterms,
    deliveryPreset: resolvedDelivery.deliveryPreset,
    deliverynumber: deliveryNumber.trim(),

    requestedBy: requestedBy.trim(),
    preparedBy: preparedBy.trim(),

    attachmentNames: attachments.map((file) => file.name),
  });

  const validateForm = () => {
    const hasValidItem = items.some(
      (item) =>
        item.description.trim() &&
        Number(item.qty) > 0 &&
        Number(item.amount) >= 0
    );

    if (!clientName.trim()) return "Please enter Client Name.";
    if (!project.trim()) return "Please enter Project Name.";
    if (!siteLocation.trim()) return "Please enter Site Location.";
    if (!vendorName.trim()) return "Please enter Vendor Name.";
    if (!requestedBy.trim()) return "Please enter Requested By.";
    if (!preparedBy.trim()) return "Please enter Prepared By.";

    if (paymentPreset === "custom" && !customPaymentDays.trim()) {
      return "Please enter custom payment days.";
    }

    if (deliveryPreset === "custom" && !customDeliveryTime.trim()) {
      return "Please enter custom delivery time.";
    }

    if (!hasValidItem) return "Please add at least one valid item.";

    return "";
  };

  const createLpoOnServer = async (): Promise<LpoPdfData> => {
    const currentUser = auth.currentUser;

    if (!currentUser) {
      throw new Error("You must be logged in.");
    }

    const token = await currentUser.getIdToken();
    const payload = buildLpoPayload();

    const response = await fetch("/api/lpo", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });

    const data = await parseJsonResponse<CreateLpoApiResponse>(response);

    if (!response.ok || !data.ok || !data.lpo) {
      throw new Error(data.message || "Failed to create LPO.");
    }

    return data.lpo;
  };

  const generatePdfFile = async (lpoData: LpoPdfData) => {
    const [{ pdf }, { default: LpoDocument }] = await Promise.all([
      import("@react-pdf/renderer"),
      import("./LpoDocument"),
    ]);

    const logoUrl = `${window.location.origin}/nexayra.png`;

    const blob = await pdf(
      <LpoDocument lpoData={lpoData} logo={logoUrl} />
    ).toBlob();

    return new File([blob], `LPO-${lpoData.nxrNo}.pdf`, {
      type: "application/pdf",
    });
  };

  const clearDraft = () => {
    localStorage.removeItem(DRAFT_KEY);

    setNxrNo(null);
    setClientName("");
    setClientPhone("");
    setProject("");
    setSiteLocation("");
    setContact("");
    setReference("");

    setVendorName("");
    setVendorAddress("");
    setVendorPhone("");
    setVendorTRN("");

    setPaymentPreset("30");
    setCustomPaymentDays("");

    setDeliveryNumber("");
    setDeliveryPreset("Days");
    setCustomDeliveryTime("");

    setRequestedBy("");
    setPreparedBy("");

    setItems([makeEmptyItem()]);
    setAttachments([]);
  };

  const handleDownload = async () => {
    const error = validateForm();
    if (error) {
      setMessage(error);
      return;
    }

    try {
      setIsWorking(true);
      setMessage("");

      const createdLpo = await createLpoOnServer();
      setNxrNo(createdLpo.nxrNo);

      const pdfFile = await generatePdfFile(createdLpo);
      const url = URL.createObjectURL(pdfFile);

      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = pdfFile.name;
      anchor.click();

      URL.revokeObjectURL(url);

      setMessage(`LPO #${createdLpo.nxrNo} saved and downloaded.`);
      clearDraft();
    } catch (error) {
      console.error(error);
      setMessage(
        error instanceof Error ? error.message : "Failed to generate the PDF."
      );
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

      const createdLpo = await createLpoOnServer();
      setNxrNo(createdLpo.nxrNo);

      const pdfFile = await generatePdfFile(createdLpo);

      const shareUrl =
        createdLpo.shareLink || `${window.location.origin}/?lpo=${createdLpo.nxrNo}`;

      const shareText = [
        `LPO #${createdLpo.nxrNo}`,
        `Client: ${createdLpo.clientName}`,
        `Project: ${createdLpo.project}`,
        `Total: AED ${createdLpo.total.toFixed(2)}`,
        `Approve here: ${shareUrl}`,
      ].join("\n");

      const filesToShare = [pdfFile, ...attachments];

      if (navigator.share) {
        if (navigator.canShare?.({ files: filesToShare })) {
          await navigator.share({
            title: `LPO #${createdLpo.nxrNo}`,
            text: shareText,
            url: shareUrl,
            files: filesToShare,
          });
        } else {
          await navigator.share({
            title: `LPO #${createdLpo.nxrNo}`,
            text: shareText,
            url: shareUrl,
          });
        }

        setMessage(`LPO #${createdLpo.nxrNo} shared successfully.`);
        clearDraft();
        return;
      }

      await navigator.clipboard.writeText(shareText);
      setMessage("Approval link copied to clipboard.");
    } catch (error) {
      console.error(error);
      setMessage(
        error instanceof Error ? error.message : "Failed to share the LPO."
      );
    } finally {
      setIsWorking(false);
    }
  };

  return (
    <div style={cardStyle}>
      <div style={headerStyle}>
        <div>
          <h2 style={{ margin: 0, color: "#1c2143", fontSize: "28px" }}>
            {nxrNo ? `LPO #${nxrNo}` : "LPO Draft"}
          </h2>
          <p style={{ margin: "6px 0 0", color: "#5b6385" }}>
            {nxrNo
              ? "Nexayra Arc General Contracting L.L.C."
              : "Number will be assigned when you generate or share."}
          </p>
        </div>

        <div style={actionRowStyle}>
          <button
            onClick={handleDownload}
            disabled={isWorking}
            style={primaryButtonStyle}
          >
            {isWorking ? "Working..." : "Generate PDF"}
          </button>

          <button
            onClick={handleShare}
            disabled={isWorking}
            style={secondaryButtonStyle}
          >
            {isWorking ? "Working..." : "Share"}
          </button>
        </div>
      </div>

      {message ? <div style={messageStyle}>{message}</div> : null}

      <div style={sectionTitleStyle}>Project Details</div>
      <div style={twoColumnGridStyle}>
        <input
          placeholder="Project Code"
          value={project}
          onChange={(e) => setProject(e.target.value)}
          style={inputStyle}
        />
        <input
          placeholder="Project Name"
          value={clientName}
          onChange={(e) => setClientName(e.target.value)}
          style={inputStyle}
        />
        <input
          placeholder="Contact Person"
          value={contact}
          onChange={(e) => setContact(e.target.value)}
          style={inputStyle}
        />
        <input
          placeholder="Contact Number"
          value={clientPhone}
          onChange={(e) => setClientPhone(e.target.value)}
          style={inputStyle}
        />
        <input
          placeholder="Site Location"
          value={siteLocation}
          onChange={(e) => setSiteLocation(e.target.value)}
          style={inputStyle}
        />
        <input
          placeholder="Quotation Reference Number"
          value={reference}
          onChange={(e) => setReference(e.target.value)}
          style={inputStyle}
        />
      </div>

      <div style={sectionTitleStyle}>Vendor Details</div>
      <div style={twoColumnGridStyle}>
        <input
          placeholder="Vendor Name"
          value={vendorName}
          onChange={(e) => setVendorName(e.target.value)}
          style={inputStyle}
        />
        <input
          placeholder="Vendor Address"
          value={vendorAddress}
          onChange={(e) => setVendorAddress(e.target.value)}
          style={inputStyle}
        />
        <input
          placeholder="Vendor Phone"
          value={vendorPhone}
          onChange={(e) => setVendorPhone(e.target.value)}
          style={inputStyle}
        />
        <input
          placeholder="Vendor TRN"
          value={vendorTRN}
          onChange={(e) => setVendorTRN(e.target.value)}
          style={inputStyle}
        />
      </div>

      <div style={sectionTitleStyle}>Payment Terms</div>
      <div style={paymentRowStyle}>
        <select
          value={paymentPreset}
          onChange={(e) => setPaymentPreset(e.target.value as PaymentPreset)}
          style={compactInputStyle}
        >
          <option value="15">15 days Credit</option>
          <option value="30">30 days Credit</option>
          <option value="60">60 days Credit</option>
          <option value="90">90 days Credit</option>
          <option value="custom">Custom</option>
        </select>

        {paymentPreset === "custom" ? (
          <input
            type="number"
            min="1"
            placeholder="Enter custom number of days"
            value={customPaymentDays}
            onChange={(e) => setCustomPaymentDays(e.target.value)}
            style={compactInputStyle}
          />
        ) : null}
      </div>

      <div style={sectionTitleStyle}>Item Details</div>

      <div style={itemHeaderStyle}>
        <div style={{ ...itemColStyle, flex: 4.2 }}>Description</div>
        <div style={{ ...itemColStyle, width: "90px" }}>Qty</div>
        <div style={{ ...itemColStyle, width: "100px" }}>Unit</div>
        <div style={{ ...itemColStyle, width: "130px" }}>Amount</div>
        <div style={{ ...itemColStyle, width: "130px" }}>Discount %</div>
        <div style={{ ...itemColStyle, width: "90px" }} />
      </div>

      {items.map((item, index) => (
        <div key={index} style={itemRowStyle}>
          <input
            placeholder="Description"
            value={item.description}
            onChange={(e) => updateItem(index, "description", e.target.value)}
            style={{ ...inputStyle, marginBottom: 0, flex: 4.2 }}
          />
          <input
            type="number"
            min="0"
            placeholder="Qty"
            value={item.qty}
            onChange={(e) => updateItem(index, "qty", e.target.value)}
            style={{ ...inputStyle, marginBottom: 0, width: "90px" }}
          />
          <input
            placeholder="UOM"
            value={item.uom}
            onChange={(e) => updateItem(index, "uom", e.target.value)}
            style={{ ...inputStyle, marginBottom: 0, width: "100px" }}
          />
          <input
            type="number"
            min="0"
            step="0.01"
            placeholder="Amount"
            value={item.amount}
            onChange={(e) => updateItem(index, "amount", e.target.value)}
            style={{ ...inputStyle, marginBottom: 0, width: "130px" }}
          />
          <input
            type="number"
            min="0"
            max="100"
            step="0.01"
            placeholder="Discount %"
            value={item.discount}
            onChange={(e) => updateItem(index, "discount", e.target.value)}
            style={{ ...inputStyle, marginBottom: 0, width: "130px" }}
          />
          <button
            onClick={() => removeItemRow(index)}
            disabled={items.length === 1}
            style={{
              ...dangerButtonStyle,
              opacity: items.length === 1 ? 0.5 : 1,
              width: "90px",
            }}
          >
            Remove
          </button>
        </div>
      ))}

      <div style={{ marginTop: "12px", marginBottom: "18px" }}>
        <button
          onClick={addItemRow}
          disabled={isWorking}
          style={outlineButtonStyle}
        >
          Add Item
        </button>
      </div>

      <div style={sectionTitleStyle}>Delivery Terms</div>
      <div style={paymentRowStyle}>
        <input
          placeholder="Delivery Time"
          value={deliveryNumber}
          onChange={(e) => setDeliveryNumber(e.target.value)}
          style={compactInputStyle}
        />

        <select
          value={deliveryPreset}
          onChange={(e) => setDeliveryPreset(e.target.value as DeliveryPreset)}
          style={compactInputStyle}
        >
          <option value="Days">Days</option>
          <option value="Weeks">Weeks</option>
          <option value="Months">Months</option>
          <option value="custom">Custom</option>
        </select>

        {deliveryPreset === "custom" ? (
          <input
            type="text"
            placeholder="Enter custom delivery term"
            value={customDeliveryTime}
            onChange={(e) => setCustomDeliveryTime(e.target.value)}
            style={compactInputStyle}
          />
        ) : null}
      </div>

      <div style={sectionTitleStyle}>Approval Details</div>
      <div style={twoColumnGridStyle}>
        <input
          placeholder="Requested By"
          value={requestedBy}
          onChange={(e) => setRequestedBy(e.target.value)}
          style={inputStyle}
        />
        <input
          placeholder="Prepared By"
          value={preparedBy}
          onChange={(e) => setPreparedBy(e.target.value)}
          style={inputStyle}
        />
      </div>

      <div style={sectionTitleStyle}>Attachments</div>
      <div style={{ marginBottom: "16px" }}>
        <input
          type="file"
          multiple
          onChange={(e) => handleAttachments(e.target.files)}
          style={{ color: "#1c2143" }}
        />

        {attachments.length > 0 ? (
          <div style={{ marginTop: "12px", display: "grid", gap: "8px" }}>
            {attachments.map((file, index) => (
              <div key={`${file.name}-${index}`} style={attachmentRowStyle}>
                <span style={{ color: "#1c2143", fontSize: "14px" }}>
                  {file.name}
                </span>
                <button
                  onClick={() => removeAttachment(index)}
                  style={miniDangerButtonStyle}
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        ) : null}
      </div>

      <div style={summaryCardStyle}>
        <p style={summaryLineStyle}>
          <span>Total Discount:</span>
          <strong>AED {totals.discountAmount.toFixed(2)}</strong>
        </p>
        <p style={summaryLineStyle}>
          <span>Subtotal:</span>
          <strong>AED {totals.subtotal.toFixed(2)}</strong>
        </p>
        <p style={summaryLineStyle}>
          <span>VAT (5%):</span>
          <strong>AED {totals.vat.toFixed(2)}</strong>
        </p>
        <h3 style={{ ...summaryLineStyle, margin: 0, fontSize: "22px" }}>
          <span>Total:</span>
          <strong>AED {totals.total.toFixed(2)}</strong>
        </h3>
      </div>
    </div>
  );
}

const cardStyle: CSSProperties = {
  maxWidth: "1150px",
  margin: "0 auto",
  background: "white",
  padding: "24px",
  borderRadius: "18px",
  border: "1px solid #d9deea",
  boxShadow: "0 10px 30px rgba(0,0,0,0.08)",
};

const headerStyle: CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "flex-start",
  gap: "16px",
  flexWrap: "wrap",
  marginBottom: "20px",
};

const actionRowStyle: CSSProperties = {
  display: "flex",
  gap: "10px",
  flexWrap: "wrap",
};

const inputStyle: CSSProperties = {
  width: "100%",
  padding: "12px 14px",
  borderRadius: "10px",
  border: "1px solid #c9d0e3",
  color: "#1c2143",
  background: "#fff",
  marginBottom: "10px",
};

const compactInputStyle: CSSProperties = {
  minWidth: "220px",
  padding: "12px 14px",
  borderRadius: "10px",
  border: "1px solid #c9d0e3",
  color: "#1c2143",
  background: "#fff",
};

const paymentRowStyle: CSSProperties = {
  display: "flex",
  gap: "12px",
  flexWrap: "wrap",
};

const primaryButtonStyle: CSSProperties = {
  padding: "12px 18px",
  background: "#1c2143",
  color: "white",
  borderRadius: "10px",
  border: "none",
  cursor: "pointer",
  fontWeight: 700,
};

const secondaryButtonStyle: CSSProperties = {
  padding: "12px 18px",
  background: "#0f766e",
  color: "white",
  borderRadius: "10px",
  border: "none",
  cursor: "pointer",
  fontWeight: 700,
};

const outlineButtonStyle: CSSProperties = {
  padding: "12px 18px",
  background: "#f5f7fb",
  color: "#1c2143",
  borderRadius: "10px",
  border: "1px solid #c9d0e3",
  cursor: "pointer",
  fontWeight: 700,
};

const dangerButtonStyle: CSSProperties = {
  padding: "12px 14px",
  background: "#b91c1c",
  color: "white",
  borderRadius: "10px",
  border: "none",
  cursor: "pointer",
  fontWeight: 700,
};

const miniDangerButtonStyle: CSSProperties = {
  padding: "6px 10px",
  background: "#b91c1c",
  color: "white",
  borderRadius: "8px",
  border: "none",
  cursor: "pointer",
  fontSize: "12px",
  fontWeight: 700,
};

const twoColumnGridStyle: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
  gap: "12px",
};

const sectionTitleStyle: CSSProperties = {
  fontSize: "16px",
  fontWeight: 700,
  color: "#1c2143",
  margin: "20px 0 10px",
};

const itemHeaderStyle: CSSProperties = {
  display: "flex",
  gap: "10px",
  marginBottom: "8px",
  color: "#5b6385",
  fontWeight: 700,
  fontSize: "13px",
};

const itemRowStyle: CSSProperties = {
  display: "flex",
  gap: "10px",
  marginBottom: "10px",
  alignItems: "center",
};

const itemColStyle: CSSProperties = {
  fontSize: "13px",
};

const summaryCardStyle: CSSProperties = {
  marginTop: "24px",
  padding: "18px",
  borderRadius: "14px",
  background: "#f7f9fc",
  border: "1px solid #d9deea",
};

const summaryLineStyle: CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  margin: "0 0 10px",
  color: "#1c2143",
};

const attachmentRowStyle: CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: "12px",
  padding: "10px 12px",
  borderRadius: "10px",
  background: "#f7f9fc",
  border: "1px solid #d9deea",
};

const messageStyle: CSSProperties = {
  marginBottom: "16px",
  padding: "12px 14px",
  borderRadius: "10px",
  background: "#eef6ff",
  color: "#1c2143",
  border: "1px solid #bfd7ff",
};