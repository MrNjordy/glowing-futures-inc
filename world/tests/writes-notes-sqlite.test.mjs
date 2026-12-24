// In a file of its own so it runs beside the others.
import { remembering } from './remembers.mjs';
import { everyWrite } from './story.mjs';
import { storages } from './storages.mjs';

everyWrite(storages[1], { rules: remembering(), text: 'supper' });
