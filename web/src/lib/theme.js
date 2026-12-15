import { useSyncExternalStore } from 'react';

const THEME_KEY = 'cc-theme';
const listeners = new Set();
let current = null;

function systemTheme() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function savedTheme() {
  if (typeof window === 'undefined') return null;

  try {
    const saved = window.localStorage.getItem(THEME_KEY);
    return saved === 'dark' || saved === 'light' ? saved : null;
  } catch {
    return null;
  }
}

function paint(theme) {
  if (typeof document === 'undefined' || !document.documentElement) return;
  document.documentElement.classList.toggle('cc-dark', theme === 'dark');
}

function storeTheme(theme) {
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    return false;
  }

  return true;
}

export function getTheme() {
  if (!current) current = savedTheme() || systemTheme();
  return current;
}

export function setTheme(next) {
  current = next === 'dark' ? 'dark' : 'light';
  paint(current);
  storeTheme(current);
  listeners.forEach((listener) => listener());
}

export function initTheme() {
  current = savedTheme() || systemTheme();
  paint(current);
  return current;
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useTheme() {
  return useSyncExternalStore(subscribe, getTheme, getTheme);
}
