import { lazy } from 'react';
import { hasWebGL } from './util';

// All 3D comes from one chunk, loaded after first paint, only where WebGL works.
export const WEBGL = typeof window !== 'undefined' && hasWebGL();
const chunk = () => import('./views');
export const GLLayer = lazy(() => chunk().then(m => ({ default: m.GLLayer })));
export const CardView = lazy(() => chunk().then(m => ({ default: m.CardView })));
export const ProjectView = lazy(() => chunk().then(m => ({ default: m.ProjectView })));
