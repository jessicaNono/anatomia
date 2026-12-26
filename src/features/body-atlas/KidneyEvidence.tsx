import type { Locale } from "../technical-demo/anatomyData";

export const kidneyRow = {
  source: "https://doi.org/10.48539/HBM944.SVLH.825",
  version: "v1.3",
  row: 13,
  path: ["UBERON:0002113", "UBERON:0001225", "UBERON:0002189", "UBERON:0004188", "UBERON:0005751"],
  cell: "CL:0000653",
};
type Row = typeof kidneyRow;
export function association(id: string, rows: Row[]) {
  // The pilot admits only the pinned, cited row. No coordinates or donor records.
  const relevant = rows.filter((r) => r.path.includes(id));
  if (relevant.length !== 1) return null;
  const r = relevant[0];
  return r.source === kidneyRow.source &&
    r.row === 13 &&
    r.version === "v1.3" &&
    r.cell === kidneyRow.cell &&
    r.path.join("/") === kidneyRow.path.join("/")
    ? r.cell
    : null;
}

const messages = {
  en: [
    "Cell-type evidence",
    "Context only. No observation in this specimen. Histology review pending.",
    "No cited association for this selection.",
    "Row",
  ],
  fr: [
    "Source du type cellulaire",
    "Lien documentaire. Aucune observation sur ce spécimen. Revue histologique en attente.",
    "Aucune association citée pour cette sélection.",
    "Ligne",
  ],
  de: [
    "Quelle zum Zelltyp",
    "Kontextangabe. Keine Beobachtung an diesem Präparat. Histologische Prüfung ausstehend.",
    "Keine belegte Zuordnung für diese Auswahl.",
    "Zeile",
  ],
};
export function KidneyEvidence({ id, locale }: { id: string | null; locale: Locale }) {
  const [heading, note, missing, line] = messages[locale];
  const cell = id && association(id, [kidneyRow]);
  return (
    <details className="exploration-parts">
      <summary>{heading}</summary>
      {cell ? (
        <>
          <p>
            Outer cortex of kidney · UBERON:0002189 → Glomerular visceral epithelium · UBERON:0005751 → Podocyte ·{" "}
            {cell}
          </p>
          <p>{note}</p>
          <a href={kidneyRow.source} target="_blank" rel="noreferrer">
            Jain et al. · HRA ASCT+B Kidney {kidneyRow.version} · {line} 13 ↗
          </a>
          <p>
            <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> ·{" "}
            <a href="https://cdn.humanatlas.io/digital-objects/asct-b/kidney/v1.3/assets/asct-b-vh-kidney.csv">
              CSV
            </a>
          </p>
        </>
      ) : (
        <p>{missing}</p>
      )}
    </details>
  );
}
