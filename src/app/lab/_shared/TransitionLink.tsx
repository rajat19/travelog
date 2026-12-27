'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useLayoutEffect, type ComponentProps, type MouseEvent } from 'react';

// Resolves the in-flight view transition once the new route has committed.
let settle: (() => void) | null = null;

/**
 * next/link wrapped in document.startViewTransition, so elements sharing a
 * `view-transition-name` (the card photo and the hero photo) morph into each other.
 * Falls back to a normal navigation when the API is missing or motion is reduced.
 * ponytail: hand-rolled because next.config.ts is off-limits here; switch to
 * `experimental.viewTransition` + React <ViewTransition> when this graduates.
 */
export function TransitionLink({ href, onClick, ...rest }: ComponentProps<typeof Link>) {
  const router = useRouter();

  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    onClick?.(event);
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      typeof document.startViewTransition !== 'function' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    event.preventDefault();
    document.startViewTransition(
      () =>
        new Promise<void>((resolve) => {
          settle = resolve;
          router.push(href.toString());
        })
    );
  }

  return <Link href={href} onClick={handleClick} {...rest} />;
}

/** Mount once in the lab layout. */
export function TransitionSettler() {
  const pathname = usePathname();
  useLayoutEffect(() => {
    settle?.();
    settle = null;
  }, [pathname]);
  return null;
}
