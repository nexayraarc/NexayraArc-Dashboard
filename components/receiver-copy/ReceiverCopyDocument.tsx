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

export interface ReceiverCopyData {
  documentNo: string;
  date: string;
  receivedFrom: string;
  amount: string;
  chequeNumber: string;
  bankName: string;
  chequeDate: string;
  purposeDescription: string;
  receivedBy: string;
  companyName: string;
  contactNumber?: string;
  email?: string;
}

interface Props {
  data: ReceiverCopyData;
}

const A4_WIDTH = 595.28;
const A4_HEIGHT = 841.89;

const stampImage =
    typeof window !== "undefined"
      ? `${window.location.origin}/approved-stamp.png`
      : "/approved-stamp.png";

const signatureImage =
    typeof window !== "undefined"
      ? `${window.location.origin}/quotation-signature.png`
      : "/quotation-signature.png";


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

export default function ReceiverCopyDocument({ data }: Props) {
  const backgroundImage =
    typeof window !== "undefined"
      ? `${window.location.origin}/letterhead-bg.png`
      : "/letterhead-bg.png";

  const amountWords = amountToWords(toNumber(data.amount));

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <Image fixed src={backgroundImage} style={styles.backgroundImage} />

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

        <View style={styles.content}>
          <Text style={styles.title}>CHEQUE RECEIPT</Text>

          <View style={styles.topDivider} />

          <View style={styles.row}>
            <Text style={styles.label}>Date:</Text>
            <View style={styles.valueLine}>
              <Text style={styles.valueText}>{data.date || "-"}</Text>
            </View>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Received From:</Text>
            <View style={styles.valueLine}>
              <Text style={styles.valueText}>{data.receivedFrom || "-"}</Text>
            </View>
          </View>

          <View style={styles.amountBlock}>
            <View style={styles.row}>
              <Text style={styles.label}>Amount:</Text>
              <View style={styles.valueLine}>
                <Text style={styles.valueText}>AED {data.amount || "-"}</Text>
              </View>
            </View>

            <View style={styles.row}>
              <Text style={styles.label}>In Words:</Text>
              <View style={styles.valueLine}>
                <Text style={styles.valueText}>{amountWords}</Text>
              </View>
            </View>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Cheque Number:</Text>
            <View style={styles.valueLine}>
              <Text style={styles.valueText}>{data.chequeNumber || "-"}</Text>
            </View>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Bank Name:</Text>
            <View style={styles.valueLine}>
              <Text style={styles.valueText}>{data.bankName || "-"}</Text>
            </View>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Cheque Date:</Text>
            <View style={styles.valueLine}>
              <Text style={styles.valueText}>{data.chequeDate || "-"}</Text>
            </View>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Purpose / Description:</Text>
            <View style={styles.valueLine}>
              <Text style={styles.valueText}>{data.purposeDescription || "-"}</Text>
            </View>
          </View>

          <View style={styles.sectionDivider} />

          <View style={styles.row}>
            <Text style={styles.label}>Received By:</Text>
            <View style={styles.valueLine}>
              <Text style={styles.valueText}>{data.receivedBy || "-"}</Text>
            </View>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Company Name:</Text>
            <View style={styles.valueLine}>
              <Text style={styles.valueText}>{data.companyName || "-"}</Text>
            </View>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Signature & Stamp:</Text>
            <View style={[styles.signatureLine, styles.row, { alignItems: "flex-start" }]}>
              <Image src={signatureImage} style={styles.signatureImage} />
              <Image src={stampImage} style={styles.stampImage} />
            </View>
          </View>

          {(data.contactNumber || data.email) && (
            <>
              <View style={styles.sectionDivider} />

              {data.contactNumber ? (
                <View style={styles.row}>
                  <Text style={styles.label}>Contact Number:</Text>
                  <View style={styles.valueLine}>
                    <Text style={styles.valueText}>{data.contactNumber}</Text>
                  </View>
                </View>
              ) : null}

              {data.email ? (
                <View style={styles.row}>
                  <Text style={styles.label}>Email:</Text>
                  <View style={styles.valueLine}>
                    <Text style={styles.valueText}>{data.email}</Text>
                  </View>
                </View>
              ) : null}
            </>
          )}
        </View>
      </Page>
    </Document>
  );
}

const styles = StyleSheet.create({
  page: {
    fontSize: 11,
    fontFamily: "Helvetica",
    color: "#1c2143",
    position: "relative",
    backgroundColor: "#ffffff",
    margin: 0,
    padding: 0,
  },

  backgroundImage: {
    position: "absolute",
    top: 0,
    left: 0,
    width: A4_WIDTH,
    height: A4_HEIGHT,
    objectFit: "fill",
  },

  content: {
    height: A4_HEIGHT,
    maxHeight: A4_HEIGHT,
    overflow: "hidden",
    display: "flex",
    flexDirection: "column",
    paddingTop: 110,
    paddingLeft: 54,
    paddingRight: 54,
    paddingBottom: 92,
    fontFamily: "Times-Roman",
  },

  title: {
    fontSize: 21,
    fontWeight: "bold",
    fontFamily: "Times-Bold",
    color: "#1c2143",
    textAlign: "center",
    marginBottom: 18,
  },

  topDivider: {
    borderBottomWidth: 1.5,
    borderBottomColor: "#1c2143",
    marginBottom: 18,
  },

  sectionDivider: {
    borderBottomWidth: 1,
    borderBottomColor: "#1c2143",
    marginTop: 18,
    marginBottom: 18,
  },

  amountBlock: {
    marginBottom: 4,
  },

  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 14,
    gap: 10,
    justifyContent: "flex-start",
  },

  label: {
    width: 140,
    fontWeight: "bold",
    color: "#1c2143",
    lineHeight: 1.35,
    fontFamily: "Times-Bold",
  },

  valueLine: {
    flex: 1,
    minHeight: 22,
    borderBottomWidth: 1,
    borderBottomColor: "#1c2143",
    justifyContent: "center",
    paddingBottom: 4,
  },

  valueLineTall: {
    flex: 1,
    minHeight: 44,
    borderBottomWidth: 1,
    borderBottomColor: "#1c2143",
    justifyContent: "flex-start",
    paddingBottom: 4,
  },

  signatureLine: {
    flex: 1,
    minHeight: 40,
    borderBottomWidth: 1,
    borderBottomColor: "#1c2143",
    justifyContent: "flex-end",
    paddingBottom: 4,
  },

  valueText: {
    fontSize: 11,
    color: "#1c2143",
    lineHeight: 1.35,
  },

  blankValue: {
    fontSize: 11,
    color: "#1c2143",
  },

  footerLinksLayer: {
    position: "absolute",
    left: 20,
    bottom: 12,
    width: 555,
    height: 47,
  },

  signatureImage: {
    width: 90,
    height: 34,
    objectFit: "contain",
    marginTop: 8,
    marginBottom: 4,
  },

  stampImage: {
    width: 60,
    height: 60,
    objectFit: "contain",
    marginTop: 8,
    marginBottom: 4,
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