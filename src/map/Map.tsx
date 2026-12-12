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
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const [weatherPopup, setWeatherPopup] = useState<{
    coordinates: [number, number];
    container: HTMLDivElement;
  } | null>(null);

  const [tempRadarOn, setTempRadarOn] = useState(false);
  const [cloudRadarOn, setCloudRadarOn] = useState(false);

  const [tempOpacity, setTempOpacity] = useState(60);
  const [cloudOpacity, setCloudOpacity] = useState(60);

  const [layerReady, setLayerReady] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const map = new mapboxgl.Map({
      accessToken: import.meta.env.VITE_MAPBOX_ACCESS_TOKEN,
      container,
      center: [-71.06776, 42.35816],
      zoom: 9,
    });

    mapRef.current = map;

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
      const { protocol, url: tempUrl } = getWeatherLayer("temperature_2m");
      const { url: cloudUrl } = getWeatherLayer("cloud_cover");

      adapter.addProtocol("om", (request, controller, settings) => {
        const { type } = request;
        if (type !== "json" && type !== "image") {
          throw new Error("Unexpected raster request: " + type);
        }
        return protocol({ ...request, type }, controller, settings);
      });

      const sourceId = "temperature-source";
      const cloudSourceId = "cloud-source";

      const tempSource = adapter.createRasterSource(
        "om://" + tempUrl + "&time_step=current_time_1H",
      );
      const cloudSource = adapter.createRasterSource(
        "om://" + cloudUrl + "&time_step=current_time_1H",
      );

      map.addSource(sourceId, { ...tempSource, id: sourceId });
      map.addSource(cloudSourceId, { ...cloudSource, id: cloudSourceId });

      map.addLayer({
        id: "temperature-layer",
        type: "raster",
        source: sourceId,
        paint: {
          "raster-opacity": 0.6,
        },
      });
      map.addLayer({
        id: "cloud-layer",
        type: "raster",
        source: cloudSourceId,
        paint: {
          "raster-opacity": 0.6,
        },
      });
      setLayerReady(true);
    });

    return () => {
      resizeObserver.disconnect();
      popup.remove();
      map.remove();
      mapRef.current = null;
      setLayerReady(false);
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !layerReady) return;
    map.setLayoutProperty(
      "temperature-layer",
      "visibility",
      tempRadarOn ? "visible" : "none",
    );
  }, [tempRadarOn, layerReady]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !layerReady) return;
    map.setPaintProperty(
      "temperature-layer",
      "raster-opacity",
      tempOpacity / 100,
    );
  }, [tempOpacity, layerReady]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !layerReady) return;
    map.setLayoutProperty(
      "cloud-layer",
      "visibility",
      cloudRadarOn ? "visible" : "none",
    );
  }, [cloudRadarOn, layerReady]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !layerReady) return;
    map.setPaintProperty("cloud-layer", "raster-opacity", cloudOpacity / 100);
  }, [cloudOpacity, layerReady]);

  return (
    <div style={{ position: "relative", minHeight: 0 }}>
      <div style={{ height: "100%" }} id="map-container" ref={containerRef} />

      <div style={{ position: "absolute", top: 16, right: 16, zIndex: 1 }}>
        <RadarSwitch
          temperatureRadarOn={tempRadarOn}
          cloudRadarOn={cloudRadarOn}
          tempOpacity={tempOpacity}
          cloudOpacity={cloudOpacity}
          setTempRadarOn={setTempRadarOn}
          setCloudRadarOn={setCloudRadarOn}
          setTempOpacity={setTempOpacity}
          setCloudOpacity={setCloudOpacity}
        />
      </div>
      {weatherPopup &&
        createPortal(
          <WeatherPopUp coordinates={weatherPopup.coordinates} />,
          weatherPopup.container,
        )}
    </div>
  );
}
