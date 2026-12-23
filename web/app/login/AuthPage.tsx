import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { isDbConfigured } from "@/lib/db";
import { demoEnabled } from "@/lib/flags";
import LoginForm from "./LoginForm";

export default async function AuthPage({ mode }: { mode: "signin" | "signup" }) {
  const session = await auth();
  if (session?.user) redirect("/app");

  const configured = {
    google: Boolean(
      process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET,
    ),
    github: Boolean(
      process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET,
    ),
    linkedin: Boolean(
      process.env.AUTH_LINKEDIN_ID && process.env.AUTH_LINKEDIN_SECRET,
    ),
  };

  return (
    <LoginForm
      configured={configured}
      dbConfigured={isDbConfigured()}
      dbSetupAllowed={process.env.NODE_ENV !== "production" || process.env.ALLOW_DB_SETUP === "true"}
      demoAvailable={demoEnabled()}
      initialAuthMode={mode}
    />
  );
}
