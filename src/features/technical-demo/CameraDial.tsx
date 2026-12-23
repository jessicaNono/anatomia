import { useEffect, useRef } from "react";
import { subscribeHeading } from "./cameraHeading";

const ticks = Array.from({ length: 72 }, (_, index) => index * 5);
const radius = 92;

function polar(degrees: number, distance: number) {
  const angle = (degrees - 90) * Math.PI / 180;
  // Rounded so server and browser render identical markup (raw trig differs in the last digits).
  return [Math.round(Math.cos(angle) * distance * 100) / 100, Math.round(Math.sin(angle) * distance * 100) / 100] as const;
}

/**
 * An engraved instrument ring behind the specimen. It turns as the visitor orbits the camera,
 * the fixed index at the top reads out the heading, and the front/back marks travel with the ring.
 */
export function CameraDial({ front, back, markers }: { front: string; back: string; markers: boolean }) {
  const ring = useRef<SVGGElement>(null);
  const readout = useRef<SVGTextElement>(null);
  const frontMark = useRef<SVGTextElement>(null);
  const backMark = useRef<SVGTextElement>(null);

  useEffect(() => subscribeHeading((heading) => {
    ring.current?.setAttribute("transform", `rotate(${-heading})`);
    if (readout.current) readout.current.textContent = `${String(Math.round(heading) % 360).padStart(3, "0")}°`;
    const place = (mark: SVGTextElement | null, at: number) => {
      if (!mark) return;
      const [x, y] = polar(at - heading, radius - 14);
      mark.setAttribute("x", x.toFixed(2));
      mark.setAttribute("y", y.toFixed(2));
    };
    place(frontMark.current, 0);
    place(backMark.current, 180);
  }), [markers]);

  return <svg className="camera-dial" viewBox="-100 -100 200 200" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <circle className="dial-ring" r={radius} />
    <circle className="dial-ring dial-ring-inner" r={radius - 9} />
    <g ref={ring}>
      {ticks.map((degrees) => {
        const major = degrees % 30 === 0;
        const [x1, y1] = polar(degrees, radius);
        const [x2, y2] = polar(degrees, radius - (major ? 7 : 3.5));
        return <line key={degrees} className={major ? "dial-tick major" : "dial-tick"} x1={x1} y1={y1} x2={x2} y2={y2} />;
      })}
    </g>
    <path className="dial-index" d={`M 0 ${-radius - 1.5} l -2.6 -4.6 h 5.2 z`} />
    <text className="dial-readout" ref={readout} x="5" y={-radius - 3.2} textAnchor="start">000°</text>
    {markers && <>
      <text className="dial-mark" ref={frontMark} textAnchor="middle" dominantBaseline="middle">{front}</text>
      <text className="dial-mark" ref={backMark} textAnchor="middle" dominantBaseline="middle">{back}</text>
    </>}
  </svg>;
}
