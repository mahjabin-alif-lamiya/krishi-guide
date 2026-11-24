import "./globals.css";
import SiteShell from "../../frontend/components/layout/SiteShell";

export const metadata = {
  title: "কৃষি গাইড | Krishi Guide",
  description: "Crop, weather, and planning guidance for smallholder farmers in Bangladesh.",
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
