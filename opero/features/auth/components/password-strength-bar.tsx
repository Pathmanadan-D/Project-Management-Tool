type PasswordStrength = "weak" | "medium" | "strong";

interface PasswordStrengthPresentation {
  label: "Weak" | "Medium" | "Strong";
  barClassName: string;
  labelClassName: string;
  widthClassName: string;
  value: number;
}

const PASSWORD_STRENGTH_PRESENTATION: Record<
  PasswordStrength,
  PasswordStrengthPresentation
> = {
  weak: {
    label: "Weak",
    barClassName: "bg-destructive",
    labelClassName: "text-destructive",
    widthClassName: "w-1/3",
    value: 1,
  },
  medium: {
    label: "Medium",
    barClassName: "bg-yellow-500 dark:bg-yellow-400",
    labelClassName: "text-yellow-600 dark:text-yellow-400",
    widthClassName: "w-2/3",
    value: 2,
  },
  strong: {
    label: "Strong",
    barClassName: "bg-green-600 dark:bg-green-500",
    labelClassName: "text-green-600 dark:text-green-400",
    widthClassName: "w-full",
    value: 3,
  },
};

export function getPasswordStrength(password: string): PasswordStrength {
  const meetsStrongRequirements =
    password.length >= 8 &&
    /[A-Z]/.test(password) &&
    /[0-9]/.test(password) &&
    /[^A-Za-z0-9]/.test(password);

  if (meetsStrongRequirements) {
    return "strong";
  }

  if (password.length < 6) {
    return "weak";
  }

  return "medium";
}

interface PasswordStrengthBarProps {
  password: string;
}

export function PasswordStrengthBar({ password }: PasswordStrengthBarProps) {
  if (password.length === 0) {
    return null;
  }

  const passwordStrengthPresentation =
    PASSWORD_STRENGTH_PRESENTATION[getPasswordStrength(password)];

  return (
    <div className="flex flex-col gap-1.5">
      <div
        className="h-1.5 w-full overflow-hidden rounded-full bg-border"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={3}
        aria-valuenow={passwordStrengthPresentation.value}
        aria-label={`Password strength: ${passwordStrengthPresentation.label}`}
      >
        <div
          className={`h-full rounded-full transition-all duration-200 ${passwordStrengthPresentation.barClassName} ${passwordStrengthPresentation.widthClassName}`}
        />
      </div>
      <p
        className={`text-xs font-medium ${passwordStrengthPresentation.labelClassName}`}
      >
        {passwordStrengthPresentation.label}
      </p>
    </div>
  );
}
