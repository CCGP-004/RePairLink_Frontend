import { Injectable } from '@angular/core';

import { Coordinates } from '../models';

/** Browser Geolocation API (no paid maps API needed). */
@Injectable({ providedIn: 'root' })
export class GeolocationService {
  readonly supported = typeof navigator !== 'undefined' && 'geolocation' in navigator;

  currentPosition(): Promise<Coordinates> {
    return new Promise((resolve, reject) => {
      if (!this.supported) {
        reject(new Error('Your browser does not support location. Pick a town instead.'));
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        (err) => reject(new Error(this.describe(err))),
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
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
