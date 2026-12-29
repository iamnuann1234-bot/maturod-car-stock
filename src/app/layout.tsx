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
  metadataBase: new URL("https://maturodcar.com"),
  title:
    "มธุรส รถมือสอง | MATUROD CAR CENTER - รถบ้านคัดเกรด ฟรีดาวน์ ศรีเมืองรัชดา พระราม 2",
  description:
    "มธุรส รถมือสอง (MATUROD CAR CENTER) ศูนย์รถยนต์ศรีเมืองรัชดา บางขุนเทียน พระราม 2 รถบ้านมือสองคัดเกรด การันตีไม่มีชนหนัก-จมน้ำ เลขไมล์แท้ ฟรีดาวน์ ผ่อนสบาย จัดไฟแนนซ์อนุมัติไว โทร 094-226-4455",
  keywords: [
    "มธุรส รถมือสอง",
    "มธุรส รถบ้าน",
    "Maturod Car",
    "รถมือสอง",
    "รถบ้านมือสอง",
    "รถมือสอง ศรีเมืองรัชดา",
    "รถมือสอง พระราม 2",
    "รถมือสอง บางขุนเทียน",
    "รถมือสอง ฝั่งธน",
    "รถมือสอง ฟรีดาวน์",
  ],
  openGraph: {
    title: "มธุรส รถมือสอง | MATUROD CAR CENTER - รถบ้านคัดเกรดพร้อมขาย",
    description:
      "ศูนย์รถยนต์ศรีเมืองรัชดา บางขุนเทียน พระราม 2 รถมือสองคัดเกรด การันตีไม่มีชนหนัก-จมน้ำ เลขไมล์แท้ จัดไฟแนนซ์อนุมัติไว",
    url: "https://maturodcar.com",
    siteName: "มธุรส รถมือสอง (MATUROD CAR CENTER)",
    locale: "th_TH",
    type: "website",
    images: [
      {
        url: "/logo-maturod.png",
        width: 800,
        height: 600,
        alt: "มธุรส รถมือสอง MATUROD CAR CENTER",
      },
    ],
  },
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
      <body className="min-h-full flex flex-col">
        {children}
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
      </body>
    </html>
  );
}
