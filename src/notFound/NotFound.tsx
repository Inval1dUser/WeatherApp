import Navbar from "../components/Navbar";
import { Link } from "react-router";

export default function NotFound() {
  return (
    <div>
      <Navbar />
      <h1 style={{ color: "green", textAlign: "center" }}>404 - Not Found</h1>
      <p>The page you are looking for does not exist.</p>
      <Link to="/aboutUs">Go to About Us</Link>
    </div>
  );
}
