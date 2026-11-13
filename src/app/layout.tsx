import type { Metadata } from "next";
import { Instrument_Serif, Poppins } from "next/font/google";
import "./globals.css";
import {AuthProvider} from "@/context/auth-context";
import { ToastProvider } from "@/components/ui/Toast";

// Body text everywhere.
const poppins = Poppins({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

// Shop headings only (see .storefront in globals.css): tall and narrow, close
// to the logo's lettering. It has one weight, so headings aren't bolded.
const instrumentSerif = Instrument_Serif({
  variable: "--font-display",
  subsets: ["latin"],
  weight: "400",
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
    <html lang="en" className={`${poppins.variable} ${instrumentSerif.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <AuthProvider>
          <ToastProvider>{children}</ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
