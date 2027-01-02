export const PROJECT_NAME_MAX_LENGTH = 100;
export const PROJECT_GOALS_MAX_LENGTH = 1000;
export const PROJECT_DESCRIPTION_MAX_LENGTH = 5000;
export const PROJECT_DESCRIPTION_MAX_BYTES = 65536;
export const PROJECT_DESCRIPTION_MAX_DEPTH = 16;
export const PROJECT_KEY_PATTERN = /^[A-Z][A-Z0-9]{1,9}$/;
export const PROJECT_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
export const PROJECT_TIME_ZONE = "Asia/Colombo";

export const PROJECT_COLORS = [
  "blue",
  "indigo",
  "purple",
  "pink",
  "red",
  "orange",
  "amber",
  "green",
  "teal",
  "cyan",
  "slate",
  "gray",
] as const;

export const PROJECT_ICONS = [
  "folder",
  "briefcase",
  "rocket",
  "code",
  "globe",
  "layers",
  "target",
  "zap",
  "palette",
  "book-open",
  "shopping-cart",
  "settings",
  "users",
  "chart-bar",
  "lightbulb",
  "box",
] as const;

export const PROJECT_CREATE_STATUSES = ["planned", "active"] as const;

export const DEFAULT_PROJECT_COLOR = "blue";
export const DEFAULT_PROJECT_ICON = "folder";
export const DEFAULT_PROJECT_STATUS = "planned";

export const PROJECT_COLOR_LABELS: Record<(typeof PROJECT_COLORS)[number], string> = {
  blue: "Blue",
  indigo: "Indigo",
  purple: "Purple",
  pink: "Pink",
  red: "Red",
  orange: "Orange",
  amber: "Amber",
  green: "Green",
  teal: "Teal",
  cyan: "Cyan",
  slate: "Slate",
  gray: "Gray",
};

export const PROJECT_ICON_LABELS: Record<(typeof PROJECT_ICONS)[number], string> = {
  folder: "Folder",
  briefcase: "Briefcase",
  rocket: "Rocket",
  code: "Code",
  globe: "Globe",
  layers: "Layers",
  target: "Target",
  zap: "Zap",
  palette: "Palette",
  "book-open": "Book",
  "shopping-cart": "Cart",
  settings: "Settings",
  users: "Users",
  "chart-bar": "Chart",
  lightbulb: "Idea",
  box: "Box",
};

export const PROJECT_COLOR_SWATCHES: Record<(typeof PROJECT_COLORS)[number], string> = {
  blue: "bg-blue-500",
  indigo: "bg-indigo-500",
  purple: "bg-purple-500",
  pink: "bg-pink-500",
  red: "bg-red-500",
  orange: "bg-orange-500",
  amber: "bg-amber-500",
  green: "bg-green-500",
  teal: "bg-teal-500",
  cyan: "bg-cyan-500",
  slate: "bg-slate-500",
  gray: "bg-gray-500",
};

export const PROJECT_STATUS_LABELS: Record<(typeof PROJECT_CREATE_STATUSES)[number], string> = {
  planned: "Planned",
  active: "Active",
};
