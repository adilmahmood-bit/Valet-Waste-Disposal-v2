"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { IconChevronLeft, IconChevronRight, IconPlayerPause, IconPlayerPlay } from "@tabler/icons-react";

const SPEED = 30; // pixels per second
const REST = 3000; // wait this long after someone scrolls by hand before drifting again

const REDUCED = "(prefers-reduced-motion: reduce)";
const subscribe = (cb: () => void) => {
  const mq = matchMedia(REDUCED);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

// A sideways strip that drifts slowly forever. `children` are the <li> cards and `copy` is the same
// cards again (hidden from screen readers), so jumping back by one set is invisible. It is a normal
// scroller, so swiping still works. It holds still on hover, touch, keyboard focus, when off screen,
// and for people whose device asks for less motion (they can still press play).
export default function PhotoLoop({ label, header, children, copy }: { label: string; header: ReactNode; children: ReactNode; copy: ReactNode }) {
  const list = useRef<HTMLUListElement>(null);
  const restUntil = useRef(0);
  const reduced = useSyncExternalStore(subscribe, () => matchMedia(REDUCED).matches, () => false);
  const [choice, setChoice] = useState<boolean | null>(null);
  const playing = choice ?? !reduced;

  // Width of one full set of cards, gaps included.
  const setWidth = (el: HTMLElement) => {
    const cards = el.children;
    return (cards[cards.length / 2] as HTMLElement).offsetLeft - (cards[0] as HTMLElement).offsetLeft;
  };

  useEffect(() => {
    const el = list.current;
    if (!el) return;
    let frame = 0;
    let last = 0;
    let pos = el.scrollLeft; // kept here because browsers may round scrollLeft
    let hover = false;
    let touching = false;
    const rest = () => { restUntil.current = performance.now() + REST; };

    const tick = (now: number) => {
      const dt = Math.min(now - last, 100);
      last = now;
      if (hover || touching || now < restUntil.current || el.matches(":focus-visible")) {
        pos = el.scrollLeft;
      } else {
        const width = setWidth(el);
        pos += (SPEED * dt) / 1000;
        if (pos >= width) pos -= width;
        el.scrollLeft = pos;
      }
      frame = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry.isIntersecting && playing) {
        last = performance.now();
        pos = el.scrollLeft;
        frame = requestAnimationFrame(tick);
      }
    });
    io.observe(el);

    // Scrolling by hand past either end carries on into the other set.
    const onScroll = () => {
      const width = setWidth(el);
      if (el.scrollLeft <= 0) el.scrollLeft += width;
      else if (el.scrollLeft >= el.scrollWidth - el.clientWidth - 1) el.scrollLeft -= width;
    };
    const enter = (e: PointerEvent) => { if (e.pointerType === "mouse") hover = true; };
    const leave = () => { hover = false; };
    const touchStart = () => { touching = true; };
    const touchEnd = () => { touching = false; rest(); };

    el.addEventListener("scroll", onScroll, { passive: true });
    el.addEventListener("wheel", rest, { passive: true });
    el.addEventListener("pointerenter", enter);
    el.addEventListener("pointerleave", leave);
    el.addEventListener("touchstart", touchStart, { passive: true });
    el.addEventListener("touchend", touchEnd);
    el.addEventListener("touchcancel", touchEnd);
    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      el.removeEventListener("scroll", onScroll);
      el.removeEventListener("wheel", rest);
      el.removeEventListener("pointerenter", enter);
      el.removeEventListener("pointerleave", leave);
      el.removeEventListener("touchstart", touchStart);
      el.removeEventListener("touchend", touchEnd);
      el.removeEventListener("touchcancel", touchEnd);
    };
  }, [playing]);

  const step = (dir: 1 | -1) => {
    const el = list.current;
    if (!el) return;
    restUntil.current = performance.now() + REST;
    const card = (el.children[1] as HTMLElement).offsetLeft - (el.children[0] as HTMLElement).offsetLeft;
    const width = setWidth(el);
    // Move to the matching spot in the other set first, so there is always room to slide.
    if (dir < 0 && el.scrollLeft <= card) el.scrollLeft += width;
    if (dir > 0 && el.scrollLeft >= width) el.scrollLeft -= width;
    el.scrollBy({ left: dir * card, behavior: reduced ? "auto" : "smooth" });
  };

  const button = "grid size-11 place-items-center rounded-full border border-slate-300 bg-white text-res-navy hover:border-res-teal hover:text-res-teal-dark";
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>{header}</div>
        <div className="flex gap-2">
          <button type="button" className={button} aria-label="Previous photo" onClick={() => step(-1)}><IconChevronLeft size={20} aria-hidden="true" /></button>
          <button type="button" className={button} aria-label={playing ? "Pause the moving photos" : "Play the moving photos"} onClick={() => setChoice(!playing)}>
            {playing ? <IconPlayerPause size={20} aria-hidden="true" /> : <IconPlayerPlay size={20} aria-hidden="true" />}
          </button>
          <button type="button" className={button} aria-label="Next photo" onClick={() => step(1)}><IconChevronRight size={20} aria-hidden="true" /></button>
        </div>
      </div>
      <ul
        ref={list}
        tabIndex={0}
        aria-label={label}
        className="relative mt-3 -mx-4 px-4 pt-3 pb-10 -mb-6 flex gap-4 md:gap-6 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {children}
        {copy}
      </ul>
    </>
  );
}
