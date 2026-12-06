import { useState, useEffect, useRef } from 'react';

const MAX_PULL = 84;
const TRIGGER_DISTANCE = 56;
const HOLD_DISTANCE = 52;

function hasScrolledParent(target, boundaryEl) {
  let node = target;
  while (node && node !== boundaryEl) {
    if (node instanceof Element) {
      const style = window.getComputedStyle(node);
      const overflowY = style.overflowY;
      if (
        (overflowY === 'auto' || overflowY === 'scroll') &&
        node.scrollHeight > node.clientHeight &&
        node.scrollTop > 0
      ) {
        return true;
      }
    }
    node = node.parentElement;
  }
  return false;
}

export function usePullToRefresh(scrollRef, { enabled = true, onRefresh } = {}) {
  const [pullDistance, setPullDistance] = useState(0);
  const [status, setStatus] = useState('idle'); // 'idle' | 'pulling' | 'ready' | 'refreshing' | 'done'
  const [isDragging, setIsDragging] = useState(false);

  const gestureRef = useRef({
    tracking: false,
    decided: false,
    pulling: false,
    startX: 0,
    startY: 0,
    distance: 0,
  });
  const statusRef = useRef('idle');
  const onRefreshRef = useRef(onRefresh);
  const resetTimerRef = useRef(null);

  useEffect(() => {
    onRefreshRef.current = onRefresh;
  }, [onRefresh]);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const el = scrollRef?.current;
    if (!el || !enabled) {
      setPullDistance(0);
      setStatus('idle');
      setIsDragging(false);
      return;
    }

    const handleTouchStart = (e) => {
      if (e.touches.length !== 1) return;
      if (statusRef.current === 'refreshing' || statusRef.current === 'done') return;
      if (el.scrollTop > 1) return;
      if (hasScrolledParent(e.target, el)) return;

      gestureRef.current = {
        tracking: true,
        decided: false,
        pulling: false,
        startX: e.touches[0].clientX,
        startY: e.touches[0].clientY,
        distance: 0,
      };
    };

    const handleTouchMove = (e) => {
      const g = gestureRef.current;
      if (!g.tracking || e.touches.length !== 1) return;

      const dx = e.touches[0].clientX - g.startX;
      const dy = e.touches[0].clientY - g.startY;

      if (!g.decided) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        g.decided = true;
        if (dy <= 0 || Math.abs(dx) > Math.abs(dy) || el.scrollTop > 1) {
          g.tracking = false;
          return;
        }
        g.pulling = true;
        setIsDragging(true);
      }

      if (!g.pulling) return;

      if (dy <= 0) {
        g.distance = 0;
        setPullDistance(0);
        setStatus('idle');
        return;
      }

      if (e.cancelable) {
        e.preventDefault();
      }

      // Rubber-band resistance
      const nextDist = Math.min(MAX_PULL, Math.round(dy * 0.45));
      g.distance = nextDist;
      setPullDistance(nextDist);
      setStatus(nextDist >= TRIGGER_DISTANCE ? 'ready' : 'pulling');
    };

    const finishPull = async () => {
      const g = gestureRef.current;
      if (!g.tracking) return;
      const wasPulling = g.pulling;
      const finalDistance = g.distance;
      g.tracking = false;
      g.decided = false;
      g.pulling = false;
      g.distance = 0;
      setIsDragging(false);

      if (!wasPulling) return;

      if (finalDistance >= TRIGGER_DISTANCE) {
        setStatus('refreshing');
        setPullDistance(HOLD_DISTANCE);
        const startedAt = Date.now();
        try {
          if (typeof onRefreshRef.current === 'function') {
            await onRefreshRef.current();
          }
        } finally {
          const elapsed = Date.now() - startedAt;
          const minSpin = Math.max(0, 550 - elapsed);
          resetTimerRef.current = setTimeout(() => {
            setStatus('done');
            resetTimerRef.current = setTimeout(() => {
              setPullDistance(0);
              setStatus('idle');
            }, 500);
          }, minSpin);
        }
      } else {
        setPullDistance(0);
        setStatus('idle');
      }
    };

    el.addEventListener('touchstart', handleTouchStart, { passive: true });
    el.addEventListener('touchmove', handleTouchMove, { passive: false });
    el.addEventListener('touchend', finishPull, { passive: true });
    el.addEventListener('touchcancel', finishPull, { passive: true });

    return () => {
      el.removeEventListener('touchstart', handleTouchStart);
      el.removeEventListener('touchmove', handleTouchMove);
      el.removeEventListener('touchend', finishPull);
      el.removeEventListener('touchcancel', finishPull);
    };
  }, [scrollRef, enabled]);

  return {
    pullDistance,
    status,
    isDragging,
    progress: Math.min(1, pullDistance / TRIGGER_DISTANCE),
  };
}
