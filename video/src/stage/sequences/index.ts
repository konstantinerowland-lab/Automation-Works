// Reusable sequences, by the name a visual plan uses.
import type { StageSequence } from '../camera';
import { quietYes } from './quietYes';
import { quoteGoesCold } from './quoteGoesCold';
import { quietYesShort } from './quietYesShort';
import { noShow } from './noShow';
import { editorialDemand } from './editorialDemand';

export const SEQUENCES: Record<string, StageSequence> = {
  'quote-goes-cold': quoteGoesCold,
  'quiet-yes': quietYes,
  'quiet-yes-short': quietYesShort,
  'no-show': noShow,
  'editorial-demand': editorialDemand,
};
