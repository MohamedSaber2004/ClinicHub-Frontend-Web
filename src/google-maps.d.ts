declare namespace google {
  namespace maps {
    interface LatLngLiteral {
      lat: number;
      lng: number;
    }

    interface LatLng {
      lat(): number;
      lng(): number;
      toJSON(): LatLngLiteral;
    }

    interface MapMouseEvent {
      latLng: LatLng | null;
      domEvent?: Event;
      stop?(): void;
    }

    interface MapsEventListener {
      remove(): void;
    }

    interface MapOptions {
      center?: LatLngLiteral | LatLng;
      zoom?: number;
      mapTypeControl?: boolean;
      streetViewControl?: boolean;
      fullscreenControl?: boolean;
      [key: string]: unknown;
    }

    interface MarkerOptions {
      position?: LatLngLiteral | LatLng;
      map?: Map | null;
      draggable?: boolean;
      title?: string;
      [key: string]: unknown;
    }

    class Map {
      constructor(mapDiv: HTMLElement | null, opts?: MapOptions);
      setCenter(latLng: LatLngLiteral | LatLng): void;
      setZoom(zoom: number): void;
      panTo(latLng: LatLngLiteral | LatLng): void;
      getCenter(): LatLng | undefined;
      addListener(eventName: string, handler: (...args: any[]) => void): MapsEventListener;
    }

    class Marker {
      constructor(opts?: MarkerOptions);
      setPosition(latLng: LatLngLiteral | LatLng): void;
      getPosition(): LatLng | null | undefined;
      setMap(map: Map | null): void;
      addListener(eventName: string, handler: (...args: any[]) => void): MapsEventListener;
    }

    interface MapsLibrary {
      Map: typeof Map;
      Marker: typeof Marker;
      [key: string]: unknown;
    }

    namespace event {
      function clearInstanceListeners(instance: object): void;
      function trigger(instance: object, eventName: string, ...args: unknown[]): void;
    }
  }
}
