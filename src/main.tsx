import { createRoot } from 'react-dom/client';
import './hooks/device';
import '@fontsource-variable/heebo';
import './styles/base.css';
import './styles/icons.css';
import './styles/home.css';
import './styles/product.css';
import './styles/templates.css';
import './styles/phone.css';
import './styles/clalit-bot.css';
import './styles/scenes.css';
import App from './App';
import { Safe } from './components/Safe';

// After an update, a tab that is still open asks for files that no longer exist. One reload brings the new ones.
window.addEventListener('vite:preloadError', (e) => {
  const key = 'digitech27.reloaded';
  try {
    if (Date.now() - Number(sessionStorage.getItem(key)) < 60000) return;
    sessionStorage.setItem(key, String(Date.now()));
  } catch {
    return;
  }
  e.preventDefault();
  location.reload();
});

createRoot(document.getElementById('root')!).render(
  <Safe
    fallback={
      <button className="recover" onClick={() => location.reload()}>
        חזרה לגלריה
      </button>
    }
  >
    <App />
  </Safe>,
);
