import { createRoot } from "react-dom/client";
import { EssayPage } from "../app/EssayPage";
import "../styles/index.css";
import "../styles/essay-page.css";

createRoot(document.getElementById("root")!).render(<EssayPage slug="splitting-the-job-between-two-ai-models" />);
