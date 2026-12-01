import type { Metadata } from "next";
import type { ReactNode } from "react";
import "../app-theme.css";
import { AppShell } from "@/components/app/AppShell";

export const metadata: Metadata = {
  title: {
    default: "Runtime overview",
    template: "%s — Backstop console",
  },
  description:
    "Read-only Backstop runtime console with simulated telemetry: budgets, enforcement events, agents, circuit breakers and provider health.",
};

export default function AppLayout({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
