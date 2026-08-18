import type { Metadata } from "next";
import "./globals.css";
import { OpportunityProvider } from "../components/opportunities-app";

export const metadata: Metadata = {
  title: "Oportunidades - CRM Comercial",
  description: "Pipeline de oportunidades comerciais.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="pt-BR"><body suppressHydrationWarning><OpportunityProvider>{children}</OpportunityProvider></body></html>;
}
