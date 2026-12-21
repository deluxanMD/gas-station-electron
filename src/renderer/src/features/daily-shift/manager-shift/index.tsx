import type { JSX } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { SaveProblems } from '@/features/daily-shift/cashier-shift/save-problems';
import { MANAGER_STEPS } from './constants';
import { useFinishManagerShift, useStepper } from './hooks';
import type { ManagerShiftProps } from './types';

export function ManagerShift({ onExit }: ManagerShiftProps): JSX.Element {
  const { stepIndex, isFirst, isLast, next, back, goTo } = useStepper(
    MANAGER_STEPS.length,
  );
  // The last step saves the reports and ends the shift; the user leaves the flow once it is closed.
  const { finish, closing, problems, error } = useFinishManagerShift(onExit);
  const step = MANAGER_STEPS[stepIndex];
  const StepComponent = step.component;

  return (
    <Card>
      <CardHeader>
        <p className="text-sm text-muted-foreground">
          Step {stepIndex + 1} of {MANAGER_STEPS.length}
        </p>
        <CardTitle className="text-xl">{step.title}</CardTitle>
      </CardHeader>
      <CardContent>
        <StepComponent
          formId={step.formId ?? ''}
          onNext={isLast ? finish : next}
        />
        <SaveProblems
          problems={problems}
          saveError={error}
          onGoTo={(id) => goTo(MANAGER_STEPS.findIndex((s) => s.id === id))}
        />
        <div className="mt-6 flex justify-between">
          <Button variant="outline" onClick={isFirst ? onExit : back}>
            {isFirst ? 'Cancel' : 'Back'}
          </Button>
          {step.formId ? (
            // Keyed by step: when the click moves to a step with a form, the same button must not turn into its
            // submit button mid-click, or the browser submits that form at once.
            <Button
              key={step.id}
              type="submit"
              form={step.formId}
              disabled={closing}
            >
              {isLast ? (step.finishLabel ?? 'Finish') : 'Next'}
            </Button>
          ) : (
            <Button
              key={step.id}
              onClick={isLast ? finish : next}
              disabled={closing}
            >
              {isLast ? (step.finishLabel ?? 'Finish') : 'Next'}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
