import { Suspense } from "react";
import Experiment from "@/features/experiment/Experiment";

export const metadata = {
  title: "Expérience 01 · Anatomia",
  description: "Explorer et reconnaître les structures du rein en 3D.",
};

export default function ExperiencePage() {
  return (
    <Suspense fallback={<main role="status">Anatomia…</main>}>
      <Experiment />
    </Suspense>
  );
}
