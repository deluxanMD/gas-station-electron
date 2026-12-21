import type { JSX } from 'react';
import { useNavigate } from 'react-router';
import { RosterScreen } from '@/features/roster/roster-screen';
import { ROUTES } from './constants';

export function ShiftRosterRoute(): JSX.Element {
  const navigate = useNavigate();
  return <RosterScreen onExit={() => void navigate(ROUTES.home)} />;
}
