"use client";

import { useEffect } from "react";

const revealSelector = "[data-studio-reveal]";

function visitTargets(node: Node, visit: (target: HTMLElement) => void) {
  if (!(node instanceof HTMLElement)) return;
  if (node.matches(revealSelector)) visit(node);
  node.querySelectorAll<HTMLElement>(revealSelector).forEach(visit);
}

export function StudioMotion() {
  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let press:
      | { pointerId: number; target: HTMLElement; animation: Animation }
      | undefined;

    function cancelPress() {
      press?.animation.cancel();
      press = undefined;
    }

    function startPress(event: PointerEvent) {
      if (
        event.pointerType !== "touch" ||
        !event.isPrimary ||
        preference.matches
      )
        return;
      if (!(event.target instanceof Element)) return;
      const control = event.target.closest<HTMLElement>("a, button, summary");
      if (!control || control.matches(":disabled, [aria-disabled='true']"))
        return;
      const target = control.closest<HTMLElement>(".studio-card") ?? control;
      const style = getComputedStyle(target);
      const scale = style.getPropertyValue("--studio-press-scale").trim();
      if (!scale) return;

      cancelPress();
      const animation = target.animate([{ scale: style.scale }, { scale }], {
        duration: 80,
        easing: "ease-out",
        fill: "forwards",
      });
      press = { pointerId: event.pointerId, target, animation };
    }

    function releasePress(event: PointerEvent) {
      if (!press || press.pointerId !== event.pointerId) return;
      const { target } = press;
      const scale = getComputedStyle(target).scale;
      cancelPress();
      if (!preference.matches && target.isConnected) {
        target.animate([{ scale }, { scale: "1" }], {
          duration: 200,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        });
      }
    }

    document.addEventListener("pointerdown", startPress, { passive: true });
    document.addEventListener("pointerup", releasePress);
    document.addEventListener("pointercancel", releasePress);
    preference.addEventListener("change", cancelPress);
    window.addEventListener("blur", cancelPress);
    return () => {
      document.removeEventListener("pointerdown", startPress);
      document.removeEventListener("pointerup", releasePress);
      document.removeEventListener("pointercancel", releasePress);
      preference.removeEventListener("change", cancelPress);
      window.removeEventListener("blur", cancelPress);
      cancelPress();
    };
  }, []);

  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;

    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const running = new Set<Animation>();
    let registered = new WeakSet<HTMLElement>();

    const observer = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, target } of entries) {
          if (!isIntersecting || preference.matches || !target.isConnected)
            continue;
          observer.unobserve(target);
          const animation = target.animate(
            [
              { opacity: 0.8, translate: "0 0.5rem" },
              { opacity: 1, translate: "0 0" },
            ],
            { duration: 320, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
          );
          running.add(animation);
          const release = () => {
            running.delete(animation);
          };
          animation.addEventListener("finish", release, { once: true });
          animation.addEventListener("cancel", release, { once: true });
        }
      },
      { rootMargin: "0px 0px -8px 0px" },
    );

    function register(target: HTMLElement) {
      if (registered.has(target)) return;
      registered.add(target);
      if (target.getBoundingClientRect().top < window.innerHeight) return;
      observer.observe(target);
    }

    const changes = new MutationObserver((records) => {
      for (const { addedNodes, removedNodes } of records) {
        for (const node of removedNodes) {
          visitTargets(node, (target) => {
            if (target.isConnected) return;
            observer.unobserve(target);
            registered.delete(target);
          });
        }
        for (const node of addedNodes) {
          visitTargets(node, register);
        }
      }
    });

    function syncPreference() {
      if (preference.matches) {
        stop();
        return;
      }
      visitTargets(document.body, register);
      changes.observe(document.body, { childList: true, subtree: true });
    }

    function stop() {
      observer.disconnect();
      changes.disconnect();
      for (const animation of running) animation.cancel();
      running.clear();
      registered = new WeakSet();
    }

    syncPreference();
    preference.addEventListener("change", syncPreference);
    return () => {
      preference.removeEventListener("change", syncPreference);
      stop();
    };
  }, []);

  return null;
}
