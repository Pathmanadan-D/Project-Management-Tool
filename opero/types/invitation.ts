export interface WorkspaceInvitation {
  id: string;
  email: string;
  createdAt: string;
  expiresAt: string;
}

export interface ReceivedInvitation {
  id: string;
  workspaceName: string;
  inviterName: string;
  role: "member";
  expiresAt: string;
}

export type InvitationEmailDelivery = "sent" | "failed" | "unconfirmed";

export type InvitationErrorCode =
  | "validation"
  | "unauthenticated"
  | "forbidden"
  | "unverified"
  | "unavailable"
  | "failed";

export interface InvitationFailure {
  success: false;
  code: InvitationErrorCode;
  error: string;
}

export type InvitationResult<T> = { success: true; data: T } | InvitationFailure;

export interface CreatedInvitation {
  invitation: WorkspaceInvitation;
  delivery: InvitationEmailDelivery;
}
