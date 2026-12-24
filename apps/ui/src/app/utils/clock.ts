import { signal } from '@angular/core';

const now = signal(Date.now());
setInterval(() => now.set(Date.now()), 1000);

/** Uhrzeit im Sekundentakt. Date.now() im Template wäre bei jeder Prüfung anders (NG0100). */
export const clock = now.asReadonly();
