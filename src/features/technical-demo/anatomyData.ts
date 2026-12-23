export type Locale = "fr" | "en" | "de";
export type StructureKey = "body" | "brain" | "heart" | "stomach" | "right-kidney" | "left-kidney" | "bladder";

type Text = Record<Locale, string>;
export type Structure = { key: StructureKey; fma: string; latin: string; system: string; name: Text; summary: Text; color: string };

export const structures: Structure[] = [
  { key: "body", fma: "FMA7163", latin: "Cutis", system: "integumentary", color: "#d9a08e", name: { fr: "Peau et enveloppe", en: "Skin and body envelope", de: "Haut und Körperhülle" }, summary: { fr: "Enveloppe externe du corps utilisée comme contexte spatial.", en: "External body envelope used as spatial context.", de: "Äußere Körperhülle als räumlicher Kontext." } },
  { key: "brain", fma: "FMA50801", latin: "Encephalon", system: "nervous", color: "#a15c78", name: { fr: "Cerveau (encéphale)", en: "Brain", de: "Gehirn" }, summary: { fr: "Partie du système nerveux central située dans la boîte crânienne.", en: "Part of the central nervous system within the cranial cavity.", de: "Teil des zentralen Nervensystems in der Schädelhöhle." } },
  { key: "heart", fma: "FMA7088", latin: "Cor", system: "cardiovascular", color: "#a8384b", name: { fr: "Cœur", en: "Heart", de: "Herz" }, summary: { fr: "Organe musculaire central de la circulation sanguine.", en: "Muscular organ at the center of blood circulation.", de: "Muskuläres Zentralorgan des Blutkreislaufs." } },
  { key: "stomach", fma: "FMA7148", latin: "Gaster", system: "digestive", color: "#c98769", name: { fr: "Estomac", en: "Stomach", de: "Magen" }, summary: { fr: "Organe du tube digestif situé sous le diaphragme.", en: "Digestive tract organ located below the diaphragm.", de: "Verdauungsorgan unterhalb des Zwerchfells." } },
  { key: "right-kidney", fma: "FMA7204", latin: "Ren dexter", system: "urinary", color: "#8e5360", name: { fr: "Rein droit", en: "Right kidney", de: "Rechte Niere" }, summary: { fr: "Organe urinaire pair participant à la filtration du sang.", en: "Paired urinary organ involved in blood filtration.", de: "Paariges Harnorgan zur Filterung des Blutes." } },
  { key: "left-kidney", fma: "FMA7205", latin: "Ren sinister", system: "urinary", color: "#8e5360", name: { fr: "Rein gauche", en: "Left kidney", de: "Linke Niere" }, summary: { fr: "Organe urinaire pair participant à la filtration du sang.", en: "Paired urinary organ involved in blood filtration.", de: "Paariges Harnorgan zur Filterung des Blutes." } },
  { key: "bladder", fma: "FMA15900", latin: "Vesica urinaria", system: "urinary", color: "#d4a663", name: { fr: "Vessie", en: "Urinary bladder", de: "Harnblase" }, summary: { fr: "Réservoir musculaire de l’urine dans le pelvis.", en: "Muscular urine reservoir in the pelvis.", de: "Muskuläres Urinreservoir im Becken." } },
];

export const systems = [
  { key: "all", label: { fr: "Toutes les structures", en: "All structures", de: "Alle Strukturen" } },
  { key: "nervous", label: { fr: "Nerveux", en: "Nervous", de: "Nervensystem" } },
  { key: "cardiovascular", label: { fr: "Cardiovasculaire", en: "Cardiovascular", de: "Herz-Kreislauf" } },
  { key: "digestive", label: { fr: "Digestif", en: "Digestive", de: "Verdauung" } },
  { key: "urinary", label: { fr: "Urinaire", en: "Urinary", de: "Harnsystem" } },
  { key: "integumentary", label: { fr: "Tégumentaire", en: "Integumentary", de: "Hautsystem" } },
] as const;

export const atlasCoverage: Text = {
  fr: "Structures disponibles dans cet atlas · peau, encéphale, cœur, estomac, reins et vessie.",
  en: "Available in this atlas · skin, brain, heart, stomach, kidneys and bladder.",
  de: "In diesem Atlas verfügbar · Haut, Gehirn, Herz, Magen, Nieren und Harnblase.",
};

