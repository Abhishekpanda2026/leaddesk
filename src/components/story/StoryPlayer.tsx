'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
} from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  X,
} from 'lucide-react';
import { Scene00 } from '@/components/story/scenes/Scene00';
import { Scene01 } from '@/components/story/scenes/Scene01';
import { Scene02 } from '@/components/story/scenes/Scene02';
import { Scene03 } from '@/components/story/scenes/Scene03';
import { Scene04 } from '@/components/story/scenes/Scene04';
import { Scene05 } from '@/components/story/scenes/Scene05';
import { Scene06 } from '@/components/story/scenes/Scene06';
import { Scene07 } from '@/components/story/scenes/Scene07';
import { Scene08 } from '@/components/story/scenes/Scene08';
import { Scene09 } from '@/components/story/scenes/Scene09';
import { Scene10 } from '@/components/story/scenes/Scene10';
import { Scene11 } from '@/components/story/scenes/Scene11';
import { Scene12 } from '@/components/story/scenes/Scene12';
import { Scene13 } from '@/components/story/scenes/Scene13';
import { Scene14 } from '@/components/story/scenes/Scene14';
import {
  STORY_SCENES,
  STORY_UI_COPY,
  type StoryLanguage,
} from '@/lib/story/content';
import { trackStoryEvent } from '@/lib/story/events';

interface StoryPlayerProps {
  isDemoTenant?: boolean;
  isLoggedInApp?: boolean;
  onClose?: () => void;
}

const SCENE_COMPONENTS: Record<string, ComponentType> = {
  'scene-0': Scene00,
  'scene-1': Scene01,
  'scene-2': Scene02,
  'scene-3': Scene03,
  'scene-4': Scene04,
  'scene-5': Scene05,
  'scene-6': Scene06,
  'scene-7': Scene07,
  'scene-8': Scene08,
  'scene-9': Scene09,
  'scene-10': Scene10,
  'scene-11': Scene11,
  'scene-12': Scene12,
  'scene-13': Scene13,
};

