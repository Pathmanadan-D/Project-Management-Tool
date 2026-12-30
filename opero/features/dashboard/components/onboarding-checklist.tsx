"use client";

import type { Ref } from "react";
import Link from "next/link";
import { Circle, CircleCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { InvitationNoticeMessage } from "@/features/invitations/components/invitation-feedback";
import type { OnboardingState } from "@/types/onboarding";
import { onboardingProgressLabel } from "@/utils/onboarding";

interface OnboardingChecklistProps {
  state: OnboardingState;
  pending: boolean;
  error: string | null;
  onDismiss: () => void;
  headingRef?: Ref<HTMLHeadingElement>;
}

export function OnboardingChecklist({ state, pending, error, onDismiss, headingRef }: OnboardingChecklistProps) {
  const progress = onboardingProgressLabel(state);

  return (
    <Card role="region" aria-labelledby="onboarding-heading" data-onboarding className="shadow-xs">
      <CardHeader className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 basis-56 space-y-1">
          <CardTitle>
            <h2 id="onboarding-heading" ref={headingRef} tabIndex={-1} className="font-semibold outline-none">
              Get started with Opero
            </h2>
          </CardTitle>
          <CardDescription>Finish setting up your account for this workspace.</CardDescription>
        </div>
        <Button type="button" variant="ghost" disabled={pending} onClick={onDismiss}>
          {pending ? "Hiding..." : "Skip for Now"}
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <p id="onboarding-progress" className="text-sm text-muted-foreground">{progress}</p>
          <Progress value={state.percent} aria-label="Setup progress" aria-valuetext={progress} />
        </div>
        <InvitationNoticeMessage notice={error ? { tone: "error", message: error } : null} />
        <ol className="divide-y divide-border rounded-lg border border-border">
          {state.steps.map((step) => (
            <li key={step.id} data-step={step.id} data-complete={step.completed} className="flex flex-wrap items-center gap-3 p-3">
              {step.completed ? (
                <CircleCheck className="size-5 shrink-0 text-primary" aria-hidden="true" />
              ) : (
                <Circle className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
              )}
              <div className="min-w-0 flex-1 basis-40">
                <p className="font-medium">
                  <span className="sr-only">{step.completed ? "Completed: " : "Not completed: "}</span>
                  {step.title}
                </p>
                <p className="text-muted-foreground">{step.description}</p>
              </div>
              {step.action ? (
                <Button asChild variant="outline">
                  <Link href={step.action.href}>{step.action.label}</Link>
                </Button>
              ) : (
                <span aria-hidden="true" className="text-xs text-muted-foreground">Done</span>
              )}
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}
