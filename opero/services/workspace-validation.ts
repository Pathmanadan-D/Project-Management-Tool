import "server-only";

import { crc32 } from "node:zlib";
import sharp from "sharp";
import {
  validateWorkspaceDescription,
  validateWorkspaceLogoFile,
  validateWorkspaceName,
  WORKSPACE_VALIDATION_MESSAGES,
  type WorkspaceFormErrors,
} from "@/utils/workspace-validation";

export interface ValidatedLogo {
  bytes: Buffer;
  contentType: "image/jpeg" | "image/png" | "image/webp";
  extension: "jpg" | "png" | "webp";
}

export type LogoValidationResult =
  | { success: true; data: ValidatedLogo }
  | { success: false; error: string };

export type WorkspaceValidationResult =
  | {
      success: true;
      data: {
        name: string;
        description: string | null;
        logo: ValidatedLogo | null;
      };
    }
  | { success: false; fieldErrors: WorkspaceFormErrors };

type LogoFormat = "jpeg" | "png" | "webp";

const FORMATS = {
  jpeg: { contentType: "image/jpeg", extension: "jpg" },
  png: { contentType: "image/png", extension: "png" },
  webp: { contentType: "image/webp", extension: "webp" },
} as const;

function detectFormat(bytes: Buffer): LogoFormat | null {
  if (
    bytes.length >= 8 &&
    bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  ) {
    return "png";
  }
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "jpeg";
  }
  if (
    bytes.length >= 12 &&
    bytes.toString("ascii", 0, 4) === "RIFF" &&
    bytes.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "webp";
  }
  return null;
}

function hasCompleteContainer(bytes: Buffer, format: LogoFormat): boolean {
  if (format === "jpeg") {
    return bytes[bytes.length - 2] === 0xff && bytes[bytes.length - 1] === 0xd9;
  }

  if (format === "webp") {
    return bytes.readUInt32LE(4) + 8 === bytes.length;
  }

  let offset = 8;
  let first = true;
  while (offset + 12 <= bytes.length) {
    const length = bytes.readUInt32BE(offset);
    const end = offset + 12 + length;
    if (end > bytes.length) return false;

    const type = bytes.toString("ascii", offset + 4, offset + 8);
    if (first && (type !== "IHDR" || length !== 13)) return false;
    first = false;

    const expected = bytes.readUInt32BE(offset + 8 + length);
    const actual = crc32(bytes.subarray(offset + 4, offset + 8 + length));
    if (expected !== actual) return false;

    if (type === "IEND") {
      return length === 0 && end === bytes.length;
    }
    offset = end;
  }
  return false;
}

export async function validateWorkspaceLogo(value: unknown): Promise<LogoValidationResult> {
  const fileError = validateWorkspaceLogoFile(value);
  if (fileError) return { success: false, error: fileError };

  const file = value as File;
  try {
    const bytes = Buffer.from(await file.arrayBuffer());
    if (bytes.length === 0) {
      return { success: false, error: WORKSPACE_VALIDATION_MESSAGES.logoInvalid };
    }

    const format = detectFormat(bytes);
    if (!format) {
      return { success: false, error: WORKSPACE_VALIDATION_MESSAGES.logoType };
    }

    const definition = FORMATS[format];
    if (
      (file.type && file.type !== definition.contentType) ||
      !hasCompleteContainer(bytes, format)
    ) {
      return { success: false, error: WORKSPACE_VALIDATION_MESSAGES.logoInvalid };
    }

    const image = sharp(bytes, {
      failOn: "warning",
      limitInputPixels: 40_000_000,
    });
    const metadata = await image.metadata();
    if (metadata.format !== format || !metadata.width || !metadata.height) {
      return { success: false, error: WORKSPACE_VALIDATION_MESSAGES.logoInvalid };
    }

    // Decode the image fully to detect truncated or corrupt pixel data.
    await image.raw().toBuffer();

    return { success: true, data: { bytes, ...definition } };
  } catch {
    return { success: false, error: WORKSPACE_VALIDATION_MESSAGES.logoInvalid };
  }
}

export async function validateWorkspaceCreation(
  formData: FormData
): Promise<WorkspaceValidationResult> {
  const name = formData.get("name");
  const description = formData.get("description");
  const logos = formData.getAll("logo");
  const fieldErrors: WorkspaceFormErrors = {};

  const nameError = validateWorkspaceName(name);
  const descriptionError = validateWorkspaceDescription(description);
  if (nameError) fieldErrors.name = nameError;
  if (descriptionError) fieldErrors.description = descriptionError;

  if (formData.getAll("name").length > 1) {
    fieldErrors.name = WORKSPACE_VALIDATION_MESSAGES.nameInvalid;
  }
  if (formData.getAll("description").length > 1) {
    fieldErrors.description = WORKSPACE_VALIDATION_MESSAGES.descriptionInvalid;
  }

  let logo: ValidatedLogo | null = null;
  if (logos.length > 1) {
    fieldErrors.logo = WORKSPACE_VALIDATION_MESSAGES.logoInvalid;
  } else if (logos.length === 1) {
    const result = await validateWorkspaceLogo(logos[0]);
    if (result.success) logo = result.data;
    else fieldErrors.logo = result.error;
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { success: false, fieldErrors };
  }

  const normalizedDescription =
    typeof description === "string" ? description.trim() : "";

  return {
    success: true,
    data: {
      name: (name as string).trim(),
      description: normalizedDescription || null,
      logo,
    },
  };
}
