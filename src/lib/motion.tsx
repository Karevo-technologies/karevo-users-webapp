/*
 * Motion components for the patient app, on the `motion` library; the shared
 * springs and hooks are in ./animation.ts.
 *
 * Everything respects the phone's "Reduce motion" setting (MotionConfig
 * reducedMotion="user"): movement is dropped and only fades remain.
 * Components use `m.*` (LazyMotion, strict) so only the features we load ship.
 */
import { animate, domMax, LazyMotion, m, MotionConfig, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { useEffect, type ReactNode } from "react";
import { spring } from "./animation";

export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={domMax} strict>
      <MotionConfig reducedMotion="user" transition={spring.snappy}>
        {children}
      </MotionConfig>
    </LazyMotion>
  );
}

/** A number that counts up to its value when it first shows (and on to each new value). */
export function CountUp({ value, className }: { value: number; className?: string }) {
  const reduce = useReducedMotion();
  const count = useMotionValue(reduce ? value : 0);
  const text = useTransform(count, (v) => Math.round(v).toLocaleString());
  useEffect(() => {
    if (reduce) {
      count.set(value);
      return;
    }
    const controls = animate(count, value, { type: "spring", visualDuration: 0.9, bounce: 0 });
    return () => controls.stop();
  }, [count, reduce, value]);
  // Screen readers get the final number once, not every step on the way.
  return (
    <span className={className}>
      <m.span aria-hidden>{text}</m.span>
      <span className="sr-only">{value.toLocaleString()}</span>
    </span>
  );
}
