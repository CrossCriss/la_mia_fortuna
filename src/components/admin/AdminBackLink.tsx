"use client";

import type { MouseEvent } from "react";
import { useRouter } from "next/navigation";

type AdminBackLinkProps = {
  href: string;
  label: string;
};

function readPrevUrl(): string | null {
  try {
    return window.sessionStorage.getItem("admin:prevUrl");
  } catch {
    return null;
  }
}

function isPrevOnList(href: string): boolean {
  const prevUrl = readPrevUrl();
  if (!prevUrl) return false;
  try {
    return new URL(prevUrl, window.location.origin).pathname === href;
  } catch {
    return false;
  }
}

export function AdminBackLink({ href, label }: AdminBackLinkProps) {
  const router = useRouter();

  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    // Середня кнопка, Ctrl/Cmd, Shift, Alt відкривають посилання нативно.
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    event.preventDefault();
    if (isPrevOnList(href)) {
      router.back();
    } else {
      router.push(href);
    }
  }

  return (
    <a
      href={href}
      onClick={handleClick}
      className="mb-3 inline-block text-sm text-neutral-500 hover:text-neutral-900"
    >
      <span aria-hidden="true">←</span> {label}
    </a>
  );
}
