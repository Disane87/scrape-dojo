/** Writes config/scrapes.schema.json from the action catalogue of the API. */
import 'reflect-metadata';
import { writeFileSync } from 'fs';
import { workflowSchema } from '../apps/api/src/workflows/workflow-schema';

writeFileSync(
  'config/scrapes.schema.json',
  `${JSON.stringify(workflowSchema('file'), null, 2)}\n`,
);
