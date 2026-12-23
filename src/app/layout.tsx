import type { Metadata } from "next";
import { Inter, Poppins } from "next/font/google";
import "./globals.css";

// Inter for body text and labels, Poppins for headings and big numbers.
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: "CortEX",
  description: "EEG-based meditation analysis and visualization",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // Dark is the default theme; the app removes the `dark` class on load if the user saved
    // light mode. suppressHydrationWarning covers that client-side class change.
    // The font variables go on <html>: Tailwind defines --font-sans on :root, and a CSS variable
    // resolves where it is defined, so --font-inter must already exist there.
    <html lang="en" className={`${inter.variable} ${poppins.variable} dark h-full`} suppressHydrationWarning>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
      </head>
      <body className="font-sans antialiased h-full bg-app text-ink">
        {children}
      </body>
    </html>
  );
}
