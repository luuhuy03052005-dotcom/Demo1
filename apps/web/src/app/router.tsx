import { Navigate, Route, Routes } from 'react-router-dom';

import { LandingPage } from '../features/landing/LandingPage.js';
import { SamplesPage } from '../features/samples/SamplesPage.js';
import { WorkspacePage } from '../features/workspace/WorkspacePage.js';

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/workspace" element={<WorkspacePage />} />
      <Route path="/samples" element={<SamplesPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
