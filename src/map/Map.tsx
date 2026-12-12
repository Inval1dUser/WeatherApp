import { useEffect, useRef, useState } from "react";
import * as mapboxgl from "mapbox-gl/esm";
import "mapbox-gl/dist/mapbox-gl.css";
import { addMapboxProtocolSupport } from "@openmeteo/weather-map-layer";
import { createPortal } from "react-dom";
import { getWeatherLayer } from "../api/client";

import WeatherPopUp from "../components/WeatherPopUp";
import RadarSwitch from "../components/RadarSwitch";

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

    const resizeObserver = new ResizeObserver(() => map.resize());
    resizeObserver.observe(container);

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

    map.on("load", () => {
      // Add Mapbox protocol support for weather layers
      const adapter = addMapboxProtocolSupport();
      const { protocol, url } = getWeatherLayer("temperature_2m");

      adapter.addProtocol("om", (request, controller, settings) => {
        const { type } = request;
        if (type !== "json" && type !== "image") {
          throw new Error("Unexpected raster request: " + type);
        }
        return protocol({ ...request, type }, controller, settings);
      });

      const sourceId = "temperature-source";
      const source = adapter.createRasterSource(
        "om://" + url + "&time_step=current_time_1H",
      );
      map.addSource(sourceId, { ...source, id: sourceId });
      map.addLayer({
        id: "temperature-layer",
        type: "raster",
        source: sourceId,
        paint: {
          "raster-opacity": 0.6,
        },
      });
    });

    return () => {
      resizeObserver.disconnect();
      popup.remove();
      map.remove();
    };
  }, []);

  return (
    <div style={{ position: "relative", minHeight: 0 }}>
      <div style={{ height: "100%" }} id="map-container" ref={containerRef} />

      <div style={{ position: "absolute", top: 16, right: 16, zIndex: 1 }}>
        <RadarSwitch />
      </div>
      {weatherPopup &&
        createPortal(
          <WeatherPopUp coordinates={weatherPopup.coordinates} />,
          weatherPopup.container,
        )}
    </div>
  );
}
