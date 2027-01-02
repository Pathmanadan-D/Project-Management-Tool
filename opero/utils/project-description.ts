import {
  PROJECT_DESCRIPTION_MAX_BYTES,
  PROJECT_DESCRIPTION_MAX_DEPTH,
  PROJECT_DESCRIPTION_MAX_LENGTH,
} from "@/constants/projects";
import type {
  ProjectDescriptionBlock,
  ProjectDescriptionBulletList,
  ProjectDescriptionDoc,
  ProjectDescriptionHeading,
  ProjectDescriptionListItem,
  ProjectDescriptionMark,
  ProjectDescriptionOrderedList,
  ProjectDescriptionParagraph,
  ProjectDescriptionText,
} from "@/types/project";

const HTTP_HREF = /^https?:\/\/[^\s<>"]+$/i;
const UNSAFE_HREF = /^(javascript|data|vbscript):/i;

type JsonObject = Record<string, unknown>;

function isObject(value: unknown): value is JsonObject {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function onlyKeys(value: JsonObject, allowed: readonly string[]): boolean {
  return Object.keys(value).every((key) => allowed.includes(key));
}

export function tiptapPlainText(node: unknown): string {
  if (node == null) return "";
  if (Array.isArray(node)) {
    return node.map((child) => tiptapPlainText(child)).join("");
  }
  if (!isObject(node)) return "";

  let text = typeof node.text === "string" ? node.text : "";
  if ("content" in node) {
    text += tiptapPlainText(node.content);
  }
  return text;
}

function sanitizeMarks(value: unknown): ProjectDescriptionMark[] | undefined {
  if (value == null) return undefined;
  if (!Array.isArray(value)) return undefined;

  const marks: ProjectDescriptionMark[] = [];
  for (const item of value) {
    if (!isObject(item) || typeof item.type !== "string") continue;
    if (item.type === "bold") {
      marks.push({ type: "bold" });
      continue;
    }
    if (item.type !== "link" || !isObject(item.attrs) || typeof item.attrs.href !== "string") {
      continue;
    }
    const href = item.attrs.href;
    if (!HTTP_HREF.test(href) || UNSAFE_HREF.test(href)) continue;

    const target =
      item.attrs.target === "_blank" || item.attrs.target === "_self" || item.attrs.target == null
        ? (item.attrs.target as string | null | undefined)
        : "_blank";
    const rel = typeof item.attrs.rel === "string" || item.attrs.rel == null ? item.attrs.rel : null;
    const className =
      typeof item.attrs.class === "string" || item.attrs.class == null ? item.attrs.class : null;

    marks.push({
      type: "link",
      attrs: {
        href,
        target: target ?? null,
        rel: rel ?? null,
        class: className ?? null,
      },
    });
  }

  return marks.length > 0 ? marks : undefined;
}

function sanitizeText(value: unknown): ProjectDescriptionText | null {
  if (!isObject(value) || value.type !== "text" || typeof value.text !== "string") {
    return null;
  }
  const marks = sanitizeMarks(value.marks);
  return marks ? { type: "text", text: value.text, marks } : { type: "text", text: value.text };
}

function sanitizeInlineContent(value: unknown): ProjectDescriptionText[] | undefined {
  if (value == null) return undefined;
  if (!Array.isArray(value)) return undefined;
  const content = value
    .map((child) => sanitizeText(child))
    .filter((child): child is ProjectDescriptionText => child !== null && child.text.length > 0);
  return content.length > 0 ? content : undefined;
}

function sanitizeParagraph(value: unknown): ProjectDescriptionParagraph | null {
  if (!isObject(value) || value.type !== "paragraph") return null;
  const content = sanitizeInlineContent(value.content);
  return content ? { type: "paragraph", content } : { type: "paragraph" };
}

function sanitizeHeading(value: unknown): ProjectDescriptionHeading | null {
  if (!isObject(value) || value.type !== "heading" || !isObject(value.attrs)) return null;
  const level = value.attrs.level;
  if (level !== 1 && level !== 2 && level !== 3) return null;
  const content = sanitizeInlineContent(value.content);
  return content
    ? { type: "heading", attrs: { level }, content }
    : { type: "heading", attrs: { level } };
}

function sanitizeListItem(value: unknown, depth: number): ProjectDescriptionListItem | null {
  if (!isObject(value) || value.type !== "listItem" || !Array.isArray(value.content)) {
    return null;
  }

  const content: ProjectDescriptionListItem["content"] = [];
  for (const child of value.content) {
    if (!isObject(child) || typeof child.type !== "string") continue;
    if (child.type === "paragraph") {
      const paragraph = sanitizeParagraph(child);
      if (paragraph) content.push(paragraph);
      continue;
    }
    if (child.type === "heading") {
      const paragraph = sanitizeParagraph({ type: "paragraph", content: child.content });
      if (paragraph) content.push(paragraph);
      continue;
    }
    if (child.type === "bulletList") {
      const list = sanitizeBulletList(child, depth + 1);
      if (list) content.push(list);
      continue;
    }
    if (child.type === "orderedList") {
      const list = sanitizeOrderedList(child, depth + 1);
      if (list) content.push(list);
    }
  }

  if (content.length === 0) {
    content.push({ type: "paragraph" });
  }
  return { type: "listItem", content };
}

function sanitizeBulletList(value: unknown, depth: number): ProjectDescriptionBulletList | null {
  if (!isObject(value) || value.type !== "bulletList" || !Array.isArray(value.content)) {
    return null;
  }
  const content = value.content
    .map((child) => sanitizeListItem(child, depth + 1))
    .filter((child): child is ProjectDescriptionListItem => child !== null);
  return content.length > 0 ? { type: "bulletList", content } : null;
}

function sanitizeOrderedList(value: unknown, depth: number): ProjectDescriptionOrderedList | null {
  if (!isObject(value) || value.type !== "orderedList" || !Array.isArray(value.content)) {
    return null;
  }
  const content = value.content
    .map((child) => sanitizeListItem(child, depth + 1))
    .filter((child): child is ProjectDescriptionListItem => child !== null);
  if (content.length === 0) return null;

  const attrs: { start?: number; type?: string | null } = {};
  if (isObject(value.attrs)) {
    if (typeof value.attrs.start === "number" && Number.isInteger(value.attrs.start) && value.attrs.start >= 1) {
      attrs.start = value.attrs.start;
    }
    if (typeof value.attrs.type === "string" || value.attrs.type === null) {
      attrs.type = value.attrs.type;
    }
  }

  return Object.keys(attrs).length > 0
    ? { type: "orderedList", attrs, content }
    : { type: "orderedList", content };
}

function flattenUnsupportedBlock(value: unknown): ProjectDescriptionParagraph | null {
  const text = tiptapPlainText(value).trim();
  if (!text) return { type: "paragraph" };
  return { type: "paragraph", content: [{ type: "text", text }] };
}

function sanitizeBlock(value: unknown, depth: number): ProjectDescriptionBlock | null {
  if (depth > PROJECT_DESCRIPTION_MAX_DEPTH || !isObject(value) || typeof value.type !== "string") {
    return null;
  }
  if (value.type === "paragraph") return sanitizeParagraph(value);
  if (value.type === "heading") {
    return sanitizeHeading(value) ?? flattenUnsupportedBlock(value);
  }
  if (value.type === "bulletList") return sanitizeBulletList(value, depth);
  if (value.type === "orderedList") return sanitizeOrderedList(value, depth);
  return flattenUnsupportedBlock(value);
}

export function sanitizeProjectDescription(value: unknown): ProjectDescriptionDoc | null {
  if (value == null) return null;
  if (!isObject(value) || value.type !== "doc" || !Array.isArray(value.content)) {
    const fallback = flattenUnsupportedBlock(value);
    return fallback && tiptapPlainText(fallback).length > 0
      ? { type: "doc", content: [fallback] }
      : null;
  }

  const content = value.content
    .map((child) => sanitizeBlock(child, 2))
    .filter((child): child is ProjectDescriptionBlock => child !== null);

  const doc: ProjectDescriptionDoc = {
    type: "doc",
    content: content.length > 0 ? content : [{ type: "paragraph" }],
  };

  return tiptapPlainText(doc).length === 0 ? null : doc;
}

function validateMarks(value: unknown): boolean {
  if (value == null) return true;
  if (!Array.isArray(value)) return false;
  for (const mark of value) {
    if (!isObject(mark) || typeof mark.type !== "string") return false;
    if (mark.type === "bold") {
      if (!onlyKeys(mark, ["type", "attrs"])) return false;
      if ("attrs" in mark && (!isObject(mark.attrs) || !onlyKeys(mark.attrs, []))) return false;
      continue;
    }
    if (mark.type !== "link" || !onlyKeys(mark, ["type", "attrs"]) || !isObject(mark.attrs)) {
      return false;
    }
    if (!onlyKeys(mark.attrs, ["href", "target", "rel", "class"])) return false;
    if (typeof mark.attrs.href !== "string") return false;
    if (!HTTP_HREF.test(mark.attrs.href) || UNSAFE_HREF.test(mark.attrs.href)) return false;
    if (
      "target" in mark.attrs &&
      mark.attrs.target != null &&
      mark.attrs.target !== "_blank" &&
      mark.attrs.target !== "_self"
    ) {
      return false;
    }
    for (const key of ["rel", "class"] as const) {
      if (key in mark.attrs && mark.attrs[key] != null && typeof mark.attrs[key] !== "string") {
        return false;
      }
    }
  }
  return true;
}

function validateText(value: unknown): boolean {
  if (!isObject(value) || value.type !== "text") return false;
  if (!onlyKeys(value, ["type", "text", "marks"])) return false;
  if (typeof value.text !== "string" || "content" in value || "attrs" in value) return false;
  return validateMarks(value.marks);
}

function validateNode(value: unknown, parentType: string | null, depth: number): boolean {
  if (depth > PROJECT_DESCRIPTION_MAX_DEPTH || !isObject(value) || typeof value.type !== "string") {
    return false;
  }

  if (value.type === "text") {
    return parentType === "paragraph" || parentType === "heading" ? validateText(value) : false;
  }

  if (value.type === "doc") {
    if (parentType !== null || !onlyKeys(value, ["type", "content"]) || !Array.isArray(value.content)) {
      return false;
    }
  } else if (value.type === "paragraph") {
    if (
      (parentType !== "doc" && parentType !== "listItem") ||
      !onlyKeys(value, ["type", "content", "attrs"])
    ) {
      return false;
    }
    if ("attrs" in value && (!isObject(value.attrs) || !onlyKeys(value.attrs, []))) return false;
  } else if (value.type === "heading") {
    if (
      parentType !== "doc" ||
      !onlyKeys(value, ["type", "content", "attrs"]) ||
      !isObject(value.attrs) ||
      !onlyKeys(value.attrs, ["level"]) ||
      (value.attrs.level !== 1 && value.attrs.level !== 2 && value.attrs.level !== 3)
    ) {
      return false;
    }
  } else if (value.type === "bulletList" || value.type === "orderedList") {
    if (
      (parentType !== "doc" && parentType !== "listItem") ||
      !onlyKeys(value, ["type", "content", "attrs"]) ||
      !Array.isArray(value.content) ||
      value.content.length === 0
    ) {
      return false;
    }
    if ("attrs" in value) {
      if (!isObject(value.attrs)) return false;
      if (value.type === "bulletList" && !onlyKeys(value.attrs, [])) return false;
      if (value.type === "orderedList") {
        if (!onlyKeys(value.attrs, ["start", "type"])) return false;
        if (
          "start" in value.attrs &&
          (typeof value.attrs.start !== "number" ||
            !Number.isInteger(value.attrs.start) ||
            value.attrs.start < 1)
        ) {
          return false;
        }
        if ("type" in value.attrs && value.attrs.type != null && typeof value.attrs.type !== "string") {
          return false;
        }
      }
    }
  } else if (value.type === "listItem") {
    if (
      (parentType !== "bulletList" && parentType !== "orderedList") ||
      !onlyKeys(value, ["type", "content", "attrs"]) ||
      !Array.isArray(value.content) ||
      value.content.length === 0
    ) {
      return false;
    }
    if ("attrs" in value && (!isObject(value.attrs) || !onlyKeys(value.attrs, []))) return false;
  } else {
    return false;
  }

  const nodeType = value.type;
  if (!("content" in value)) {
    return nodeType === "paragraph" || nodeType === "heading";
  }
  if (!Array.isArray(value.content)) return false;

  return value.content.every((child) => {
    if (!isObject(child) || typeof child.type !== "string") return false;
    if ((nodeType === "paragraph" || nodeType === "heading") && child.type !== "text") {
      return false;
    }
    if ((nodeType === "bulletList" || nodeType === "orderedList") && child.type !== "listItem") {
      return false;
    }
    if (
      nodeType === "listItem" &&
      child.type !== "paragraph" &&
      child.type !== "bulletList" &&
      child.type !== "orderedList"
    ) {
      return false;
    }
    if (
      nodeType === "doc" &&
      child.type !== "paragraph" &&
      child.type !== "heading" &&
      child.type !== "bulletList" &&
      child.type !== "orderedList"
    ) {
      return false;
    }
    return validateNode(child, nodeType, depth + 1);
  });
}

export function isValidProjectDescription(value: unknown): value is ProjectDescriptionDoc | null {
  if (value == null) return true;
  if (!validateNode(value, null, 1)) return false;
  const length = tiptapPlainText(value).length;
  if (length > PROJECT_DESCRIPTION_MAX_LENGTH) return false;
  return new TextEncoder().encode(JSON.stringify(value)).length <= PROJECT_DESCRIPTION_MAX_BYTES;
}

export function emptyProjectDescription(): ProjectDescriptionDoc {
  return { type: "doc", content: [{ type: "paragraph" }] };
}
