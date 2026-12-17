'use client';
import { useSyncExternalStore } from 'react';
import { WEATHER_CITIES } from '../lib/widget-weather.mjs';

// Thành phố xem thời tiết: lưu trên máy này, dùng chung cho Xem nhanh và trang Tiện ích.
export const WEATHER_CITY_KEY = 'ttl-weather-city-v1';
const cityListeners = new Set<() => void>();
const validCity = (id: unknown): id is string => typeof id === 'string' && Object.hasOwn(WEATHER_CITIES, id);
// A choice made while device storage is blocked still holds for this visit.
let chosenCity: string | null = null;
const readCity = () => { try { const saved = localStorage.getItem(WEATHER_CITY_KEY); if (validCity(saved)) return saved; } catch { /* storage blocked */ } return chosenCity; };
export function useWeatherCity(fallback?: string) {
  const saved = useSyncExternalStore(listener => { cityListeners.add(listener); return () => { cityListeners.delete(listener); }; }, readCity, () => null);
  const city = saved ?? (validCity(fallback) ? fallback : 'can-tho');
  const choose = (id: string) => {
    if (!validCity(id)) return;
    chosenCity = id;
    try { localStorage.setItem(WEATHER_CITY_KEY, id); } catch { /* storage blocked: the choice lasts for this visit only */ }
    cityListeners.forEach(listener => listener());
  };
  return [city, choose] as const;
}
