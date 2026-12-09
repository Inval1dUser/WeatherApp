import { useEffect, useRef, useState } from "react";
import * as mapboxgl from "mapbox-gl/esm";
import "mapbox-gl/dist/mapbox-gl.css";

import Navbar from "../components/Navbar";
import WeatherPopUp from "../components/WeatherPopUp";

export default function Map() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [currentPos, setCurrentPos] = useState<[number, number] | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [popupPosition, setPopupPosition] = useState<{
    x: number;
    y: number;
  } | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const map = new mapboxgl.Map({
      accessToken: import.meta.env.VITE_MAPBOX_ACCESS_TOKEN,
      container,
      center: [-71.06776, 42.35816],
      zoom: 9,
    });

    map.on("click", (event) => {
      const { lat, lng } = event.lngLat;
      const { clientX, clientY } = event.originalEvent;
      setCurrentPos([lat, lng]);
      setPopupPosition({ x: clientX, y: clientY });
      setIsOpen((prev) => !prev);
    });

    return () => {
      map.remove();
    };
  }, []);

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        display: "grid",
        gridTemplateRows: "auto minmax(0, 1fr)",
      }}
    >
      <Navbar />

      <div id="map-container" ref={containerRef} />

      {popupPosition && currentPos && isOpen && (
        <div
          style={{
            position: "fixed",
            top: popupPosition.y,
            left: popupPosition.x,
            pointerEvents: "none",
            zIndex: 10,
          }}
        >
          <WeatherPopUp coordinates={currentPos} />
        </div>
      )}
    </div>
  );
}
