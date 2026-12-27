"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import styles from "./landing.module.css";

const HEADER = 65; // height of SiteHeader in pixels
const NAMES = ["Start", "Scattered", "Workspace", "Ask", "Return"];

// [x, y, rotate, scale, opacity] for each of the 5 files, at each of the 5 steps
const POSITIONS = [
  [[30, 60, -9, 1, 1], [340, 30, 8, 1, 1], [200, 200, 4, 1, 1], [40, 340, 6, 1, 1], [290, 390, -7, 1, 1]],
  [[0, 20, -18, 1, 1], [380, 60, 15, 1, 1], [190, 170, -10, 1, 1], [10, 390, 13, 1, 1], [310, 420, 9, 1, 1]],
  [[55, 140, 0, 1, 1], [205, 140, 0, 1, 1], [350, 150, 0, 1, 1], [70, 335, 0, 1, 1], [280, 365, 0, 1, 1]],
  [[14, 10, -3, 0.85, 1], [139, 10, 2, 0.85, 1], [262, 20, -2, 0.85, 1], [388, 16, 3, 0.68, 0.35], [370, 110, 0, 0.7, 1]],
  [[148, 80, 0, 1.7, 1], [20, 70, -10, 0.7, 0.25], [400, 90, 9, 0.7, 0.25], [10, 290, -6, 0.7, 0.25], [380, 300, 5, 0.7, 0.25]],
];

// Made-up sample data. No AI is called on this page.
const QUESTIONS = [
  {
    ask: "What is a LEFT JOIN?",
    answer: "A LEFT JOIN keeps every row from the left table and adds matching rows from the right. Rows with no match show NULL.",
    sources: ["SQL Joins (PDF)", "My notes"],
  },
  {
    ask: "When does useEffect run?",
    answer: "useEffect runs after React has updated the screen. Its dependency list decides when it runs again.",
    sources: ["React hooks (DOCX)", "Effects guide"],
  },
];

const FILES = [
  <div key="pdf" className={styles.page}>
    <span className={styles.tag}>PDF</span>
    <br />
    SQL Joins
    <i className={styles.line} />
    <i className={`${styles.line} ${styles.hit1}`} />
    <i className={`${styles.line} ${styles.hit1}`} />
    <i className={styles.line} />
    <i className={styles.line} />
  </div>,
  <div key="docx" className={styles.page}>
    <span className={`${styles.tag} ${styles.word}`}>DOCX</span>
    <br />
    React hooks
    <i className={styles.line} />
    <i className={styles.line} />
    <i className={`${styles.line} ${styles.hit2}`} />
    <i className={`${styles.line} ${styles.hit2}`} />
    <i className={styles.line} />
  </div>,
  <div key="note" className={styles.note}>
    My notes
    <i className={styles.line} />
    <i className={`${styles.line} ${styles.hit1}`} />
    <i className={styles.line} />
    <i className={styles.line} />
  </div>,
  <div key="video" className={styles.video}>
    JS tutorial
    <span>Video link</span>
  </div>,
  <div key="link" className={styles.link}>
    Effects guide
    <small>Article link</small>
  </div>,
];

