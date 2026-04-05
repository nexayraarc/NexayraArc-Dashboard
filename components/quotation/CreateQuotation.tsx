"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { pdf } from "@react-pdf/renderer";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "../../lib/firebase";
import QuotationDocument, {
  type QuotationData,
  type QuotationItem,
} from "./QuotationDocument";

const DRAFT_KEY = "createQuotationDraftExactPdfV2";
const COUNTER_KEY = "quotationCounterV2";

const DEFAULT_TO = "";
const DEFAULT_ATTN = "";
const DEFAULT_PROJECT = "";
const DEFAULT_SERVICE_TITLE = "";
const DEFAULT_INTRO_PREFIX =
  "Pertaining to the above-mentioned project / subject and further to your enquiry we hereby gladly submit our commercial proposal for ";
const DEFAULT_INTRO_SUFFIX =
  " in accordance with the annexures given below:";
const DEFAULT_ANNEXURE_1 = "Scope of work, Inclusions and Exclusions";
const DEFAULT_ANNEXURE_2 = "Bill of Quantity";
const DEFAULT_ANNEXURE_3 = "Terms & Conditions";
const DEFAULT_CLOSING =
  "We hope that our proposal is in line with your requirements. In case of any required additional information or clarification, you can contact the undersigned.";
const DEFAULT_SIGNATORY_NAME = "Ashish Dhir";
const DEFAULT_SIGNATORY_DESIGNATION = "Operation Manager";

const DEFAULT_EXCLUSIONS = [
  "Any materials required for the installation, including but not limited to AC units, ducting materials, communication cables, refrigerant, rubber pads. and other accessories, are not included in this quotation. All materials shall be provided by the contractor.",
  "Any kind of civil works such as foundations or steel structural support for indoor units, necessary openings for the passage of the piping and closing the openings after erection, external openings, false ceiling cutting & opening etc.",
  "All electric items as per local regulations distribution board, control panel, isolator, ELCB, P.F correction capacitors, U.V relay etc., power wiring/Conduits, up to the junction box of air conditioning units.",
  "Cranage, scaffolding, and man lift required for the installation works.",
  "Generator connection & shifting.",
  "Power and water connections required for installation and erection works.",
  "Third party testing & commissioning.",
  "Electrical & power connection.",
  "Cladding / trucking works.",
];

const DEFAULT_PAYMENT_TERMS = [
  "Payments in UAE Dirham to be paid in UAE as follows;",
  "i. 25% advance payment",
  "ii. The balance will be made against progress of works.",
  "iii. Our price doesn’t include any item which is not mentioned in this proposal.",
];

const DEFAULT_VALIDITY_DAYS = "30";

const buttonBaseClasses =
  "px-4 py-2 rounded-lg transition-all duration-200 font-semibold";

function formatTodayForQuotation(): string {
  const now = new Date();
  const day = String(now.getDate()).padStart(2, "0");
  const month = now.toLocaleString("en-US", { month: "long" });
  const year = now.getFullYear();
  return `${day}-${month}-${year}`;
}

function makeDefaultItems(): QuotationItem[] {
  return [
    {
      srNo: "1",
      description: "",
      unit: "",
      amount: "",
    },
  ];
}

function makeDefaultInclusions(): string[] {
  return [""];
}

function getNextQuotationNumber(): string {
  if (typeof window === "undefined") return "QTN-NEX-1055";

  const stored = localStorage.getItem(COUNTER_KEY);
  const nextNumber = stored ? Number(stored) : 1055;

  if (!Number.isFinite(nextNumber) || nextNumber <= 0) {
    return "QTN-NEX-1055";
  }

  return `QTN-NEX-${nextNumber}`;
}

function incrementQuotationCounter() {
  if (typeof window === "undefined") return;
  const stored = localStorage.getItem(COUNTER_KEY);
  const current = stored ? Number(stored) : 1055;
  const next = Number.isFinite(current) && current > 0 ? current + 1 : 1056;
  localStorage.setItem(COUNTER_KEY, String(next));
}

function toNumber(value: string): number {
  const parsed = Number(String(value).replace(/,/g, "").replace(/\/-/g, "").trim());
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

  return `${result} Only`;
}

function formatMoneyForPdfStyle(value: number): string {
  return `${value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}/-`;
}