export const ui = {
  fr: { explore: "Explorer", learn: "Parcours cœur", quiz: "Quiz", search: "Rechercher une structure", select: "Sélectionnez une structure", isolate: "Isoler", detach: "Détacher", restore: "Restaurer", transparent: "Contexte transparent", annotations: "Annotations", inspect: "Explorer le cœur", reset: "Recentrer", front: "Face", back: "Dos", play: "Lecture", pause: "Pause", speed: "Vitesse", backToBody: "Retour au corps", provenance: "Ressource pédagogique non validée médicalement", source: "BodyParts3D 4.0 · CC BY 4.0", score: "Score", restart: "Recommencer", badge: "MVP pédagogique", library: "Bibliothèque", fullscreen: "Plein écran", closeDetails: "Fermer la fiche", closeDialog: "Fermer", language: "Langue", rotate: "Rotation", rotateHint: "glisser", zoom: "Zoom", zoomHint: "molette / pincer", anatomy: "Anatomie humaine", selected: "Structure sélectionnée", identifier: "Identifiant", sourceLabel: "Source", officialSource: "Source officielle", step: "Étape", question: "Question", previous: "Précédent", next: "Suivant", finish: "Terminer", libraryKicker: "Atlas BodyParts3D", libraryTitle: "Structures disponibles", correct: "Bonne réponse.", incorrect: "Pas tout à fait · réponse :" },
  en: { explore: "Explore", learn: "Heart tour", quiz: "Quiz", search: "Search a structure", select: "Select a structure", isolate: "Isolate", detach: "Detach", restore: "Restore", transparent: "Transparent context", annotations: "Labels", inspect: "Explore the heart", reset: "Recenter", front: "Front", back: "Back", play: "Play", pause: "Pause", speed: "Speed", backToBody: "Back to body", provenance: "Educational resource, not medically validated", source: "BodyParts3D 4.0 · CC BY 4.0", score: "Score", restart: "Restart", badge: "Educational MVP", library: "Library", fullscreen: "Full screen", closeDetails: "Close details", closeDialog: "Close", language: "Language", rotate: "Rotate", rotateHint: "drag", zoom: "Zoom", zoomHint: "scroll / pinch", anatomy: "Human anatomy", selected: "Selected structure", identifier: "Identifier", sourceLabel: "Source", officialSource: "Official source", step: "Step", question: "Question", previous: "Previous", next: "Next", finish: "Finish", libraryKicker: "BodyParts3D atlas", libraryTitle: "Available structures", correct: "Correct.", incorrect: "Not quite · answer:" },
  de: { explore: "Entdecken", learn: "Herzführung", quiz: "Quiz", search: "Struktur suchen", select: "Struktur auswählen", isolate: "Isolieren", detach: "Ablösen", restore: "Zurücksetzen", transparent: "Transparenter Kontext", annotations: "Beschriftungen", inspect: "Herz erkunden", reset: "Zentrieren", front: "Vorne", back: "Hinten", play: "Abspielen", pause: "Pause", speed: "Tempo", backToBody: "Zurück zum Körper", provenance: "Pädagogische Ressource, nicht medizinisch validiert", source: "BodyParts3D 4.0 · CC BY 4.0", score: "Punktzahl", restart: "Neu starten", badge: "Lern-MVP", library: "Bibliothek", fullscreen: "Vollbild", closeDetails: "Details schließen", closeDialog: "Schließen", language: "Sprache", rotate: "Drehen", rotateHint: "ziehen", zoom: "Zoom", zoomHint: "Mausrad / Pinch", anatomy: "Menschliche Anatomie", selected: "Ausgewählte Struktur", identifier: "Kennung", sourceLabel: "Quelle", officialSource: "Offizielle Quelle", step: "Schritt", question: "Frage", previous: "Zurück", next: "Weiter", finish: "Fertig", libraryKicker: "BodyParts3D-Atlas", libraryTitle: "Verfügbare Strukturen", correct: "Richtig.", incorrect: "Nicht ganz · Antwort:" },
} satisfies Record<Locale, Record<string, string>>;

export const quiz = [
  ["Quel organe est au centre de la circulation ?", "Le cœur", "L’estomac", "Le rein", 0],
  ["Combien de reins sont représentés ?", "Un", "Deux", "Quatre", 1],
  ["Quel organe appartient au système digestif ?", "La vessie", "Le cœur", "L’estomac", 2],
  ["Quel terme latin désigne le cœur ?", "Cor", "Gaster", "Cutis", 0],
  ["La vessie se situe principalement dans…", "Le crâne", "Le pelvis", "Le thorax", 1],
  ["Les reins participent principalement à…", "La filtration du sang", "La vision", "La ventilation", 0],
  ["La peau sert ici surtout de…", "Contexte corporel", "Simulation", "Valve", 0],
  ["L’animation du cœur de ce MVP est…", "Une validation clinique", "Illustrative", "Une IRM", 1],
  ["Quel contrôle ramène la scène initiale ?", "Isoler", "Réinitialiser", "Quiz", 1],
  ["Quelle source géométrique est utilisée ?", "BodyParts3D 4.0", "NIH non licencié", "Modèle artificiel", 0],
] as const;