export default function StoryStage() {
  const [step, setStep] = useState(0);
  const [question, setQuestion] = useState(0);
  const [answered, setAnswered] = useState(-1);
  const [scale, setScale] = useState(1);
  const trackRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  // Turn the scroll position into a step number from 0 to 4
  useEffect(() => {
    function onScroll() {
      const box = trackRef.current!.getBoundingClientRect();
      const distance = box.height - (window.innerHeight - HEADER);
      const next = Math.round(((HEADER - box.top) / distance) * 4);
      setStep(Math.max(0, Math.min(4, next)));
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  // Shrink or grow the 520px drawing to fit the space it has
  useEffect(() => {
    const stage = stageRef.current!;
    const observer = new ResizeObserver(() => {
      setScale(Math.min(stage.clientWidth / 520, stage.clientHeight / 520, 1.1));
    });
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  // On the Ask step, show "Searching..." first and then the answer
  useEffect(() => {
    if (step !== 3 || answered === question) return;
    const timer = setTimeout(() => setAnswered(question), 800);
    return () => clearTimeout(timer);
  }, [step, question, answered]);

  function goTo(index: number) {
    const box = trackRef.current!.getBoundingClientRect();
    const distance = box.height - (window.innerHeight - HEADER);
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({
      top: window.scrollY + box.top - HEADER + (distance * index) / 4,
      behavior: calm ? "auto" : "smooth",
    });
  }

  const stepClass = (index: number) => `${styles.step} ${step === index ? styles.on : ""}`;
  const current = QUESTIONS[question];

  return (
    <section ref={trackRef} className={styles.track}>
      <div className={styles.pin} data-s={step} data-q={question + 1}>
        <div className={styles.glow} />

        <nav className={styles.path} aria-label="Story steps" style={{ "--progress": step / 4 } as CSSProperties}>
          {NAMES.map((name, i) => (
            <button
              key={name}
              type="button"
              className={styles.dot}
              aria-label={name}
              aria-current={step === i ? "step" : undefined}
              onClick={() => goTo(i)}
            >
              <span className={styles.label}>{name}</span>
            </button>
          ))}
        </nav>

        <div className={styles.inner}>
          <div className={styles.copy}>
            <div className={stepClass(0)}>
              <h1 className={styles.h1}>
                <span className={styles.l}>Stop losing track of</span>
                <span className={styles.l}>what you&apos;re learning.</span>
              </h1>
              <p className={styles.text}>
                <span className={styles.l}>Save your resources.</span>
                <span className={styles.l}>Ask questions about your own material.</span>
                <span className={styles.l}>Continue where you left off.</span>
              </p>
              <div className={styles.row}>
                <Link href="/signup" className={styles.btn}>Get started</Link>
                <button type="button" className={`${styles.btn} ${styles.ghost}`} onClick={() => goTo(1)}>
                  See how it works
                </button>
              </div>
            </div>

            <div className={stepClass(1)}>
              <h2 className={`${styles.h2} ${styles.alt}`}>
                <span className={styles.l}>A PDF here.</span>
                <span className={styles.l}>A video there.</span>
                <span className={styles.l}>Notes somewhere else.</span>
              </h2>
              <p className={styles.text}>
                <span className={styles.l}>Learning happens in many places.</span>
                <span className={styles.l}>A week later, you forget what you saved</span>
                <span className={styles.l}>and where you stopped.</span>
              </p>
            </div>

            <div className={stepClass(2)}>
              <h2 className={styles.h2}>
                <span className={styles.l}>Bring it all into</span>
                <span className={styles.l}>one workspace.</span>
              </h2>
              <p className={styles.text}>
                <span className={styles.l}>Add PDF, Word and text files.</span>
                <span className={styles.l}>Save article and video links.</span>
                <span className={styles.l}>Write your own notes.</span>
                <span className={styles.l}>One workspace for each topic.</span>
              </p>
              <p className={styles.small}>Videos are saved, but not searchable yet.</p>
            </div>

            <div className={stepClass(3)}>
              <h2 className={`${styles.h2} ${styles.alt}`}>
                <span className={styles.l}>Ask what</span>
                <span className={styles.l}>you&apos;ve saved.</span>
              </h2>
              <p className={styles.text}>
                <span className={styles.l}>Tap a question.</span>
                <span className={styles.l}>Watch which files the answer comes from.</span>
              </p>
              <div className={styles.row}>
                {QUESTIONS.map((item, i) => (
                  <button
                    key={item.ask}
                    type="button"
                    className={`${styles.btn} ${styles.ghost}`}
                    aria-pressed={question === i}
                    onClick={() => setQuestion(i)}
                  >
                    {item.ask}
                  </button>
                ))}
              </div>
              <p className={styles.small}>Sample files and answers.</p>
            </div>

            <div className={stepClass(4)}>
              <h2 className={styles.h2}>
                <span className={styles.l}>Come back without</span>
                <span className={styles.l}>starting over.</span>
              </h2>
              <p className={styles.text}>
                <span className={styles.l}>Cognify remembers what you opened or edited last.</span>
                <span className={styles.l}>It takes you straight back to it.</span>
              </p>
            </div>
          </div>

          <div ref={stageRef} className={styles.stage}>
            <div className={styles.canvas} style={{ scale }}>
              <Image src="/hero.webp" alt="PDF, document, link, video and text files flowing into Cognify" width={520} height={520} loading="eager" className={styles.hero} />

              <div className={styles.panel} aria-hidden="true">
                <b className={styles.panelTitle}>Web development</b>
              </div>

              {FILES.map((file, i) => {
                const [x, y, rotate, size, opacity] = POSITIONS[step][i];
                return (
                  <div
                    key={i}
                    aria-hidden="true"
                    className={styles.file}
                    style={{
                      transform: `translate(${x}px, ${y}px) rotate(${rotate}deg) scale(${size})`,
                      opacity,
                      zIndex: step === 4 && i === 0 ? 2 : 1,
                    }}
                  >
                    {file}
                  </div>
                );
              })}

              <div className={styles.chat}>
                <div className={styles.bar}>
                  <Image src="/logo.svg" alt="" width={24} height={24} />
                  Cognify · Ask AI
                </div>
                <div className={styles.messages} aria-live="polite">
                  <p className={styles.me}>{current.ask}</p>
                  <div className={styles.bot}>
                    <Image src="/logo.svg" alt="" width={24} height={24} />
                    <div className={styles.bubble}>
                      {answered === question ? (
                        <>
                          {current.answer}
                          <div className={styles.sources}>
                            {current.sources.map((source) => (
                              <span key={source}>{source}</span>
                            ))}
                          </div>
                        </>
                      ) : (
                        <span className={styles.scan}>Searching your files…</span>
                      )}
                    </div>
                  </div>
                </div>
                <div className={styles.input}>Ask about your saved files…</div>
              </div>

              <div className={styles.days} aria-hidden="true">Three days later</div>
              <div className={styles.resume} aria-hidden="true">
                Continue where you left off
                <b>Last opened: SQL Joins</b>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}