import "server-only";

/**
 * Server-only environment variable guard and safe access helpers.
 * Build-time protection via `server-only` plus runtime defense-in-depth.
 */

export function assertServerRuntime(moduleName: string): void {
  if (typeof window !== "undefined") {
    throw new Error(
      `Security violation: server-only module "${moduleName}" cannot be imported in a browser context.`
    );
  }
}

assertServerRuntime("server-env");

export function isProductionEnvironment(): boolean {
  return process.env.NODE_ENV === "production";
}

export function getOptionalServerEnv(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value && value.length > 0 ? value : undefined;
}

export function getRequiredServerEnv(name: string): string {
  const value = getOptionalServerEnv(name);
  if (!value) {
    throw new Error(
      `Server configuration error: required environment variable ${name} is not set.`
    );
  }
  return value;
}

const REQUIRED_PRODUCTION_ENV_VARS = [
  "DATABASE_URL",
  "ADMIN_PASSWORD_HASH",
  "ADMIN_SESSION_SECRET",
  "ADMIN_TOTP_SECRET",
  "R2_ACCOUNT_ID",
  "R2_ACCESS_KEY_ID",
  "R2_SECRET_ACCESS_KEY",
  "R2_BUCKET_NAME",
  "R2_PUBLIC_URL",
  "RESEND_API_KEY",
] as const;

/**
 * Returns only the names of missing production environment variables.
 * Never returns or logs variable values.
 */
export function getMissingProductionEnvVars(): string[] {
  return REQUIRED_PRODUCTION_ENV_VARS.filter((name) => !getOptionalServerEnv(name));
}
