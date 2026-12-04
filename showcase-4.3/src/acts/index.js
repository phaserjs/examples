import { ACTS } from '../config.js';
import { Boot } from './Boot.js';
import { Flyby } from './Flyby.js';
import { Numbers } from './Numbers.js';
import { Thanks } from './Thanks.js';
import { Lap } from './Lap.js';
import { End } from './End.js';

//  The acts, in the order they play, each with the bars of the soundtrack it runs for.
//  The lap borrows the worlds of the first two, so they stay first and second.
export const createActs = show => [
    new Boot(show, ACTS.boot, ACTS.flyby),
    new Flyby(show, ACTS.flyby, ACTS.numbers),
    new Numbers(show, ACTS.numbers, ACTS.thanks),
    new Thanks(show, ACTS.thanks, ACTS.lap),
    new Lap(show, ACTS.lap, ACTS.end),
    new End(show, ACTS.end, 100000)
];
