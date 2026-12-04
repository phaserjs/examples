//  Glowing 24-band LED music spectrum equalizer shader with gravity-falling peak
//  caps, neon stage bloom, and rippled wet-floor reflection synced to deterministic
//  procedural beat harmonics.
const spectrumEqFrag = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform float time;
uniform vec2 resolution;
uniform float beatMode;
uniform float eqGain;
uniform vec2 pointerUv;
uniform float pointerActive;
uniform float dropBoost;

varying vec2 outTexCoord;

//  Deterministic procedural beat harmonic spectrum matching JS orb sync
float bandEnergy (float bandIdx, float t)
{
    float u = (bandIdx + 0.5) / 24.0;
    float bpm = 124.0;

    if (beatMode > 0.5 && beatMode < 1.5)
    {
        bpm = 138.0;
    }
    else if (beatMode >= 1.5 && beatMode < 2.5)
    {
        bpm = 92.0;
    }
    else if (beatMode >= 2.5)
    {
        bpm = 148.0;
    }

    float beatPhase = t * (bpm / 60.0);
    float kickEnv = pow(max(0.0, 1.0 - fract(beatPhase)), 3.2);
    float halfKick = pow(max(0.0, 1.0 - fract(beatPhase * 0.5 + 0.5)), 2.6);
    float hiHat = pow(max(0.0, 1.0 - fract(beatPhase * 2.0 + 0.25)), 4.5);

    //  Bass weight (left), mid synth arpeggio (center), treble shimmer (right)
    float bassMask = exp(-u * 4.4);
    float midMask = exp(-pow((u - 0.46) * 3.4, 2.0));
    float highMask = exp(-pow((u - 0.84) * 3.8, 2.0));

    float val = 0.14;

    if (beatMode < 0.5)
    {
        //  Synthwave 124 BPM: driving kick + sweeping melodic arp + crisp highs
        float arpCenter = 0.22 + 0.58 * (0.5 + 0.5 * sin(t * 2.1 + floor(beatPhase * 2.0) * 0.85));
        float arpPeak = exp(-pow((u - arpCenter) * 7.5, 2.0));
        val += bassMask * (0.58 * kickEnv + 0.24 * halfKick);
        val += arpPeak * (0.48 + 0.24 * sin(t * 6.0 + bandIdx * 0.7));
        val += highMask * (0.36 * hiHat + 0.18 * (0.5 + 0.5 * sin(t * 11.0 + bandIdx * 1.9)));
        val += midMask * 0.18 * (0.5 + 0.5 * sin(bandIdx * 0.9 - t * 4.4));
    }
    else if (beatMode < 1.5)
    {
        //  Breakbeat 138 BPM: syncopated bass drops + snare clap bursts
        float syncKick = pow(max(0.0, 1.0 - fract(beatPhase * 0.75)), 2.8);
        float snare = pow(max(0.0, 1.0 - fract(beatPhase * 0.5 + 0.5)), 3.6);
        val += bassMask * (0.64 * syncKick + 0.20 * kickEnv);
        val += midMask * (0.54 * snare + 0.22 * (0.5 + 0.5 * sin(bandIdx * 1.4 + t * 8.2)));
        val += highMask * (0.46 * hiHat + 0.16 * (0.5 + 0.5 * cos(bandIdx * 2.3 - t * 13.0)));
    }
    else if (beatMode < 2.5)
    {
        //  Ambient Chill 92 BPM: lush rolling harmonic waves
        float waveA = 0.5 + 0.5 * sin(u * 9.0 - t * 2.4);
        float waveB = 0.5 + 0.5 * sin(u * 15.0 + t * 1.7 + 1.4);
        float swell = 0.65 + 0.35 * sin(t * 1.3);
        val += (0.44 * waveA + 0.30 * waveB) * swell + bassMask * 0.32 * kickEnv;
    }
    else
    {
        //  Hyper Trance 148 BPM: dual counter-sweeping harmonic crests + fast kick
        float crestA = exp(-pow((u - fract(t * 0.42)) * 6.5, 2.0));
        float crestB = exp(-pow((u - (1.0 - fract(t * 0.36 + 0.3))) * 6.5, 2.0));
        val += bassMask * 0.62 * kickEnv + (crestA + crestB) * 0.46 + highMask * 0.38 * hiHat;
    }

    //  Interactive pointer touch-EQ boost on nearby bands
    if (pointerActive > 0.5)
    {
        float pointerBandU = clamp((pointerUv.x - 0.06) / 0.88, 0.0, 1.0);
        float lift = exp(-pow((u - pointerBandU) * 10.5, 2.0));
        float targetH = clamp((pointerUv.y - 0.28) / 0.56, 0.25, 1.0);
        val += lift * targetH * 0.52;
    }

    //  Click bass-drop shockwave across spectrum
    float dropWave = exp(-pow((u - (0.5 - 0.45 * sin(dropBoost * 3.14159))) * 3.2, 2.0));
    val += dropBoost * (0.36 * bassMask + 0.34 * dropWave + 0.16);

    return clamp(val * eqGain, 0.06, 0.98);
}

