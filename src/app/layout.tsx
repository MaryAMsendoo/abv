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

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${roboto.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <AuthProvider>
          <ToastProvider>{children}</ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
