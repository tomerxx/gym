import { useEffect, useState } from 'react';

/** האם האלמנט על המסך או קרוב אליו. חוסך זיכרון ואנימציות ברשימות ארוכות. */
export function useNearViewport(ref) {
  const [near, setNear] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => setNear(entries[entries.length - 1].isIntersecting),
      { rootMargin: '400px' }
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ref]);

  return near;
}
