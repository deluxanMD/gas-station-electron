import type { JSX } from 'react';
import { useNavigate } from 'react-router';
import { ConfigurationScreen } from '@/features/configuration/configuration-screen';
import { ROUTES } from './constants';

export function ConfigurationRoute(): JSX.Element {
  const navigate = useNavigate();
  return <ConfigurationScreen onExit={() => void navigate(ROUTES.home)} />;
}
