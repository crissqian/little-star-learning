import { useEffect, useState, useCallback, useRef } from 'react';
import type { AppState } from '@/types';
import { todayStr } from '@/lib/defaultState';
import { weekLabel } from '@/lib/defaultState';
import { subscribeState, initState, getStoredFamilyCode, setConflictHandler, updateState, peekLocalCache } from '@/lib/syncEngine';

export function useAppState(): [AppState | null, (updater: (s: AppState) => void) => void, boolean, () => void] {
  const [state, setState] = useState<AppState | null>(null);
  const [loading, setLoading] = useState(true);
  const [initTick, setInitTick] = useState(0);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    const code = getStoredFamilyCode();

    if (!code || !/^[A-Z0-9]{8}$/.test(code)) {
      setLoading(false);
      return;
    }

    // 本机已有缓存就先用缓存秒开，云端结果到了再覆盖，
    // 这样断网/弱网时小朋友点开 App 不会一直卡在「加载中」。
    const cached = peekLocalCache();
    if (cached) {
      setState(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }

    // Subscribe to sync engine state changes
    const unsub = subscribeState((s) => {
      if (mountedRef.current) {
        setState(s);
        setLoading(false);
      }
    });

    // Init from cloud
    initState(code).then((s) => {
      if (mountedRef.current) {
        setState(s);
        setLoading(false);
      }
    }).catch(() => {
      if (mountedRef.current) {
        setLoading(false);
      }
    });

    // Conflict handler — cloud wins, banner shown by App
    setConflictHandler(() => {
      // The sync engine already replaced local state with remote.
      // App.tsx shows a banner via hasConflict().
    });

    return () => {
      mountedRef.current = false;
      unsub();
    };
  }, [initTick]);

  // Allow external trigger to re-init (after family code entry)
  const reinit = useCallback(() => {
    setLoading(true);
    setInitTick((t) => t + 1);
  }, []);

  const update = useCallback((updater: (s: AppState) => void) => {
    updateState(updater);
  }, []);

  return [state, update, loading, reinit];
}

export function awardStars(amount: number) {
  updateState((s) => {
    s.stars = Math.max(0, s.stars + amount);
    const today = todayStr();
    let rec = s.answerRecords.find((r) => r.date === today);
    if (!rec) {
      rec = { date: today, correct: 0, wrong: 0, starsEarned: 0, starsLost: 0 };
      s.answerRecords.push(rec);
    }
    if (amount > 0) rec.starsEarned += amount;
    else rec.starsLost += Math.abs(amount);
  });
}

export type LearningSubject = 'chinese' | 'reading' | 'english' | 'math';

export const DAILY_SUBJECT_STAR_CAPS: Record<LearningSubject, number> = {
  chinese: 10,
  reading: 5,
  english: 5,
  math: 10,
};
export const DAILY_LEARNING_STAR_CAP = 30;
export const WEEKLY_LEARNING_STAR_CAP = 200;

export function getWeekLearningStars(state: AppState, week = weekLabel()): number {
  return state.answerRecords
    .filter((r) => weekLabel(new Date(`${r.date}T12:00:00Z`)) === week)
    .reduce((sum, r) => sum + (r.learningStarsEarned ?? 0), 0);
}

export function recordAnswer(correct: boolean, starReward: number, subject: LearningSubject, penalizeWrong = true) {
  updateState((s) => {
    const today = todayStr();
    let rec = s.answerRecords.find((r) => r.date === today);
    if (!rec) {
      rec = { date: today, correct: 0, wrong: 0, starsEarned: 0, starsLost: 0, learningStarsEarned: 0, starsBySubject: {} };
      s.answerRecords.push(rec);
    }
    if (correct) {
      rec.correct += 1;
      const bySubject = rec.starsBySubject ?? (rec.starsBySubject = {});
      const subjectEarned = bySubject[subject] ?? 0;
      const dayEarned = rec.learningStarsEarned ?? 0;
      const weekEarned = getWeekLearningStars(s);
      const eligible = Math.max(0, Math.min(
        starReward,
        DAILY_SUBJECT_STAR_CAPS[subject] - subjectEarned,
        DAILY_LEARNING_STAR_CAP - dayEarned,
        WEEKLY_LEARNING_STAR_CAP - weekEarned,
      ));
      s.stars += eligible;
      rec.starsEarned += eligible;
      rec.learningStarsEarned = dayEarned + eligible;
      bySubject[subject] = subjectEarned + eligible;
    } else {
      rec.wrong += 1;
      if (penalizeWrong) {
        s.stars = Math.max(0, s.stars - 1);
        rec.starsLost += 1;
      }
    }
  });
}

