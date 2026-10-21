"use client";

import { signIn, signOut } from "next-auth/react";

export function ExhibitionAccess({ signedIn }: { signedIn: boolean }) {
  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: "24px" }}>
      <section className="glass-card" style={{ maxWidth: "420px", width: "100%", padding: "36px", textAlign: "center" }}>
        <h1 style={{ fontSize: "22px", marginBottom: "12px" }}>SCL 크리틱 로그 · 인증 전시</h1>
        <p style={{ color: "var(--text-muted)", lineHeight: 1.6, marginBottom: "24px" }}>
          {signedIn ? "등록된 교수 계정으로만 조회할 수 있습니다." : "교수 계정으로 로그인하면 조회 전용 화면을 볼 수 있습니다."}
        </p>
        <button className="btn btn-primary" style={{ width: "100%", justifyContent: "center" }} onClick={() => signedIn ? signOut({ callbackUrl: "/exhibition" }) : signIn("google", { callbackUrl: "/exhibition" })}>
          {signedIn ? "다른 계정으로 로그인" : "교수 계정으로 로그인"}
        </button>
      </section>
    </main>
  );
}
