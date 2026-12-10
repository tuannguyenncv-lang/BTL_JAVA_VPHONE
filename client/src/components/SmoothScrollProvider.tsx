import React, { createContext, useCallback, useContext, useEffect, useRef } from 'react';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { useCustomerAuth } from '../context/CustomerAuthContext';

interface SmoothScrollContextValue {
  scrollToTarget: (target: string | number) => void;
}

const SmoothScrollContext = createContext<SmoothScrollContextValue>({
  scrollToTarget: () => {},
});

interface SmoothScrollProviderProps {
  children: React.ReactNode;
  disabled?: boolean;
  paused?: boolean;
}

export function SmoothScrollProvider({
  children,
  disabled = false,
  paused = false,
}: SmoothScrollProviderProps) {
  const lenisRef = useRef<Lenis | null>(null);
  const { isAuthModalOpen, isAccountModalOpen } = useCustomerAuth();
  const effectivePaused = paused || isAuthModalOpen || isAccountModalOpen;

  useEffect(() => {
    if (disabled) {
      if (lenisRef.current) {
        lenisRef.current.destroy();
        lenisRef.current = null;
      }
      return;
    }

    const lenis = new Lenis({
      lerp: 0.065,
      smoothWheel: true,
      wheelMultiplier: 1.0,
      touchMultiplier: 1.4,
      syncTouch: true,
      autoRaf: true,
      autoResize: true,
      respectReducedMotion: false,
    });

    lenisRef.current = lenis;

    return () => {
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [disabled]);

  useEffect(() => {
    const lenis = lenisRef.current;
    if (!lenis) return;
    if (effectivePaused) {
      lenis.stop();
    } else {
      lenis.start();
    }
  }, [effectivePaused]);

  const scrollToTarget = useCallback((target: string | number) => {
    const lenis = lenisRef.current;
    if (lenis) {
      lenis.scrollTo(target, {
        offset: typeof target === 'string' ? -72 : 0,
        duration: 1.15,
      });
      return;
    }

    if (typeof target === 'number') {
      window.scrollTo({ top: target, behavior: 'smooth' });
      return;
    }

    const el = document.querySelector(target);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  return (
    <SmoothScrollContext.Provider value={{ scrollToTarget }}>
      {children}
    </SmoothScrollContext.Provider>
  );
}

export function useSmoothScroll() {
  return useContext(SmoothScrollContext);
}
