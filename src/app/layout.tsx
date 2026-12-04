import type { Metadata } from "next";
import { Roboto } from "next/font/google";
import "./globals.css";
import {AuthProvider} from "@/context/auth-context";
import { ToastProvider } from "@/components/ui/Toast";

// The one font used everywhere: shop, admin, body text and headings.
// Loaded as the variable font, so every weight (400–700) comes from one file.
const roboto = Roboto({
  variable: "--font-body",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Attractions by Vera",
    template: "%s | Attractions by Vera",
  },
  description: "Fashion and lifestyle by Attractions by Vera.",
};

// Where product and promotion photos are stored. Opening the connection
// early saves several hundred milliseconds before the first photo on slow
// phone networks.
const MEDIA_ORIGIN = process.env.NEXT_PUBLIC_MEDIA_ORIGIN ?? "https://organized-bucket-ywx0c2i0.t3.storageapi.dev";

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${roboto.variable} h-full antialiased`}>
      <head>
        <link href={MEDIA_ORIGIN} rel="preconnect" />
      </head>
      <body className="flex min-h-full flex-col">
        <AuthProvider>
          <ToastProvider>{children}</ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
