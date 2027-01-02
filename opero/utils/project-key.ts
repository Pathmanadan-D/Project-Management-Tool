import { PROJECT_KEY_PATTERN } from "@/constants/projects";

export function normalizeProjectKey(value: string): string {
  return value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10);
}

export function isValidProjectKey(value: unknown): value is string {
  return typeof value === "string" && PROJECT_KEY_PATTERN.test(value);
}

export function suggestProjectKey(name: string): string {
  const words = name
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  let suggestion = "";
  if (words.length >= 2) {
    suggestion = words.map((word) => word[0] ?? "").join("");
  }
  if (suggestion.replace(/[^A-Z]/g, "").length < 2) {
    suggestion = words.join("");
  }

  suggestion = suggestion.replace(/^[^A-Z]+/, "").replace(/[^A-Z0-9]/g, "");
  if (suggestion.length < 2) {
    return "";
  }
  return suggestion.slice(0, 10);
}
