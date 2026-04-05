"use client";

import React, { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { auth } from "../lib/firebase";

const TopBar = dynamic(() => import("./TopBar"), {
  ssr: false,
});

const ModuleAccessGate = dynamic(() => import("./ModuleAccessGate"), {
  ssr: false,
  loading: () => (
    <div
      style={{
        maxWidth: "1150px",
        margin: "0 auto",
        background: "#fff",
        borderRadius: "18px",
        padding: "24px",
      }}
    >
      Loading module...
    </div>
  ),
});

const CreateLPO = dynamic(() => import("./CreateLPO"), {
  ssr: false,
});

const LpoHistory = dynamic(() => import("./LpoHistory"), {
  ssr: false,
});

const LpoApprovalView = dynamic(() => import("./LpoApprovalView"), {
  ssr: false,
});

const CreateQuotation = dynamic(() => import("./quotation/CreateQuotation"), {
  ssr: false,
});

const QuotationHistory = dynamic(() => import("./quotation/QuotationHistory"), {
  ssr: false,
});

const CreateReceiverCopy = dynamic(
  () => import("./receiver-copy/CreateReceiverCopy"),
  {
    ssr: false,
  }
);

const ReceiverCopyHistory = dynamic(
  () => import("./receiver-copy/ReceiverCopyHistory"),
  {
    ssr: false,
  }
);

type TabType = "create" | "history";
type ModuleType = "lpo" | "quotation" | "receiver-copy";

const MODULE_UNLOCK_MS = 30 * 60 * 1000;
const buttonBaseClasses =
  "px-4 py-2 rounded-lg transition-all duration-200 font-semibold";

export default function HomePageClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [moduleUnlocked, setModuleUnlocked] = useState(false);
  const [unlockChecked, setUnlockChecked] = useState(false);

  const sharedLpoId = searchParams.get("lpo");

  const moduleParam = useMemo<ModuleType>(() => {
    const raw = searchParams.get("module");
    if (raw === "quotation") return "quotation";
    if (raw === "receiver-copy") return "receiver-copy";
    return "lpo";
  }, [searchParams]);

  const initialTab = useMemo<TabType>(() => {
    return searchParams.get("tab") === "history" ? "history" : "create";
  }, [searchParams]);

  const [tab, setTab] = useState<TabType>(initialTab);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!authReady) return;
    if (user) return;

    const qs = searchParams.toString();
    const redirect = qs ? `${pathname}?${qs}` : pathname;
    router.replace(`/login?redirect=${encodeURIComponent(redirect)}`);
  }, [authReady, user, pathname, router, searchParams]);

  useEffect(() => {
    if (!authReady || !user) return;

    const key = `module_access_${moduleParam}`;
    const stored = sessionStorage.getItem(key);
    const storedTime = stored ? Number(stored) : 0;

    if (storedTime && Date.now() - storedTime < MODULE_UNLOCK_MS) {
      setModuleUnlocked(true);
    } else {
      setModuleUnlocked(false);
      sessionStorage.removeItem(key);
    }

    setUnlockChecked(true);
  }, [authReady, user, moduleParam]);

  const handleTabSelect = (nextTab: string) => {
    const safeTab: TabType = nextTab === "history" ? "history" : "create";
    setTab(safeTab);

    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", safeTab);
    params.set("module", moduleParam);
    params.delete("lpo");

    router.push(`/?${params.toString()}`);
  };

  const handleBackToCreate = () => {
    setTab("create");
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", "create");
    params.set("module", "lpo");
    params.delete("lpo");
    router.push(`/?${params.toString()}`);
  };

  const handleLogout = async () => {
    sessionStorage.removeItem("module_access_lpo");
    sessionStorage.removeItem("module_access_quotation");
    sessionStorage.removeItem("module_access_receiver-copy");
    await signOut(auth);
    router.replace("/login");
  };

  const handleBackToDashboard = () => {
    router.push("/dashboard");
  };

  const handleModuleAuthenticated = () => {
    sessionStorage.setItem(`module_access_${moduleParam}`, String(Date.now()));
    setModuleUnlocked(true);
  };

  const moduleLabel =
    moduleParam === "lpo"
      ? "LPO"
      : moduleParam === "quotation"
      ? "Quotation"
      : "Receivers Copy";

  if (!authReady) {
    return (
      <main
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(90deg, #3b82f6 0%, #111827 100%)",
          color: "#fff",
        }}
      >
        Loading...
      </main>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "linear-gradient(90deg, #3b82f6 0%, #111827 100%)",
        padding: "88px 20px 24px",
      }}
    >
      <TopBar
        activeTab={tab}
        onSelect={handleTabSelect}
        userEmail={user.email ?? ""}
        onLogout={handleLogout}
      />

      <div
        style={{
          maxWidth: "1150px",
          margin: "0 auto 14px",
          display: "flex",
          justifyContent: "flex-end",
        }}
      >
        <button
          onClick={handleBackToDashboard}
          className={`${buttonBaseClasses} bg-white text-[#1c2143] shadow-lg hover:text-yellow-500 hover:scale-105 hover:shadow-md`}
        >
          Back to Dashboard
        </button>
      </div>

      {!unlockChecked || !moduleUnlocked ? (
        <ModuleAccessGate
          moduleKey={moduleParam}
          moduleLabel={moduleLabel}
          onAuthenticated={handleModuleAuthenticated}
        />
      ) : moduleParam === "lpo" ? (
        <>
          <div
            style={{
              display: sharedLpoId ? "none" : tab === "create" ? "block" : "none",
            }}
          >
            <CreateLPO />
          </div>

          <div
            style={{
              display: sharedLpoId ? "none" : tab === "history" ? "block" : "none",
            }}
          >
            <LpoHistory />
          </div>

          {sharedLpoId ? (
            <LpoApprovalView
              lpoId={sharedLpoId}
              onBackToCreate={handleBackToCreate}
            />
          ) : null}
        </>
      ) : moduleParam === "quotation" ? (
        <>
          <div style={{ display: tab === "create" ? "block" : "none" }}>
            <CreateQuotation />
          </div>

          <div style={{ display: tab === "history" ? "block" : "none" }}>
            <QuotationHistory />
          </div>
        </>
      ) : (
        <>
          <div style={{ display: tab === "create" ? "block" : "none" }}>
            <CreateReceiverCopy />
          </div>

          <div style={{ display: tab === "history" ? "block" : "none" }}>
            <ReceiverCopyHistory />
          </div>
        </>
      )}
    </main>
  );
}