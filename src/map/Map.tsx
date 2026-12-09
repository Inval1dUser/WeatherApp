import { useEffect, useRef, useState } from "react";
import * as mapboxgl from "mapbox-gl/esm";
import "mapbox-gl/dist/mapbox-gl.css";
import { createPortal } from "react-dom";

import Navbar from "../components/Navbar";
import WeatherPopUp from "../components/WeatherPopUp";

export default function Map() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [weatherPopup, setWeatherPopup] = useState<{
    coordinates: [number, number];
    container: HTMLDivElement;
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

    const popup = new mapboxgl.Popup({
      closeOnClick: false,
      closeButton: false,
      offset: 12,
    });

    map.on("click", ({ lngLat }) => {
      if (popup.isOpen()) {
        popup.remove();
        setWeatherPopup(null);
        return;
      }

      const container = document.createElement("div");
      popup.setLngLat(lngLat).setDOMContent(container).addTo(map);

      setWeatherPopup({
        coordinates: [lngLat.lat, lngLat.lng],
        container,
      });
    });

    return () => {
      popup.remove();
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

      {weatherPopup &&
        createPortal(
          <WeatherPopUp coordinates={weatherPopup.coordinates} />,
          weatherPopup.container,
        )}
    </div>
  );
}
