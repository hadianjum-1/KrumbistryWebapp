
"use client";

import { useEffect, useState } from "react";

const OPENING_DATE = new Date(
  "2026-12-10T16:00:00+05:00"
).getTime();

type TimeLeft = {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
};

const getTimeLeft = (): TimeLeft => {
  const difference = Math.max(0, OPENING_DATE - Date.now());

  return {
    days: Math.floor(difference / (1000 * 60 * 60 * 24)),
    hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((difference / (1000 * 60)) % 60),
    seconds: Math.floor((difference / 1000) % 60),
  };
};

const sprinkles = Array.from({ length: 65 }, (_, i) => ({
  id: i,
  left: `${(i * 37 + 13) % 100}%`,
  delay: `${-((i * 7) % 12)}s`,
  duration: `${7 + ((i * 3) % 9)}s`,
  size: `${4 + ((i * 5) % 6)}px`,
  rotation: `${(i * 47) % 360}deg`,
  color: [
    "#D6A64B",
    "#E8C879",
    "#32190D",
    "#F2DFAE",
    "#B98B3D",
  ][i % 5],
}));

export default function GrandOpeningExperience() {
  const [timeLeft, setTimeLeft] = useState<TimeLeft>(
    getTimeLeft
  );

  const [visible, setVisible] = useState(false);
  const [welcome, setWelcome] = useState(false);
  const [closing, setClosing] = useState(false);

  // COUNTDOWN
  useEffect(() => {
    const updateCountdown = () => {
      const remaining = OPENING_DATE - Date.now();

      if (remaining <= 0) {
        setTimeLeft({
          days: 0,
          hours: 0,
          minutes: 0,
          seconds: 0,
        });

        setVisible(true);
        setWelcome(true);

        return true;
      }

      setTimeLeft(getTimeLeft());
      setVisible(true);

      return false;
    };

    if (updateCountdown()) return;

    const interval = window.setInterval(() => {
      if (updateCountdown()) {
        window.clearInterval(interval);
      }
    }, 1000);

    return () => window.clearInterval(interval);
  }, []);

  // PREVENT BACKGROUND SCROLLING
  useEffect(() => {
    if (!visible) return;

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [visible]);

  // WELCOME ANIMATION AND AUTOMATIC EXIT
  useEffect(() => {
    if (!welcome) return;

    const startClosing = window.setTimeout(() => {
      setClosing(true);
    }, 6500);

    const finishClosing = window.setTimeout(() => {
      setVisible(false);
    }, 7300);

    return () => {
      window.clearTimeout(startClosing);
      window.clearTimeout(finishClosing);
    };
  }, [welcome]);

  if (!visible) return null;

  const units = [
    { label: "DAYS", value: timeLeft.days },
    { label: "HOURS", value: timeLeft.hours },
    { label: "MINUTES", value: timeLeft.minutes },
    { label: "SECONDS", value: timeLeft.seconds },
  ];

  return (
    <div
      className={`grand-opening-overlay ${
        closing ? "is-closing" : ""
      }`}
    >
      {/* FALLING SPRINKLES */}
      <div
        className="grand-opening-sprinkles"
        aria-hidden="true"
      >
        {sprinkles.map((sprinkle) => (
          <span
            key={sprinkle.id}
            className="grand-opening-sprinkle"
            style={{
              left: sprinkle.left,
              animationDelay: sprinkle.delay,
              animationDuration: sprinkle.duration,
              width: sprinkle.size,
              height: `calc(${sprinkle.size} * 2.2)`,
              backgroundColor: sprinkle.color,
              transform: `rotate(${sprinkle.rotation})`,
            }}
          />
        ))}
      </div>

      {/* COUNTDOWN SCREEN */}
      {!welcome ? (
        <main className="grand-opening-content">
          <div className="grand-opening-logo">
            KRUMBISTRY
          </div>

          <div className="grand-opening-line" />

          <p className="grand-opening-eyebrow">
            THE WAIT IS ALMOST OVER
          </p>

          <h1 className="grand-opening-heading">
            Something Delicious
            <br />
            Is Coming.
          </h1>

          <p className="grand-opening-description">
            A little more patience. A lot more sweetness.
          </p>

          <div className="grand-opening-countdown">
            {units.map((unit) => (
              <div className="countdown-unit" key={unit.label}>
                <div className="countdown-number">
                  {String(unit.value).padStart(2, "0")}
                </div>

                <span>{unit.label}</span>
              </div>
            ))}
          </div>

          <div className="grand-opening-date">
            <span>GRAND OPENING</span>
            <span className="grand-opening-dot">•</span>
            <span>DECEMBER 10 · 4:00 PM</span>
          </div>

          <p className="grand-opening-tagline">
            Luxury in Every Bite.
          </p>
        </main>
      ) : (
        /* GRAND OPENING WELCOME */
        <main className="grand-opening-welcome">
          <div className="welcome-small">
            THE WAIT IS OVER
          </div>

          <div className="welcome-decoration">✦</div>

          <h1>
            WELCOME TO
            <br />
            <span>KRUMBISTRY</span>
          </h1>

          <p>Luxury in Every Bite.</p>

          <div className="welcome-bottom-line" />
        </main>
      )}
    </div>
  );
}
