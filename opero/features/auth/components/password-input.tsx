"use client";

import { useState, type ComponentProps } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface PasswordInputProps
  extends Omit<ComponentProps<typeof Input>, "type" | "value" | "onChange"> {
  value: string;
  onChange: (value: string) => void;
  showPasswordLabel?: string;
  hidePasswordLabel?: string;
}

export function PasswordInput({
  value,
  onChange,
  showPasswordLabel = "Show password",
  hidePasswordLabel = "Hide password",
  className,
  disabled,
  ...inputProps
}: PasswordInputProps) {
  const [isPasswordVisible, setIsPasswordVisible] = useState<boolean>(false);

  return (
    <div className="relative">
      <Input
        {...inputProps}
        type={isPasswordVisible ? "text" : "password"}
        value={value}
        disabled={disabled}
        onChange={(event) => {
          onChange(event.target.value);
        }}
        className={cn("h-10 pr-10", className)}
      />
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        disabled={disabled}
        className="absolute top-1/2 right-1.5 -translate-y-1/2 text-muted-foreground hover:text-foreground"
        onClick={() => setIsPasswordVisible((current) => !current)}
        aria-label={isPasswordVisible ? hidePasswordLabel : showPasswordLabel}
      >
        {isPasswordVisible ? <Eye /> : <EyeOff />}
      </Button>
    </div>
  );
}
