"use client";

import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Image,
  Link,
} from "@react-pdf/renderer";

export interface QuotationItem {
  srNo: string;
  description: string;
  unit: string;
  amount: string;
}

export interface QuotationData {
  quotationNo: string;
  date: string;
  to: string;
  attn: string;
  project: string;
  serviceTitle: string;
  introParagraph: string;
  annexure1Title: string;
  annexure2Title: string;
  annexure3Title: string;
  closingParagraph: string;
  signatoryName: string;
  signatoryDesignation: string;
  inclusionItems: string[];
  exclusionItems: string[];
  boqItems: QuotationItem[];
  totalWithoutVat: number;
  vatPercent: number;
  vatAmount: number;
  totalWithVat: number;
  amountInWords: string;
  paymentTerms: string[];
  validity: string;
  attachmentNames?: string[];
}

interface Props {
  quotationData: QuotationData;
}

const A4_WIDTH = 595.28;
const A4_HEIGHT = 841.89;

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

function splitBoqItems(items: QuotationItem[]) {
  const page2 = items.slice(0, 4);
  const page3 = items.slice(4);
  return { page2, page3 };
}

function formatMoneyForPdfStyle(value: number): string {
  return `${value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}/-`;
}

export default function QuotationDocument({ quotationData }: Props) {
  const backgroundImage =
    typeof window !== "undefined"
      ? `${window.location.origin}/letterhead-bg.png`
      : "/letterhead-bg.png";

  const stampImage =
    typeof window !== "undefined"
      ? `${window.location.origin}/approved-stamp.png`
      : "/approved-stamp.png";

  const signatureImage =
    typeof window !== "undefined"
      ? `${window.location.origin}/quotation-signature.png`
      : "/quotation-signature.png";

  const { page2, page3 } = splitBoqItems(quotationData.boqItems);
  const subjectLine = `Quotation & Proposal for ${quotationData.serviceTitle || "-"}`;
  const computedAmountInWords = amountToWords(quotationData.totalWithVat);

  const renderFooterLinks = () => (
    <View fixed style={styles.footerLinksLayer}>
      <Link src="tel:+971551256488" style={styles.phoneLink}>
        <Text style={styles.hiddenLinkText}>phone</Text>
      </Link>

      <Link src="mailto:info@nexayraarc.com" style={styles.emailLink}>
        <Text style={styles.hiddenLinkText}>email</Text>
      </Link>

      <Link src="https://nexayraarc.com/" style={styles.websiteLink}>
        <Text style={styles.hiddenLinkText}>website</Text>
      </Link>

      <Link src="https://instagram.com/nexayraarc" style={styles.instagramLink}>
        <Text style={styles.hiddenLinkText}>instagram</Text>
      </Link>

      <Link src="https://www.linkedin.com/in/nexayra" style={styles.linkedinLink}>
        <Text style={styles.hiddenLinkText}>linkedin</Text>
      </Link>
    </View>
  );

  const renderStamp = () => (
    <Image fixed src={stampImage} style={styles.pageStamp} />
  );

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <Image fixed src={backgroundImage} style={styles.backgroundImage} />
        {renderStamp()}
        {renderFooterLinks()}

        <View style={styles.content}>
          <Text style={styles.line}>
            <Text style={styles.bold}>Date:</Text> {quotationData.date || "-"}
          </Text>
          <Text style={styles.line}>
            <Text style={styles.bold}>To:</Text> {quotationData.to || "-"}
          </Text>
          <Text style={styles.line}>
            <Text style={styles.bold}>Attn:</Text> {quotationData.attn || "-"}
          </Text>
          <Text style={styles.line}>
            <Text style={styles.bold}>Project:</Text> {quotationData.project || "-"}
          </Text>
          <Text style={styles.line}>
            <Text style={styles.bold}>Subject:</Text> {subjectLine}
          </Text>

          <Text style={[styles.paragraph, { marginTop: 24 }]}>Dear Sir,</Text>

          <Text style={styles.paragraph}>
            {quotationData.introParagraph || "-"}
          </Text>

          <View style={styles.annexureRow}>
            <Text style={styles.annexureLabel}>ANNEXURE – 1</Text>
            <Text style={styles.annexureValue}>{quotationData.annexure1Title || "-"}</Text>
          </View>

          <View style={styles.annexureRow}>
            <Text style={styles.annexureLabel}>ANNEXURE – 2</Text>
            <Text style={styles.annexureValue}>{quotationData.annexure2Title || "-"}</Text>
          </View>

          <View style={styles.annexureRow}>
            <Text style={styles.annexureLabel}>ANNEXURE – 3</Text>
            <Text style={styles.annexureValue}>{quotationData.annexure3Title || "-"}</Text>
          </View>

          <Text style={[styles.paragraph, { marginTop: 28 }]}>
            {quotationData.closingParagraph || "-"}
          </Text>

          <View style={styles.signatureBlock}>
            <Text>Truly yours,</Text>
            <Text>For Nexayra Arc General Contracting L.L.C</Text>
            <Image src={signatureImage} style={styles.signatureImage} />
            <Text>{quotationData.signatoryName || "-"}</Text>
            <Text>{quotationData.signatoryDesignation || "-"}</Text>
          </View>
        </View>
      </Page>

      <Page size="A4" style={styles.page}>
        <Image fixed src={backgroundImage} style={styles.backgroundImage} />
        {renderStamp()}
        {renderFooterLinks()}

        <View style={styles.content}>
          <Text style={styles.centerUnderlinedHeading}>ANNEXURE-1:</Text>

          <Text style={styles.underlinedHeading}>
            OUR PROPOSAL INCLUDES THE FOLLOWING:
          </Text>

          <View style={styles.bulletWrap}>
            {quotationData.inclusionItems.map((item, index) => (
              <View key={`inc-${index}`} style={styles.bulletRow}>
                <Text style={styles.bulletSymbol}>•</Text>
                <Text style={styles.bulletText}>{item}</Text>
              </View>
            ))}
          </View>

          <Text style={[styles.underlinedHeading, { marginTop: 12 }]}>
            EXCLUSIONS:
          </Text>

          <View style={styles.bulletWrap}>
            {quotationData.exclusionItems.map((item, index) => (
              <View key={`exc-${index}`} style={styles.bulletRow}>
                <Text style={styles.bulletSymbol}>•</Text>
                <Text style={styles.bulletText}>{item}</Text>
              </View>
            ))}
          </View>

          <Text style={[styles.centerUnderlinedHeading,{fontWeight: 700}, { marginTop: 16 }]}>
            ANNEXURE-2:
          </Text>

          <Text style={styles.underlinedHeading}>SCHEDULE OF PRICES</Text>

          <Text style={styles.paragraph}>
            Our price for the execution of the above-mentioned scope of works is
            as follows:
          </Text>

          <View style={styles.tableHeader}>
            <Text style={[styles.colSr, styles.bold, styles.center]}>Sr. no.</Text>
            <Text style={[styles.colDesc, styles.bold, styles.center]}>Description</Text>
            <Text style={[styles.colUnit, styles.bold, styles.center]}>Unit</Text>
            <Text style={[styles.colAmt, styles.bold, styles.center]}>Amount (AED)</Text>
          </View>

          {page2.map((item, index) => (
            <View key={`p2-${index}`} style={styles.tableRow}>
              <Text style={[styles.colSr, styles.center]}>{item.srNo || "-"}</Text>
              <Text style={styles.colDesc}>{item.description || "-"}</Text>
              <Text style={[styles.colUnit, styles.center]}>{item.unit || "-"}</Text>
              <Text style={[styles.colAmt, styles.right]}>{item.amount || "-"}</Text>
            </View>
          ))}
        </View>
      </Page>

      <Page size="A4" style={styles.page}>
        <Image fixed src={backgroundImage} style={styles.backgroundImage} />
        {renderStamp()}
        {renderFooterLinks()}

        <View style={styles.content}>
          <View style={styles.tableHeader}>
            <Text style={[styles.colSr, styles.bold, styles.center]}>Sr. no.</Text>
            <Text style={[styles.colDesc, styles.bold, styles.center]}>Description</Text>
            <Text style={[styles.colUnit, styles.bold, styles.center]}>Unit</Text>
            <Text style={[styles.colAmt, styles.bold, styles.center]}>Amount (AED)</Text>
          </View>

          {page3.map((item, index) => (
            <View key={`p3-${index}`} style={styles.tableRow}>
              <Text style={[styles.colSr, styles.center]}>{item.srNo || "-"}</Text>
              <Text style={styles.colDesc}>{item.description || "-"}</Text>
              <Text style={[styles.colUnit, styles.center]}>{item.unit || "-"}</Text>
              <Text style={[styles.colAmt, styles.right]}>{item.amount || "-"}</Text>
            </View>
          ))}

          <View style={styles.totalRow}>
            <Text style={styles.totalLabelWide}>Total Amount without Vat (AED)</Text>
            <Text style={styles.totalValueNarrow}>
              {formatMoneyForPdfStyle(quotationData.totalWithoutVat)}
            </Text>
          </View>

          <View style={styles.totalRow}>
            <Text style={styles.totalLabelWide}>Vat@{quotationData.vatPercent}%</Text>
            <Text style={styles.totalValueNarrow}>
              {formatMoneyForPdfStyle(quotationData.vatAmount)}
            </Text>
          </View>

          <View style={styles.totalRow}>
            <Text style={styles.totalLabelWide}>Total Amount with Vat</Text>
            <Text style={styles.totalValueNarrow}>
              {formatMoneyForPdfStyle(quotationData.totalWithVat)}
            </Text>
          </View>

          <View style={styles.wordsRow}>
            <Text style={styles.wordsLabel}>In Words (AED):</Text>
            <Text style={styles.wordsValue}>{computedAmountInWords}</Text>
          </View>

          <Text style={[styles.underlinedHeading, { marginTop: 24 }]}>
            PAYMENT TERMS:
          </Text>

          <View style={styles.staticBlock}>
            {quotationData.paymentTerms.map((term, index) => (
              <Text key={`term-${index}`} style={styles.staticBlockLine}>
                {term}
              </Text>
            ))}
          </View>

          <Text style={[styles.underlinedHeading, { marginTop: 24 }]}>
            VALIDITY:
          </Text>

          <Text style={styles.staticBlockLine}>{quotationData.validity || "-"}</Text>
        </View>
      </Page>
    </Document>
  );
}

