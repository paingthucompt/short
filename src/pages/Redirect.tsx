import { useEffect } from "react";
import { useParams } from "react-router-dom";

const API_URL = import.meta.env.VITE_API_URL || '/api';

const Redirect = () => {
  const { code } = useParams<{ code: string }>();

  useEffect(() => {
    // Immediately redirect to backend redirect handler for true HTTP 302
    // The backend handles analytics logging with fail-open
    window.location.replace(`${API_URL}/r/${code || ""}`);
  }, [code]);

  // Render nothing - redirect happens instantly
  return null;
};

export default Redirect;
