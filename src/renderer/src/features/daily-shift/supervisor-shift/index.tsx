import type { JSX } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { SaveProblems } from '@/features/daily-shift/cashier-shift/save-problems';
import { SUPERVISOR_STEPS } from './constants';
import { useFinishSupervisorShift, useStepper } from './hooks';
import type { SupervisorShiftProps } from './types';

export function SupervisorShift({ onExit }: SupervisorShiftProps): JSX.Element {
  const { stepIndex, isFirst, isLast, next, back, goTo } = useStepper(
    SUPERVISOR_STEPS.length,
  );
  // The last step saves the shift and ends it; the user leaves the flow once it is closed.
  const { finish, closing, problems, error } = useFinishSupervisorShift(onExit);
  const step = SUPERVISOR_STEPS[stepIndex];
  const StepComponent = step.component;

  return (
    <Card>
      <CardHeader>
        <p className="text-sm text-muted-foreground">
          Step {stepIndex + 1} of {SUPERVISOR_STEPS.length}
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
          onGoTo={(id) => goTo(SUPERVISOR_STEPS.findIndex((s) => s.id === id))}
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
              {isLast ? 'Finish' : 'Next'}
            </Button>
          ) : (
            <Button
              key={step.id}
              onClick={isLast ? finish : next}
              disabled={closing}
            >
              {isLast ? 'Finish' : 'Next'}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
