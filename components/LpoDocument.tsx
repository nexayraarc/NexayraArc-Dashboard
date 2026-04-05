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

export interface LpoItem {
  description: string;
  amount: string;
  qty: string;
  uom: string;
  discount: string;
}

export interface LpoPdfData {
  nxrNo: number;
  clientName: string;
  clientPhone: string;
  project: string;
  siteLocation: string;
  contact: string;
  reference: string;
  vendorName: string;
  vendorAddress: string;
  vendorPhone: string;
  vendorTRN: string;
  items: LpoItem[];
  totalDiscount: number;
  subtotal: number;
  vat: number;
  total: number;
  paymentTerms: string;
  deliveryterms: string;
  deliveryPreset: string;
  deliverynumber: string;
  requestedBy: string;
  preparedBy: string;
  approved: boolean;
  approvedAt?: string;
  approvedBy?: string;
  attachmentNames?: string[];
  shareLink?: string;
}

interface Props {
  lpoData: LpoPdfData;
  logo?: string;
}

const A4_WIDTH = 595.28;
const A4_HEIGHT = 841.89;
const STAMP_SLOT_HEIGHT = 78;

const styles = StyleSheet.create({
  page: {
    fontSize: 8.5,
    fontFamily: "Helvetica",
    color: "#1c2143",
    position: "relative",
    backgroundColor: "#ffffff",
  },

  contentContainer: {
    paddingTop: 88,
    paddingLeft: 20,
    paddingRight: 20,
    paddingBottom: 90,
  },

  backgroundImage: {
    position: "absolute",
    top: 0,
    left: 0,
    width: A4_WIDTH,
    height: A4_HEIGHT,
    objectFit: "fill",
  },

  fixedHeader: {
    position: "absolute",
    top: 20,
    left: 20,
    right: 20,
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "flex-start",
  },

  poRight: {
    textAlign: "right",
  },

  poTitle: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 4,
  },

  row: {
    flexDirection: "row",
    borderWidth: 1,
    borderColor: "#c8d1e6",
    marginTop: 8,
  },

  box: {
    width: "33.33%",
    borderRightWidth: 1,
    borderColor: "#c8d1e6",
    padding: 6,
  },

  boxLast: {
    width: "33.34%",
    padding: 6,
  },

  boxHeader: {
    backgroundColor: "#eef2f8",
    padding: 4,
    fontWeight: "bold",
    marginBottom: 4,
  },

  tableHeader: {
    flexDirection: "row",
    borderWidth: 1,
    borderColor: "#c8d1e6",
    backgroundColor: "#eef2f8",
    marginTop: 10,
    paddingVertical: 4,
    paddingHorizontal: 3,
  },

  tableRow: {
    flexDirection: "row",
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderColor: "#c8d1e6",
    paddingVertical: 4,
    paddingHorizontal: 3,
  },

  col1: { width: "5%" },
  col2: { width: "29%" },
  col3: { width: "7%" },
  col4: { width: "8%" },
  col5: { width: "12%" },
  col6: { width: "10%" },
  col7: { width: "11%" },
  col8: { width: "8%" },
  col9: { width: "10%" },

  right: {
    textAlign: "right",
  },

  bold: {
    fontWeight: "bold",
  },

  totals: {
    width: "46%",
    alignSelf: "flex-end",
    marginTop: 8,
  },

  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "#c8d1e6",
    borderTopWidth: 0,
    padding: 5,
  },

  totalTop: {
    borderWidth: 1,
    borderColor: "#c8d1e6",
    padding: 5,
    flexDirection: "row",
    justifyContent: "space-between",
  },

  totalText: {
    fontWeight: "bold",
  },

  section: {
    marginTop: 10,
  },

  amountWordsBox: {
    borderWidth: 1,
    borderColor: "#c8d1e6",
    padding: 6,
    marginTop: 10,
  },

  stampRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 14,
    marginTop: 18,
    minHeight: STAMP_SLOT_HEIGHT,
    alignItems: "center",
  },

  stampCell: {
    width: "31%",
    height: STAMP_SLOT_HEIGHT,
    justifyContent: "center",
    alignItems: "center",
  },

  signatureRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 14,
    alignItems: "flex-start",
  },

  signatureBox: {
    width: "31%",
    borderTopWidth: 1,
    borderColor: "#1c2143",
    paddingTop: 5,
    minHeight: 95,
  },

  center: {
    textAlign: "center",
  },

  approvedStampUnderText: {
    width: 70,
    height: 70,
    objectFit: "contain",
    alignSelf: "center",
  },

  approvedByName: {
    marginTop: 4,
    textAlign: "center",
    fontWeight: "bold",
  },

  hiddenLinkText: {
    fontSize: 1,
    color: "#ffffff",
    opacity: 0,
  },

  footerLinksLayer: {
    position: "absolute",
    left: 20,
    bottom: 12,
    width: 555,
    height: 47,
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

function convertNumberToWords(num: number): string {
  const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];
  const teens = ["Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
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
  const dirhams = Math.floor(amount);
  const fils = Math.round((amount - dirhams) * 100);

  let output = `${convertNumberToWords(dirhams)} Dirhams`;
  if (fils > 0) output += ` and ${convertNumberToWords(fils)} Fils`;

  return `${output} Only`;
}

export default function LpoDocument({ lpoData }: Props) {
  const today = new Date().toLocaleDateString();

  const approvedStampImage =
    typeof window !== "undefined"
      ? `${window.location.origin}/approved-stamp.png`
      : "/approved-stamp.png";

  const backgroundImage =
    typeof window !== "undefined"
      ? `${window.location.origin}/letterhead-bg.png`
      : "/letterhead-bg.png";

  const getItemNumbers = (item: LpoItem) => {
    const qty = Number(item.qty || 0);
    const unitPrice = Number(item.amount || 0);
    const discountPercent = Math.max(0, Number(item.discount || 0));

    const gross = qty * unitPrice;
    const discountAmount = gross * (discountPercent / 100);
    const subtotal = gross - discountAmount;
    const vat = subtotal * 0.05;
    const total = subtotal + vat;

    return { unitPrice, discountPercent, subtotal, vat, total };
  };

  return (
    <Document>
      <Page size="A4" style={styles.page} wrap>
        {backgroundImage ? (
          <Image fixed src={backgroundImage} style={styles.backgroundImage} />
        ) : null}

        <View fixed style={styles.fixedHeader}>
          <View style={styles.poRight}>
            <Text style={styles.poTitle}>PURCHASE ORDER</Text>
            <Text>PO NUMBER: LPO-{lpoData.nxrNo}</Text>
            <Text>PO DATE: {today}</Text>
            <Text>REFERENCE #: {lpoData.reference || "-"}</Text>
          </View>
        </View>

        <View fixed style={styles.footerLinksLayer}>
          <Link src="tel:+971569300820" style={styles.phoneLink}>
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

        <View style={styles.contentContainer}>
          <View style={styles.row}>
            <View style={styles.box}>
              <Text style={styles.boxHeader}>VENDOR DETAILS</Text>
              <Text>{lpoData.vendorName || "-"}</Text>
              <Text>{lpoData.vendorAddress || "-"}</Text>
              <Text>Phone: {lpoData.vendorPhone || "-"}</Text>
              <Text>TRN: {lpoData.vendorTRN || "-"}</Text>
            </View>

            <View style={styles.box}>
              <Text style={styles.boxHeader}>BILL TO</Text>
              <Text>Nexayra Arc General Contracting L.L.C.</Text>
              <Text>Abu Dhabi, UAE</Text>
              <Text>Phone: +971 55 125 6488</Text>
              <Text>TRN: -</Text>
              <Text>Attn: Accounts Department</Text>
            </View>

            <View style={styles.boxLast}>
              <Text style={styles.boxHeader}>SHIP TO</Text>
              <Text>{lpoData.project || "-"}</Text>
              <Text>Project Name: {lpoData.clientName || "-"}</Text>
              <Text>Location: {lpoData.siteLocation || "-"}</Text>
              <Text>Contact Person: {lpoData.contact || "-"}</Text>
              <Text>Contact Number: {lpoData.clientPhone || "-"}</Text>
            </View>
          </View>

          <View style={styles.tableHeader}>
            <Text style={[styles.col1, styles.bold]}>S/N</Text>
            <Text style={[styles.col2, styles.bold]}>ITEM DETAILS</Text>
            <Text style={[styles.col3, styles.bold]}>QTY</Text>
            <Text style={[styles.col4, styles.bold]}>UNIT</Text>
            <Text style={[styles.col5, styles.right, styles.bold]}>UNIT PRICE</Text>
            <Text style={[styles.col6, styles.right, styles.bold]}>DISC %</Text>
            <Text style={[styles.col7, styles.right, styles.bold]}>SUBTOTAL</Text>
            <Text style={[styles.col8, styles.right, styles.bold]}>VAT</Text>
            <Text style={[styles.col9, styles.right, styles.bold]}>TOTAL</Text>
          </View>

          {lpoData.items.map((item, index) => {
            const row = getItemNumbers(item);

            return (
              <View key={index} style={styles.tableRow} wrap={false}>
                <Text style={styles.col1}>{index + 1}</Text>
                <Text style={styles.col2}>{item.description || "-"}</Text>
                <Text style={styles.col3}>{item.qty || "0"}</Text>
                <Text style={styles.col4}>{item.uom || "-"}</Text>
                <Text style={[styles.col5, styles.right]}>
                  {row.unitPrice.toFixed(2)}
                </Text>
                <Text style={[styles.col6, styles.right]}>
                  {row.discountPercent.toFixed(2)}
                </Text>
                <Text style={[styles.col7, styles.right]}>
                  {row.subtotal.toFixed(2)}
                </Text>
                <Text style={[styles.col8, styles.right]}>
                  {row.vat.toFixed(2)}
                </Text>
                <Text style={[styles.col9, styles.right]}>
                  {row.total.toFixed(2)}
                </Text>
              </View>
            );
          })}

          <View wrap={false}>
            <View style={styles.totals}>
              <View style={styles.totalTop}>
                <Text style={styles.totalText}>TOTAL DISCOUNT</Text>
                <Text style={styles.totalText}>
                  {lpoData.totalDiscount.toFixed(2)}
                </Text>
              </View>

              <View style={styles.totalRow}>
                <Text style={styles.totalText}>SUBTOTAL</Text>
                <Text style={styles.totalText}>{lpoData.subtotal.toFixed(2)}</Text>
              </View>

              <View style={styles.totalRow}>
                <Text style={styles.totalText}>TOTAL VAT</Text>
                <Text style={styles.totalText}>{lpoData.vat.toFixed(2)}</Text>
              </View>

              <View style={styles.totalRow}>
                <Text style={styles.totalText}>TOTAL AMOUNT (AED)</Text>
                <Text style={styles.totalText}>{lpoData.total.toFixed(2)}</Text>
              </View>
            </View>

            <View style={styles.amountWordsBox}>
              <Text>
                <Text style={styles.bold}>Amount in Words: </Text>
                {amountToWords(lpoData.total)}
              </Text>
            </View>

            <View style={styles.section}>
              <Text style={styles.boxHeader}>PAYMENT TERMS</Text>
              <Text>{lpoData.paymentTerms}</Text>
            </View>

            <View style={styles.section}>
              <Text style={styles.boxHeader}>DELIVERY TERMS</Text>
              <Text>
                {lpoData.deliveryPreset && `${lpoData.deliverynumber} `}
                {lpoData.deliveryPreset || lpoData.deliveryterms || "-"}
              </Text>
            </View>

            {lpoData.attachmentNames && lpoData.attachmentNames.length > 0 ? (
              <View style={styles.section}>
                <Text style={styles.boxHeader}>ATTACHMENTS</Text>
                {lpoData.attachmentNames.map((name, index) => (
                  <Text key={index}>
                    {index + 1}. {name}
                  </Text>
                ))}
              </View>
            ) : null}

            <View style={styles.stampRow}>
              <View style={styles.stampCell} />
              <View style={styles.stampCell} />
              <View style={styles.stampCell}>
                {lpoData.approved ? (
                  <Image
                    src={approvedStampImage}
                    style={styles.approvedStampUnderText}
                  />
                ) : null}
              </View>
            </View>

            <View style={styles.signatureRow}>
              <View style={styles.signatureBox}>
                <Text style={styles.center}>Requested By</Text>
                <Text style={{ marginTop: 3, textAlign: "center" }}>
                  {lpoData.requestedBy || "-"}
                </Text>
              </View>

              <View style={styles.signatureBox}>
                <Text style={styles.center}>Prepared By</Text>
                <Text style={{ marginTop: 3, textAlign: "center" }}>
                  {lpoData.preparedBy || "-"}
                </Text>
              </View>

              <View style={styles.signatureBox}>
                <Text style={styles.center}>Approved By</Text>
                {lpoData.approved ? (
                  <Text style={styles.approvedByName}>
                    {lpoData.approvedBy || "-"}
                  </Text>
                ) : (
                  <Text style={{ marginTop: 10, textAlign: "center" }}>
                    Pending
                  </Text>
                )}
              </View>
            </View>
          </View>
        </View>
      </Page>
    </Document>
  );
}