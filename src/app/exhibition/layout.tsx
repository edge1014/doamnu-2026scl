import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { fetchProfessors, findDefaultProfessor } from "@/lib/notion";
import { ExhibitionAccess } from "./access";

export default async function ExhibitionLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const session = await getServerSession(authOptions);
  const email = session?.user?.email?.trim().toLowerCase();
  if (!email) return <ExhibitionAccess signedIn={false} />;

  const professors = await fetchProfessors();
  const registered = findDefaultProfessor(email) || professors.find((professor) => professor.email.trim().toLowerCase() === email);
  if (!registered) return <ExhibitionAccess signedIn />;

  return <>{children}</>;
}
