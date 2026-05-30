/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import { useState } from 'react';
import { ControlPage } from './pages/ControlPage';
import { DisplayPage } from './pages/DisplayPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/control" element={<ControlPage />} />
        <Route path="/display" element={<DisplayPage />} />
      </Routes>
    </BrowserRouter>
  );
}

function HomePage() {
  const [copied, setCopied] = useState(false);

  const handleCopyOBS = () => {
    navigator.clipboard.writeText('http://localhost:3000/display');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col items-center justify-center p-4">
      <h1 className="text-4xl font-bold mb-8">Pokemon TCG Stream Overlay by llavesita</h1>
      <div className="flex gap-4">
        <Link 
          to="/control" 
          className="px-6 py-3 bg-blue-600 hover:bg-blue-700 rounded-lg text-xl font-medium transition-colors"
        >
          Panel de Control
        </Link>
        <button 
          onClick={handleCopyOBS}
          className="px-6 py-3 bg-green-600 hover:bg-green-700 rounded-lg text-xl font-medium transition-colors"
        >
          {copied ? "¡Enlace Copiado!" : "Copiar Link para OBS"}
        </button>
      </div>
      <p className="mt-8 text-gray-400 max-w-md text-center">
        Pega el enlace copiado como una "Fuente de Navegador" en OBS. 
        Usa el Panel de Control para actualizar el layout en tiempo real.
      </p>
    </div>
  );
}

