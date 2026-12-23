import type { Metadata } from "next";
import { Geist, Geist_Mono, Prompt } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const prompt = Prompt({
  weight: ["400", "500", "600", "700", "800"],
  subsets: ["thai", "latin"],
  variable: "--font-prompt",
});

export const metadata: Metadata = {
  title: "มธุรส รถมือสอง | MATUROD CAR CENTER - รถคัดเกรดพร้อมขาย",
  description:
    "มธุรส รถมือสอง (MATUROD CAR CENTER) ศูนย์รถยนต์ศรีเมืองรัชดา รถมือสองคัดเกรด การันตีไม่มีชนหนัก-จมน้ำ เลขไมล์แท้ จัดไฟแนนซ์อนุมัติไว",
 appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "มธุรส รถบ้าน",
  },
  icons: {
    icon: "/logo-maturod.png",
    apple: "/logo-maturod.png",
  },
};


export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="th"
      className={`${prompt.className} ${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
<script
  dangerouslySetInnerHTML={{
    __html: `
      if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => {
          navigator.serviceWorker.register('/sw.js').catch(() => {});
        });
      }
    `,
  }}
/>
