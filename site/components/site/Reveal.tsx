"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

function offsetFor(element: HTMLElement): gsap.TweenVars {
  if (window.innerWidth < 760) return { y: 22 };

  switch (element.dataset.reveal) {
    case "left":
      return { x: -32 };
    case "right":
      return { x: 32 };
    case "scale":
      return { y: 18, scale: 0.97 };
    case "fade":
      return { y: 0 };
    default:
      return { y: 24 };
  }
}

export function Reveal() {
  const pathname = usePathname();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    gsap.registerPlugin(ScrollTrigger);

    let lenis: Lenis | undefined;
    let onAnchorClick: ((event: MouseEvent) => void) | undefined;
    const tick = (time: number) => {
      lenis?.raf(time * 1000);
    };

    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      lenis = new Lenis({
        lerp: 0.09,
        wheelMultiplier: 1,
      });

      onAnchorClick = (event) => {
        if (
          event.defaultPrevented ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        ) {
          return;
        }

        const anchor = (event.target as Element | null)?.closest?.(
          "a",
        ) as HTMLAnchorElement | null;
        if (!anchor) return;

        const url = new URL(anchor.href, window.location.href);
        if (url.pathname !== window.location.pathname || !url.hash) return;

        const target = document.getElementById(
          decodeURIComponent(url.hash.slice(1)),
        );
        if (!target) return;

        event.preventDefault();
        event.stopPropagation();
        lenis?.scrollTo(target);
        window.history.pushState(null, "", url.hash);
      };
      document.addEventListener("click", onAnchorClick, true);

      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
    }

    const context = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((element) => {
        gsap.from(element, {
          ...offsetFor(element),
          opacity: 0,
          duration: 0.8,
          ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: element,
            start: "top 90%",
            once: true,
          },
        });
      });

      gsap.utils.toArray<HTMLElement>("[data-reveal-group]").forEach((group) => {
        gsap.from(Array.from(group.children), {
          y: 26,
          opacity: 0,
          duration: 0.75,
          ease: "power3.out",
          stagger: 0.07,
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: group,
            start: "top 88%",
            once: true,
          },
        });
      });

      if (document.querySelector(".hero-stage")) {
        gsap
          .timeline({ defaults: { ease: "power3.out" } })
          .from(
            ".hero-stage",
            {
              opacity: 0,
              duration: 1,
              clearProps: "opacity",
            },
            0.05,
          )
          .from(
            ".hero-terminal",
            {
              y: 24,
              opacity: 0,
              duration: 0.75,
              clearProps: "transform,opacity",
            },
            0.3,
          )
          .from(
            ".hero-satellite",
            {
              x: 20,
              opacity: 0,
              duration: 0.7,
              clearProps: "transform,opacity",
            },
            0.45,
          )
          .from(
            ".hero-stage-tag",
            {
              y: 10,
              opacity: 0,
              duration: 0.6,
              clearProps: "transform,opacity",
            },
            0.5,
          );
      }

      const stageImage = document.querySelector(".hero-stage-img");
      if (stageImage) {
        gsap.fromTo(
          stageImage,
          { yPercent: -3 },
          {
            yPercent: 3,
            ease: "none",
            scrollTrigger: {
              trigger: ".hero-stage",
              start: "top bottom",
              end: "bottom top",
              scrub: true,
            },
          },
        );
      }

      const closing = document.querySelector(".closing-img");
      if (closing) {
        gsap.fromTo(
          closing,
          { yPercent: -5 },
          {
            yPercent: 5,
            ease: "none",
            scrollTrigger: {
              trigger: ".closing",
              start: "top bottom",
              end: "bottom top",
              scrub: true,
            },
          },
        );
      }
    });

    const refresh = window.setTimeout(() => ScrollTrigger.refresh(), 300);
    document.fonts?.ready.then(() => ScrollTrigger.refresh());

    return () => {
      window.clearTimeout(refresh);
      context.revert();
      if (lenis) {
        gsap.ticker.remove(tick);
        lenis.off("scroll", ScrollTrigger.update);
        lenis.destroy();
      }
      if (onAnchorClick) {
        document.removeEventListener("click", onAnchorClick, true);
      }
    };
  }, [pathname]);

  return null;
}
