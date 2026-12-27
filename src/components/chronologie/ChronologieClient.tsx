"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { setLocale, syncSavedLocale, useLocale, type Locale } from "@/lib/i18n";
import { getChronologieUi } from "./chronologie-en";
import { mountChronologie, type SavedCameraView } from "./mount";
import { THEORY_VIDEO_URL } from "@/lib/theory-video";
import "./chronologie.css";

const LOCALES: readonly Locale[] = ["fr", "en"];

export default function ChronologieClient() {
  const rootRef = useRef<HTMLDivElement>(null);
  const savedViewRef = useRef<SavedCameraView | null>(null);
  const locale = useLocale();
  const ui = getChronologieUi(locale);

  useEffect(() => {
    syncSavedLocale();
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = ui.pageTitle;
  }, [locale, ui.pageTitle]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    return mountChronologie(root, locale, {
      savedView: savedViewRef.current,
      onSaveView: (view) => {
        savedViewRef.current = view;
      },
    });
  }, [locale]);

  return (
    <div ref={rootRef} className="chronologie-root">
      <header className="chrono-header">
        <h1>{ui.heading}</h1>
        <p className="subtitle">{ui.subtitle}</p>
        <div className="ornament" aria-hidden="true">
          <i />
          <b />
          <span />
          <b />
          <i />
        </div>
      </header>

      <a
        className="video-card"
        href={THEORY_VIDEO_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={ui.videoLabel}
        title={ui.videoTitleAttr}
      >
        <span className="video-thumb">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/chronologie/images/video_theorie_yt.webp" alt="" />
          <span className="yt-badge" aria-hidden="true">
            <svg viewBox="0 0 28 20">
              <path
                className="yt-bg"
                d="M27.4 3.1A3.5 3.5 0 0 0 24.9.6C22.7 0 14 0 14 0S5.3 0 3.1.6A3.5 3.5 0 0 0 .6 3.1C0 5.3 0 10 0 10s0 4.7.6 6.9a3.5 3.5 0 0 0 2.5 2.5C5.3 20 14 20 14 20s8.7 0 10.9-.6a3.5 3.5 0 0 0 2.5-2.5C28 14.7 28 10 28 10s0-4.7-.6-6.9Z"
              />
              <path className="yt-play" d="M11.2 14.3 18.5 10l-7.3-4.3v8.6Z" />
            </svg>
          </span>
        </span>
        <span className="video-title">{ui.videoCaption}</span>
      </a>

      <div className="top-actions">
        <div className="lang-switch" role="group" aria-label={ui.langAria}>
          {LOCALES.map((code) => {
            const active = locale === code;
            return (
              <button
                key={code}
                type="button"
                className={active ? "lang-btn active" : "lang-btn"}
                aria-pressed={active}
                aria-label={code === "fr" ? "Français" : "English"}
                onClick={() => setLocale(code)}
              >
                {code.toUpperCase()}
              </button>
            );
          })}
        </div>

        <Link href="/" className="back-link" aria-label={ui.backAria}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M19 12H5m6-6-6 6 6 6" />
          </svg>
          <span>{ui.backLabel}</span>
        </Link>
      </div>

      <div className="chrono-world" role="region" aria-label={ui.worldAria} tabIndex={0}>
        <canvas className="chrono-canvas" aria-hidden="true" />
        <div className="markers-layer" />
      </div>

      <div className="inline-cards-layer" />

      <button
        type="button"
        className="chrono-note chrono-legend"
        aria-pressed="false"
        aria-label={ui.adaptedLegendAria}
        title={ui.adaptedLegendAria}
      >
        <span className="legend-medal" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path d="M12 2.5 14.6 9.4 21.5 12 14.6 14.6 12 21.5 9.4 14.6 2.5 12 9.4 9.4Z" />
          </svg>
        </span>
        <span className="legend-text">
          <strong>{ui.adaptedLegendTitle}</strong>
          <span>{ui.adaptedLegendDesc}</span>
        </span>
      </button>

      <nav className="chrono-nav" aria-label={ui.navAria}>
        <button type="button" className="chrono-reset" aria-label={ui.resetAria} title={ui.resetTitle}>
          <svg viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="7.5" />
            <path d="M12 2v4m0 12v4M2 12h4m12 0h4" />
            <circle cx="12" cy="12" r="2" fill="currentColor" stroke="none" />
          </svg>
        </button>
        <button
          type="button"
          className="chrono-fullscreen"
          aria-label={ui.fullscreenEnter}
          title={ui.fullscreenEnter}
          aria-pressed="false"
        >
          <svg className="on" viewBox="0 0 24 24">
            <path d="M4 10V4h6m4 0h6v6M4 14v6h6m4 0h6v-6" />
          </svg>
          <svg className="off" viewBox="0 0 24 24">
            <path d="M3 9h6V3m6 0v6h6M3 15h6v6m6 0v-6h6" />
          </svg>
        </button>
      </nav>

      <dialog className="chrono-dialog" aria-label={ui.dialogAria}>
        <button type="button" className="dialog-arrow dialog-prev" aria-label={ui.prevEvent}>
          <svg viewBox="0 0 24 24">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </button>
        <div className="detail-stage" />
        <button type="button" className="dialog-arrow dialog-next" aria-label={ui.nextEvent}>
          <svg viewBox="0 0 24 24">
            <path d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </dialog>
    </div>
  );
}
