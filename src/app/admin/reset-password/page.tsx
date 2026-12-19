import type { Metadata } from "next";
import { ResetPasswordForm } from "../../../components/admin/ResetPasswordForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Reset Super Admin Password",
  robots: { index: false, follow: false },
};

export default function AdminResetPasswordPage() {
  return <ResetPasswordForm />;
}

