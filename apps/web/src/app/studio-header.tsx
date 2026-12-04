"use client";

import { ArrowUpRight, Menu, X } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";
import { BrandMark } from "~/lib/brand";
import { SITE_NAME } from "~/lib/site";

export function Wordmark() {
  return (
    <Link
      className="studio-wordmark"
      href="/"
      aria-label={`${SITE_NAME} home`}
      transitionTypes={["studio-nav"]}
    >
      <span className="studio-wordmark-icon">
        <BrandMark size={24} />
      </span>
      {SITE_NAME}
    </Link>
  );
}

const navigation = [
  ["Tutorials", "/#tutorials"],
  ["How It Works", "/#how-it-works"],
  ["About", "/#about"],
] as const;

function StudioNavLinks({ onNavigate }: { onNavigate?: () => void }) {
  return navigation.map(([label, href]) => (
    <Link
      key={href}
      href={href}
      onClick={onNavigate}
      transitionTypes={["studio-nav"]}
    >
      {label}
    </Link>
  ));
}

function StudioAccountLinks({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <>
      <Link
        className="studio-button studio-button-sm studio-outline"
        href="/dashboard"
        transitionTypes={["studio-nav"]}
        onClick={onNavigate}
      >
        Redeem Code
      </Link>
      {/* Hands off to the account app, so it stays a plain link. */}
      <a
        className="studio-button studio-button-sm studio-dark"
        href="/login"
        onClick={onNavigate}
      >
        Studio Login <ArrowUpRight aria-hidden="true" />
      </a>
    </>
  );
}

export function StudioHeader() {
  const menu = useRef<HTMLDetailsElement>(null);
  const summary = useRef<HTMLElement>(null);

  function closeMenu() {
    if (menu.current?.open) {
      menu.current.open = false;
      summary.current?.focus({ preventScroll: true });
    }
  }

  return (
    <header className="studio-header">
      <div className="studio-shell studio-header-inner">
        <Wordmark />
        <nav aria-label="Main navigation" className="studio-header-nav">
          <StudioNavLinks />
        </nav>
        <div className="studio-header-actions">
          <StudioAccountLinks />
        </div>
        <details
          ref={menu}
          className="studio-mobile-menu"
          onKeyDown={(event) => {
            if (event.key === "Escape" && menu.current?.open) {
              event.preventDefault();
              closeMenu();
            }
          }}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) {
              event.currentTarget.open = false;
            }
          }}
        >
          <summary ref={summary}>
            Menu <Menu aria-hidden="true" /> <X aria-hidden="true" />
          </summary>
          <div className="studio-mobile-panel">
            <nav aria-label="Main navigation">
              <StudioNavLinks onNavigate={closeMenu} />
            </nav>
            <div className="studio-mobile-account">
              <StudioAccountLinks onNavigate={closeMenu} />
            </div>
          </div>
        </details>
      </div>
    </header>
  );
}