//  Vibrant LED color ramp by vertical height (cyan -> lime -> gold -> hot magenta)
vec3 ledPalette (float h, float bandU)
{
    vec3 lowCol = mix(vec3(0.05, 0.90, 1.0), vec3(0.10, 0.98, 0.62), bandU * 0.7);
    vec3 midCol = vec3(0.95, 0.92, 0.16);
    vec3 highCol = vec3(1.0, 0.18, 0.52);

    vec3 c = mix(lowCol, midCol, smoothstep(0.28, 0.66, h));
    c = mix(c, highCol, smoothstep(0.64, 0.92, h));
    return c;
}

//  Evaluate the 24-band segmented LED display + falling peak cap at stage coord (sx, sy)
vec3 sampleEqualizer (vec2 stageUv, float t, float blurAmount)
{
    //  Horizontal span of 24 bands
    float xMin = 0.06;
    float xMax = 0.94;
    float nx = (stageUv.x - xMin) / (xMax - xMin);

    if (nx < 0.0 || nx > 1.0 || stageUv.y < 0.0 || stageUv.y > 1.0)
    {
        return vec3(0.0, 0.0, 0.0);
    }

    float bandFloat = nx * 24.0;
    float bandIdx = floor(bandFloat);
    float bandLocalX = fract(bandFloat);
    float bandU = (bandIdx + 0.5) / 24.0;

    //  Horizontal LED column mask with dark spacing between bars
    float halfWidth = 0.38 + blurAmount * 0.08;
    float colMask = 1.0 - smoothstep(halfWidth - 0.04, halfWidth + 0.04 + blurAmount * 0.12, abs(bandLocalX - 0.5));

    //  Current band level
    float level = bandEnergy(bandIdx, t);

    //  Gravity-falling peak cap sampled from recent beat history (constant-bound loop)
    float peak = level;

    for (int k = 1; k <= 10; k++)
    {
        float dt = float(k) * 0.075;
        float pastLevel = bandEnergy(bandIdx, t - dt);
        float decayed = pastLevel - (dt * 0.16 + dt * dt * 1.15);
        peak = max(peak, decayed);
    }

    //  20 discrete LED cells vertically with crisp dark bezels
    float numSegs = 20.0;
    float segFloat = stageUv.y * numSegs;
    float segIdx = floor(segFloat);
    float segLocalY = fract(segFloat);
    float segCenterH = (segIdx + 0.5) / numSegs;

    float cellMaskY = smoothstep(0.08, 0.18, segLocalY) * (1.0 - smoothstep(0.80, 0.92, segLocalY));
    float cellMask = colMask * mix(cellMaskY, 1.0, blurAmount * 0.65);

    //  Lit active bar segments
    float litSegs = floor(level * numSegs + 0.35);
    float isLit = step(segIdx, litSegs - 0.5);

    //  Falling peak cap quantized cleanly to the top LED cell
    float peakSeg = clamp(floor(peak * numSegs + 0.5), 1.0, numSegs - 1.0);
    float isPeak = 1.0 - step(0.5, abs(segIdx - peakSeg));

    vec3 baseLedCol = ledPalette(segCenterH, bandU);
    vec3 peakCol = mix(baseLedCol, vec3(1.0, 0.97, 1.0), 0.72);

    //  Unlit dark smoked-glass LED cell background (subtle rack silhouette)
    vec3 offCell = vec3(0.04, 0.05, 0.10) * cellMask * (1.0 - blurAmount);

    //  Bright glowing LED segment interior + subtle inner core hotness
    float centerGlow = 1.0 - abs(bandLocalX - 0.5) * 1.3;
    vec3 litCell = baseLedCol * (1.05 + 0.35 * centerGlow) * cellMask * isLit;
    vec3 capCell = peakCol * 1.55 * cellMask * isPeak;

    //  Soft volumetric neon bloom behind active bar and floating peak cap
    float barEnvelope = smoothstep(level + 0.12, level - 0.08, stageUv.y);
    float glowColumn = exp(-abs(bandLocalX - 0.5) * 4.2);
    vec3 barBloom = ledPalette(clamp(stageUv.y, 0.0, 1.0), bandU) * barEnvelope * glowColumn * 0.28;

    float peakDistY = abs(stageUv.y - (peakSeg + 0.5) / numSegs);
    vec3 capBloom = peakCol * exp(-peakDistY * 22.0) * glowColumn * 0.42;

    return offCell + litCell + capCell + barBloom + capBloom;
}

