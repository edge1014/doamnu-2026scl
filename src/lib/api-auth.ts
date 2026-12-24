import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { verifyProfessorPermission } from "@/lib/notion";

/**
 * 읽기 API용 교수 권한 관문.
 * 구글 로그인이 없으면 401, 로그인은 했지만 등록된 교수가 아니면 403을 돌려준다.
 * 허용되면 인증된 이메일을 함께 주고, 아니면 그대로 return 할 응답을 준다.
 */
export async function requireProfessor(): Promise<
  | { allowed: true; email: string; professorName?: string }
  | { allowed: false; response: NextResponse }
> {
  const session: any = await getServerSession(authOptions);
  const email = session?.user?.email?.trim();
  if (!email) {
    return {
      allowed: false,
      response: NextResponse.json(
        { error: "교수 계정으로 로그인해 주세요." },
        { status: 401 }
      ),
    };
  }

  const perm = await verifyProfessorPermission(email);
  if (!perm.allowed) {
    return {
      allowed: false,
      response: NextResponse.json(
        { error: "등록된 교수 계정만 볼 수 있습니다." },
        { status: 403 }
      ),
    };
  }

  return { allowed: true, email, professorName: perm.professorName };
}
