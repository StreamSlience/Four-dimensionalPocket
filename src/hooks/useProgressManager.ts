import { useState, useCallback } from 'react';

interface ProgressState {
  current: number;
  total: number;
  percentage: number;
  isActive: boolean;
  message?: string;
}

export const useProgressManager = () => {
  const [progressState, setProgressState] = useState<ProgressState>({
    current: 0,
    total: 0,
    percentage: 0,
    isActive: false
  });

  const increment = useCallback(() => {
    setProgressState(prevState => {
      const newCurrent = Math.min(prevState.current + 1, prevState.total);
      return {
        ...prevState,
        current: newCurrent,
        percentage: prevState.total > 0 ? Math.round((newCurrent / prevState.total) * 100) : 0
      };
    });
  }, []);

  const complete = useCallback(() => {
    setProgressState(prevState => ({
      ...prevState,
      current: prevState.total,
      percentage: 100,
      isActive: false
    }));
  }, []);

  const reset = useCallback(() => {
    setProgressState({
      current: 0,
      total: 0,
      percentage: 0,
      isActive: false
    });
  }, []);

  const init = useCallback((total: number) => {
    setProgressState({
      current: 0,
      total,
      percentage: 0,
      isActive: true
    });
  }, []);

  const updateMessage = useCallback((message: string) => {
    setProgressState(prevState => ({
      ...prevState,
      message
    }));
  }, []);

  return {
    ...progressState,
    increment,
    complete,
    reset,
    init,
    updateMessage
  };
};