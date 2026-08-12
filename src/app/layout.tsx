import type { Metadata } from "next";
import { Poppins, Hind, Yatra_One, Luckiest_Guy } from "next/font/google";
import "./globals.css";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const hind = Hind({
  variable: "--font-hind",
  subsets: ["latin", "devanagari"],
  weight: ["400", "500", "600", "700"],
});

const yatraOne = Yatra_One({
  variable: "--font-yatra-one",
  subsets: ["latin", "devanagari"],
  weight: "400",
});

const luckiestGuy = Luckiest_Guy({
  variable: "--font-luckiest-guy",
  subsets: ["latin"],
  weight: "400",
});

const siteUrl = "https://majdur.wtf";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "MAJDUR.WTF — पुराने गाने, नई महफ़िल",
  description:
    "MAJDUR.WTF — पुराने हिंदी गाने सुनो, लोगों के साथ जुड़ो और अपनी महफ़िल बनाओ।",
  openGraph: {
    title: "MAJDUR.WTF — पुराने गाने, नई महफ़िल",
    description:
      "MAJDUR.WTF — पुराने हिंदी गाने सुनो, लोगों के साथ जुड़ो और अपनी महफ़िल बनाओ।",
    url: siteUrl,
    siteName: "MAJDUR.WTF",
    locale: "hi_IN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "MAJDUR.WTF — पुराने गाने, नई महफ़िल",
    description:
      "MAJDUR.WTF — पुराने हिंदी गाने सुनो, लोगों के साथ जुड़ो और अपनी महफ़िल बनाओ।",
  },
  // The page mixes Hindi and English content, which makes Chrome/Edge
  // unsure of the language and pop the "Translate this page?" prompt on
  // every visit — this opts out of that browser-level auto-translate.
  other: {
    google: "notranslate",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="hi"
      translate="no"
      className={`${poppins.variable} ${hind.variable} ${yatraOne.variable} ${luckiestGuy.variable} notranslate h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-charcoal text-cream">{children}</body>
    </html>
  );
}
