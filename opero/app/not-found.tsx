import { ErrorState } from "@/components/shared/error-state";

export default function NotFound() {
  return (
    <ErrorState
      code="404"
      title="Page not found"
      description="The page you are looking for does not exist or is unavailable."
    />
  );
}
