import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "FuelFinder UK - Find Cheap Fuel Near You",
  description:
    "Compare real-time petrol and diesel prices at UK fuel stations. Find the cheapest fuel near you with live data from the GOV.UK Fuel Finder scheme.",
  keywords: ["fuel prices", "petrol prices", "diesel prices", "UK", "cheap fuel", "fuel finder"],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#1e40af" />
      </head>
      <body>{children}</body>
    </html>
  );
}
