import type { JSX } from 'react';
import { useNavigate } from 'react-router';
import { DispatchScreen } from '@/features/dispatch/dispatch-screen';
import { ROUTES } from './constants';

export function DispatchRoute(): JSX.Element {
  const navigate = useNavigate();
  return <DispatchScreen onExit={() => void navigate(ROUTES.home)} />;
}
