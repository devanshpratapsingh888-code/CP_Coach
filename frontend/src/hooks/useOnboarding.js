import { useState, useEffect } from 'react';

/**
 * Custom hook to manage the onboarding flow state and data fetching.
 * Checks localStorage key: `onboarding_complete_[handle]` to gate onboarding.
 */
export default function useOnboarding(handle, onComplete) {
  const [shouldShow, setShouldShow] = useState(false);
  const [track, setTrack] = useState(null);
  const [onboardingData, setOnboardingData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!handle) {
      setShouldShow(false);
      setTrack(null);
      setOnboardingData(null);
      return;
    }

    const key = `onboarding_complete_${handle}`;
    const completed = localStorage.getItem(key) === 'true';

    if (completed) {
      setShouldShow(false);
      setTrack(null);
      setOnboardingData(null);
      return;
    }

    // Onboarding is needed
    setShouldShow(true);
    setLoading(true);
    setError(null);

    fetch(`http://localhost:5000/api/onboarding/${encodeURIComponent(handle)}`)
      .then(res => {
        if (!res.ok) {
          throw new Error('Failed to load onboarding metrics');
        }
        return res.json();
      })
      .then(data => {
        setOnboardingData(data);
        setTrack(data.track);
      })
      .catch(err => {
        console.error('Onboarding data fetch error:', err);
        setError(err.message);
        // Fallback: Default to beginner track
        setTrack('beginner');
      })
      .finally(() => {
        setLoading(false);
      });
  }, [handle]);

  const completeOnboarding = (target = 'dashboard') => {
    if (handle) {
      localStorage.setItem(`onboarding_complete_${handle}`, 'true');
    }
    setShouldShow(false);
    if (onComplete) {
      onComplete(track, target);
    }
  };

  const skipOnboarding = () => {
    if (handle) {
      localStorage.setItem(`onboarding_complete_${handle}`, 'true');
    }
    setShouldShow(false);
    if (onComplete) {
      onComplete(track, 'dashboard');
    }
  };

  return {
    shouldShow,
    track,
    onboardingData,
    loading,
    error,
    completeOnboarding,
    skipOnboarding
  };
}
