import { createMarketingHandler } from '../../lib/marketing/handler.js';
import { createPgStore } from '../../lib/marketing/store-pg.js';
import { createBudget } from '../../lib/marketing/budget.js';
import { createPipeline } from '../../lib/marketing/pipeline.js';

export default createMarketingHandler({
  getStore: () => createPgStore(process.env.DATABASE_URL),
  getBudget: (store) => createBudget({ store }),
  getPipeline: (store, budget) => createPipeline({ store, budget }),
});
