"use server";

import { auth, signOut } from "@/auth";
import { deleteUserCompletely } from "@/lib/user-data";

export type DeleteState = { error?: string };

export async function deleteAccount(_prev: DeleteState, formData: FormData): Promise<DeleteState> {
  const session = await auth();
  const user = session?.user;
  if (!user?.id) return { error: "You're not signed in." };

  const confirm = String(formData.get("confirm") ?? "").trim().toLowerCase();
  if (!user.email || confirm !== user.email.toLowerCase()) return { error: "Type your email address exactly to confirm." };

  await deleteUserCompletely(user.id);
  await signOut({ redirectTo: "/?deleted=1" });
  return {};
}
