import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { registerProfessor, fetchProfessors, findDefaultProfessor } from "@/lib/notion";
import { rateLimit, clientIp, tooManyRequests } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  try {
    // 패스코드 추측 시도를 막기 위해 IP당 10분에 5번으로 제한
    const limit = rateLimit(`register-professor:${clientIp(req)}`, 5, 10 * 60 * 1000);
    if (!limit.allowed) return tooManyRequests(limit.retryAfterSeconds);

    const body = await req.json();
    const { name, email, classes, passcode } = body;

    if (!name || !email || !classes) {
      return NextResponse.json({ error: "필수 정보(이름, 이메일, 담당 분반)가 누락되었습니다." }, { status: 400 });
    }

    const defaultProfessor = findDefaultProfessor(email);
    if (defaultProfessor) {
      return NextResponse.json({
        success: true,
        professor: defaultProfessor,
        message: `${defaultProfessor.name} 교수님은 기본 허용 계정으로 확인되었습니다.`
      });
    }

    // 1. Verify Passcode (승인 패스코드는 코드가 아니라 환경변수 PROFESSOR_SIGNUP_CODE에만 둔다)
    const expectedPasscode = process.env.PROFESSOR_SIGNUP_CODE;
    if (!expectedPasscode) {
      console.error("PROFESSOR_SIGNUP_CODE 환경변수가 설정되지 않았습니다.");
      return NextResponse.json(
        { error: "가입 승인 패스코드가 설정되지 않았습니다. 학과 관리자에게 문의해 주세요." },
        { status: 503 }
      );
    }
    if (!passcode || typeof passcode !== "string") {
      return NextResponse.json({ error: "가입 승인 패스코드를 입력해 주세요." }, { status: 400 });
    }
    const given = Buffer.from(passcode);
    const expected = Buffer.from(expectedPasscode);
    const passcodeMatches = given.length === expected.length && timingSafeEqual(given, expected);
    if (!passcodeMatches) {
      return NextResponse.json({ error: "올바르지 않은 가입 승인 패스코드입니다." }, { status: 403 });
    }

    // 2. Check if already registered
    const existingProfessors = await fetchProfessors();
    const isRegistered = existingProfessors.some(
      (p) => p.email.toLowerCase() === email.toLowerCase()
    );

    if (isRegistered) {
      return NextResponse.json({ error: "이미 등록된 교수 계정입니다." }, { status: 400 });
    }

    // 3. Register to Notion DB5
    const dbProfessors = process.env.NOTION_DB_PROFESSORS;
    if (!dbProfessors) {
      return NextResponse.json({
        error: "Notion 교수 데이터베이스 ID가 설정되지 않았습니다. .env.local에 NOTION_DB_PROFESSORS를 추가해 주세요."
      }, { status: 500 });
    }

    const newProf = await registerProfessor(name, email, classes);

    return NextResponse.json({
      success: true,
      professor: newProf,
      message: `${name} 교수님 등록이 완료되었습니다!`
    });
  } catch (error: any) {
    console.error("Error in register-professor api route:", error);
    return NextResponse.json({ error: "교수 등록 실패" }, { status: 500 });
  }
}
