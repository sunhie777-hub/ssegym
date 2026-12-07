import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "핏데스크 | 회원관리",
  description: "헬스장 회원관리 시안",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ko"><body>{children}</body></html>;
}
