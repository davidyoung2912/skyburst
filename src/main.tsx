import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';
import { installBoing } from './ui/boing';
import { gstats } from './ui/gamestats';

installBoing();
gstats.launch();

createRoot(document.getElementById('root')!).render(<App />);
