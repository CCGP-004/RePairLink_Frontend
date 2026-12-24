import { Injectable } from '@angular/core';

import { GeoPosition } from '../models';

/**
 * Fixes worse than this are guesses, usually from the internet connection's IP address
 * rather than GPS or Wi-Fi. In Sri Lanka those tend to land in Colombo, wherever the user is.
 */
export const APPROXIMATE_ACCURACY_M = 3000;

export function isApproximate(position: GeoPosition | null | undefined): boolean {
  return !!position && position.accuracy > APPROXIMATE_ACCURACY_M;
}

/** "±500 m" or "±12 km". */
export function formatAccuracy(metres: number): string {
  return metres < 1000 ? `±${Math.round(metres)} m` : `±${Math.round(metres / 1000)} km`;
}

/** Browser Geolocation API (no paid maps API needed). */
@Injectable({ providedIn: 'root' })
export class GeolocationService {
  readonly supported = typeof navigator !== 'undefined' && 'geolocation' in navigator;

  currentPosition(): Promise<GeoPosition> {
    return new Promise((resolve, reject) => {
      if (!this.supported) {
        reject(new Error('Your browser does not support location. Pick a town instead.'));
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) =>
          resolve({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracy: pos.coords.accuracy,
          }),
        (err) => reject(new Error(this.describe(err))),
        // maximumAge 0: always take a fresh fix, never one cached by the browser.
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
      );
    });
  }

  private describe(err: GeolocationPositionError): string {
    switch (err.code) {
      case err.PERMISSION_DENIED:
        return 'Location permission was denied. Allow it in your browser, or pick a town instead.';
      case err.TIMEOUT:
        return 'Getting your location took too long. Try again, or pick a town instead.';
      default:
        return 'Your location is unavailable. Pick a town instead.';
    }
  }
}
