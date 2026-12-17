import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ResetDb } from './data/db';
import { Repo } from './data/repo';
import { App } from './ui/App';
import { RepoContext } from './ui/context';
import './ui/styles.css';

const repo = new Repo(new ResetDb());

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RepoContext.Provider value={repo}>
      <App />
    </RepoContext.Provider>
  </StrictMode>,
);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      /* sin conexión offline: la app sigue funcionando */
    });
  });
}
