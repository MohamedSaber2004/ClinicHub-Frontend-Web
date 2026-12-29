import { importLibrary, setOptions } from '@googlemaps/js-api-loader';
import { environment } from '../../../environments/environment';

let optionsConfigured = false;
let mapsLibraryPromise: Promise<google.maps.MapsLibrary> | null = null;

/**
 * Configures @googlemaps/js-api-loader once per session and caches the
 * `maps` library import so repeated page loads/navigations never call
 * `setOptions()` multiple times.
 */
export function loadGoogleMapsLibrary(): Promise<google.maps.MapsLibrary> {
  if (!optionsConfigured) {
    setOptions({
      key: environment.googleMapsApiKey,
      v: 'weekly',
      language: 'ar',
      region: 'EG',
      libraries: ['places'],
    });
    optionsConfigured = true;
  }

  if (!mapsLibraryPromise) {
    mapsLibraryPromise = (importLibrary('maps') as Promise<google.maps.MapsLibrary>).catch(
      (err) => {
        mapsLibraryPromise = null;
        throw err;
      },
    );
  }

  return mapsLibraryPromise;
}

/**
 * Triggers a resize event on the map after layout settles so tiles and
 * viewport center correctly after reloads, tabs, or modal openings.
 */
export function refreshGoogleMapLayout(
  map: google.maps.Map,
  center: google.maps.LatLngLiteral,
): void {
  requestAnimationFrame(() => {
    google.maps.event.trigger(map, 'resize');
    map.setCenter(center);
  });
}

/**
 * Cleans up Google Maps marker and map listeners when a component or modal
 * is destroyed or re-initialized.
 */
export function disposeGoogleMap(
  map: google.maps.Map | null,
  marker: google.maps.Marker | null,
): void {
  if (marker) {
    google.maps.event.clearInstanceListeners(marker);
    marker.setMap(null);
  }
  if (map) {
    google.maps.event.clearInstanceListeners(map);
  }
}
