import { Suspense } from "react";
import LoginPageClient from "../../components/LoginPageClient";

export default function LoginPage() {
  return (
    <Suspense fallback={<div style={{ padding: 24 }}>Loading...</div>}>
      <LoginPageClient />
    </Suspense>
  );
}