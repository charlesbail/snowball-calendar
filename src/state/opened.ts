import { useSyncExternalStore } from 'react'

/** Which gifts have been opened (0-based day index), saved in localStorage. */

const KEY = 'snowball-calendar:opened:v1'

function load(): Set<number> {
  try {
    const raw = localStorage.getItem(KEY)
    return new Set(raw ? (JSON.parse(raw) as number[]) : [])
  } catch {
    return new Set()
  }
}

let opened = load()
const listeners = new Set<() => void>()

function save() {
  localStorage.setItem(KEY, JSON.stringify([...opened]))
  listeners.forEach((l) => l())
}

export function openGift(day: number) {
  if (opened.has(day)) return
  opened = new Set(opened).add(day)
  save()
}

export function closeGift(day: number) {
  if (!opened.has(day)) return
  opened = new Set(opened)
  opened.delete(day)
  save()
}

export function resetOpened() {
  opened = new Set()
  save()
}

export const isOpened = (day: number) => opened.has(day)

function subscribe(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function useOpened(day: number) {
  return useSyncExternalStore(subscribe, () => opened.has(day))
}

export function useOpenedCount() {
  return useSyncExternalStore(subscribe, () => opened.size)
}
