import { Pipe, PipeTransform } from '@angular/core';
import { clock } from '../utils/clock';

@Pipe({
  name: 'duration',
  standalone: true,
  // Läuft mit der Uhr weiter, auch wenn sich die Eingabe nicht ändert
  pure: false,
})
export class DurationPipe implements PipeTransform {
  transform(start: number, end?: number): string {
    // Die Uhr läuft im Sekundentakt und kann dem Start knapp hinterherhinken
    const duration = Math.max(0, (end || clock()) - start);
    if (duration < 1000) return `${duration}ms`;
    if (duration < 60_000) return `${(duration / 1000).toFixed(1)}s`;

    const minutes = Math.floor(duration / 60_000);
    if (minutes < 60)
      return `${minutes}m ${Math.floor((duration % 60_000) / 1000)}s`;
    return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
  }
}
