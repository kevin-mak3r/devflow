import { demoOnly } from './services/demo'
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

if (demoOnly && !/^\/demo(?:\/|$)/.test(window.location.pathname)) {
  window.history.replaceState(null, "", "/demo")
}

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
