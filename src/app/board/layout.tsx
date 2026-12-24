import { getServerSession } from "next-auth/next";
import { redirect } from "next/navigation";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { fetchProfessors, findDefaultProfessor } from "@/lib/notion";

export default async function BoardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await getServerSession(authOptions);
  const email = session?.user?.email?.trim().toLowerCase();
  if (!email) redirect("/");

  const professors = await fetchProfessors();
  const registered =
    findDefaultProfessor(email) ||
    professors.find((professor) => professor.email.trim().toLowerCase() === email);
  if (!registered) redirect("/");

  return <>{children}</>;
}
