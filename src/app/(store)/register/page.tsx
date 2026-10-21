import { Suspense } from "react";
import { AuthForm } from "@/components/storefront/auth/AuthForm";

export default function RegisterPage() {
  return (
    <Suspense>
      <AuthForm mode="register" />
    </Suspense>
  );
}
