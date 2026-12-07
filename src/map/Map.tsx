import { useEffect, useRef } from 'react'
import * as mapboxgl from 'mapbox-gl/esm'
import 'mapbox-gl/dist/mapbox-gl.css'

export default function Map() {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const map = new mapboxgl.Map({
      accessToken: import.meta.env.VITE_MAPBOX_ACCESS_TOKEN,
      container,
      center: [-71.06776, 42.35816],
      zoom: 9,
    })

    return () => {
      map.remove()
    }
  }, [])

  return <div id="map-container" ref={containerRef} style={{ height: 400 }} />
}
