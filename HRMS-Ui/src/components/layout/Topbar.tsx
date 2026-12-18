"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { signOut } from "@/lib/auth";
import { useState, useRef, useEffect } from "react";
import {
  ACCOUNT_MENU,
  ROLE_OVERVIEW_MENUS,
  SUPPORT_MENU,
} from "@/config/navigation.config";
import type { AppRole } from "@/types/auth.types";
import { globalSearchService } from "@/services/globalSearch.service";
import type { GlobalSearchResult } from "@/services/globalSearch.service";
import {
  LuSearch,
  LuBell,
  LuChevronDown,
  LuUser,
  LuSettings,
  LuLogOut,
} from "react-icons/lu";

export default function Topbar() {
  const { user, role, refresh } = useAuth();
  const router = useRouter();

  const [searchQuery, setSearchQuery] = useState("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [recordResults, setRecordResults] = useState<GlobalSearchResult[]>([]);
  const [isSearchLoading, setIsSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [activeSearchIndex, setActiveSearchIndex] = useState(0);
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  // Keyboard shortcut: Ctrl + K (or Cmd + K) to focus search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
        setIsSearchOpen(true);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Click outside listener for dropdowns
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setIsNotifOpen(false);
      }
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setIsSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    window.addEventListener("auth-user-updated", refresh);
    return () => window.removeEventListener("auth-user-updated", refresh);
  }, [refresh]);

  useEffect(() => {
    const query = searchQuery.trim();
    if (query.length < 2) return;

    let active = true;
    const timeout = window.setTimeout(() => {
      setIsSearchLoading(true);
      globalSearchService.search(query)
        .then((response) => {
          if (active) setRecordResults(response.data || []);
        })
        .catch((error: unknown) => {
          if (active) {
            setSearchError(error instanceof Error ? error.message : "Search is unavailable.");
          }
        })
        .finally(() => {
          if (active) setIsSearchLoading(false);
        });
    }, 250);

    return () => {
      active = false;
      window.clearTimeout(timeout);
    };
  }, [searchQuery]);

  const handleSignOut = async () => {
    try {
      await signOut();
      router.replace("/login");
      router.refresh();
    } catch {
      router.replace("/login");
    }
  };

  // Helper for computing 2-letter initials (e.g. "Sana Ahmed" -> "SA")
  const getInitials = (name?: string, email?: string) => {
    if (name) {
      const parts = name.trim().split(/\s+/);
      if (parts.length >= 2) {
        return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
      }
      return name.slice(0, 2).toUpperCase();
    }
    if (email) {
      return email.slice(0, 2).toUpperCase();
    }
    return "SA";
  };

  const displayName = user?.name || "User";
  const displayRole = role || "Employee";
  const initials = getInitials(user?.name, user?.email);
  const query = searchQuery.trim().toLowerCase();
  const roleNavigation = role && role in ROLE_OVERVIEW_MENUS
    ? ROLE_OVERVIEW_MENUS[role as AppRole]
    : [];
  const pageResults: GlobalSearchResult[] = query.length >= 2
    ? [...roleNavigation, ...ACCOUNT_MENU, ...SUPPORT_MENU]
        .filter((item) => item.title.toLowerCase().includes(query))
        .map((item) => ({
          id: item.href,
          type: "page",
          title: item.title,
          description: "Go to page",
          href: item.href,
        }))
    : [];
  const searchResults = query.length >= 2
    ? [...recordResults, ...pageResults].slice(0, 10)
    : [];
  const selectSearchResult = (result: GlobalSearchResult) => {
    router.push(result.href);
    setSearchQuery("");
    setRecordResults([]);
    setSearchError("");
    setIsSearchOpen(false);
    searchInputRef.current?.blur();
  };
  const handleSearchKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      setIsSearchOpen(false);
    } else if (event.key === "ArrowDown" && searchResults.length) {
      event.preventDefault();
      setActiveSearchIndex((index) => (index + 1) % searchResults.length);
    } else if (event.key === "ArrowUp" && searchResults.length) {
      event.preventDefault();
      setActiveSearchIndex((index) => (index - 1 + searchResults.length) % searchResults.length);
    } else if (event.key === "Enter" && searchResults[activeSearchIndex]) {
      event.preventDefault();
      selectSearchResult(searchResults[activeSearchIndex]);
    }
  };

  return (
    <>
      {user && user.mustChangePassword !== false && (
        <div
          role="alert"
          className="flex items-center justify-center gap-2 bg-amber-50 px-4 py-2 text-center text-sm text-amber-800"
        >
          <span>Please change your password to secure your account.</span>
          <Link href="/profile#change-password" className="font-semibold underline">
            Update password
          </Link>
        </div>
      )}
      <header className="h-16 bg-[#f4f6fa] border-b border-slate-200/90 px-6 flex items-center justify-between sticky top-0 z-50 select-none">
      {/* Left: Brand Logo & Title */}
      <Link href="/dashboard" className="flex items-center gap-3 group">
        <div className="relative w-8 h-8 rounded-lg overflow-hidden shrink-0 shadow-2xs group-hover:opacity-95 transition">
          <Image
            src="/logo.svg"
            alt="EuitSols Logo"
            fill
            className="object-contain"
            priority
          />
        </div>
        <span className="font-bold text-slate-900 text-lg tracking-tight">
          EuitSols
        </span>
      </Link>

      {/* Right: Search, Notification Bell & User Profile */}
      <div className="flex items-center gap-3.5">
        {/* Search Input Bar */}
        <div ref={searchContainerRef} className="relative hidden sm:flex items-center">
          <div className="flex items-center gap-2.5 bg-white border border-slate-200/90 rounded-xl px-3.5 py-1.5 shadow-2xs hover:border-slate-300 focus-within:border-sky-500 focus-within:ring-2 focus-within:ring-sky-500/10 transition w-60 md:w-72">
            <LuSearch className="text-slate-400 text-base shrink-0" />
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Search"
              value={searchQuery}
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={isSearchOpen && searchQuery.trim().length >= 2}
              aria-controls="global-search-results"
              onFocus={() => setIsSearchOpen(true)}
              onKeyDown={handleSearchKeyDown}
              onChange={(event) => {
                const value = event.target.value;
                setSearchQuery(value);
                setRecordResults([]);
                setSearchError("");
                setIsSearchLoading(value.trim().length >= 2);
                setActiveSearchIndex(0);
                setIsSearchOpen(true);
              }}
              className="bg-transparent text-sm text-slate-700 placeholder:text-slate-400 focus:outline-hidden w-full"
            />
            <kbd className="hidden md:inline-flex items-center text-[11px] font-semibold text-slate-500 bg-slate-100 border border-slate-200/80 px-1.5 py-0.5 rounded shadow-2xs">
              Ctrl + K
            </kbd>
          </div>
          {isSearchOpen && searchQuery.trim() && (
            <div
              id="global-search-results"
              role="listbox"
              className="absolute right-0 top-full z-[60] mt-2 max-h-96 w-[min(24rem,calc(100vw-2rem))] overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 shadow-xl"
            >
              {searchQuery.trim().length < 2 ? (
                <p className="px-3 py-2 text-xs text-slate-500">Type at least 2 characters to search.</p>
              ) : (
                <>
                  {isSearchLoading && (
                    <p className="px-3 py-2 text-xs text-slate-500">Searching records...</p>
                  )}
                  {searchError && (
                    <p role="alert" className="px-3 py-2 text-xs text-rose-600">{searchError}</p>
                  )}
                  {searchResults.map((result, index) => (
                    <button
                      key={`${result.type}-${result.id}`}
                      type="button"
                      role="option"
                      aria-selected={index === activeSearchIndex}
                      onMouseEnter={() => setActiveSearchIndex(index)}
                      onClick={() => selectSearchResult(result)}
                      className={`flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left transition ${
                        index === activeSearchIndex ? "bg-sky-50" : "hover:bg-slate-50"
                      }`}
                    >
                      <span className="mt-0.5 min-w-16 rounded-md bg-slate-100 px-2 py-1 text-center text-[10px] font-semibold capitalize text-slate-600">
                        {result.type}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-xs font-semibold text-slate-800">
                          {result.title}
                        </span>
                        <span className="mt-0.5 block truncate text-[11px] text-slate-500">
                          {result.description}
                        </span>
                      </span>
                    </button>
                  ))}
                  {!isSearchLoading && !searchResults.length && !searchError && (
                    <p className="px-3 py-3 text-xs text-slate-500">No matching records or pages.</p>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {/* Notifications Button */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={() => setIsNotifOpen(!isNotifOpen)}
            className="w-10 h-10 flex items-center justify-center bg-white border border-slate-200/90 rounded-xl hover:bg-slate-50 text-slate-600 transition shadow-2xs relative"
            title="Notifications"
          >
            <LuBell className="text-lg" />
            <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-sky-500"></span>
          </button>

          {/* Notifications Flyout */}
          {isNotifOpen && (
            <div className="absolute right-0 mt-2 w-72 bg-white border border-slate-200 rounded-2xl shadow-xl p-4 z-50 animate-fade">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Notifications
                </h4>
                <span className="text-[10px] text-sky-600 font-semibold cursor-pointer hover:underline">
                  Mark all read
                </span>
              </div>
              <div className="py-6 text-center text-xs text-slate-400">
                No new notifications
              </div>
            </div>
          )}
        </div>

        {/* User Profile Dropdown Pill */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            className="flex items-center gap-3 bg-white border border-slate-200/90 rounded-xl px-3 py-1.5 hover:bg-slate-50 transition shadow-2xs cursor-pointer text-left"
          >
            <div className="w-8 h-8 rounded-full bg-sky-50 text-sky-600 font-bold text-xs flex items-center justify-center border border-sky-100 shrink-0">
              {initials}
            </div>
            <div className="hidden md:block">
              <p className="text-xs font-semibold text-slate-900 leading-tight truncate max-w-[120px]">
                {displayName}
              </p>
              <p className="text-[11px] text-slate-500 font-medium leading-none mt-0.5">
                {displayRole}
              </p>
            </div>
            <LuChevronDown
              className={`text-slate-400 text-sm transition-transform duration-200 ${
                isDropdownOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {/* User Dropdown Menu */}
          {isDropdownOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-2xl shadow-xl py-1.5 z-50 animate-fade">
              <div className="px-4 py-2.5 border-b border-slate-100">
                <p className="text-xs font-bold text-slate-900 truncate">
                  {displayName}
                </p>
                <p className="text-[11px] text-slate-500 truncate">
                  {user?.email || "user@hrms.com"}
                </p>
              </div>

              <div className="py-1">
                <Link
                  href="/profile"
                  onClick={() => setIsDropdownOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
                >
                  <LuUser className="text-slate-400 text-sm" />
                  My Profile
                </Link>
                <Link
                  href="/settings"
                  onClick={() => setIsDropdownOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
                >
                  <LuSettings className="text-slate-400 text-sm" />
                  Account Settings
                </Link>
              </div>

              <div className="border-t border-slate-100 my-1"></div>

              <button
                onClick={handleSignOut}
                className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50/70 transition text-left"
              >
                <LuLogOut className="text-rose-500 text-sm" />
                Log out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
    </>
  );
}
