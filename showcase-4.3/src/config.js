//  The size the show is drawn at. It is scaled to fit whatever holds it.
export const W = 1920;
export const H = 1080;

//  The soundtrack is at a steady 128 BPM, and its first beat is 12 ms in.
//  Everything in the show is timed in its bars, of four beats each.
export const BPM = 128;
export const BAR = 4 * 60 / BPM;
export const MUSIC_OFFSET = 0.012;

//  Where each act starts, in bars. They follow the shape of the track:
//  a long build, the drop at bar 21, a breath at 47, a second run, a quiet
//  passage at 63, the last run from 69, and the final hit on bar 85.
export const ACTS = {
    boot: 0,
    flyby: 21,
    numbers: 48,
    thanks: 63,
    lap: 69,
    end: 85,
    over: 92.5
};

export const COLORS = {
    ink: 0x05030c,
    night: 0x0b0820,
    cyan: 0x4de8ff,
    blue: 0x3a86ff,
    pink: 0xff3ea5,
    magenta: 0xe01bd0,
    purple: 0x8b3fd9,
    gold: 0xffc94d,
    orange: 0xff7a28,
    lava: 0xff5a1f,
    white: 0xffffff
};

export const hex = color => '#' + color.toString(16).padStart(6, '0');

export const FONT = {
    display: 'ShowDisplay',
    light: 'ShowLight',
    mono: 'ShowMono',
    monoBold: 'ShowMonoBold'
};

export const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
export const easeOut = t => 1 - Math.pow(1 - clamp(t), 3);
export const easeIn = t => Math.pow(clamp(t), 3);
export const easeInOut = t => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

//  How far through the span from a to b the value is, from 0 to 1.
export const span = (value, a, b) => clamp((value - a) / (b - a));
