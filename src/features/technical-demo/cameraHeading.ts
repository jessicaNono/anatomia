/**
 * The camera's heading around the specimen, in degrees, where 0 is the scene's front view.
 * Scenes publish it from the render loop; the viewer dial subscribes and writes straight to the DOM,
 * so orbiting never re-renders React.
 */
type Listener = (degrees: number) => void;

const listeners = new Set<Listener>();
let heading = 0;

export function publishHeading(degrees: number) {
  const next = ((degrees % 360) + 360) % 360;
  if (Math.abs(next - heading) < 0.05) return;
  heading = next;
  listeners.forEach((listener) => listener(heading));
}

export function subscribeHeading(listener: Listener) {
  listeners.add(listener);
  listener(heading);
  return () => { listeners.delete(listener); };
}
