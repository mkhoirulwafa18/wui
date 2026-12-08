"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type VaultTheme = "dark" | "light";

interface VaultContextValue {
  isCollapsed: boolean;
  setIsCollapsed: React.Dispatch<React.SetStateAction<boolean>>;
  toggleSidebar: () => void;
  vaultTheme: VaultTheme;
  setVaultTheme: (theme: VaultTheme) => void;
  toggleTheme: () => void;
  /** All WUI Vault items are 100% open source and unlocked for everyone. */
  isProUnlocked: boolean;
  proToken: string | null;
  unlockPro: (token: string) => boolean;
  lockPro: () => void;
  /** Opens the Open-Source Support / Sponsor dialog. */
  proModalOpen: boolean;
  setProModalOpen: (open: boolean) => void;
  supportModalOpen: boolean;
  setSupportModalOpen: (open: boolean) => void;
  bookmarkedSlugs: string[];
  toggleBookmark: (slug: string) => void;
  isBookmarked: (slug: string) => boolean;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  isMounted: boolean;
}

const VaultContext = createContext<VaultContextValue | undefined>(undefined);

export const PRO_PREVIEW_TOKEN = "open-source";

export function VaultProvider({ children }: { children: React.ReactNode }) {
  const [isMounted, setIsMounted] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState<boolean>(false);
  const [vaultTheme, setVaultThemeState] = useState<VaultTheme>("dark");
  const [bookmarkedSlugs, setBookmarkedSlugs] = useState<string[]>([]);
  const [supportModalOpen, setSupportModalOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>("");

  useEffect(() => {
    setIsMounted(true);
    const savedCollapsed = localStorage.getItem("wui_vault_sidebar_collapsed");
    if (savedCollapsed !== null) {
      setIsCollapsed(savedCollapsed === "true");
    }

    const savedTheme = localStorage.getItem("wui_vault_theme") as VaultTheme | null;
    if (savedTheme === "dark" || savedTheme === "light") {
      setVaultThemeState(savedTheme);
    } else {
      setVaultThemeState("dark");
    }

    try {
      const savedBookmarks = localStorage.getItem("wui_vault_bookmarks");
      if (savedBookmarks) {
        setBookmarkedSlugs(JSON.parse(savedBookmarks));
      }
    } catch {
      setBookmarkedSlugs([]);
    }
  }, []);

  const toggleSidebar = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem("wui_vault_sidebar_collapsed", String(next));
      return next;
    });
  };

  const setVaultTheme = (theme: VaultTheme) => {
    setVaultThemeState(theme);
    localStorage.setItem("wui_vault_theme", theme);
  };

  const toggleTheme = () => {
    setVaultThemeState((prev) => {
      const next: VaultTheme = prev === "dark" ? "light" : "dark";
      localStorage.setItem("wui_vault_theme", next);
      return next;
    });
  };

  const toggleBookmark = (slug: string) => {
    setBookmarkedSlugs((prev) => {
      const next = prev.includes(slug)
        ? prev.filter((s) => s !== slug)
        : [...prev, slug];
      localStorage.setItem("wui_vault_bookmarks", JSON.stringify(next));
      return next;
    });
  };

  const isBookmarked = (slug: string) => bookmarkedSlugs.includes(slug);

  return (
    <VaultContext.Provider
      value={{
        isCollapsed,
        setIsCollapsed,
        toggleSidebar,
        vaultTheme,
        setVaultTheme,
        toggleTheme,
        isProUnlocked: true,
        proToken: null,
        unlockPro: () => true,
        lockPro: () => {},
        proModalOpen: supportModalOpen,
        setProModalOpen: setSupportModalOpen,
        supportModalOpen,
        setSupportModalOpen,
        bookmarkedSlugs,
        toggleBookmark,
        isBookmarked,
        searchQuery,
        setSearchQuery,
        isMounted,
      }}
    >
      {children}
    </VaultContext.Provider>
  );
}

const defaultVaultContext: VaultContextValue = {
  isCollapsed: false,
  setIsCollapsed: () => {},
  toggleSidebar: () => {},
  vaultTheme: "dark",
  setVaultTheme: () => {},
  toggleTheme: () => {},
  isProUnlocked: true,
  proToken: null,
  unlockPro: () => true,
  lockPro: () => {},
  proModalOpen: false,
  setProModalOpen: () => {},
  supportModalOpen: false,
  setSupportModalOpen: () => {},
  bookmarkedSlugs: [],
  toggleBookmark: () => {},
  isBookmarked: () => false,
  searchQuery: "",
  setSearchQuery: () => {},
  isMounted: false,
};

export function useVault() {
  const context = useContext(VaultContext);
  if (!context) {
    return defaultVaultContext;
  }
  return context;
}
