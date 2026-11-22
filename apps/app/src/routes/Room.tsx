import { useParams } from "react-router-dom";
import { TEMPLATES } from "../data/templates";
import { Spike } from "../spike/Spike";

/**
 * The room route. Until sync lands it runs the canvas spike's chrome on a
 * template scene; the spike's diagnostic rows are hidden here.
 */
export function Room() {
  const { roomId } = useParams();
  const template = TEMPLATES.find((item) => item.id === roomId);
  return <Spike title={template?.name ?? "Room"} showChecks={false} />;
}
