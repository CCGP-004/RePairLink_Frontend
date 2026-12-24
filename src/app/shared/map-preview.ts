import { Component, computed, inject, input } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';

/**
 * Free OpenStreetMap embed centred on a point (no API key). Shows a placeholder until a
 * location is known. The URL is built only from numbers, so it is safe to trust.
 */
@Component({
  selector: 'app-map-preview',
  host: { class: 'block overflow-hidden border border-neutral-300 bg-neutral-100' },
  template: `
    @if (src(); as url) {
      <iframe [src]="url" class="h-full min-h-64 w-full border-0" loading="lazy" [title]="title()"></iframe>
    } @else {
      <div class="grid h-full min-h-64 place-items-center p-6 text-center">
        <div>
          <div class="text-3xl text-neutral-300">✕</div>
          <p class="caption mt-2 text-neutral-400">{{ emptyText() }}</p>
        </div>
      </div>
    }
  `,
})
export class MapPreview {
  private readonly sanitizer = inject(DomSanitizer);

  readonly lat = input<number | null | undefined>(null);
  readonly lng = input<number | null | undefined>(null);
  /** How much area around the point to show. */
  readonly radiusKm = input(5);
  readonly title = input('Map');
  readonly emptyText = input('Map appears once you share your location or pick a town');

  protected readonly src = computed<SafeResourceUrl | null>(() => {
    const lat = this.lat();
    const lng = this.lng();
    if (lat == null || lng == null || !Number.isFinite(lat) || !Number.isFinite(lng)) {
      return null;
    }
    const r = Math.max(this.radiusKm(), 1);
    const dLat = r / 111;
    const dLng = r / (111 * Math.cos((lat * Math.PI) / 180));
    const bbox = [lng - dLng, lat - dLat, lng + dLng, lat + dLat].map((n) => n.toFixed(5)).join(',');
    const url =
      `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}` +
      `&layer=mapnik&marker=${lat.toFixed(5)},${lng.toFixed(5)}`;
    return this.sanitizer.bypassSecurityTrustResourceUrl(url);
  });
}
