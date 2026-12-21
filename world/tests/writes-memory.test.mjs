// In a file of its own so both storages run side by side.
import { everyWrite } from './story.mjs';
import { storages } from './storages.mjs';

everyWrite(storages[0]);
