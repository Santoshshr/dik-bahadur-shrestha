import type { Metadata } from "next";
import { AdminDashboard } from "../../components/admin/AdminDashboard";
import {
  getAdminMfaStatus,
  isAdminAuthenticated,
  isAdminConfigured,
} from "../../lib/admin-auth";
import { isDatabaseConfigured } from "../../lib/db";
import { getFrontendContent } from "../../lib/frontend-content-store";
import { getAllAdminProjects } from "../../lib/projects-store";
import { isR2Configured } from "../../lib/r2";
import { getAllAdminSkills } from "../../lib/skills-store";
import { getAllAdminVentures, getDashboardStats } from "../../lib/ventures-store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Dashboard — Portfolio, Ventures & Skills",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const [authenticated, mfaStatus] = await Promise.all([
    isAdminAuthenticated(),
    getAdminMfaStatus(),
  ]);
  const [ventures, stats, frontendContent, skills, projects] = authenticated
    ? await Promise.all([
        getAllAdminVentures(),
        getDashboardStats(),
        getFrontendContent(),
        getAllAdminSkills(),
        getAllAdminProjects(),
      ])
    : [[], null, null, [], []];

  return (
    <AdminDashboard
      initialAuthenticated={authenticated}
      configured={isAdminConfigured()}
      dbConfigured={isDatabaseConfigured()}
      r2Configured={isR2Configured()}
      resendConfigured={Boolean(process.env.RESEND_API_KEY)}
      mfaEnabled={process.env.NODE_ENV === "production" || mfaStatus.enabled}
      initialVentures={ventures}
      initialStats={stats}
      initialFrontendContent={frontendContent}
      initialSkills={skills}
      initialProjects={projects}
    />
  );
}