export default function CreateQuotation() {
  const [quotationNo, setQuotationNo] = useState("");
  const [date, setDate] = useState("");
  const [to, setTo] = useState(DEFAULT_TO);
  const [attn, setAttn] = useState(DEFAULT_ATTN);
  const [project, setProject] = useState(DEFAULT_PROJECT);
  const [serviceTitle, setServiceTitle] = useState(DEFAULT_SERVICE_TITLE);

  const [inclusionItems, setInclusionItems] = useState<string[]>(makeDefaultInclusions());
  const [items, setItems] = useState<QuotationItem[]>(makeDefaultItems());

  const [attachments, setAttachments] = useState<File[]>([]);
  const [isWorking, setIsWorking] = useState(false);
  const [message, setMessage] = useState("");

  const [validityMode, setValidityMode] = useState<string>(DEFAULT_VALIDITY_DAYS);
  const [customValidityDays, setCustomValidityDays] = useState("");

  useEffect(() => {
    const savedDraft = localStorage.getItem(DRAFT_KEY);

    if (!savedDraft) {
      setQuotationNo(getNextQuotationNumber());
      setDate(formatTodayForQuotation());
      return;
    }

    try {
      const draft = JSON.parse(savedDraft);

      setQuotationNo(draft.quotationNo ?? getNextQuotationNumber());
      setDate(draft.date ?? formatTodayForQuotation());
      setTo(draft.to ?? DEFAULT_TO);
      setAttn(draft.attn ?? DEFAULT_ATTN);
      setProject(draft.project ?? DEFAULT_PROJECT);
      setServiceTitle(draft.serviceTitle ?? DEFAULT_SERVICE_TITLE);
      setInclusionItems(
        Array.isArray(draft.inclusionItems) && draft.inclusionItems.length > 0
          ? draft.inclusionItems
          : makeDefaultInclusions()
      );
      setItems(
        Array.isArray(draft.items) && draft.items.length > 0
          ? draft.items
          : makeDefaultItems()
      );
      setValidityMode(draft.validityMode ?? DEFAULT_VALIDITY_DAYS);
      setCustomValidityDays(draft.customValidityDays ?? "");
    } catch (error) {
      console.error("Failed to load quotation draft:", error);
      setQuotationNo(getNextQuotationNumber());
      setDate(formatTodayForQuotation());
    }
  }, []);

  useEffect(() => {
    if (!quotationNo || !date) return;

    localStorage.setItem(
      DRAFT_KEY,
      JSON.stringify({
        quotationNo,
        date,
        to,
        attn,
        project,
        serviceTitle,
        inclusionItems,
        items,
        validityMode,
        customValidityDays,
      })
    );
  }, [
    quotationNo,
    date,
    to,
    attn,
    project,
    serviceTitle,
    inclusionItems,
    items,
    validityMode,
    customValidityDays,
  ]);

  const totals = useMemo(() => {
    const totalWithoutVat = items.reduce(
      (sum, item) => sum + toNumber(item.amount || "0"),
      0
    );
    const vatPercent = 5;
    const vatAmount = totalWithoutVat * (vatPercent / 100);
    const totalWithVat = totalWithoutVat + vatAmount;

    return {
      totalWithoutVat,
      vatPercent,
      vatAmount,
      totalWithVat,
    };
  }, [items]);

  const autoAmountInWords = useMemo(
    () => amountToWords(totals.totalWithVat),
    [totals.totalWithVat]
  );

  const resolvedValidityDays =
    validityMode === "custom"
      ? customValidityDays.trim() || DEFAULT_VALIDITY_DAYS
      : validityMode;

  const validityText = `${resolvedValidityDays} Days from the date of this offer subject to written confirmation thereafter.`;

  const introParagraph = `${DEFAULT_INTRO_PREFIX}${serviceTitle || "________________"}${DEFAULT_INTRO_SUFFIX}`;

  const updateItem = (
    index: number,
    field: keyof QuotationItem,
    value: string
  ) => {
    setItems((prev) =>
      prev.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      )
    );
  };

  const addRow = () => {
    setItems((prev) => [
      ...prev,
      {
        srNo: String(prev.length + 1),
        description: "",
        unit: "",
        amount: "",
      },
    ]);
  };

  const removeRow = (index: number) => {
    setItems((prev) => {
      if (prev.length === 1) return prev;
      return prev
        .filter((_, i) => i !== index)
        .map((item, idx) => ({
          ...item,
          srNo: String(idx + 1),
        }));
    });
  };

  const updateInclusion = (index: number, value: string) => {
    setInclusionItems((prev) =>
      prev.map((item, i) => (i === index ? value : item))
    );
  };

  const addInclusion = () => {
    setInclusionItems((prev) => [...prev, ""]);
  };

  const removeInclusion = (index: number) => {
    setInclusionItems((prev) => {
      if (prev.length === 1) return prev;
      return prev.filter((_, i) => i !== index);
    });
  };

  const handleAttachments = (files: FileList | null) => {
    if (!files) return;
    setAttachments((prev) => [...prev, ...Array.from(files)]);
  };

  const removeAttachment = (index: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
  };

  const validateForm = () => {
    if (!serviceTitle.trim()) return "Please enter the service title.";

    const hasValidBoq = items.some(
      (item) => item.description.trim() || item.amount.trim()
    );

    if (!hasValidBoq) return "Please enter at least one BOQ row.";

    const hasInclusion = inclusionItems.some((item) => item.trim());
    if (!hasInclusion) return "Please enter at least one inclusion.";
    return "";
  };

  const buildQuotationData = (): QuotationData => ({
    quotationNo: quotationNo.trim(),
    date: date.trim(),
    to: to.trim(),
    attn: attn.trim(),
    project: project.trim(),
    serviceTitle: serviceTitle.trim(),
    introParagraph,
    annexure1Title: DEFAULT_ANNEXURE_1,
    annexure2Title: DEFAULT_ANNEXURE_2,
    annexure3Title: DEFAULT_ANNEXURE_3,
    closingParagraph: DEFAULT_CLOSING,
    signatoryName: DEFAULT_SIGNATORY_NAME,
    signatoryDesignation: DEFAULT_SIGNATORY_DESIGNATION,
    inclusionItems: inclusionItems.filter((item) => item.trim()),
    exclusionItems: DEFAULT_EXCLUSIONS,
    boqItems: items,
    totalWithoutVat: Number(totals.totalWithoutVat.toFixed(2)),
    vatPercent: totals.vatPercent,
    vatAmount: Number(totals.vatAmount.toFixed(2)),
    totalWithVat: Number(totals.totalWithVat.toFixed(2)),
    amountInWords: autoAmountInWords,
    paymentTerms: DEFAULT_PAYMENT_TERMS,
    validity: validityText,
    attachmentNames: attachments.map((file) => file.name),
  });

  const saveQuotation = async (quotationData: QuotationData) => {
    const docId =
      quotationData.quotationNo.replace(/[^\w\-]/g, "_") || `QTN_${Date.now()}`;

    await setDoc(
      doc(db, "quotations", docId),
      {
        ...quotationData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  };

  const resetAfterSuccess = () => {
    localStorage.removeItem(DRAFT_KEY);
    incrementQuotationCounter();

    setQuotationNo(getNextQuotationNumber());
    setDate(formatTodayForQuotation());
    setTo(DEFAULT_TO);
    setAttn(DEFAULT_ATTN);
    setProject(DEFAULT_PROJECT);
    setServiceTitle(DEFAULT_SERVICE_TITLE);
    setInclusionItems(makeDefaultInclusions());
    setItems(makeDefaultItems());
    setValidityMode(DEFAULT_VALIDITY_DAYS);
    setCustomValidityDays("");
    setAttachments([]);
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

      const quotationData = buildQuotationData();
      await saveQuotation(quotationData);

      const blob = await pdf(
        <QuotationDocument quotationData={quotationData} />
      ).toBlob();

      const file = new File([blob], `${quotationData.quotationNo}.pdf`, {
        type: "application/pdf",
      });

      const url = URL.createObjectURL(file);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = file.name;
      anchor.click();
      URL.revokeObjectURL(url);

      setMessage(`Quotation ${quotationData.quotationNo} saved and downloaded.`);
      resetAfterSuccess();
    } catch (error) {
      console.error(error);
      setMessage("Failed to generate quotation PDF.");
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

      const quotationData = buildQuotationData();
      await saveQuotation(quotationData);

      const blob = await pdf(
        <QuotationDocument quotationData={quotationData} />
      ).toBlob();

      const pdfFile = new File([blob], `${quotationData.quotationNo}.pdf`, {
        type: "application/pdf",
      });

      const shareText = [
        `Quotation No: ${quotationData.quotationNo}`,
        `Project: ${quotationData.project || "-"}`,
        `Subject: Quotation & Proposal for ${quotationData.serviceTitle}`,
        `Total With VAT: AED ${quotationData.totalWithVat.toFixed(2)}`,
      ].join("\n");

      const filesToShare = [pdfFile, ...attachments];

      if (navigator.share) {
        if (navigator.canShare?.({ files: filesToShare })) {
          await navigator.share({
            title: quotationData.quotationNo,
            text: shareText,
            files: filesToShare,
          });
        } else {
          await navigator.share({
            title: quotationData.quotationNo,
            text: shareText,
          });
        }

        setMessage(`Quotation ${quotationData.quotationNo} shared successfully.`);
        resetAfterSuccess();
        return;
      }

      await navigator.clipboard.writeText(shareText);
      setMessage("Quotation summary copied to clipboard.");
    } catch (error) {
      console.error(error);
      setMessage("Failed to share quotation.");
    } finally {
      setIsWorking(false);
    }
  };

  return (
    <div style={outerCardStyle}>
      <div style={headerStyle}>
        <div>
          <h2 style={titleStyle}>Quotation Draft</h2>
          <p style={subtitleStyle}>
            Quotation number and date are automatic. Headings, annexures, exclusions, and payment terms follow the fixed PDF style. Amount in words is generated automatically.
          </p>
        </div>
      </div>

      {message ? <div style={messageStyle}>{message}</div> : null}

      <div style={paperStyle}>
        <div style={pageHeaderLogoStyle}>NEXAYRA ARC</div>
        <div style={pageHeaderSubStyle}>GENERAL CONTRACTING LLC</div>

        <div style={inlineMetaWrapStyle}>
          <RowLabelInput label="Quotation No:" value={quotationNo} readOnly />
          <RowLabelInput label="Date:" value={date} readOnly />
          <RowLabelInput label="To:" value={to} onChange={setTo} />
          <RowLabelInput label="Attn:" value={attn} onChange={setAttn} />
          <RowLabelInput
            label="Project:"
            value={project}
            onChange={setProject}
            multiline
          />
          <RowSubjectInput
            label="Subject:"
            prefix="Quotation & Proposal for "
            value={serviceTitle}
            onChange={setServiceTitle}
          />
        </div>

        <p style={bodyParagraphStyle}>Dear Sir,</p>

        <p style={bodyParagraphStyle}>{introParagraph}</p>

        <div style={annexureLineStyle}>
          <span style={plainLabelStyle}>ANNEXURE – 1</span>
          <span style={plainValueStyle}>{DEFAULT_ANNEXURE_1}</span>
        </div>

        <div style={annexureLineStyle}>
          <span style={plainLabelStyle}>ANNEXURE – 2</span>
          <span style={plainValueStyle}>{DEFAULT_ANNEXURE_2}</span>
        </div>

        <div style={annexureLineStyle}>
          <span style={plainLabelStyle}>ANNEXURE – 3</span>
          <span style={plainValueStyle}>{DEFAULT_ANNEXURE_3}</span>
        </div>

        <p style={{ ...bodyParagraphStyle, marginTop: 24 }}>{DEFAULT_CLOSING}</p>

        <div style={signatureBlockStyle}>
          <p style={bodyParagraphStyle}>Truly yours,</p>
          <p style={bodyParagraphStyle}>For Nexayra Arc General Contracting L.L.C</p>
          <div style={signaturePlaceholderStyle}>quotation-signature.png</div>
          <p style={bodyParagraphStyle}>{DEFAULT_SIGNATORY_NAME}</p>
          <p style={bodyParagraphStyle}>{DEFAULT_SIGNATORY_DESIGNATION}</p>
        </div>
      </div>

      <div style={paperStyle}>
        <div style={underlinedHeadingCenterStyle}>ANNEXURE-1:</div>
        <div style={underlinedHeadingStyle}>OUR PROPOSAL INCLUDES THE FOLLOWING:</div>

        <div style={listWrapStyle}>
          {inclusionItems.map((item, index) => (
            <div key={index} style={listRowStyle}>
              <textarea
                value={item}
                onChange={(e) => updateInclusion(index, e.target.value)}
                style={listTextareaStyle}
              />
              <button
                onClick={() => removeInclusion(index)}
                disabled={inclusionItems.length === 1}
                className={`${buttonBaseClasses} bg-red-600 text-white hover:text-yellow-300 hover:scale-105 hover:shadow-md disabled:opacity-50`}
              >
                Remove
              </button>
            </div>
          ))}
        </div>

        <div style={{ marginTop: 10, marginBottom: 14 }}>
          <button
            onClick={addInclusion}
            className={`${buttonBaseClasses} bg-white text-[#1c2143] border border-[#1c2143] hover:text-yellow-500 hover:scale-105 hover:shadow-md`}
          >
            Add Inclusion
          </button>
        </div>

        <div style={underlinedHeadingStyle}>EXCLUSIONS:</div>
        <ul style={bulletListStyle}>
          {DEFAULT_EXCLUSIONS.map((item, index) => (
            <li key={index} style={bulletItemStyle}>
              {item}
            </li>
          ))}
        </ul>

        <div style={{ ...underlinedHeadingCenterStyle, marginTop: 14 }}>
          ANNEXURE-2:
        </div>
        <div style={underlinedHeadingStyle}>SCHEDULE OF PRICES</div>

        <p style={bodyParagraphStyle}>
          Our price for the execution of the above-mentioned scope of works is as
          follows:
        </p>

        <div style={tableStyle}>
          <div style={tableHeaderRowStyle}>
            <div style={{ ...tableCellHeaderStyle, width: "12%" }}>Sr. no.</div>
            <div style={{ ...tableCellHeaderStyle, width: "59%" }}>Description</div>
            <div style={{ ...tableCellHeaderStyle, width: "11%" }}>Unit</div>
            <div style={{ ...tableCellHeaderStyle, width: "18%" }}>Amount (AED)</div>
          </div>

          {items.slice(0, 4).map((item, index) => (
            <div key={index} style={tableRowStyle}>
              <div style={{ ...tableCellStyle, width: "12%", textAlign: "center" }}>
                {item.srNo}
              </div>
              <div style={{ ...tableCellStyle, width: "59%" }}>
                <textarea
                  value={item.description}
                  onChange={(e) =>
                    updateItem(index, "description", e.target.value)
                  }
                  style={cellTextareaStyle}
                />
              </div>
              <div style={{ ...tableCellStyle, width: "11%" }}>
                <input
                  value={item.unit}
                  onChange={(e) => updateItem(index, "unit", e.target.value)}
                  style={cellInputStyle}
                />
              </div>
              <div style={{ ...tableCellStyle, width: "18%" }}>
                <input
                  value={item.amount}
                  onChange={(e) => updateItem(index, "amount", e.target.value)}
                  style={cellInputStyle}
                />
              </div>
            </div>
          ))}

          <div style={rowButtonsWrapStyle}>
            <button
              onClick={addRow}
              className={`${buttonBaseClasses} bg-white text-[#1c2143] border border-[#1c2143] hover:text-yellow-500 hover:scale-105 hover:shadow-md`}
            >
              Add BOQ Row
            </button>
            <button
              onClick={() => removeRow(items.length - 1)}
              disabled={items.length === 1}
              className={`${buttonBaseClasses} bg-red-600 text-white hover:text-yellow-300 hover:scale-105 hover:shadow-md disabled:opacity-50`}
            >
              Remove Last BOQ Row
            </button>
          </div>
        </div>
      </div>

      <div style={paperStyle}>
        <div style={tableStyle}>
          <div style={tableHeaderRowStyle}>
            <div style={{ ...tableCellHeaderStyle, width: "12%" }}>Sr. no.</div>
            <div style={{ ...tableCellHeaderStyle, width: "59%" }}>Description</div>
            <div style={{ ...tableCellHeaderStyle, width: "11%" }}>Unit</div>
            <div style={{ ...tableCellHeaderStyle, width: "18%" }}>Amount (AED)</div>
          </div>

          {items.slice(4).map((item, idx) => {
            const actualIndex = idx + 4;
            return (
              <div key={actualIndex} style={tableRowStyle}>
                <div style={{ ...tableCellStyle, width: "12%", textAlign: "center" }}>
                  {item.srNo}
                </div>
                <div style={{ ...tableCellStyle, width: "59%" }}>
                  <textarea
                    value={item.description}
                    onChange={(e) =>
                      updateItem(actualIndex, "description", e.target.value)
                    }
                    style={cellTextareaStyle}
                  />
                </div>
                <div style={{ ...tableCellStyle, width: "11%" }}>
                  <input
                    value={item.unit}
                    onChange={(e) =>
                      updateItem(actualIndex, "unit", e.target.value)
                    }
                    style={cellInputStyle}
                  />
                </div>
                <div style={{ ...tableCellStyle, width: "18%" }}>
                  <input
                    value={item.amount}
                    onChange={(e) =>
                      updateItem(actualIndex, "amount", e.target.value)
                    }
                    style={cellInputStyle}
                  />
                </div>
              </div>
            );
          })}

          <div style={totalRowStyle}>
            <div style={totalLabelCellStyle}>Total Amount without Vat (AED)</div>
            <div style={totalValueCellStyle}>
              {formatMoneyForPdfStyle(totals.totalWithoutVat)}
            </div>
          </div>

          <div style={totalRowStyle}>
            <div style={totalLabelCellStyle}>Vat@5%</div>
            <div style={totalValueCellStyle}>
              {formatMoneyForPdfStyle(totals.vatAmount)}
            </div>
          </div>

          <div style={totalRowStyle}>
            <div style={totalLabelCellStyle}>Total Amount with Vat</div>
            <div style={totalValueCellStyle}>
              {formatMoneyForPdfStyle(totals.totalWithVat)}
            </div>
          </div>

          <div style={wordsRowStyle}>
            <div style={wordsLabelStyle}>In Words (AED):</div>
            <div style={wordsValueStyle}>{autoAmountInWords}</div>
          </div>
        </div>

        <div style={{ marginTop: 22 }}>
          <div style={underlinedHeadingStyle}>PAYMENT TERMS:</div>
          <div style={staticBlockStyle}>
            {DEFAULT_PAYMENT_TERMS.map((term, index) => (
              <div key={index} style={staticBlockLineStyle}>
                {term}
              </div>
            ))}
          </div>
        </div>

        <div style={{ marginTop: 22 }}>
          <div style={underlinedHeadingStyle}>VALIDITY:</div>
          <div style={validityRowStyle}>
            <select
              value={validityMode}
              onChange={(e) => setValidityMode(e.target.value)}
              style={selectStyle}
            >
              <option value="15">15 Days</option>
              <option value="30">30 Days</option>
              <option value="45">45 Days</option>
              <option value="60">60 Days</option>
              <option value="90">90 Days</option>
              <option value="custom">Custom</option>
            </select>

            {validityMode === "custom" ? (
              <input
                placeholder="Custom days"
                value={customValidityDays}
                onChange={(e) => setCustomValidityDays(e.target.value)}
                style={customInputStyle}
              />
            ) : null}
          </div>

          <div style={validityTextPreviewStyle}>{validityText}</div>
        </div>

        <div style={{ marginTop: 22 }}>
          <div style={underlinedHeadingStyle}>ATTACHMENTS:</div>
          <div style={{ marginBottom: 10 }}>
            <input
              type="file"
              multiple
              onChange={(e) => handleAttachments(e.target.files)}
              style={{ color: "#111827", fontFamily: "'Times New Roman', serif" }}
            />
          </div>

          {attachments.length > 0 ? (
            <div style={{ display: "grid", gap: "8px" }}>
              {attachments.map((file, index) => (
                <div key={`${file.name}-${index}`} style={attachmentRowStyle}>
                  <span>{file.name}</span>
                  <button
                    onClick={() => removeAttachment(index)}
                    className={`${buttonBaseClasses} bg-red-600 text-white hover:text-yellow-300 hover:scale-105 hover:shadow-md`}
                    style={{ padding: "6px 10px", fontSize: "12px" }}
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          ) : null}
        </div>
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

function RowLabelInput({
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
    <div style={rowInputWrapStyle}>
      <div style={rowLabelStyle}>{label}</div>
      <div style={rowFieldStyle}>
        {multiline ? (
          <textarea
            value={value}
            readOnly={readOnly}
            onChange={(e) => onChange?.(e.target.value)}
            style={rowTextareaStyle}
          />
        ) : (
          <input
            value={value}
            readOnly={readOnly}
            onChange={(e) => onChange?.(e.target.value)}
            style={rowInputStyle}
          />
        )}
      </div>
    </div>
  );
}

function RowSubjectInput({
  label,
  prefix,
  value,
  onChange,
}: {
  label: string;
  prefix: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div style={rowInputWrapStyle}>
      <div style={rowLabelStyle}>{label}</div>
      <div style={{ ...rowFieldStyle, display: "flex", alignItems: "center", gap: 6 }}>
        <span style={subjectPrefixStyle}>{prefix}</span>
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          style={subjectInputStyle}
        />
      </div>
    </div>
  );
}

const outerCardStyle: CSSProperties = {
  maxWidth: "1160px",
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
  maxWidth: "840px",
};

const paperStyle: CSSProperties = {
  background: "#ffffff",
  border: "1px solid #d8dde8",
  borderRadius: "10px",
  padding: "24px 26px",
  marginBottom: "18px",
  boxShadow: "0 8px 22px rgba(0,0,0,0.06)",
  fontFamily: "'Times New Roman', Georgia, serif",
  color: "#111827",
};

const pageHeaderLogoStyle: CSSProperties = {
  fontSize: "26px",
  fontWeight: 700,
  color: "#1c2143",
  lineHeight: 1,
};

const pageHeaderSubStyle: CSSProperties = {
  fontSize: "12px",
  fontWeight: 700,
  letterSpacing: "0.06em",
  marginBottom: "22px",
};

const inlineMetaWrapStyle: CSSProperties = {
  display: "grid",
  gap: "10px",
};

const rowInputWrapStyle: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "82px 1fr",
  gap: "12px",
  alignItems: "start",
};

const rowLabelStyle: CSSProperties = {
  fontSize: "16px",
  lineHeight: 1.4,
  paddingTop: "8px",
};

const rowFieldStyle: CSSProperties = {
  width: "100%",
};

const rowInputStyle: CSSProperties = {
  width: "100%",
  minHeight: "38px",
  padding: "8px 10px",
  fontSize: "16px",
  fontFamily: "'Times New Roman', Georgia, serif",
  border: "1px solid #cbd5e1",
  borderRadius: "6px",
  boxSizing: "border-box",
};

const rowTextareaStyle: CSSProperties = {
  width: "100%",
  minHeight: "62px",
  padding: "8px 10px",
  fontSize: "16px",
  fontFamily: "'Times New Roman', Georgia, serif",
  border: "1px solid #cbd5e1",
  borderRadius: "6px",
  resize: "vertical",
  boxSizing: "border-box",
};

const subjectPrefixStyle: CSSProperties = {
  fontSize: "16px",
  whiteSpace: "nowrap",
};

const subjectInputStyle: CSSProperties = {
  flex: 1,
  minHeight: "38px",
  padding: "8px 10px",
  fontSize: "16px",
  fontFamily: "'Times New Roman', Georgia, serif",
  border: "1px solid #cbd5e1",
  borderRadius: "6px",
};

const bodyParagraphStyle: CSSProperties = {
  fontSize: "16px",
  lineHeight: 1.4,
  margin: "10px 0",
};

const annexureLineStyle: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "165px 1fr",
  gap: "8px",
  marginTop: "18px",
  fontSize: "18px",
};

const plainLabelStyle: CSSProperties = {
  fontWeight: 400,
};

const plainValueStyle: CSSProperties = {
  fontWeight: 400,
};

const signatureBlockStyle: CSSProperties = {
  marginTop: "34px",
};

const signaturePlaceholderStyle: CSSProperties = {
  width: "120px",
  height: "36px",
  border: "1px dashed #94a3b8",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  fontSize: "12px",
  color: "#64748b",
  margin: "10px 0 6px",
};

const underlinedHeadingCenterStyle: CSSProperties = {
  textAlign: "center",
  fontSize: "18px",
  fontWeight: 700,
  textDecoration: "underline",
  marginBottom: "16px",
};

const underlinedHeadingStyle: CSSProperties = {
  fontSize: "16px",
  fontWeight: 700,
  textDecoration: "underline",
  marginBottom: "10px",
};

const listWrapStyle: CSSProperties = {
  display: "grid",
  gap: "10px",
};

const listRowStyle: CSSProperties = {
  display: "flex",
  gap: "10px",
  alignItems: "start",
};

const listTextareaStyle: CSSProperties = {
  flex: 1,
  minHeight: "76px",
  padding: "10px 12px",
  border: "1px solid #cbd5e1",
  borderRadius: "6px",
  fontSize: "15px",
  fontFamily: "'Times New Roman', Georgia, serif",
  resize: "vertical",
  boxSizing: "border-box",
};

const bulletListStyle: CSSProperties = {
  margin: "0 0 14px 22px",
  padding: 0,
};

const bulletItemStyle: CSSProperties = {
  fontSize: "16px",
  lineHeight: 1.35,
  marginBottom: "6px",
};

const tableStyle: CSSProperties = {
  border: "1px solid #111827",
  marginTop: "10px",
};

const tableHeaderRowStyle: CSSProperties = {
  display: "flex",
  background: "#d8e4f2",
  borderBottom: "1px solid #111827",
};

const tableCellHeaderStyle: CSSProperties = {
  padding: "8px 6px",
  fontSize: "15px",
  fontWeight: 700,
  textAlign: "center",
  borderRight: "1px solid #111827",
  boxSizing: "border-box",
};

const tableRowStyle: CSSProperties = {
  display: "flex",
  borderBottom: "1px solid #111827",
  minHeight: "58px",
};

const tableCellStyle: CSSProperties = {
  padding: "0",
  borderRight: "1px solid #111827",
  boxSizing: "border-box",
  display: "flex",
  alignItems: "stretch",
};

const cellInputStyle: CSSProperties = {
  width: "100%",
  border: "none",
  outline: "none",
  padding: "8px 6px",
  fontSize: "15px",
  fontFamily: "'Times New Roman', Georgia, serif",
  boxSizing: "border-box",
};

const cellTextareaStyle: CSSProperties = {
  width: "100%",
  minHeight: "56px",
  border: "none",
  outline: "none",
  resize: "vertical",
  padding: "8px 6px",
  fontSize: "15px",
  lineHeight: 1.25,
  fontFamily: "'Times New Roman', Georgia, serif",
  boxSizing: "border-box",
};

const rowButtonsWrapStyle: CSSProperties = {
  display: "flex",
  gap: "10px",
  padding: "10px 8px",
  justifyContent: "flex-start",
  borderTop: "1px solid #111827",
};

const totalRowStyle: CSSProperties = {
  display: "flex",
  borderBottom: "1px solid #111827",
};

const totalLabelCellStyle: CSSProperties = {
  width: "82%",
  padding: "6px 8px",
  textAlign: "center",
  fontSize: "16px",
  borderRight: "1px solid #111827",
  boxSizing: "border-box",
};

const totalValueCellStyle: CSSProperties = {
  width: "18%",
  padding: "6px 8px",
  textAlign: "right",
  fontSize: "16px",
  boxSizing: "border-box",
};

const wordsRowStyle: CSSProperties = {
  display: "flex",
};

const wordsLabelStyle: CSSProperties = {
  width: "22%",
  padding: "6px 8px",
  fontSize: "16px",
  fontWeight: 700,
  borderRight: "1px solid #111827",
  boxSizing: "border-box",
};

const wordsValueStyle: CSSProperties = {
  width: "78%",
  padding: "6px 8px",
  fontSize: "16px",
  fontWeight: 700,
  boxSizing: "border-box",
};

const staticBlockStyle: CSSProperties = {
  marginTop: 4,
};

const staticBlockLineStyle: CSSProperties = {
  fontSize: "16px",
  lineHeight: 1.3,
  marginBottom: 2,
};

const validityRowStyle: CSSProperties = {
  display: "flex",
  gap: "10px",
  alignItems: "center",
  marginBottom: "10px",
};

const selectStyle: CSSProperties = {
  minHeight: "40px",
  minWidth: "180px",
  padding: "8px 10px",
  fontSize: "15px",
  fontFamily: "'Times New Roman', Georgia, serif",
  border: "1px solid #cbd5e1",
  borderRadius: "6px",
  background: "#fff",
};

const customInputStyle: CSSProperties = {
  minHeight: "40px",
  width: "140px",
  padding: "8px 10px",
  fontSize: "15px",
  fontFamily: "'Times New Roman', Georgia, serif",
  border: "1px solid #cbd5e1",
  borderRadius: "6px",
};

const validityTextPreviewStyle: CSSProperties = {
  fontSize: "16px",
  lineHeight: 1.4,
};

const attachmentRowStyle: CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: "12px",
  padding: "10px 12px",
  borderRadius: "8px",
  background: "#f8fafc",
  border: "1px solid #d9deea",
  fontFamily: "'Times New Roman', Georgia, serif",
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