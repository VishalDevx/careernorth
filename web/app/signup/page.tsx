import type { Metadata } from "next";
import AuthPage from "../login/AuthPage";

export const metadata: Metadata = { title: "Sign up · CareerNorth" };

export default function SignupPage() {
  return <AuthPage mode="signup" />;
}
