import "./globals.css";
import SiteShell from "../../frontend/components/layout/SiteShell";

export const metadata = {
  title: "Krishi Guide",
  description: "Crop, weather, and planning guidance for smallholder farmers in Bangladesh.",
  icons: {
    icon: "/images/kg-emblem.webp",
    shortcut: "/images/kg-emblem.webp",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="bn" suppressHydrationWarning>
      <body>
        <SiteShell>{children}</SiteShell>
      </body>
    </html>
  );
}
