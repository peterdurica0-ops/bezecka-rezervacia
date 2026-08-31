import "./globals.css";

export const metadata = {
  title: "Rezervácie · Bežecký tréner",
  description: "Rezervácia voľných termínov na bežeckú konzultáciu.",
  themeColor: "#ef4444",
};

export default function RootLayout({ children }) {
  return (
    <html lang="sk">
      <body>{children}</body>
    </html>
  );
}
