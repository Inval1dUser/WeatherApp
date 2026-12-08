import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router'
import Navbar from './components/Navbar'
import Login from './components/Login'
import Register from './components/Register'
import './index.css'
import App from './App.tsx'
import Map from './map/Map.tsx'




createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Navbar />
      <Login />
      <Register />
      <Routes>
        <Route path="/" element={<App />} />
        <Route path="/map" element={<Map />} />
        
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
