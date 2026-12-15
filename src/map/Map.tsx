import { useEffect, useRef, useState } from "react";
import * as mapboxgl from "mapbox-gl/esm";
import "mapbox-gl/dist/mapbox-gl.css";
import { addMapboxProtocolSupport } from "@openmeteo/weather-map-layer";
import { createPortal } from "react-dom";
import { getWeatherLayer } from "../api/client";

import WeatherPopUp from "../components/WeatherPopUp";
import RadarSwitch from "../components/RadarSwitch";
import { useLocation } from "../providers/LocationContext";
import Box from "@mui/material/Box";

export default function Map() {
  const { location, setLocation } = useLocation();

  const initialLocation = useRef(location);
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const toggleWindRef = useRef<((enabled: boolean) => void) | null>(null);
  const [weatherPopup, setWeatherPopup] = useState<{
    coordinates: [number, number];
    container: HTMLDivElement;
  } | null>(null);

  const [tempRadarOn, setTempRadarOn] = useState(false);
  const [cloudRadarOn, setCloudRadarOn] = useState(false);
  const [precipitationRadarOn, setPrecipitationRadarOn] = useState(false);
  const [windRadarOn, setWindRadarOn] = useState(false);

  const [tempOpacity, setTempOpacity] = useState(60);
  const [cloudOpacity, setCloudOpacity] = useState(60);
  const [precipitationOpacity, setPrecipitationOpacity] = useState(60);
  const [windOpacity, setWindOpacity] = useState(60);

  const [layerReady, setLayerReady] = useState(false);

  const [pending, setPending] = useState<Record<string, number>>({});

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const map = new mapboxgl.Map({
      accessToken: import.meta.env.VITE_MAPBOX_ACCESS_TOKEN,
      container,
      center: [initialLocation.current.lon, initialLocation.current.lat],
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

      setLocation({ lat: lngLat.lat, lon: lngLat.lng });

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
      const { url: precipitationUrl } = getWeatherLayer("precipitation");
      const { url: windUrl } = getWeatherLayer("wind_u_component_10m");

      adapter.addProtocol("om", async (request, controller, settings) => {
        const { type } = request;

        if (type !== "json" && type !== "image" && type !== "arrayBuffer") {
          throw new Error("Unexpected weather request: " + type);
        }

        const variable = new URL(request.url).searchParams.get("variable");

        if (!variable) {
          return protocol({ ...request, type }, controller, settings);
        }

        const updateCount = (delta: number) => {
          setPending((prev) => ({
            ...prev,
            [variable]: (prev[variable] ?? 0) + delta,
          }));
        };

        updateCount(1);

        try {
          return await protocol({ ...request, type }, controller, settings);
        } finally {
          updateCount(-1);
        }
      });

      function addRadarLayer(name: string, url: string) {
        const sourceId = `${name}-source`;
        const source = adapter.createRasterSource(
          "om://" + url + "&time_step=current_time_1H",
        );
        map.addSource(sourceId, { ...source, id: sourceId });
        map.addLayer({
          id: `${name}-layer`,
          type: "raster",
          source: sourceId,
          layout: { visibility: "none" },
          paint: { "raster-opacity": 0.6 },
        });
      }

      addRadarLayer("temperature", tempUrl);
      addRadarLayer("cloud", cloudUrl);
      addRadarLayer("precipitation", precipitationUrl);

      // The vector adapter follows map movement, so only subscribe while wind is on.
      let windSource: ReturnType<typeof adapter.addVectorSource> | undefined;
      toggleWindRef.current = (enabled) => {
        if (!enabled) {
          if (windSource) {
            map.removeLayer("wind-layer");
            windSource.remove();
            windSource = undefined;
          }
          return;
        }
        if (windSource) return;

        // Open-Meteo types addSource more broadly than Mapbox's GeoJSON overload.
        type AdapterMap = Parameters<typeof adapter.addVectorSource>[0];
        windSource = adapter.addVectorSource(
          map as AdapterMap,
          "wind-source",
          "om://" + windUrl + "&time_step=current_time_1H&arrows=true",
        );
        map.addLayer({
          id: "wind-layer",
          type: "line",
          source: "wind-source",
          filter: ["==", ["get", "layer"], "wind-arrows"],
          layout: { "line-cap": "round", "line-join": "round" },
          paint: {
            "line-color": "#093556",
            "line-width": 1.8,
          },
        });
      };
      setLayerReady(true);
    });

    return () => {
      resizeObserver.disconnect();
      popup.remove();
      toggleWindRef.current?.(false);
      toggleWindRef.current = null;
      map.remove();
      mapRef.current = null;
      setLayerReady(false);
    };
  }, [setLocation]);

  useEffect(() => {
    mapRef.current?.easeTo({
      center: [location.lon, location.lat],
      duration: 600,
    });
  }, [location.lat, location.lon]);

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

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !layerReady) return;
    map.setLayoutProperty(
      "precipitation-layer",
      "visibility",
      precipitationRadarOn ? "visible" : "none",
    );
  }, [precipitationRadarOn, layerReady]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !layerReady) return;
    map.setPaintProperty(
      "precipitation-layer",
      "raster-opacity",
      precipitationOpacity / 100,
    );
  }, [precipitationOpacity, layerReady]);

  useEffect(() => {
    if (layerReady) toggleWindRef.current?.(windRadarOn);
  }, [windRadarOn, layerReady]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !layerReady || !windRadarOn) return;
    map.setPaintProperty("wind-layer", "line-opacity", windOpacity / 100);
  }, [windOpacity, windRadarOn, layerReady]);

  return (
    <Box
      sx={{
        position: "relative",
        width: "100%",
        height: "100%",
        minHeight: 0,
        "& .mapboxgl-popup-content": {
          p: 0,
          bgcolor: "transparent",
          boxShadow: "none",
          borderRadius: 0,
        },
        "& .mapboxgl-popup-anchor-bottom .mapboxgl-popup-tip, & .mapboxgl-popup-anchor-bottom-left .mapboxgl-popup-tip, & .mapboxgl-popup-anchor-bottom-right .mapboxgl-popup-tip": {
          borderTopColor: "background.paper",
        },
        "& .mapboxgl-popup-anchor-top .mapboxgl-popup-tip, & .mapboxgl-popup-anchor-top-left .mapboxgl-popup-tip, & .mapboxgl-popup-anchor-top-right .mapboxgl-popup-tip": {
          borderBottomColor: "background.paper",
        },
        "& .mapboxgl-popup-anchor-left .mapboxgl-popup-tip": {
          borderRightColor: "background.paper",
        },
        "& .mapboxgl-popup-anchor-right .mapboxgl-popup-tip": {
          borderLeftColor: "background.paper",
        },
      }}
    >
      <Box id="map-container" ref={containerRef} sx={{ width: "100%", height: "100%" }} />

      <Box
        sx={{
          position: "absolute",
          inset: "clamp(8px, 1.6vmin, 16px)",
          bottom: 34, // Keep Mapbox attribution visible and clickable
          zIndex: 1,
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-end",
          gap: 1,
          pointerEvents: "none",
        }}
      >
        <RadarSwitch
          pending={pending}
          temperatureRadarOn={tempRadarOn}
          cloudRadarOn={cloudRadarOn}
          precipitationRadarOn={precipitationRadarOn}
          windRadarOn={windRadarOn}
          tempOpacity={tempOpacity}
          cloudOpacity={cloudOpacity}
          precipitationOpacity={precipitationOpacity}
          windOpacity={windOpacity}
          setTempRadarOn={setTempRadarOn}
          setCloudRadarOn={setCloudRadarOn}
          setPrecipitationRadarOn={setPrecipitationRadarOn}
          setWindRadarOn={setWindRadarOn}
          setTempOpacity={setTempOpacity}
          setCloudOpacity={setCloudOpacity}
          setPrecipitationOpacity={setPrecipitationOpacity}
          setWindOpacity={setWindOpacity}
        />
      </Box>

      {weatherPopup &&
        createPortal(
          <WeatherPopUp coordinates={weatherPopup.coordinates} />,
          weatherPopup.container,
        )}
    </Box>
  );
}
