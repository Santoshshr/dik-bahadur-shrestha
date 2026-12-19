import type { Metadata } from "next";
import { ForgotPasswordForm } from "../../../components/admin/ForgotPasswordForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Super Admin Password Recovery",
  robots: { index: false, follow: false },
};

export default function AdminForgotPasswordPage() {
  return <ForgotPasswordForm />;
}

