import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import './styles.css';
import { App } from './App';

const root = document.getElementById('root') as HTMLElement;
const app = (
  <StrictMode>
    <App />
  </StrictMode>
);
// The built page already holds the text (scripts/prerender.mjs); a dev server gives an empty root.
if (root.childElementCount) hydrateRoot(root, app);
else createRoot(root).render(app);

// Earlier versions of the site installed a service worker that kept showing old builds.
navigator.serviceWorker?.getRegistrations?.().then(
  (all) => all.forEach((item) => item.unregister()),
  () => {}
);
