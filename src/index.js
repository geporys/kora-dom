import React from 'react';
import ReactDOM from 'react-dom';
import './index.css';
import App from './App';
import * as serviceWorker from './serviceWorker';

document.getElementById('noscript').hidden = true;

ReactDOM.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
  document.getElementById('root')
);

// The service worker made returning visitors see stale builds after a deploy,
// so it is removed. unregister() also cleans up any worker installed earlier.
serviceWorker.unregister();
