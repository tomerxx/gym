import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css'; // לפני App, כדי שעיצוב הקומפוננטות יגבר על עיצוב הבסיס
import App from './App.jsx';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
