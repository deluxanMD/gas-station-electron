import type { JSX } from 'react';
import { useNavigate } from 'react-router';
import { DriversScreen } from '@/features/drivers/drivers-screen';
import { ROUTES } from './constants';

export function DriversRoute(): JSX.Element {
  const navigate = useNavigate();
  return <DriversScreen onExit={() => void navigate(ROUTES.home)} />;
}
