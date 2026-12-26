import type { JSX } from 'react';
import { useNavigate } from 'react-router';
import { SiteScreen } from '@/features/site-onboarding/site-screen';
import { ROUTES } from './constants';

export function SitesRoute(): JSX.Element {
  const navigate = useNavigate();
  return <SiteScreen onExit={() => void navigate(ROUTES.home)} />;
}
