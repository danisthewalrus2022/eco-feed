import "./globals.css";

export const metadata = {
  title: "EcoFeed — Environmental Research, Scrollable",
  description: "A social-media style feed of the latest environmental science, environmental engineering, and water science research.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
