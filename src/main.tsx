import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import Navbar from './components/Navbar'
import './index.css'
import App from './App.tsx'
import Map from './map/Map.tsx'
import { BrowserRouter, Route, Routes } from 'react-router'


createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Navbar />
      <Routes>
        <Route path="/" element={<App />} />
        <Route path="/map" element={<Map />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
