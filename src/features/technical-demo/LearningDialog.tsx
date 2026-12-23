import { useEffect, useRef, useState } from "react";
import { Icon } from "../../components/Icon";
import { quiz, ui, type Locale } from "./anatomyData";

export type LearningMode = "tour" | "quiz";

const tour = [
  { title: "Le cœur en contexte", body: "Observez sa position dans le thorax." },
  { title: "Quatre cavités", body: "Le modèle détaillé contient les atriums et ventricules identifiables dans BodyParts3D." },
  { title: "Valves", body: "Les valves orientent le flux. Leur géométrie est statique, sans simulation biomécanique." },
  { title: "Circulation", body: "L’animation proposée est une illustration pédagogique du rythme." },
];
const focusable = 'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), [tabindex]:not([tabindex="-1"])';

export function LearningDialog({ mode, locale, onClose }: { mode: LearningMode; locale: Locale; onClose(): void }) {
  const t = ui[locale];
  const card = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  const [tourStep, setTourStep] = useState(0);
  const [quizStep, setQuizStep] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [picked, setPicked] = useState<number | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const proceed = useRef<HTMLButtonElement>(null);
  /**
   * Where focus goes after the next render. Steps are keyed so they re-enter with a transition, which unmounts the
   * focused control: without this, focus would fall back to <body> and the keyboard user would leave the dialog.
   */
  const [focusTo, setFocusTo] = useState<{ target: "heading" | "proceed" } | null>(null);

  useEffect(() => { closeRef.current = onClose; }, [onClose]);

  useEffect(() => {
    const returnTo = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    card.current?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeRef.current();
        return;
      }
      if (event.key !== "Tab" || !card.current) return;
      const items = [...card.current.querySelectorAll<HTMLElement>(focusable)];
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || active === card.current)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      returnTo?.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    if (!focusTo) return;
    (focusTo.target === "proceed" ? proceed.current : heading.current)?.focus({ preventScroll: true });
  }, [focusTo]);

  // The verdict stays on screen until the learner moves on: no timer decides how long they get to read it.
  const choose = (index: number) => {
    if (picked !== null) return;
    setPicked(index);
    setFocusTo({ target: "proceed" });
  };
  const nextQuestion = () => {
    if (picked === null) return;
    setAnswers((value) => [...value, picked]);
    setQuizStep((value) => value + 1);
    setPicked(null);
    setFocusTo({ target: "heading" });
  };
  const restart = () => {
    setQuizStep(0);
    setAnswers([]);
    setFocusTo({ target: "heading" });
  };
  const lastTourStep = tourStep === tour.length - 1;

  const score = answers.reduce((total, answer, index) => total + (answer === quiz[index][4] ? 1 : 0), 0);
  const question = quiz[quizStep];
  const correct = question?.[4];
  const headingId = "learning-heading";

  return <div className="learning-modal" onPointerDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="learning-card" ref={card} role="dialog" aria-modal="true" aria-labelledby={headingId} tabIndex={-1}>
      <button className="modal-close" aria-label={t.closeDialog} onClick={onClose}><Icon name="close" /></button>
      {locale !== "fr" && <p className="translation-pending">Contenu guidé disponible en français · traduction {locale.toUpperCase()} en attente.</p>}
      {mode === "quiz" && <div className="quiz-progress" aria-hidden="true"><span style={{ scale: `${Math.min(answers.length, quiz.length) / quiz.length} 1` }} /></div>}
      {mode === "tour" ? <>
        {/* Only the step content is keyed: the buttons stay mounted, so focus stays on "Next" from step to step. */}
        <div aria-live="polite">
          <div className="learning-step" key={`tour-${tourStep}`}>
            <span className="section-kicker">{t.step} {tourStep + 1} / {tour.length}</span>
            <h2 id={headingId} ref={heading} tabIndex={-1}>{tour[tourStep].title}</h2>
            <p>{tour[tourStep].body}</p>
          </div>
        </div>
        <div className="modal-actions">
          {/* aria-disabled rather than disabled: a disabled button drops the focus it holds. */}
          <button type="button" aria-disabled={tourStep === 0 || undefined}
            onClick={() => { if (tourStep > 0) setTourStep((v) => v - 1); }}>{t.previous}</button>
          <button type="button" onClick={() => lastTourStep ? onClose() : setTourStep((v) => v + 1)}>{lastTourStep ? t.finish : t.next}</button>
        </div>
      </> : question ? <div className="learning-step" key={`quiz-${quizStep}`}>
        <span className="section-kicker">{t.question} {quizStep + 1} / {quiz.length}</span>
        <h2 id={headingId} ref={heading} tabIndex={-1}>{question[0]}</h2>
        <div className="quiz-options" data-answered={picked !== null || undefined}>
          {question.slice(1, 4).map((option, index) => {
            const verdict = picked === null ? undefined : index === correct ? "correct" : index === picked ? "wrong" : "idle";
            return <button type="button" key={String(option)} data-verdict={verdict} aria-disabled={picked !== null || undefined}
              onClick={() => choose(index)}>{option}</button>;
          })}
        </div>
        <p className="quiz-verdict" role="status">{picked === null ? "" : picked === correct ? t.correct : `${t.incorrect} ${question[(correct as number) + 1]}`}</p>
        <div className="modal-actions">
          <button type="button" ref={proceed} disabled={picked === null} onClick={nextQuestion}>
            {quizStep === quiz.length - 1 ? t.finish : t.next}
          </button>
        </div>
      </div> : <div className="learning-step" key="score">
        <span className="section-kicker">{t.score}</span>
        <h2 id={headingId} ref={heading} tabIndex={-1}>{score} / {quiz.length}</h2>
        <p>{score >= 8 ? "Très bon résultat." : "Explorez à nouveau les structures puis réessayez."}</p>
        <button type="button" className="primary-action" onClick={restart}>{t.restart}</button>
      </div>}
    </div>
  </div>;
}
