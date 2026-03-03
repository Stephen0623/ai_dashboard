import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatNumber(n: number, decimals = 1): string {
  if (n >= 1000) return (n / 1000).toFixed(1) + "k";
  return n.toFixed(decimals);
}

export function formatPercent(n: number): string {
  return (n * 100).toFixed(1) + "%";
}
