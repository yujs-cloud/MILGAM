import type { Metadata } from "next";
import "./globals.css";
import { TabBar, TopBar } from "@/components/Nav";

export const metadata: Metadata = {
  title: "밀감 milgam — 배움을 한 조각씩",
  description:
    "온라인 강의의 정보를 정리하고, 일상에 맞는 완강 계획을 만들고 관리하는 학습 플래너",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>
        {/* 웹에서도 모바일 앱 크기(최대 430px)로 고정 */}
        <div className="mx-auto flex min-h-screen w-full max-w-[430px] flex-col border-x border-line bg-white">
          <TopBar />
          <main className="flex-1 px-6 pb-6 pt-2">{children}</main>
          <TabBar />
        </div>
      </body>
    </html>
  );
}
