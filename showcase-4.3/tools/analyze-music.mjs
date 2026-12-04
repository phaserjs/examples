//  Finds the tempo of a track, where its first downbeat is, and how loud each bar is,
//  so the timeline can be written against the music.
//
//  node tools/analyze-music.mjs source/music/demo-a.mp3 [bpm]

import { spawnSync } from 'node:child_process';

const file = process.argv[2];
const forced = parseFloat(process.argv[3]);
const rate = 11025;

const ff = spawnSync('ffmpeg', [ '-v', 'error', '-i', file, '-ac', '1', '-ar', String(rate), '-f', 'f32le', '-' ], { maxBuffer: 1 << 30 });
const pcm = new Float32Array(ff.stdout.buffer, ff.stdout.byteOffset, ff.stdout.byteLength >> 2);
const seconds = pcm.length / rate;

//  The energy in hops of about 11.6 ms, and how much it rises from one hop to the next (the onsets).
const hop = 128;
const hops = Math.floor(pcm.length / hop);
const energy = new Float32Array(hops);

for (let i = 0; i < hops; i++)
{
    let sum = 0;

    for (let j = 0; j < hop; j++)
    {
        const v = pcm[i * hop + j];

        sum += v * v;
    }

    energy[i] = Math.sqrt(sum / hop);
}

const onset = new Float32Array(hops);

for (let i = 1; i < hops; i++)
{
    onset[i] = Math.max(0, energy[i] - energy[i - 1]);
}

const hopSeconds = hop / rate;

//  The tempo: the lag at which the onsets best line up with themselves, between 80 and 180 BPM.
let bpm = forced;

if (!bpm)
{
    let best = 0;

    for (let test = 80; test <= 180; test += 0.05)
    {
        const lag = 60 / test / hopSeconds;
        let sum = 0;

        for (let i = 0; i + lag * 4 < hops; i++)
        {
            sum += onset[i] * (onset[Math.round(i + lag)] + onset[Math.round(i + lag * 2)] + onset[Math.round(i + lag * 4)]);
        }

        if (sum > best)
        {
            best = sum;
            bpm = test;
        }
    }
}

const beat = 60 / bpm;

//  The phase: the offset at which a comb of beats collects the most onset.
let phase = 0;
let bestPhase = 0;

for (let test = 0; test < beat; test += hopSeconds)
{
    let sum = 0;

    for (let t = test; t < seconds; t += beat)
    {
        const i = Math.round(t / hopSeconds);

        sum += (onset[i - 1] || 0) + (onset[i] || 0) + (onset[i + 1] || 0);
    }

    if (sum > bestPhase)
    {
        bestPhase = sum;
        phase = test;
    }
}

console.log(file);
console.log('length ' + seconds.toFixed(2) + 's, bpm ' + bpm.toFixed(2) + ', beat ' + beat.toFixed(4) + 's, first beat at ' + phase.toFixed(3) + 's');

//  The loudness of each beat, and the onset on it, drawn in rows of four beats.
const beats = [];

for (let t = phase; t + beat < seconds; t += beat)
{
    const a = Math.round(t / hopSeconds);
    const b = Math.round((t + beat) / hopSeconds);
    let sum = 0;
    let low = 0;

    for (let i = a; i < b; i++)
    {
        sum += energy[i];
    }

    beats.push({ t, level: sum / (b - a), hit: Math.max(onset[a - 1] || 0, onset[a], onset[a + 1] || 0) });
}

const peak = Math.max(...beats.map(b => b.level));
const peakHit = Math.max(...beats.map(b => b.hit));

for (let i = 0; i < beats.length; i += 4)
{
    const row = beats.slice(i, i + 4);
    const level = row.reduce((sum, b) => sum + b.level, 0) / row.length / peak;
    const hits = row.map(b => Math.round(b.hit / peakHit * 9)).join('');

    console.log(String(i / 4).padStart(3) + '  ' + row[0].t.toFixed(2).padStart(7) + 's  ' + hits.padEnd(5) + '#'.repeat(Math.round(level * 40)));
}
