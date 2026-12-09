export default function WeatherPopUp({
  coordinates,
}: {
  coordinates: [number, number];
}) {
  return (
    <div
      style={{
        backgroundColor: "white",
        padding: "8px",
        borderRadius: "4px",
        boxShadow: "0 2px 8px rgba(0, 0, 0, 0.15)",
      }}
    >
      Weather Pop Up at {coordinates[0]}, {coordinates[1]}
    </div>
  );
}