void main ()
{
    vec2 uv = outTexCoord;
    float horizon = 0.30;
    float topBound = 0.86;

    //  Bass pulse drives stage ambient glow
    float bass = bandEnergy(1.0, time);

    //  Deep midnight studio backdrop with pulsing indigo-magenta aura
    vec2 centerVec = uv - vec2(0.5, 0.46);
    float radialGlow = exp(-dot(centerVec, centerVec) * 4.2);
    vec3 col = mix(vec3(0.015, 0.018, 0.048), vec3(0.06, 0.03, 0.13), uv.y);
    col += vec3(0.14, 0.05, 0.28) * radialGlow * (0.75 + 0.65 * bass + dropBoost * 0.55);

    if (uv.y >= horizon)
    {
        //  Subtle background studio grid lines behind the LED rack
        float gridX = smoothstep(0.96, 1.0, abs(cos(uv.x * 3.14159 * 24.0)));
        float gridY = smoothstep(0.97, 1.0, abs(cos(uv.y * 3.14159 * 18.0)));
        col += vec3(0.05, 0.09, 0.16) * (gridX + gridY) * 0.25;

        //  Upper equalizer display
        float sy = (uv.y - horizon) / (topBound - horizon);
        col += sampleEqualizer(vec2(uv.x, sy), time, 0.0);
    }
    else
    {
        //  Wet reflective floor below horizon y = 0.30
        float floorDist = (horizon - uv.y) / horizon;
        float ripple = sin(uv.y * 170.0 + time * 4.5 + uv.x * 16.0) * 0.0045 * floorDist;
        float ripple2 = cos(uv.y * 95.0 - time * 3.2 - uv.x * 22.0) * 0.003 * floorDist;

        vec2 refUv = vec2(uv.x + ripple + ripple2, floorDist * 0.68);
        vec3 refEq = sampleEqualizer(refUv, time, 0.45 + floorDist * 0.55);

        //  Dark glossy wet floor tint + progressive distance attenuation
        float wetFade = exp(-floorDist * 2.45) * (1.0 - smoothstep(0.75, 1.0, floorDist));
        float wetSheen = 0.78 + 0.22 * sin(uv.y * 130.0 + time * 3.6);
        vec3 floorBase = mix(vec3(0.03, 0.04, 0.09), vec3(0.008, 0.01, 0.024), floorDist);

        col = floorBase + refEq * wetFade * 0.62 * wetSheen;
    }

    //  Crisp glowing horizon line catching reflections from the LED rack
    float horizonLine = exp(-abs(uv.y - horizon) * 180.0);
    float bandU = clamp((uv.x - 0.06) / 0.88, 0.0, 1.0);
    float hBand = floor(bandU * 24.0);
    float hEnergy = bandEnergy(clamp(hBand, 0.0, 23.0), time);
    vec3 horizonCol = mix(vec3(0.25, 0.80, 1.0), ledPalette(hEnergy * 0.75, bandU), 0.75);
    col += horizonCol * horizonLine * (0.45 + 0.75 * hEnergy);

    //  Soft edge vignette
    float vig = 1.0 - smoothstep(0.45, 0.92, length(uv - 0.5));
    col *= 0.78 + 0.22 * vig;

    gl_FragColor = vec4(col, 1.0);
}
`;

class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.modes = [
            { id: 0.0, label: 'SYNTHWAVE 124' },
            { id: 1.0, label: 'BREAKBEAT 138' },
            { id: 2.0, label: 'AMBIENT 92' },
            { id: 3.0, label: 'TRANCE 148' }
        ];
        this.modeIndex = 0;
        this.eqGain = 1.05;
        this.pointerUv = { x: 0.5, y: 0.5 };
        this.pointerActive = 0.0;
        this.dropBoost = 0.0;
        this.orbs = [];
    }

    preload ()
    {
        this.load.image('orbBlue', 'assets/sprites/orb-blue.png');
        this.load.image('orbGreen', 'assets/sprites/orb-green.png');
        this.load.image('orbRed', 'assets/sprites/orb-red.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Full-screen 24-band LED spectrum equalizer with falling peak caps & wet floor reflection
        this.eqShader = this.add.shader({
            name: 'AudioSpectrumEqualizerShader',
            fragmentSource: spectrumEqFrag,
            initialUniforms: {
                time: 0.0,
                resolution: [ 800, 600 ],
                beatMode: 0.0,
                eqGain: 1.05,
                pointerUv: [ 0.5, 0.5 ],
                pointerActive: 0.0,
                dropBoost: 0.0
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('beatMode', this.modes[this.modeIndex].id);
                setUniform('eqGain', this.eqGain);
                setUniform('pointerUv', [ this.pointerUv.x, this.pointerUv.y ]);
                setUniform('pointerActive', this.pointerActive);
                setUniform('dropBoost', this.dropBoost);
            }
        }, 400, 300, 800, 600).setDepth(0);

        //  Additive neon beat spark emitter for orb beat peaks & bass drops
        this.beatSparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'green', 'yellow', 'red', 'white' ],
            speed: { min: 40, max: 180 },
            angle: { min: 210, max: 330 },
            scale: { start: 0.22, end: 0 },
            alpha: { start: 0.9, end: 0 },
            lifespan: 460,
            gravityY: 180,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(16);

        //  Eight pulsing orb sprites synced to key frequency bands, plus wet-floor mirror orbs
        const orbSpecs = [
            { band: 1, key: 'orbBlue', flare: 'blue' },
            { band: 4, key: 'orbBlue', flare: 'blue' },
            { band: 7, key: 'orbGreen', flare: 'green' },
            { band: 10, key: 'orbGreen', flare: 'green' },
            { band: 13, key: 'orbGreen', flare: 'yellow' },
            { band: 16, key: 'orbRed', flare: 'yellow' },
            { band: 19, key: 'orbRed', flare: 'red' },
            { band: 22, key: 'orbRed', flare: 'red' }
        ];

        for (let i = 0; i < orbSpecs.length; i++)
        {
            const spec = orbSpecs[i];
            const bandX = 800 * (0.06 + ((spec.band + 0.5) / 24) * 0.88);

            const orb = this.add.image(bandX, 260, spec.key)
                .setScale(1.15)
                .setBlendMode(Phaser.BlendModes.ADD)
                .setDepth(14);

            const reflection = this.add.image(bandX, 460, spec.key)
                .setScale(1.05, 0.72)
                .setAlpha(0.24)
                .setBlendMode(Phaser.BlendModes.ADD)
                .setDepth(6);

            this.orbs.push({
                band: spec.band,
                x: bandX,
                sprite: orb,
                reflection: reflection,
                smoothY: 280,
                sparkCooldown: 0
            });
        }

        //  Interactive pointer lifts nearby EQ bands like a live touch equalizer
        this.input.on('pointermove', (pointer) =>
        {
            this.pointerActive = 1.0;
            this.pointerUv.x = Phaser.Math.Clamp(pointer.x / 800, 0, 1);
            this.pointerUv.y = Phaser.Math.Clamp(1 - pointer.y / 600, 0, 1);
        });

        this.input.on('pointerout', () =>
        {
            this.pointerActive = 0.0;
        });

        //  Click triggers an energetic bass-drop shockwave across the spectrum
        this.input.on('pointerdown', (pointer) =>
        {
            this.dropBoost = 1.0;
            this.beatSparks.explode(24, pointer.x, Math.min(pointer.y, 415));
        });

        //  Keyboard controls
        this.spaceKey = this.input.keyboard.addKey('SPACE');
        this.spaceKey.on('down', () =>
        {
            this.modeIndex = (this.modeIndex + 1) % this.modes.length;
            this.modeText.setText('MODE: ' + this.modes[this.modeIndex].label);
            this.dropBoost = 0.85;
            this.beatSparks.explode(18, 400, 320);
        });

        this.resetKey = this.input.keyboard.addKey('R');
        this.resetKey.on('down', () =>
        {
            this.modeIndex = 0;
            this.eqGain = 1.05;
            this.pointerActive = 0.0;
            this.dropBoost = 0.0;
            this.modeText.setText('MODE: ' + this.modes[0].label);
        });

        this.keys = this.input.keyboard.addKeys('W,S,UP,DOWN');

        //  HUD
        this.add.text(400, 24, 'AUDIO STYLE SPECTRUM EQUALIZER', {
            fontFamily: 'monospace',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#e5f8ff',
            stroke: '#090418',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(30);

        this.modeText = this.add.text(782, 24, 'MODE: SYNTHWAVE 124', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#6ff2ff',
            stroke: '#090418',
            strokeThickness: 3
        }).setOrigin(1, 0.5).setDepth(30);

        this.add.text(400, 572, 'Move pointer to boost EQ bands • Click for bass drop • SPACE beat mode', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#c9e6ff',
            stroke: '#090418',
            strokeThickness: 3
        }).setOrigin(0.5).setDepth(30);
    }

    //  Mirrors the shader's deterministic beat harmonics so orb sprites stay locked to the LEDs
    computeBandEnergy (bandIdx, t)
    {
        const u = (bandIdx + 0.5) / 24;
        const mode = this.modes[this.modeIndex].id;
        let bpm = 124;

        if (mode > 0.5 && mode < 1.5)
        {
            bpm = 138;
        }
        else if (mode >= 1.5 && mode < 2.5)
        {
            bpm = 92;
        }
        else if (mode >= 2.5)
        {
            bpm = 148;
        }

        const fract = (v) => v - Math.floor(v);
        const beatPhase = t * (bpm / 60);
        const kickEnv = Math.pow(Math.max(0, 1 - fract(beatPhase)), 3.2);
        const halfKick = Math.pow(Math.max(0, 1 - fract(beatPhase * 0.5 + 0.5)), 2.6);
        const hiHat = Math.pow(Math.max(0, 1 - fract(beatPhase * 2 + 0.25)), 4.5);

        const bassMask = Math.exp(-u * 4.4);
        const midMask = Math.exp(-Math.pow((u - 0.46) * 3.4, 2));
        const highMask = Math.exp(-Math.pow((u - 0.84) * 3.8, 2));

        let val = 0.14;

        if (mode < 0.5)
        {
            const arpCenter = 0.22 + 0.58 * (0.5 + 0.5 * Math.sin(t * 2.1 + Math.floor(beatPhase * 2) * 0.85));
            const arpPeak = Math.exp(-Math.pow((u - arpCenter) * 7.5, 2));
            val += bassMask * (0.58 * kickEnv + 0.24 * halfKick);
            val += arpPeak * (0.48 + 0.24 * Math.sin(t * 6 + bandIdx * 0.7));
            val += highMask * (0.36 * hiHat + 0.18 * (0.5 + 0.5 * Math.sin(t * 11 + bandIdx * 1.9)));
            val += midMask * 0.18 * (0.5 + 0.5 * Math.sin(bandIdx * 0.9 - t * 4.4));
        }
        else if (mode < 1.5)
        {
            const syncKick = Math.pow(Math.max(0, 1 - fract(beatPhase * 0.75)), 2.8);
            const snare = Math.pow(Math.max(0, 1 - fract(beatPhase * 0.5 + 0.5)), 3.6);
            val += bassMask * (0.64 * syncKick + 0.20 * kickEnv);
            val += midMask * (0.54 * snare + 0.22 * (0.5 + 0.5 * Math.sin(bandIdx * 1.4 + t * 8.2)));
            val += highMask * (0.46 * hiHat + 0.16 * (0.5 + 0.5 * Math.cos(bandIdx * 2.3 - t * 13)));
        }
        else if (mode < 2.5)
        {
            const waveA = 0.5 + 0.5 * Math.sin(u * 9 - t * 2.4);
            const waveB = 0.5 + 0.5 * Math.sin(u * 15 + t * 1.7 + 1.4);
            const swell = 0.65 + 0.35 * Math.sin(t * 1.3);
            val += (0.44 * waveA + 0.30 * waveB) * swell + bassMask * 0.32 * kickEnv;
        }
        else
        {
            const crestA = Math.exp(-Math.pow((u - fract(t * 0.42)) * 6.5, 2));
            const crestB = Math.exp(-Math.pow((u - (1 - fract(t * 0.36 + 0.3))) * 6.5, 2));
            val += bassMask * 0.62 * kickEnv + (crestA + crestB) * 0.46 + highMask * 0.38 * hiHat;
        }

        if (this.pointerActive > 0.5)
        {
            const pointerBandU = Phaser.Math.Clamp((this.pointerUv.x - 0.06) / 0.88, 0, 1);
            const lift = Math.exp(-Math.pow((u - pointerBandU) * 10.5, 2));
            const targetH = Phaser.Math.Clamp((this.pointerUv.y - 0.28) / 0.56, 0.25, 1);
            val += lift * targetH * 0.52;
        }

        const dropWave = Math.exp(-Math.pow((u - (0.5 - 0.45 * Math.sin(this.dropBoost * Math.PI))) * 3.2, 2));
        val += this.dropBoost * (0.36 * bassMask + 0.34 * dropWave + 0.16);

        return Phaser.Math.Clamp(val * this.eqGain, 0.06, 0.98);
    }

    update (time, delta)
    {
        const dt = Math.min(delta / 1000, 0.05);
        const shaderTime = (this.game.loop.time % 1000000) / 1000;

        //  Adjust EQ gain via W/S or UP/DOWN
        if (this.keys.W.isDown || this.keys.UP.isDown)
        {
            this.eqGain = Phaser.Math.Clamp(this.eqGain + dt * 0.8, 0.5, 1.55);
        }
        else if (this.keys.S.isDown || this.keys.DOWN.isDown)
        {
            this.eqGain = Phaser.Math.Clamp(this.eqGain - dt * 0.8, 0.5, 1.55);
        }

        //  Smoothly decay click bass-drop shockwave
        this.dropBoost = Math.max(0, this.dropBoost - dt * 1.45);

        //  Sync pulsing orb sprites and wet-floor reflection orbs to their frequency bands
        const horizonScreenY = 600 * (1 - 0.30);
        const barSpanPx = 600 * (0.86 - 0.30);

        for (let i = 0; i < this.orbs.length; i++)
        {
            const orb = this.orbs[i];
            const energy = this.computeBandEnergy(orb.band, shaderTime);

            //  Float cleanly above the active LED bar tip
            const targetY = Phaser.Math.Clamp(horizonScreenY - energy * barSpanPx - 26, 72, horizonScreenY - 34);
            orb.smoothY = Phaser.Math.Linear(orb.smoothY, targetY, Math.min(1, dt * 14));

            const scale = 0.85 + energy * 0.85 + this.dropBoost * 0.25;
            orb.sprite.setPosition(orb.x, orb.smoothY);
            orb.sprite.setScale(scale);

            //  Mirrored orb reflection shimmering on the wet floor below y = 420
            const distAbove = horizonScreenY - orb.smoothY;
            const refY = Math.min(542, horizonScreenY + distAbove * 0.42);
            const rippleX = Math.sin(shaderTime * 5 + i * 1.3) * 3.5;

            orb.reflection.setPosition(orb.x + rippleX, refY);
            orb.reflection.setScale(scale * 0.95, scale * 0.55);
            orb.reflection.setAlpha(Phaser.Math.Clamp(0.32 - distAbove * 0.00055, 0.08, 0.30));

            //  Emit subtle neon sparks on strong beat spikes
            orb.sparkCooldown -= dt;

            if (energy > 0.72 && orb.sparkCooldown <= 0)
            {
                this.beatSparks.emitParticleAt(orb.x, orb.smoothY, 2);
                orb.sparkCooldown = 0.22;
            }
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#050410',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
