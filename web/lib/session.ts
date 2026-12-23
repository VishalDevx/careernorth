import { auth } from "@/auth";

export interface Account {
  email: string;
  name: string | null;
  /** Demo sessions never touch the database: anyone can type any email there. */
  isDemo: boolean;
}

export async function getAccount(): Promise<Account | null> {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) return null;
  return {
    email,
    name: session.user.name ?? null,
    isDemo: Boolean(session.user.id?.startsWith("demo-")),
  };
}
