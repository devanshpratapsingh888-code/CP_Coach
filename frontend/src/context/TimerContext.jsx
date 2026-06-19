import React, { createContext, useState, useEffect, useRef } from 'react';
import { getTimerDuration } from '../utils/timerConfig.js';

export const TimerContext = createContext(null);

export function TimerProvider({ children }) {
  const [isActive, setIsActive] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [problemName, setProblemName] = useState('');
  const [problemUrl, setProblemUrl] = useState('');
  const [problemRating, setProblemRating] = useState(0);
  const [problemTags, setProblemTags] = useState([]);
  const [contestId, setContestId] = useState('');
  const [index, setIndex] = useState('');
  const [taskId, setTaskId] = useState(null);
  const [totalSeconds, setTotalSeconds] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState(0);

  const intervalRef = useRef(null);

  const startIntervalLoop = () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = setInterval(() => {
      setRemainingSeconds(prev => {
        if (prev <= 1) {
          clearInterval(intervalRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const startTimer = (problemData) => {
    const { name, url, rating, tags, contestId: cId, index: idx, taskId: tId } = problemData;
    const duration = getTimerDuration(rating);

    // Clear any existing interval
    if (intervalRef.current) clearInterval(intervalRef.current);

    setProblemName(name);
    setProblemUrl(url);
    setProblemRating(rating);
    setProblemTags(tags || []);
    setContestId(cId);
    setIndex(idx);
    setTaskId(tId || null);
    setTotalSeconds(duration);

    // Check if there is a saved progress in localStorage
    const savedTime = localStorage.getItem(`timer_${cId}_${idx}`);
    const initialRemaining = savedTime !== null ? parseInt(savedTime, 10) : duration;
    
    setRemainingSeconds(initialRemaining);
    setIsActive(true);
    setIsPaused(false);

    // Save active metadata to localStorage
    const activeData = {
      name,
      url,
      rating,
      tags,
      contestId: cId,
      index: idx,
      taskId: tId || null,
      totalSeconds: duration,
      isPaused: false
    };
    localStorage.setItem('active_timer_problem', JSON.stringify(activeData));

    if (initialRemaining > 0) {
      startIntervalLoop();
    }
  };

  const pauseTimer = () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    setIsPaused(true);

    const saved = localStorage.getItem('active_timer_problem');
    if (saved) {
      try {
        const data = JSON.parse(saved);
        data.isPaused = true;
        localStorage.setItem('active_timer_problem', JSON.stringify(data));
      } catch (e) {
        // ignore
      }
    }
  };

  const resumeTimer = () => {
    setIsPaused(false);

    const saved = localStorage.getItem('active_timer_problem');
    if (saved) {
      try {
        const data = JSON.parse(saved);
        data.isPaused = false;
        localStorage.setItem('active_timer_problem', JSON.stringify(data));
      } catch (e) {
        // ignore
      }
    }

    if (remainingSeconds > 0) {
      startIntervalLoop();
    }
  };

  const stopTimer = () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = null;

    localStorage.removeItem('active_timer_problem');
    if (contestId && index) {
      localStorage.removeItem(`timer_${contestId}_${index}`);
    }

    setIsActive(false);
    setIsPaused(false);
    setProblemName('');
    setProblemUrl('');
    setProblemRating(0);
    setProblemTags([]);
    setContestId('');
    setIndex('');
    setTaskId(null);
    setTotalSeconds(0);
    setRemainingSeconds(0);
  };

  // Persist remaining time to localStorage every tick
  useEffect(() => {
    if (isActive && contestId && index) {
      localStorage.setItem(`timer_${contestId}_${index}`, remainingSeconds.toString());
    }
  }, [remainingSeconds, isActive, contestId, index]);

  // Restore active timer on mount
  useEffect(() => {
    const saved = localStorage.getItem('active_timer_problem');
    if (saved) {
      try {
        const data = JSON.parse(saved);
        setProblemName(data.name);
        setProblemUrl(data.url);
        setProblemRating(data.rating);
        setProblemTags(data.tags || []);
        setContestId(data.contestId);
        setIndex(data.index);
        setTaskId(data.taskId || null);
        setTotalSeconds(data.totalSeconds);

        const savedTime = localStorage.getItem(`timer_${data.contestId}_${data.index}`);
        const rem = savedTime !== null ? parseInt(savedTime, 10) : data.totalSeconds;
        setRemainingSeconds(rem);

        setIsActive(true);
        setIsPaused(data.isPaused || false);

        if (!data.isPaused && rem > 0) {
          if (intervalRef.current) clearInterval(intervalRef.current);
          intervalRef.current = setInterval(() => {
            setRemainingSeconds(prev => {
              if (prev <= 1) {
                clearInterval(intervalRef.current);
                return 0;
              }
              return prev - 1;
            });
          }, 1000);
        }
      } catch (e) {
        console.error("Failed to restore timer from localStorage", e);
      }
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  const elapsedSeconds = totalSeconds - remainingSeconds;
  const percentRemaining = totalSeconds > 0 ? (remainingSeconds / totalSeconds) * 100 : 0;

  const value = {
    isActive,
    isPaused,
    problemName,
    problemUrl,
    problemRating,
    problemTags,
    contestId,
    index,
    taskId,
    totalSeconds,
    remainingSeconds,
    elapsedSeconds,
    percentRemaining,
    startTimer,
    pauseTimer,
    resumeTimer,
    stopTimer
  };

  return (
    <TimerContext.Provider value={value}>
      {children}
    </TimerContext.Provider>
  );
}
