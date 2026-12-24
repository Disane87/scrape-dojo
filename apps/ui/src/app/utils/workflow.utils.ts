import { ScrapeMetadataResolved } from '@scrape-dojo/shared';

type Trigger = NonNullable<ScrapeMetadataResolved['triggers']>[number];

/** Startbar? Ohne `type` reicht irgendein Trigger. */
export function hasTrigger(
  metadata: ScrapeMetadataResolved | undefined,
  type?: Trigger['type'],
): boolean {
  return (
    !metadata?.disabled &&
    !!metadata?.triggers?.some((t) => !type || t.type === type)
  );
}

/** Übersetzungsschlüssel, warum ein Workflow nicht startbar ist */
export function disabledReason(
  metadata: ScrapeMetadataResolved | undefined,
): string | null {
  if (metadata?.disabled) return 'workflow.hints.disabled';
  return hasTrigger(metadata) ? null : 'workflow.hints.no_trigger';
}
