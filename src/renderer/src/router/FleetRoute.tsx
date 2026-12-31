import type { JSX } from 'react';
import { useNavigate } from 'react-router';
import { FleetScreen } from '@/features/fleet/fleet-screen';
import { ROUTES } from './constants';

export function FleetRoute(): JSX.Element {
  const navigate = useNavigate();
  return <FleetScreen onExit={() => void navigate(ROUTES.home)} />;
}
