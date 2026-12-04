//  Checks that a track keeps to one tempo: for each stretch of 8 bars, where the beats fall
//  against a fixed grid. If the offset wanders, the tempo is wrong or the track drifts.
//
//  node tools/check-grid.mjs <file> <bpm>

import { spawnSync } from 'node:child_process';

const file = process.argv[2];
const bpm = parseFloat(process.argv[3]);
const rate = 11025;
const hop = 64;

const ff = spawnSync('ffmpeg', [ '-v', 'error', '-i', file, '-ac', '1', '-ar', String(rate), '-f', 'f32le', '-' ], { maxBuffer: 1 << 30 });
const pcm = new Float32Array(ff.stdout.buffer, ff.stdout.byteOffset, ff.stdout.byteLength >> 2);
const hops = Math.floor(pcm.length / hop);
const onset = new Float32Array(hops);
let last = 0;

for (let i = 0; i < hops; i++)
{
    let sum = 0;

    for (let j = 0; j < hop; j++)
    {
        sum += pcm[i * hop + j] ** 2;
    }

    const e = Math.sqrt(sum / hop);

    onset[i] = Math.max(0, e - last);
    last = e;
}

const hopSeconds = hop / rate;
const beat = 60 / bpm;
const span = beat * 32;
const out = [];

for (let start = 0; start + span < pcm.length / rate; start += span)
{
    let best = 0;
    let phase = 0;

    for (let test = 0; test < beat; test += hopSeconds)
    {
        let sum = 0;

        for (let n = 0; n < 32; n++)
        {
            const i = Math.round((start + test + n * beat) / hopSeconds);

            sum += (onset[i - 1] || 0) + (onset[i] || 0) + (onset[i + 1] || 0);
        }

        if (sum > best)
        {
            best = sum;
            phase = test;
        }
    }

    out.push(Math.round(phase * 1000));
}

console.log(file.split('/').pop() + ' at ' + bpm + ' bpm: offset of the beat in each 8 bars, in ms (of ' + Math.round(beat * 1000) + '): ' + out.join(' '));
