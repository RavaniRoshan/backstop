import { Link } from "@/lib/link";
import type { ReactNode } from "react";

type Variant = "primary" | "dark" | "ghost" | "light" | "onDark";

export function ButtonLink({
  href,
  children,
  variant = "primary",
  size,
  external,
  icon,
  className,
}: {
  href: string;
  children: ReactNode;
  variant?: Variant;
  size?: "sm";
  external?: boolean;
  icon?: ReactNode;
  className?: string;
}) {
  const classes = [
    "btn",
    `btn--${variant}`,
    size === "sm" ? "btn--sm" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  if (external) {
    return (
      <a className={classes} href={href} rel="noreferrer">
        {icon}
        {children}
      </a>
    );
  }

  return (
    <Link className={classes} href={href}>
      {icon}
      {children}
    </Link>
  );
}
