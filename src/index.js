import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

// lets CSS hide things that JavaScript will bring in (visible by default otherwise)
document.documentElement.classList.add('js');

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

const loader = document.getElementById('page-loader');
if (loader) {
  loader.classList.add('hidden');
  loader.addEventListener('transitionend', () => loader.remove(), { once: true });
}