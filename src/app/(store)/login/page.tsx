import { Suspense } from "react";
import { AuthForm } from "@/components/storefront/auth/AuthForm";

export default function LoginPage() {
  return (
    <Suspense>
      <AuthForm mode="login" />
    </Suspense>
  );
}
