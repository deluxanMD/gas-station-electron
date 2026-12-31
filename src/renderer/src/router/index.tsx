import type { JSX } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router';
import { AppLayout } from '@/components/app-layout';
import { DailyShiftRoute } from './DailyShiftRoute';
import { ConfigurationRoute } from './ConfigurationRoute';
import { DispatchRoute } from './DispatchRoute';
import { DriversRoute } from './DriversRoute';
import { FleetRoute } from './FleetRoute';
import { HomeRoute } from './HomeRoute';
import { LoginRoute } from './LoginRoute';
import { RequireAuth } from './require-auth';
import { SitesRoute } from './SitesRoute';
import { SyncIssuesRoute } from './SyncIssuesRoute';
import { RequirePermission } from './require-permission';
import { ROUTES } from './constants';

// Hash routing: the packaged app is served from file://, where path-based
// routing breaks on reload.
export function AppRouter(): JSX.Element {
  return (
    <HashRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path={ROUTES.login} element={<LoginRoute />} />
          <Route element={<RequireAuth />}>
            <Route path={ROUTES.home} element={<HomeRoute />} />
            <Route path={ROUTES.syncIssues} element={<SyncIssuesRoute />} />
            <Route
              element={<RequirePermission module="daily-shift" action="view" />}
            >
              <Route path={ROUTES.dailyShift} element={<DailyShiftRoute />} />
            </Route>
            <Route
              element={
                <RequirePermission module="configuration" action="view" />
              }
            >
              <Route
                path={ROUTES.configuration}
                element={<ConfigurationRoute />}
              />
            </Route>
            <Route
              element={<RequirePermission module="dispatch" action="view" />}
            >
              <Route path={ROUTES.dispatch} element={<DispatchRoute />} />
            </Route>
            <Route
              element={
                <RequirePermission module="site-onboarding" action="view" />
              }
            >
              <Route path={ROUTES.sites} element={<SitesRoute />} />
            </Route>
            <Route
              element={<RequirePermission module="drivers" action="view" />}
            >
              <Route path={ROUTES.drivers} element={<DriversRoute />} />
            </Route>
            <Route element={<RequirePermission module="fleet" action="view" />}>
              <Route path={ROUTES.fleet} element={<FleetRoute />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to={ROUTES.home} replace />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