const styles = StyleSheet.create({
  page: {
    fontSize: 12,
    fontFamily: "Times-Roman",
    color: "#111827",
    position: "relative",
    backgroundColor: "#ffffff",
  },

  backgroundImage: {
    position: "absolute",
    top: 0,
    left: 0,
    width: A4_WIDTH,
    height: A4_HEIGHT,
    objectFit: "fill",
  },

  pageStamp: {
    position: "absolute",
    bottom: 74,
    right: 52,
    width: 92,
    height: 92,
    objectFit: "contain",
    opacity: 1,
  },

  content: {
    paddingTop: 92,
    paddingLeft: 56,
    paddingRight: 56,
    paddingBottom: 88,
  },

  line: {
    marginBottom: 10,
    lineHeight: 1.35,
  },

  bold: {
    fontWeight: 700,
    fontFamily: "Times-Bold",
  },

  center: {
    textAlign: "center",
  },

  right: {
    textAlign: "right",
  },

  paragraph: {
    lineHeight: 1.35,
    marginBottom: 10,
    textAlign: "left",
  },

  annexureRow: {
    flexDirection: "row",
    marginTop: 16,
  },

  annexureLabel: {
    width: 130,
    fontSize: 14,
    fontWeight: 700,
    fontFamily: "Times-Bold",
  },

  annexureValue: {
    flex: 1,
    fontSize: 14,
    fontWeight: 700,
    fontFamily: "Times-Bold",
  },

  signatureBlock: {
    marginTop: 28,
    lineHeight: 1.35,
  },

  signatureImage: {
    width: 90,
    height: 34,
    objectFit: "contain",
    marginTop: 8,
    marginBottom: 4,
  },

  centerUnderlinedHeading: {
    fontSize: 16,
    fontWeight: 700,
    fontFamily: "Times-Bold",
    textDecoration: "underline",
    textAlign: "center",
    marginBottom: 16,
  },

  underlinedHeading: {
    fontSize: 14,
    fontWeight: 700,
    fontFamily: "Times-Bold",
    textDecoration: "underline",
    marginBottom: 10,
  },

  bulletWrap: {
    marginLeft: 18,
  },

  bulletRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 4,
  },

  bulletSymbol: {
    width: 12,
    fontSize: 13,
    lineHeight: 1.25,
  },

  bulletText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 1.25,
  },

  tableHeader: {
    flexDirection: "row",
    borderWidth: 1,
    borderColor: "#111827",
    backgroundColor: "#d8e4f2",
    minHeight: 28,
    alignItems: "stretch",
  },

  tableRow: {
    flexDirection: "row",
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderColor: "#111827",
    minHeight: 34,
    alignItems: "stretch",
  },

  colSr: {
    width: "12%",
    borderRightWidth: 1,
    borderColor: "#111827",
    paddingTop: 6,
    paddingBottom: 6,
    paddingLeft: 4,
    paddingRight: 4,
    fontSize: 12,
  },

  colDesc: {
    width: "59%",
    borderRightWidth: 1,
    borderColor: "#111827",
    paddingTop: 6,
    paddingBottom: 6,
    paddingLeft: 6,
    paddingRight: 6,
    fontSize: 12,
    lineHeight: 1.2,
  },

  colUnit: {
    width: "11%",
    borderRightWidth: 1,
    borderColor: "#111827",
    paddingTop: 6,
    paddingBottom: 6,
    paddingLeft: 4,
    paddingRight: 4,
    fontSize: 12,
  },

  colAmt: {
    width: "18%",
    paddingTop: 6,
    paddingBottom: 6,
    paddingLeft: 6,
    paddingRight: 6,
    fontSize: 12,
  },

  totalRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: "#111827",
    minHeight: 26,
    alignItems: "center",
  },

  totalLabelWide: {
    width: "82%",
    paddingTop: 4,
    paddingBottom: 4,
    paddingLeft: 6,
    paddingRight: 6,
    fontSize: 12,
    textAlign: "center",
    borderRightWidth: 1,
    borderColor: "#111827",
    fontWeight: "bold",
  },

  totalValueNarrow: {
    width: "18%",
    paddingTop: 4,
    paddingBottom: 4,
    paddingLeft: 6,
    paddingRight: 6,
    fontSize: 12,
    textAlign: "right",
    fontWeight: "bold",
  },

  wordsRow: {
    flexDirection: "row",
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderColor: "#111827",
    minHeight: 28,
    alignItems: "center",
  },

  wordsLabel: {
    width: "22%",
    paddingTop: 4,
    paddingBottom: 4,
    paddingLeft: 6,
    paddingRight: 6,
    fontSize: 12,
    borderRightWidth: 1,
    borderColor: "#111827",
    fontWeight: "bold",
  },

  wordsValue: {
    width: "78%",
    paddingTop: 4,
    paddingBottom: 4,
    paddingLeft: 6,
    paddingRight: 6,
    fontSize: 12,
    fontWeight: "bold",
  },

  staticBlock: {
    marginTop: 4,
  },

  staticBlockLine: {
    fontSize: 12,
    lineHeight: 1.3,
    marginBottom: 2,
  },

  footerLinksLayer: {
    position: "absolute",
    left: 20,
    bottom: 12,
    width: 555,
    height: 47,
  },

  hiddenLinkText: {
    fontSize: 1,
    color: "#ffffff",
    opacity: 0,
  },

  phoneLink: {
    position: "absolute",
    left: 8,
    top: 18,
    width: 80,
    height: 12,
  },

  emailLink: {
    position: "absolute",
    left: 86,
    top: 18,
    width: 120,
    height: 12,
  },

  websiteLink: {
    position: "absolute",
    left: 248,
    top: 18,
    width: 135,
    height: 12,
  },

  instagramLink: {
    position: "absolute",
    left: 385,
    top: 15,
    width: 85,
    height: 10,
  },

  linkedinLink: {
    position: "absolute",
    left: 385,
    top: 27,
    width: 145,
    height: 10,
  },
});