export function StoryPlayer({
  isDemoTenant = false,
  isLoggedInApp = false,
  onClose,
}: StoryPlayerProps) {
  const prefersReducedMotion = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(!prefersReducedMotion);
  const [language, setLanguage] = useState<StoryLanguage>('hinglish');
  const [progress, setProgress] = useState(0);
  const completedRef = useRef(false);
  const startedRef = useRef(false);

  const currentScene = STORY_SCENES[index] ?? STORY_SCENES[0];
  const isFinalScene = currentScene.id === 'scene-14';
  const totalScenes = STORY_SCENES.length;

  useEffect(() => {
    if (!startedRef.current) {
      startedRef.current = true;
      trackStoryEvent({
        event: 'story_started',
        sceneId: STORY_SCENES[0].id,
      });
    }
  }, []);

  useEffect(() => {
    trackStoryEvent({
      event: 'scene_viewed',
      sceneId: currentScene.id,
      meta: { index },
    });

    if (isFinalScene && !completedRef.current) {
      completedRef.current = true;
      trackStoryEvent({
        event: 'story_completed',
        sceneId: currentScene.id,
      });
    }
  }, [currentScene.id, index, isFinalScene]);

  const goTo = useCallback(
    (nextIndex: number) => {
      const clamped = Math.max(0, Math.min(totalScenes - 1, nextIndex));
      setIndex(clamped);
      setProgress(0);
    },
    [totalScenes]
  );

  const handleNext = useCallback(() => {
    if (index < totalScenes - 1) {
      goTo(index + 1);
    }
  }, [goTo, index, totalScenes]);

  const handlePrev = useCallback(() => {
    if (index > 0) {
      goTo(index - 1);
    }
  }, [goTo, index]);

  const handleReplay = useCallback(() => {
    completedRef.current = false;
    setIndex(0);
    setProgress(0);
    setIsPlaying(!prefersReducedMotion);
    trackStoryEvent({ event: 'story_started', sceneId: STORY_SCENES[0].id });
  }, [prefersReducedMotion]);

  const handleSkipOrClose = useCallback(() => {
    if (!completedRef.current && index < totalScenes - 1) {
      trackStoryEvent({
        event: 'story_closed_early',
        sceneId: currentScene.id,
        meta: { index },
      });
    }
    if (onClose) {
      onClose();
    } else {
      goTo(totalScenes - 1);
    }
  }, [currentScene.id, goTo, index, onClose, totalScenes]);

  // Pause when browser tab is hidden
  useEffect(() => {
    function onVisibilityChange() {
      if (document.visibilityState === 'hidden') {
        setIsPlaying(false);
      }
    }
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () =>
      document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);

  // Auto-advance timer (disabled on reduced motion and final scene)
  useEffect(() => {
    if (
      !isPlaying ||
      prefersReducedMotion ||
      isFinalScene ||
      currentScene.durationMs <= 0
    ) {
      return;
    }

    const stepMs = 50;
    const duration = currentScene.durationMs;
    const timer = window.setInterval(() => {
      setProgress((prev) => {
        const next = prev + stepMs / duration;
        if (next >= 1) {
          window.clearInterval(timer);
          setIndex((curr) => Math.min(totalScenes - 1, curr + 1));
          return 0;
        }
        return next;
      });
    }, stepMs);

    return () => window.clearInterval(timer);
  }, [
    currentScene.durationMs,
    isFinalScene,
    isPlaying,
    prefersReducedMotion,
    totalScenes,
  ]);

  // Keyboard navigation
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        if (!isFinalScene && !prefersReducedMotion) {
          setIsPlaying((prev) => !prev);
        }
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      } else if (e.key === 'Escape' && onClose) {
        e.preventDefault();
        handleSkipOrClose();
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleNext,
    handlePrev,
    handleSkipOrClose,
    isFinalScene,
    onClose,
    prefersReducedMotion,
  ]);

  const ActiveSceneComponent = useMemo(() => {
    return SCENE_COMPONENTS[currentScene.id] ?? Scene00;
  }, [currentScene.id]);

  return (
    <div
      className="mx-auto flex w-full max-w-4xl flex-col gap-3 rounded-3xl border border-zinc-200 bg-gradient-to-b from-zinc-50 to-white p-3 text-zinc-900 shadow-xl sm:p-5"
      role="region"
      aria-label="LeadDesk Story Player"
    >
      {/* Segmented progress bar */}
      <div
        className="grid gap-1"
        style={{
          gridTemplateColumns: `repeat(${totalScenes}, minmax(0, 1fr))`,
        }}
        aria-label={`Scene ${index + 1} of ${totalScenes}`}
      >
        {STORY_SCENES.map((scene, i) => {
          const fillPct =
            i < index ? 100 : i === index ? (isFinalScene ? 100 : progress * 100) : 0;
          return (
            <button
              key={scene.id}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`Jump to ${scene.title[language]}`}
              className="h-1.5 overflow-hidden rounded-full bg-zinc-200"
            >
              <div
                className="h-full rounded-full bg-emerald-600 transition-[width] duration-75"
                style={{ width: `${fillPct}%` }}
              />
            </button>
          );
        })}
      </div>

      {/* Top controls bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-zinc-900 px-2.5 py-0.5 text-[11px] font-bold text-white">
            {index + 1} / {totalScenes}
          </span>
          <span className="text-xs font-bold text-zinc-800 sm:text-sm">
            {currentScene.title[language]}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Language toggle */}
          <div
            className="inline-flex rounded-lg border border-zinc-200 bg-zinc-100 p-0.5 text-[11px] font-semibold"
            role="group"
            aria-label="Caption language"
          >
            <button
              type="button"
              onClick={() => setLanguage('hinglish')}
              className={`rounded-md px-2 py-1 transition ${
                language === 'hinglish'
                  ? 'bg-white text-zinc-900 shadow-2xs'
                  : 'text-zinc-500 hover:text-zinc-800'
              }`}
            >
              {STORY_UI_COPY.controls.hinglish}
            </button>
            <button
              type="button"
              onClick={() => setLanguage('english')}
              className={`rounded-md px-2 py-1 transition ${
                language === 'english'
                  ? 'bg-white text-zinc-900 shadow-2xs'
                  : 'text-zinc-500 hover:text-zinc-800'
              }`}
            >
              {STORY_UI_COPY.controls.english}
            </button>
          </div>

          <button
            type="button"
            onClick={handleSkipOrClose}
            aria-label={onClose ? STORY_UI_COPY.controls.close : STORY_UI_COPY.controls.skip}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100"
          >
            <span>{STORY_UI_COPY.controls.skip}</span>
            {onClose ? <X className="size-3.5" /> : null}
          </button>
        </div>
      </div>

      {/* Main Stage: portrait phone on mobile, centered frame + caption beside on desktop */}
      <div className="grid grid-cols-1 items-center gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,320px)]">
        <div className="relative flex justify-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentScene.id}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
              className="w-full"
            >
              {isFinalScene ? (
                <Scene14
                  isDemoTenant={isDemoTenant}
                  isLoggedInApp={isLoggedInApp}
                  onExploreDashboard={onClose}
                />
              ) : (
                <ActiveSceneComponent />
              )}
            </motion.div>
          </AnimatePresence>

          {/* Left / Right tap zones on animated scenes */}
          {!isFinalScene ? (
            <>
              <button
                type="button"
                onClick={handlePrev}
                disabled={index === 0}
                aria-label="Previous scene"
                className="absolute inset-y-0 left-0 w-1/4 cursor-pointer bg-transparent disabled:cursor-default"
              />
              <button
                type="button"
                onClick={handleNext}
                aria-label="Next scene"
                className="absolute inset-y-0 right-0 w-1/4 cursor-pointer bg-transparent"
              />
            </>
          ) : null}
        </div>

        {/* Caption & Controls */}
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
              {language === 'hinglish' ? 'Hinglish' : 'English'}
            </p>
            <p
              aria-live="polite"
              className="mt-1.5 text-sm font-medium leading-relaxed text-zinc-900 sm:text-base"
            >
              {currentScene.caption[language]}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-zinc-100">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handlePrev}
                disabled={index === 0}
                aria-label={STORY_UI_COPY.controls.previous}
                className="inline-flex h-10 items-center justify-center rounded-xl border border-zinc-200 bg-white px-3 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 disabled:opacity-40"
              >
                <ChevronLeft className="size-4" />
                <span>{STORY_UI_COPY.controls.previous}</span>
              </button>

              {!isFinalScene && !prefersReducedMotion ? (
                <button
                  type="button"
                  onClick={() => setIsPlaying((p) => !p)}
                  aria-label={
                    isPlaying
                      ? STORY_UI_COPY.controls.pause
                      : STORY_UI_COPY.controls.play
                  }
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-zinc-900 px-3.5 text-xs font-bold text-white hover:bg-zinc-800"
                >
                  {isPlaying ? (
                    <>
                      <Pause className="size-3.5" />
                      <span>{STORY_UI_COPY.controls.pause}</span>
                    </>
                  ) : (
                    <>
                      <Play className="size-3.5" />
                      <span>{STORY_UI_COPY.controls.play}</span>
                    </>
                  )}
                </button>
              ) : null}

              {isFinalScene ? (
                <button
                  type="button"
                  onClick={handleReplay}
                  aria-label={STORY_UI_COPY.controls.replay}
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-zinc-900 px-3.5 text-xs font-bold text-white hover:bg-zinc-800"
                >
                  <RotateCcw className="size-3.5" />
                  <span>{STORY_UI_COPY.controls.replay}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleNext}
                  aria-label={STORY_UI_COPY.controls.next}
                  className="inline-flex h-10 items-center justify-center rounded-xl border border-zinc-200 bg-white px-3 text-xs font-semibold text-zinc-800 hover:bg-zinc-50"
                >
                  <span>{STORY_UI_COPY.controls.next}</span>
                  <ChevronRight className="size-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
