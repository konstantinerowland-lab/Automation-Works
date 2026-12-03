// Reusable sequences, by the name a visual plan uses.
import type { StageSequence } from '../camera';
import { quietYes } from './quietYes';
import { quoteGoesCold } from './quoteGoesCold';
import { quietYesShort } from './quietYesShort';

export const SEQUENCES: Record<string, StageSequence> = {
  'quote-goes-cold': quoteGoesCold,
  'quiet-yes': quietYes,
  'quiet-yes-short': quietYesShort,
};
