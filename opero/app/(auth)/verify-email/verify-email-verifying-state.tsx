/**
 * Optional loading UI for server-side verification processing.
 * Code exchange runs in the dedicated Route Handler, so this state is unused
 * during the current redirect-based flow.
 */
export function VerifyEmailVerifyingState() {
  return (
    <div className="flex flex-col items-center gap-4 text-center" role="status">
      <div
        className="size-8 animate-spin rounded-full border-2 border-primary border-t-transparent"
        aria-hidden="true"
      />

      <div className="flex flex-col gap-2">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Verifying your email...
        </h1>
        <p className="text-sm text-muted-foreground">
          Please wait while we complete your email verification.
        </p>
      </div>
    </div>
  );
}
