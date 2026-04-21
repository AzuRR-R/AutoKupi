import type { Metadata } from "next";
import "./globals.css";
import { validateEnv } from "@/lib/config";

// Validate environment variables at startup
if (process.env.NODE_ENV !== 'production') {
  try {
    validateEnv();
  } catch (error) {
    // Error is already logged by validateEnv()
    // In development, we still render but show the error
  }
}

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: {
    default: 'AutoPost — Auto marketplace BiH',
    template: '%s | AutoPost',
  },
  description: 'Kupite ili prodajte auto u BiH.',
  // TODO: replace with your real production domain before/after Vercel go-live.
  metadataBase: new URL('https://autokupi.com'),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="bs">
      <head>
        <meta httpEquiv="Cache-Control" content="no-store, no-cache, must-revalidate" />
        <meta httpEquiv="Pragma" content="no-cache" />
        <meta httpEquiv="Expires" content="0" />
      </head>
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
