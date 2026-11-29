"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { BusHud, BusSeatNav, type ToastMessage } from "./BusHud";
import { getSeatCountInRow } from "@/lib/bus-layout";
import { getBusPhysicalRows, getRegisteredSeat } from "@/lib/bus-occupancy";
import { type Phase, type WorldState } from "./bus/constants";
import type { PassengerProfile } from "@/types/passenger";
import { playDing, playStretch, unlockAudio } from "@/lib/horn";
import { useBusControls } from "./useBusControls";
import { getOrCreateVisitorId, getExistingVisitorId, isRetryableRegistrationError, fetchJson, ApiError, type BusApiState } from "@/lib/client/bus-api";
import { clampLocalSeat, clearSavedLocalSeat, readSavedLocalSeat, writeSavedLocalSeat } from "@/lib/client/local-seat";
import { getLocale, pickLocale, syncSavedLocale } from "@/lib/i18n";
import { TheoryAgeModal } from "./modals/TheoryAgeModal";
import { getTheoryAgeInDays } from "@/lib/theory-age";
import { useBusSync, type PendingRegistrationProfile, type VisitorLookupResult } from "./useBusSync";
import { useVisualViewport } from "./useVisualViewport";
import BackgroundMusicPlayer from "./audio/BackgroundMusicPlayer";
import { useBusParty } from "./useBusParty";
import { useBusPreferences } from "./useBusPreferences";
import { BusHelpModal } from "./modals/BusHelpModal";
import { PassengerDialogs } from "./modals/PassengerDialogs";
import { usePassengerDirectory } from "./usePassengerDirectory";
import { usePassengerProfile } from "./usePassengerProfile";
import { emitBusAudioEvent } from "@/lib/bus-audio";
import { shouldIgnoreBusShortcut } from "@/lib/bus-shortcuts";
import { AvatarSelectionModal } from "./modals/AvatarSelectionModal";
import { ManagePlaceModal } from "./modals/ManagePlaceModal";
import BusLoadingScreen from "./BusLoadingScreen";
import type { OnboardingSubmission } from "./modals/OnboardingModal";
import type { PassengerAvatarId } from "@/lib/passenger-avatar";
import type { SceneGraphicsTelemetry } from "@/lib/scene-performance";

const Scene = dynamic(() => import("./bus/Scene"), { ssr: false });
const TheoryModal = dynamic(() => import("./theory/TheoryModal"), { ssr: false });

const MAX_DEBUG_PASSENGERS = 1_000_000;

