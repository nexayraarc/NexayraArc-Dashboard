import { NextRequest, NextResponse } from "next/server";
import { getAdminServices } from "../../../lib/firebase-admin";

function getOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin) return origin;

  const proto = request.headers.get("x-forwarded-proto") || "http";
  const host = request.headers.get("host") || "localhost:3000";
  return `${proto}://${host}`;
}

export async function POST(request: NextRequest) {
  try {
    const { adminAuth, adminDb, FieldValue } = getAdminServices();

    const authHeader = request.headers.get("authorization") || "";
    const token = authHeader.startsWith("Bearer ")
      ? authHeader.slice(7)
      : "";

    if (!token) {
      return NextResponse.json(
        { ok: false, message: "Unauthorized." },
        { status: 401 }
      );
    }

    const decodedToken = await adminAuth.verifyIdToken(token);
    const body = await request.json();

    const origin = getOrigin(request);
    const countersRef = adminDb.collection("system").doc("counters");

    const created = await adminDb.runTransaction(async (tx) => {
      const counterSnap = await tx.get(countersRef);
      const lastLpoNumber = counterSnap.exists
        ? Number(counterSnap.data()?.lastLpoNumber ?? 1000)
        : 1000;

      const nextLpoNumber = lastLpoNumber + 1;
      const lpoRef = adminDb.collection("lpos").doc(String(nextLpoNumber));
      const lpoSnap = await tx.get(lpoRef);

      if (lpoSnap.exists) {
        throw new Error("LPO number conflict. Please try again.");
      }

      const shareLink = `${origin}/?lpo=${nextLpoNumber}`;
      const now = FieldValue.serverTimestamp();

      const lpoData = {
        ...body,
        nxrNo: nextLpoNumber,
        approved: false,
        approvedAt: "",
        approvedBy: "",
        shareLink,
        createdAt: now,
        updatedAt: now,
        createdByUid: decodedToken.uid,
        createdByEmail: decodedToken.email || "",
      };

      tx.set(
        countersRef,
        {
          lastLpoNumber: nextLpoNumber,
          updatedAt: now,
        },
        { merge: true }
      );

      tx.set(lpoRef, lpoData, { merge: true });

      return {
        ...body,
        nxrNo: nextLpoNumber,
        approved: false,
        approvedAt: "",
        approvedBy: "",
        shareLink,
      };
    });

    return NextResponse.json({ ok: true, lpo: created });
  } catch (error) {
    console.error("POST /api/lpo failed:", error);

    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error ? error.message : "Failed to create LPO.",
      },
      { status: 500 }
    );
  }
}