import type { JSX } from 'react';
import { Button } from '@/components/ui/button';
interface SaveProblem {
  id: string;
  title: string;
  message?: string;
}

interface SaveProblemsProps {
  problems: SaveProblem[];
  saveError: string | null;
  onGoTo?: (stepId: string) => void;
}

// What Save and Close (or Finish) found wrong, step by step, each one a way to open that step.
export function SaveProblems({
  problems,
  saveError,
  onGoTo,
}: SaveProblemsProps): JSX.Element | null {
  if (problems.length === 0 && saveError === null) return null;
  return (
    <div role="alert" className="mt-6 space-y-2 text-sm text-destructive">
      {problems.length > 0 ? (
        <>
          <p>Fix these before saving and closing:</p>
          <ul className="space-y-2">
            {problems.map(({ id, title, message }) => (
              <li key={id} className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onGoTo?.(id)}
                >
                  {title}
                </Button>
                {message ? <span>{message}</span> : null}
              </li>
            ))}
          </ul>
        </>
      ) : null}
      {saveError === null ? null : <p>{saveError}</p>}
    </div>
  );
}