export default function BusExperience() {
  useVisualViewport();
  useEffect(() => {
    syncSavedLocale();
  }, []);
  const preferences = useBusPreferences();
  const [showHelp, setShowHelp] = useState(false);
  const [showPlaceModal, setShowPlaceModal] = useState(false);
  const [resetViewToken, setResetViewToken] = useState(0);
  const [freeView, setFreeView] = useState(false);
  const [sceneAvailable, setSceneAvailable] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [sceneProgress, setSceneProgress] = useState(0);
  const [loadingPhase, setLoadingPhase] = useState<"visible" | "exiting" | "hidden">("visible");
  const [graphicsTelemetry, setGraphicsTelemetry] = useState<SceneGraphicsTelemetry | null>(null);
  const [bgmPlaying, setBgmPlaying] = useState(false);
  const [theoryVideoPlaying, setTheoryVideoPlaying] = useState(false);
  const [busVideoPlaying, setBusVideoPlaying] = useState(false);
  const [bgmVolume, setBgmVolume] = useState(() => {
    if (typeof window !== "undefined") {
      try {
        const stored = localStorage.getItem("fdb-bgm-volume");
        if (stored !== null && stored.trim() !== "") {
          const val = Number(stored);
          if (Number.isFinite(val) && val >= 0 && val <= 100) return val;
        }
      } catch {
        // Fallback
      }
    }
    return 85;
  });

  const handleSetBgmVolume = useCallback((val: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(val)));
    setBgmVolume(clamped);
    try {
      localStorage.setItem("fdb-bgm-volume", String(clamped));
    } catch {
      // Ignorer
    }
  }, []);

  const [phase, setPhase] = useState<Phase>(() => {
    if (typeof window !== "undefined") {
      const p = new URLSearchParams(window.location.search).get("phase");
      if (p === "inside") return "inside";
    }
    return "outside";
  });
  const [phaseEpoch, setPhaseEpoch] = useState(0);
  const transitionPhase = useCallback((nextPhase: Phase | ((current: Phase) => Phase)) => {
    setPhase(nextPhase);
    setPhaseEpoch((epoch) => epoch + 1);
  }, []);
  const [tvOn, setTvOn] = useState(false);

  // Le lecteur est préchargé dès l'arrivée, mais reste en pause et invisible avant l'entrée.
  const [hasEntered, setHasEntered] = useState(() => {
    if (typeof window !== "undefined") {
      const p = new URLSearchParams(window.location.search).get("phase");
      if (p === "inside") return true;
    }
    return false;
  });
  const { partyOn, partyDancing, toggleParty, stopParty } = useBusParty({ busVideoPlaying, theoryVideoPlaying, tvOn, hasEntered, phase });
  const [showTheoryModal, setShowTheoryModal] = useState(false);
  const [showTheoryAge, setShowTheoryAge] = useState(false);
  const [joining, setJoining] = useState(false);
  const [boardingFromSeat, setBoardingFromSeat] = useState(false);
  const [passengerProfiles, setPassengerProfiles] = useState<PassengerProfile[]>([]);
  const [currentPassengerSeatIndex, setCurrentPassengerSeatIndex] = useState<number | null>(null);
  const [currentPassengerEntryNumber, setCurrentPassengerEntryNumber] = useState<number | null>(null);
  const [seatCapacity, setSeatCapacity] = useState(() => {
    if (typeof window === "undefined") return 0;
    const value = Number(new URLSearchParams(window.location.search).get("count"));
    return Number.isSafeInteger(value) && value >= 0 ? Math.min(value, MAX_DEBUG_PASSENGERS) : 0;
  });
  const [profileRevision, setProfileRevision] = useState(0);
  const [vacantSeatRanges, setVacantSeatRanges] = useState<Array<[number, number, number]>>([]);
  const [registrationPending, setRegistrationPending] = useState(false);
  const [statsLoadError, setStatsLoadError] = useState(false);
  const [statsRetryToken, setStatsRetryToken] = useState(0);
  const [theoryAgeInDays, setTheoryAgeInDays] = useState(getTheoryAgeInDays);

  // Compteur initial démarre à 0 si la base est vide (le bus est vide au début)
  const [count, setCount] = useState<number | null>(() => {
    if (typeof window !== "undefined") {
      const c = new URLSearchParams(window.location.search).get("count");
      if (c !== null) {
        const parsed = parseInt(c, 10);
        if (Number.isSafeInteger(parsed) && parsed >= 0) return Math.min(parsed, MAX_DEBUG_PASSENGERS);
      }
    }
    return null;
  });

  const [seatRow, setSeatRow] = useState(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const r = params.get("row");
      if (r !== null) {
        const parsed = parseInt(r, 10);
        const debugCount = Number(params.get("count"));
        const debugCapacity = Number.isSafeInteger(debugCount) && debugCount >= 0
          ? Math.min(debugCount, MAX_DEBUG_PASSENGERS)
          : 0;
        if (Number.isSafeInteger(parsed) && parsed >= 0) {
          return Math.min(parsed, getBusPhysicalRows(debugCapacity) - 1);
        }
      } else if (getExistingVisitorId()) {
        const savedLocalSeat = readSavedLocalSeat();
        if (savedLocalSeat) return savedLocalSeat.row;
      }
    }
    return 3;
  });
  const [seatColumn, setSeatColumn] = useState<number | null>(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("row") === null && getExistingVisitorId()) {
        const savedLocalSeat = readSavedLocalSeat();
        if (savedLocalSeat) return savedLocalSeat.column;
      }
    }
    return null;
  });

  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastSeqRef = useRef(0);
  const toastActiveIdRef = useRef<number | null>(null);
  const toastDeadlineRef = useRef(0);
  const toastRemainingRef = useRef(0);
  const toastPausedRef = useRef(false);
  const registrationRetryDelayRef = useRef(10_000);
  const seatCapacityRef = useRef(seatCapacity);
  const profileRevisionRef = useRef(profileRevision);
  const worldRef = useRef<WorldState>({
    daylight: 1,
    timeOfDay: 0.2,
    zone: 0,
    scroll: 0,
    speedMultiplier: 1.0,
    weather: "clear",
    weatherIntensity: 0,
  });

  const {
    headlights, hornPulse, speedMultiplier, isNight, manualDayNight,
    toggleDayNight, accelerateBus, decelerateBus, toggleHeadlights, honk,
  } = useBusControls(phase, worldRef, preferences.letterShortcutsEnabled);

  const clearToastTimer = useCallback(() => {
    if (toastTimeout.current) {
      clearTimeout(toastTimeout.current);
      toastTimeout.current = null;
    }
  }, []);

  const startToastTimer = useCallback((id: number, durationMs: number) => {
    clearToastTimer();
    const clamped = Math.max(0, durationMs);
    toastRemainingRef.current = clamped;
    toastDeadlineRef.current = Date.now() + clamped;
    toastTimeout.current = setTimeout(() => {
      toastTimeout.current = null;
      if (toastActiveIdRef.current !== id) return;
      toastActiveIdRef.current = null;
      toastPausedRef.current = false;
      toastRemainingRef.current = 0;
      setToast((cur) => (cur?.id === id ? null : cur));
    }, clamped);
  }, [clearToastTimer]);

  // Affiche une notification festive
  const showToast = useCallback((text: string, sub?: string, badge?: string, href?: string) => {
    const id = ++toastSeqRef.current;
    toastActiveIdRef.current = id;
    toastPausedRef.current = false;
    setToast({ id, text, sub, badge, href });
    startToastTimer(id, href ? 4500 : 2800);
  }, [startToastTimer]);

  const dismissToast = useCallback(() => {
    clearToastTimer();
    toastActiveIdRef.current = null;
    toastPausedRef.current = false;
    toastRemainingRef.current = 0;
    setToast(null);
  }, [clearToastTimer]);

  const pauseToast = useCallback(() => {
    if (toastActiveIdRef.current === null || toastPausedRef.current) return;
    toastPausedRef.current = true;
    toastRemainingRef.current = Math.max(400, toastDeadlineRef.current - Date.now());
    clearToastTimer();
  }, [clearToastTimer]);

  const resumeToast = useCallback(() => {
    const activeId = toastActiveIdRef.current;
    if (activeId === null || !toastPausedRef.current) return;
    toastPausedRef.current = false;
    const remaining = toastRemainingRef.current > 0 ? toastRemainingRef.current : 1200;
    startToastTimer(activeId, remaining);
  }, [startToastTimer]);

  useEffect(() => {
    const handleToastEvent = (e: Event) => {
      const detail = (e as CustomEvent<{ text: string; sub?: string; badge?: string; href?: string }>).detail;
      if (detail?.text) {
        showToast(detail.text, detail.sub, detail.badge, detail.href);
      }
    };
    window.addEventListener("bus-show-toast", handleToastEvent);
    return () => window.removeEventListener("bus-show-toast", handleToastEvent);
  }, [showToast]);

  const updateSeatCapacity = useCallback((capacity: number) => {
    seatCapacityRef.current = capacity;
    setSeatCapacity(capacity);
    setSeatRow((row) => Math.min(row, getBusPhysicalRows(capacity) - 1));
  }, [setSeatRow]);

  const applyBusSnapshot = useCallback((data: BusApiState, updateCount = true) => {
    if (
      !Number.isSafeInteger(data.count) || data.count < 0
      || !Number.isSafeInteger(data.seatCapacity) || data.seatCapacity < data.count
      || !Number.isSafeInteger(data.profileRevision) || data.profileRevision < 0
      || !Array.isArray(data.vacantSeatRanges)
      || !data.vacantSeatRanges.every((range) => Array.isArray(range)
        && range.length === 3
        && range.every((value) => Number.isSafeInteger(value) && value >= 0))
    ) {
      throw new ApiError(pickLocale(getLocale(), "Réponse du serveur invalide.", "Invalid server response."), 502);
    }
    if (data.profileRevision < profileRevisionRef.current) return false;
    profileRevisionRef.current = data.profileRevision;
    setProfileRevision(data.profileRevision);
    setVacantSeatRanges((previous) =>
      previous.length === data.vacantSeatRanges.length
      && previous.every((range, index) => range.every((value, part) => value === data.vacantSeatRanges[index][part]))
        ? previous
        : data.vacantSeatRanges,
    );
    updateSeatCapacity(data.seatCapacity);
    if (updateCount) setCount(data.count);
    return true;
  }, [updateSeatCapacity]);

  const profile = usePassengerProfile({ hasRegisteredPlace: currentPassengerSeatIndex !== null, applyBusSnapshot, setCurrentPassengerSeatIndex, setCurrentPassengerEntryNumber, setPassengerProfiles, setSeatRow, showToast });
  const {
    showJoinModal, openProfileModal, restoreSavedProfile, clearLocalRegistrationOnly, clearProfile,
    pendingAvatarId, onboardingReason, openOnboardingModal, closeOnboardingModal, closeAvatarModal,
    validateOnboarding, syncBoardingDraftAvatar, submitMissingNameOnboarding,
  } = profile;
  const directory = usePassengerDirectory(applyBusSnapshot, profileRevision);
  const { selectedPassenger, showPassengerList, passengerManifestButtonRef, openPassengerManifest, selectPassenger, clearDirectory } = directory;

  const dismissNonCriticalModals = useCallback(() => {
    setShowTheoryModal(false);
    setShowTheoryAge(false);
    setShowPlaceModal(false);
    setShowHelp(false);
    closeAvatarModal();
    clearDirectory();
  }, [clearDirectory, closeAvatarModal]);

  const handleOpenOnboardingModal = useCallback<typeof openOnboardingModal>((...args) => {
    if (args[0] === "missing-name") {
      dismissNonCriticalModals();
    }
    openOnboardingModal(...args);
  }, [dismissNonCriticalModals, openOnboardingModal]);

  const visitorLookupPromiseRef = useRef<Promise<VisitorLookupResult | null> | null>(null);
  const pendingRegistrationProfileRef = useRef<PendingRegistrationProfile | null>(null);
  const enteringLockRef = useRef(false);
  const latestRegistrationRef = useRef({
    seatIndex: currentPassengerSeatIndex,
    displayName: profile.savedProfile.name,
  });
  useEffect(() => {
    latestRegistrationRef.current = {
      seatIndex: currentPassengerSeatIndex,
      displayName: profile.savedProfile.name,
    };
  }, [currentPassengerSeatIndex, profile.savedProfile.name]);
  const pendingAvatarIdRef = useRef(pendingAvatarId);
  useEffect(() => {
    pendingAvatarIdRef.current = pendingAvatarId;
  }, [pendingAvatarId]);
  const savedJoinedAtRef = useRef(profile.savedProfile.joinedAt);
  useEffect(() => {
    savedJoinedAtRef.current = profile.savedProfile.joinedAt;
  }, [profile.savedProfile.joinedAt]);

  // Actualise le compteur d'âge exactement au prochain minuit local.
  useEffect(() => {
    let timer = 0;
    const scheduleNextMidnight = () => {
      const now = new Date();
      const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      timer = window.setTimeout(() => {
        setTheoryAgeInDays(getTheoryAgeInDays());
        scheduleNextMidnight();
      }, Math.max(1_000, nextMidnight.getTime() - now.getTime() + 250));
    };
    scheduleNextMidnight();
    return () => window.clearTimeout(timer);
  }, []);


  useEffect(() => () => {
    if (toastTimeout.current) clearTimeout(toastTimeout.current);
  }, []);

  useBusSync({
    applyBusSnapshot,
    statsRetryToken,
    setStatsLoadError,
    phase,
    seatRow,
    setSeatRow,
    setSeatColumn,
    profileRevision,
    setPassengerProfiles,
    seatCapacityRef,
    count,
    setCount,
    showToast,
    registrationPending,
    registrationRetryDelayRef,
    setCurrentPassengerSeatIndex,
    setCurrentPassengerEntryNumber,
    setRegistrationPending,
    restoreSavedProfile,
    clearLocalRegistrationOnly,
    openOnboardingModal: handleOpenOnboardingModal,
    pendingAvatarId,
    pendingRegistrationProfileRef,
    visitorLookupPromiseRef,
    latestRegistrationRef,
  });

  // Empêche tout scroll de la page
  useEffect(() => {
    const previousBodyOverflow = document.body.style.overflow;
    const previousHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflow = previousHtmlOverflow;
    };
  }, []);

  // Préparer le lecteur en muet pendant le geste utilisateur. La lecture
  // attend l'arrivée aux yeux du passager ; l'inscription reste en arrière-plan.
  const enterBus = useCallback(async (submission?: OnboardingSubmission) => {
    if (phase !== "outside" || enteringLockRef.current || !sceneAvailable) return;
    enteringLockRef.current = true;

    let seatForEntry = latestRegistrationRef.current.seatIndex;
    let displayNameForEntry = latestRegistrationRef.current.displayName;
    if (!submission && visitorLookupPromiseRef.current) {
      try {
        const lookup = await visitorLookupPromiseRef.current;
        if (lookup) {
          seatForEntry = lookup.seatIndex;
          displayNameForEntry = lookup.hasDisplayName ? lookup.displayName : "";
        }
      } catch {
        // Conserve l'état local connu si la vérification initiale échoue.
      }
    }

    if (!submission && (seatForEntry === null || !displayNameForEntry.trim())) {
      enteringLockRef.current = false;
      handleOpenOnboardingModal(seatForEntry === null ? "boarding" : "missing-name");
      return;
    }

    const hasRegisteredSeat = !submission && seatForEntry !== null;
    dismissToast();
    unlockAudio();
    emitBusAudioEvent("tvPrepare");
    setJoining(true);
    setBoardingFromSeat(false);
    setTvOn(true);
    transitionPhase("entering");
    if (hasRegisteredSeat) {
      playDing();
    }

    const visitorId = getOrCreateVisitorId();
    const fallbackAvatarId = submission ? null : pendingAvatarIdRef.current;
    const expectedAvatarId = submission ? submission.avatarId : fallbackAvatarId;
    pendingRegistrationProfileRef.current = submission
      ? {
          displayName: submission.displayName,
          comment: submission.comment,
          avatarId: submission.avatarId,
        }
      : fallbackAvatarId
        ? { avatarId: fallbackAvatarId }
        : null;

    const payload: {
      visitorId: string;
      displayName?: string;
      comment?: string;
      avatarId?: PassengerAvatarId;
    } = { visitorId };
    if (submission) {
      payload.displayName = submission.displayName;
      if (submission.comment || seatForEntry !== null) {
        payload.comment = submission.comment;
      }
      if (submission.avatarId) {
        payload.avatarId = submission.avatarId;
      }
    } else if (fallbackAvatarId) {
      payload.avatarId = fallbackAvatarId;
    }

    try {
      const d = await fetchJson<BusApiState & {
        added: boolean;
        passenger: PassengerProfile | null;
        seatIndex: number | null;
        entryNumber?: number | null;
      }>("/api/bus-entries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify(payload),
      });
      if (expectedAvatarId && d.passenger?.avatarId !== expectedAvatarId) {
        throw new ApiError(
          pickLocale(getLocale(), "Le personnage choisi n’a pas pu être enregistré.", "The chosen character could not be saved."),
          502,
        );
      }
      if (!hasRegisteredSeat) {
        playDing();
      }
      pendingRegistrationProfileRef.current = null;
      const prevRows = getBusPhysicalRows(seatCapacityRef.current);
      const nextRows = getBusPhysicalRows(d.seatCapacity);

      if (d.added && nextRows > prevRows) {
        playStretch();
      }
      applyBusSnapshot(d);
      setBoardingFromSeat(false);
      setRegistrationPending(false);
      setCurrentPassengerSeatIndex(d.seatIndex);
      setCurrentPassengerEntryNumber((previous) =>
        d.seatIndex === null
          ? null
          : (d.entryNumber ?? d.passenger?.entryNumber ?? previous ?? d.seatIndex + 1),
      );
      const resolvedPassenger = d.passenger ?? (
        d.seatIndex !== null && submission
          ? {
              seatIndex: d.seatIndex,
              entryNumber: d.entryNumber ?? d.seatIndex + 1,
              displayName: submission.displayName,
              comment: submission.comment || null,
              avatarId: submission.avatarId,
              joinedAt: new Date().toISOString(),
            }
          : null
      );
      latestRegistrationRef.current = {
        seatIndex: d.seatIndex,
        displayName: resolvedPassenger?.displayName?.trim() || submission?.displayName || "",
      };
      // Synchronise le profil depuis la base : restaure le commentaire existant
      // même si le visiteur a vidé ses cookies ou changé d'onglet.
      if (resolvedPassenger !== null || !submission) {
        restoreSavedProfile(
          resolvedPassenger
            ? {
                ...resolvedPassenger,
                joinedAt: resolvedPassenger.joinedAt ?? (d.added ? new Date().toISOString() : savedJoinedAtRef.current),
              }
            : null,
        );
      }
      if (d.seatIndex !== null) {
        if (d.added) {
          clearSavedLocalSeat();
          const seat = getRegisteredSeat(d.seatIndex);
          setSeatRow(seat.row);
          setSeatColumn(seat.column);
        } else {
          const savedLocalSeat = readSavedLocalSeat();
          if (savedLocalSeat) {
            const clamped = clampLocalSeat(savedLocalSeat, d.seatCapacity);
            setSeatRow(clamped.row);
            setSeatColumn(clamped.column);
          } else {
            const seat = getRegisteredSeat(d.seatIndex);
            setSeatRow(seat.row);
            setSeatColumn(seat.column);
          }
        }
      }
      if (resolvedPassenger) {
        setPassengerProfiles((profiles) => [
          ...profiles.filter((profile) => profile.seatIndex !== resolvedPassenger.seatIndex),
          resolvedPassenger,
        ]);
      }
    } catch (error) {
      if (!isRetryableRegistrationError(error)) {
        pendingRegistrationProfileRef.current = null;
        setRegistrationPending(false);
        setBoardingFromSeat(false);
        if (submission) {
          setTvOn(false);
          transitionPhase("outside");
          handleOpenOnboardingModal(
            "boarding",
            error instanceof ApiError
              ? error.message
              : pickLocale(getLocale(), "Nom refusé par le serveur.", "Name rejected by the server."),
            submission,
          );
          return;
        }
        const locale = getLocale();
        showToast(
          pickLocale(locale, "Mode visiteur", "Visitor mode"),
          error instanceof ApiError
            ? error.message
            : pickLocale(locale, "Le bus reste accessible sans inscription.", "The bus stays open without registration."),
          pickLocale(locale, "SYNCHRO", "SYNC"),
        );
        return;
      }
      const fallbackSeatIndex = latestRegistrationRef.current.seatIndex ?? seatCapacityRef.current;
      const savedLocalSeat = !submission && latestRegistrationRef.current.seatIndex !== null
        ? readSavedLocalSeat()
        : null;
      if (savedLocalSeat) {
        const clamped = clampLocalSeat(savedLocalSeat, seatCapacityRef.current);
        setSeatRow(clamped.row);
        setSeatColumn(clamped.column);
      } else {
        const fallbackSeat = getRegisteredSeat(fallbackSeatIndex);
        setSeatRow(fallbackSeat.row);
        setSeatColumn(fallbackSeat.column);
      }
      if (submission) {
        restoreSavedProfile({
          seatIndex: fallbackSeatIndex,
          displayName: submission.displayName,
          comment: submission.comment || null,
          avatarId: submission.avatarId,
          joinedAt: new Date().toISOString(),
        });
      }
      const baseDelay = Math.max(
        2_000,
        error instanceof ApiError && error.retryAfterMs !== null ? error.retryAfterMs : 8_000,
      );
      registrationRetryDelayRef.current = baseDelay + Math.floor(Math.random() * Math.min(15_000, baseDelay));
      setRegistrationPending(true);
    } finally {
      enteringLockRef.current = false;
      setJoining(false);
    }
  }, [applyBusSnapshot, dismissToast, phase, sceneAvailable, showToast, restoreSavedProfile, handleOpenOnboardingModal, transitionPhase]);

  const handleSubmitOnboarding = useCallback((submission: OnboardingSubmission) => {
    const validated = validateOnboarding(submission);
    if (!validated) return;
    if (onboardingReason === "missing-name") {
      void submitMissingNameOnboarding(validated);
      return;
    }
    syncBoardingDraftAvatar(validated.avatarId);
    closeOnboardingModal();
    void enterBus(validated);
  }, [closeOnboardingModal, enterBus, onboardingReason, submitMissingNameOnboarding, syncBoardingDraftAvatar, validateOnboarding]);

  const leaveBusPermanently = useCallback(async () => {
    try {
      const visitorId = getOrCreateVisitorId();
      const data = await fetchJson<BusApiState & { removed: boolean }>("/api/bus-entries", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ visitorId }),
      });
      applyBusSnapshot(data);
      pendingRegistrationProfileRef.current = null;
      latestRegistrationRef.current = { seatIndex: null, displayName: "" };
      setRegistrationPending(false);
      setPassengerProfiles([]);
      clearDirectory();
      clearSavedLocalSeat();
      clearProfile();
      setTvOn(false);
      setHasEntered(false);
      setBoardingFromSeat(false);
      setCurrentPassengerSeatIndex(null);
      setCurrentPassengerEntryNumber(null);
      setSeatColumn(null);
      setShowTheoryModal(false);
      setShowPlaceModal(false);
      transitionPhase((current) => current === "inside" ? "exiting" : "outside");
      dismissToast();
      return true;
    } catch {
      return false;
    }
  }, [applyBusSnapshot, dismissToast, clearDirectory, clearProfile, transitionPhase]);

  // Sortir du bus : arrêter immédiatement la TV (vidéo + son)
  const exitBus = useCallback(() => {
    if (phase !== "inside") return;
    setTvOn(false);
    emitBusAudioEvent("tvToggle", false);
    setBoardingFromSeat(false);
    dismissToast();
    transitionPhase("exiting");
    playDing();
  }, [dismissToast, phase, transitionPhase]);

  const onArrived = useCallback((p: "inside" | "outside") => {
    setFreeView(false);
    setBoardingFromSeat(false);
    if (p === "inside") setHasEntered(true);
    transitionPhase(p);
  }, [transitionPhase]);

  // Filet de sécurité : si la phase reste bloquée à "entering" ou "exiting"
  // (par exemple si le planificateur d'images du Canvas est suspendu parce que
  // l'onglet est masqué), on force la transition vers la phase finale après un
  // délai raisonnable. Cela évite que tous les boutons restent désactivés
  // indéfiniment à cause de `busy = true`.
  useEffect(() => {
    if (phase !== "entering" && phase !== "exiting") return;
    const timer = setInterval(() => {
      // Une scène visible et lente doit pouvoir terminer son embarquement.
      if(!document.hidden&&sceneAvailable)return;
      onArrived(phase === "entering" ? "inside" : "outside");
    }, 12000);
    return () => clearInterval(timer);
  }, [phase, sceneAvailable, onArrived]);

  const toggleTv = useCallback(() => {
    if (phase !== "inside") return;
    const enabled = !tvOn;
    emitBusAudioEvent("tvToggle", enabled);
    setTvOn(enabled);
  }, [phase, tvOn]);

  const toggleBgm = useCallback(() => {
    if (partyOn) { stopParty(); return; }
    const playing = !bgmPlaying;
    if (playing && tvOn) {
      emitBusAudioEvent("tvToggle", false);
      setTvOn(false);
      setBusVideoPlaying(false);
    }
    // La commande sonore doit partir dans le clic, avant les effets React.
    emitBusAudioEvent("musicToggle", { playing, suspendedForVideo: theoryVideoPlaying });
    setBgmPlaying(playing);
  }, [bgmPlaying, tvOn, theoryVideoPlaying, partyOn, stopParty]);

  useEffect(() => {
    if (partyOn && !sceneAvailable) stopParty();
  }, [partyOn, sceneAvailable, stopParty]);

  const handleMusicError = useCallback((message: string) => {
    const locale = getLocale();
    showToast(
      pickLocale(locale, "Musique indisponible", "Music unavailable"),
      message,
      pickLocale(locale, "MUSIQUE", "MUSIC"),
    );
  }, [showToast]);

  const effectiveCount = count ?? 0;
  const effectiveEntryNumber = currentPassengerSeatIndex !== null
    ? (currentPassengerEntryNumber ?? currentPassengerSeatIndex + 1)
    : null;
  const numRows = getBusPhysicalRows(seatCapacity);
  const registeredColumn = currentPassengerSeatIndex !== null ? getRegisteredSeat(currentPassengerSeatIndex).column : 3;
  const effectiveSeatColumn = Math.min(seatColumn ?? registeredColumn, getSeatCountInRow(seatRow) - 1);
  const seatRowRef = useRef(seatRow);
  const effectiveSeatColumnRef = useRef(effectiveSeatColumn);
  useEffect(() => {
    seatRowRef.current = seatRow;
    effectiveSeatColumnRef.current = effectiveSeatColumn;
  }, [effectiveSeatColumn, seatRow]);

  const handleMoveSeatRow = useCallback((action: number | ((previous: number) => number)) => {
    const currentRow = seatRowRef.current;
    const rawNext = typeof action === "function" ? action(currentRow) : action;
    const maxRow = Math.max(0, getBusPhysicalRows(seatCapacityRef.current) - 1);
    const nextRow = Math.max(0, Math.min(maxRow, rawNext));
    const nextColumn = Math.max(0, Math.min(effectiveSeatColumnRef.current, getSeatCountInRow(nextRow) - 1));
    seatRowRef.current = nextRow;
    effectiveSeatColumnRef.current = nextColumn;
    setSeatRow(nextRow);
    setSeatColumn(nextColumn);
    writeSavedLocalSeat(nextRow, nextColumn);
  }, []);

  const handleMoveSeatColumn = useCallback((action: number | null | ((previous: number | null) => number | null)) => {
    const currentRow = seatRowRef.current;
    const rawNext = typeof action === "function" ? action(effectiveSeatColumnRef.current) : action;
    if (rawNext === null) {
      setSeatColumn(null);
      return;
    }
    const maxColumn = Math.max(0, getSeatCountInRow(currentRow) - 1);
    const nextColumn = Math.max(0, Math.min(maxColumn, rawNext));
    effectiveSeatColumnRef.current = nextColumn;
    setSeatColumn(nextColumn);
    writeSavedLocalSeat(currentRow, nextColumn);
  }, []);

  const busy = phase === "entering" || phase === "exiting";
  const exteriorControlsVisible = phase === "outside" || phase === "entering";
  const interiorControlsVisible = phase === "inside" || phase === "exiting";
  const sceneModalOpen = showHelp || showPlaceModal || showTheoryModal || showJoinModal || profile.showAvatarModal || onboardingReason !== null || showPassengerList || showTheoryAge || Boolean(selectedPassenger);
  const overlayOpen = sceneModalOpen || directory.showMessages;

  // Les préférences de confort restent disponibles au clavier sans encombrer le HUD.
  useEffect(() => {
    const openComfort = (event: KeyboardEvent) => {
      if (event.key !== "F1" || busy || shouldIgnoreBusShortcut(event, document.activeElement as HTMLElement | null, overlayOpen)) return;
      event.preventDefault();
      setShowHelp(true);
    };
    window.addEventListener("keydown", openComfort);
    return () => window.removeEventListener("keydown", openComfort);
  }, [busy, overlayOpen]);

  const statsReady = count !== null || statsLoadError;
  const loadingProgress = loadingPhase === "exiting" || loadingPhase === "hidden"
    ? 100
    : Math.min(
        100,
        Math.round((statsReady ? 10 : 5) + sceneProgress * 85 + (sceneReady && statsReady ? 5 : 0)),
      );

  useEffect(() => {
    if (loadingPhase !== "visible") return;
    if (!sceneReady || !statsReady) {
      const fallbackTimer = window.setTimeout(() => setLoadingPhase("exiting"), 15000);
      return () => window.clearTimeout(fallbackTimer);
    }
    // Laisse les derniers lots WebGL (monuments, avant-plans, graffitis, passagers) afficher quelques frames propres.
    const settleTimer = window.setTimeout(() => setLoadingPhase("exiting"), 450);
    return () => window.clearTimeout(settleTimer);
  }, [loadingPhase, sceneReady, statsReady]);

  const openTheoryModal = useCallback(() => setShowTheoryModal(true), []);
  const openPlaceModal = useCallback(() => setShowPlaceModal(true), []);
  const toggleFreeView = useCallback(() => setFreeView((value) => !value), []);
  const handleEnterBus = useCallback(() => enterBus(), [enterBus]);
  const resetView = useCallback(() => setResetViewToken((token) => token + 1), []);
  const [hudImmersive, setHudImmersive] = useState(false);

  useEffect(() => {
    if (loadingPhase !== "exiting") return;
    const hideTimer = window.setTimeout(() => setLoadingPhase("hidden"), 320);
    return () => window.clearTimeout(hideTimer);
  }, [loadingPhase]);

  return (
    <div data-party={partyOn ? "true" : "false"} data-party-dancing={partyDancing ? "true" : "false"} data-phase={phase} data-view={phase === "inside" && freeView ? "free" : "seat"} data-scene-available={sceneAvailable} data-tv-on={tvOn ? "true" : "false"} className="bus-app fixed inset-0 h-dvh w-screen overflow-hidden select-none bg-[#79c2ff] text-white">
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {toast ? [toast.badge, toast.text, toast.sub].filter(Boolean).join(". ") : ""}
      </div>
      <Scene
        letterShortcutsEnabled={preferences.letterShortcutsEnabled}
        graphicsSettings={preferences.graphicsSettings}
        onTelemetryChange={setGraphicsTelemetry}
        phase={phase}
        freeView={phase === "inside" && freeView}
        headlights={headlights}
        hornPulse={hornPulse}
        partyOn={partyOn}
        partyDancing={partyDancing}
        tvOn={tvOn}
        onVideoPlaybackChange={setBusVideoPlaying}
        worldRef={worldRef}
        onArrived={onArrived}
        passengerCount={effectiveCount}
        seatCapacity={seatCapacity}
        initialStatsReady={count !== null}
        vacantSeatRanges={vacantSeatRanges}
        currentSeatRow={seatRow}
        currentSeatColumn={effectiveSeatColumn}
        isMutedForFullscreen={theoryVideoPlaying}
        uiPaused={sceneModalOpen}
        messagesBackdrop={directory.showMessages}
        hasEntered={hasEntered}
        boardingPending={joining}
        boardingFromSeat={boardingFromSeat}
        passengerProfiles={passengerProfiles}
        profileRevision={profileRevision}
        currentPassengerSeatIndex={currentPassengerSeatIndex}
        currentPassengerName={profile.savedProfile.name}
        currentPassengerAvatarId={profile.savedAvatarId}
        onPassengerSelect={selectPassenger}
        modeOverride={manualDayNight}
        resetViewToken={resetViewToken}
        onAvailabilityChange={setSceneAvailable}
        onReadyChange={setSceneReady}
        onLoadProgress={setSceneProgress}
        onReadTheory={openTheoryModal}
      />

      <BusHud
        hasSavedPlace={currentPassengerSeatIndex !== null}
        entryNumber={effectiveEntryNumber}
        openPlaceModal={openPlaceModal}
        openAvatarModal={profile.openAvatarModal}
        phase={phase}
        phaseEpoch={phaseEpoch}
        freeView={freeView}
        toggleFreeView={toggleFreeView}
        hidden={overlayOpen || loadingPhase !== "hidden"}
        sceneAvailable={sceneAvailable}
        toast={toast}
        onDismissToast={dismissToast}
        onPauseToast={pauseToast}
        onResumeToast={resumeToast}
        passengerManifestButtonRef={passengerManifestButtonRef}
        statsLoadError={statsLoadError}
        count={count}
        numRows={numRows}
        theoryAgeInDays={theoryAgeInDays}
        isNight={isNight}
        manualDayNight={manualDayNight}
        speedMultiplier={speedMultiplier}
        exteriorControlsVisible={exteriorControlsVisible}
        interiorControlsVisible={interiorControlsVisible}
        headlights={headlights}
        tvOn={tvOn}
        joining={joining}
        partyOn={partyOn}
        toggleParty={toggleParty}
        busy={busy}
        setShowTheoryModal={setShowTheoryModal}
        setShowTheoryAge={setShowTheoryAge}
        graphicsSettings={preferences.graphicsSettings}
        graphicsTelemetry={graphicsTelemetry}
        onSelectGraphicsPreset={preferences.selectGraphicsPreset}
        onUpdateGraphicsSettings={preferences.updateGraphicsSettings}
        onResetGraphicsSettings={preferences.resetGraphicsSettings}
        setStatsLoadError={setStatsLoadError}
        setStatsRetryToken={setStatsRetryToken}
        onImmersiveChange={setHudImmersive}
        toggleTv={toggleTv}
        openPassengerManifest={openPassengerManifest}
        toggleDayNight={toggleDayNight}
        decelerateBus={decelerateBus}
        accelerateBus={accelerateBus}
        toggleHeadlights={toggleHeadlights}
        honk={honk}
        enterBus={handleEnterBus}
        openProfileModal={openProfileModal}
        exitBus={exitBus}
        resetView={resetView}
        bgmPlaying={bgmPlaying}
        toggleBgm={toggleBgm}
        bgmVolume={bgmVolume}
        setBgmVolume={handleSetBgmVolume}
      />

      <BusSeatNav
        visible={phase === "inside" && !overlayOpen && loadingPhase === "hidden" && !hudImmersive}
        seatRow={seatRow}
        seatColumn={effectiveSeatColumn}
        numRows={numRows}
        setSeatRow={handleMoveSeatRow}
        setSeatColumn={handleMoveSeatColumn}
      />

      {/* Lecteur de musique de fond (Howard Harper-Barnes - Life in Pieces) */}
      <BackgroundMusicPlayer
        playing={bgmPlaying}
        partyOn={partyOn}
        onPartyPlaybackError={stopParty}
        onPlayingChange={setBgmPlaying}
        onPlaybackError={handleMusicError}
        suspendedForVideo={theoryVideoPlaying}
        volume={bgmVolume}
      />

      {/* Modal interactif complet de la théorie des Fous du Bus */}
      <BusHelpModal
        isOpen={showHelp}
        onClose={() => setShowHelp(false)}
        letterShortcutsEnabled={preferences.letterShortcutsEnabled}
        setLetterShortcutsEnabled={preferences.setLetterShortcutsEnabled}
      />
      <TheoryModal
        isOpen={showTheoryModal}
        onVideoPlaybackChange={setTheoryVideoPlaying}
        onClose={() => setShowTheoryModal(false)}
      />
      {showPlaceModal && (
        <ManagePlaceModal
          inside={phase === "inside"}
          entryNumber={effectiveEntryNumber}
          joinedAt={profile.savedProfile.joinedAt}
          onClose={() => setShowPlaceModal(false)}
          onEditName={() => { setShowPlaceModal(false); openProfileModal("name"); }}
          onEditComment={() => { setShowPlaceModal(false); openProfileModal("comment"); }}
          hasComment={Boolean(profile.savedProfile.comment)}
          onExit={() => { setShowPlaceModal(false); exitBus(); }}
          onDelete={leaveBusPermanently}
        />
      )}
      {loadingPhase === "hidden" && (
        <PassengerDialogs profile={profile} directory={directory} count={count} numRows={numRows} currentSeatIndex={currentPassengerSeatIndex} onSubmitOnboarding={handleSubmitOnboarding} />
      )}
      {profile.showAvatarModal && <AvatarSelectionModal avatarId={profile.savedAvatarId} seatIndex={currentPassengerSeatIndex} hasRegisteredPlace={currentPassengerSeatIndex !== null}
        saving={profile.profileSaving} error={profile.avatarError} onClose={profile.closeAvatarModal}
        onChoose={avatarId => void profile.submitAvatar(avatarId)} />}
      <TheoryAgeModal isOpen={showTheoryAge} onClose={() => setShowTheoryAge(false)} />
      {loadingPhase !== "hidden" && <BusLoadingScreen exiting={loadingPhase === "exiting"} progress={loadingProgress} />}
    </div>
  );
}
