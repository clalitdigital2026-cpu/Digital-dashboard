import { createRoot } from 'react-dom/client';
import '@fontsource-variable/heebo';
import './styles/base.css';
import './styles/icons.css';
import './styles/home.css';
import './styles/product.css';
import './styles/templates.css';
import './styles/phone.css';
import App from './App';

createRoot(document.getElementById('root')!).render(<App />);
