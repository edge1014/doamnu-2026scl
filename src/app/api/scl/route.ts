import { NextRequest, NextResponse } from "next/server";
import { fetchStudentEvaluations } from "@/lib/notion";
import { normalizeSemester } from "@/lib/semester";
import { requireProfessor } from "@/lib/api-auth";
import { rateLimit, clientIp, tooManyRequests } from "@/lib/rate-limit";

export async function GET(req: NextRequest) {
  try {
    const limit = rateLimit(`read:${clientIp(req)}`, 120, 60 * 1000);
    if (!limit.allowed) return tooManyRequests(limit.retryAfterSeconds);

    const guard = await requireProfessor();
    if (!guard.allowed) return guard.response;

    const { searchParams } = new URL(req.url);
    const studentId = searchParams.get("studentId");
    const semester = normalizeSemester(searchParams.get("semester"));

    if (!studentId) {
      return NextResponse.json({ error: "학생 ID가 필요합니다." }, { status: 400 });
    }

    const evaluations = await fetchStudentEvaluations(studentId, semester);
    
    // Map internal fields to match the frontend expectations
    const mapped = evaluations.map((e) => ({
      pageId: e.pageId,
      date: e.date,
      score: e.score,
      critic: e.critic,
      imageUrl: e.imageUrl,
      notionUrl: e.notionUrl,
      sessionPageId: e.sessionPageId,
    }));

    return NextResponse.json(mapped);
  } catch (error: any) {
    console.error("Error in scl fetch api route:", error);
    return NextResponse.json({ error: "평가 기록 조회 실패" }, { status: 500 });
  }
}
