class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.bgShader = null;
        this.pointerX = 0.5;
        this.pointerY = 0.5;
        this.targetPointerX = 0.5;
        this.targetPointerY = 0.5;
        this.glitchPower = 0.25;
        this.glitchTimer = 0;
        this.themeIndex = 0;
        this.drones = [];
        this.titleMain = null;
        this.titleGlowCyan = null;
        this.titleGlowMagenta = null;
        this.subtitleText = null;
        this.startPrompt = null;
        this.themeBadge = null;
        this.sparkEmitter = null;
    }

    preload ()
    {
        this.load.image('ufo', 'assets/sprites/ufo.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Full-screen cyberpunk rain, neon perspective grid & glitch pulse shader
        //  Hash noise inspired by The Book of Shaders / Dave Hoskins
        const frag = `
        #ifdef GL_FRAGMENT_PRECISION_HIGH
        precision highp float;
        #else
        precision mediump float;
        #endif

        uniform float time;
        uniform vec2 resolution;
        uniform vec2 uPointer;
        uniform float uGlitch;
        uniform float uTheme;

        varying vec2 outTexCoord;

        float hash11 (float p)
        {
            p = fract(p * 0.1031);
            p *= p + 33.33;
            p *= p + p;
            return fract(p);
        }

        float hash21 (vec2 p)
        {
            p = fract(p * vec2(123.34, 456.21));
            p += dot(p, p + 45.32);
            return fract(p.x * p.y);
        }

        vec3 getPrimaryNeon ()
        {
            if (uTheme < 0.5)
            {
                return vec3(0.06, 0.94, 1.0);
            }
            if (uTheme < 1.5)
            {
                return vec3(0.18, 1.0, 0.52);
            }
            return vec3(1.0, 0.72, 0.12);
        }

        vec3 getSecondaryNeon ()
        {
            if (uTheme < 0.5)
            {
                return vec3(1.0, 0.12, 0.68);
            }
            if (uTheme < 1.5)
            {
                return vec3(0.08, 0.85, 1.0);
            }
            return vec3(1.0, 0.14, 0.44);
        }

        float rainLayer (vec2 uv, float scale, float speed, float slant)
        {
            vec2 st = uv;
            st.x += st.y * slant;
            st.y += time * speed;
            st *= vec2(scale, scale * 0.18);

            vec2 id = floor(st);
            vec2 f = fract(st);

            float rnd = hash21(id);
            float colX = 0.2 + 0.6 * fract(rnd * 17.3);
            float dx = abs(f.x - colX);
            float streak = smoothstep(0.075, 0.008, dx);

            float head = smoothstep(0.05, 0.95, 1.0 - f.y) * smoothstep(0.0, 0.12, f.y);
            float active = step(0.42, rnd);

            return streak * head * active * (0.55 + 0.45 * sin(time * 8.0 + rnd * 25.0));
        }

        vec3 sampleScene (vec2 uv, vec3 neonA, vec3 neonB)
        {
            float horizon = 0.44 + (uPointer.y - 0.5) * 0.05;
            float camShift = (uPointer.x - 0.5) * 0.55;

            //  Deep indigo-violet cyberpunk night sky
            vec3 skyTop = vec3(0.02, 0.02, 0.09);
            vec3 skyMid = mix(vec3(0.07, 0.02, 0.18), neonB * 0.22, 0.45);
            vec3 col = mix(skyMid, skyTop, smoothstep(horizon, 0.98, uv.y));

            //  Glowing retro-synth neon sun hovering behind the skyline
            vec2 aspect = vec2(resolution.x / resolution.y, 1.0);
            vec2 sunPos = vec2(0.5 - camShift * 0.18, horizon + 0.13);
            vec2 dSun = (uv - sunPos) * aspect;
            float rSun = length(dSun);

            float sunDisk = smoothstep(0.205, 0.195, rSun);
            float sliceFreq = sin((uv.y - horizon) * 145.0 - time * 1.4);
            float sliceCut = smoothstep(horizon + 0.15, horizon + 0.01, uv.y) * step(0.22, sliceFreq);
            float sunMask = sunDisk * (1.0 - sliceCut * 0.78);
            vec3 sunGrad = mix(neonB, vec3(1.0, 0.88, 0.45), smoothstep(horizon, horizon + 0.28, uv.y));
            col += sunGrad * sunMask * 0.95;

            //  Atmospheric horizon bloom
            float sunHalo = exp(-rSun * 3.6) * 0.55;
            float horizonGlow = exp(-abs(uv.y - horizon) * 12.0);
            col += mix(neonB, neonA, 0.35 + 0.35 * sin(uv.x * 3.14159)) * (sunHalo + horizonGlow * 0.55);

            //  Procedural distant cyberpunk skyline silhouettes with lit neon windows
            if (uv.y >= horizon)
            {
                float bx = (uv.x + camShift * 0.22) * 18.0;
                float bid = floor(bx);
                float bf = fract(bx);
                float bHeight = 0.04 + hash11(bid + 3.1) * 0.16;
                float bTop = horizon + bHeight;

                if (uv.y < bTop && bf > 0.08 && bf < 0.92)
                {
                    col = vec3(0.025, 0.018, 0.06);

                    //  Building rim highlight
                    float rim = smoothstep(0.018, 0.0, abs(uv.y - bTop)) + smoothstep(0.07, 0.0, abs(bf - 0.10)) * 0.4;
                    col += mix(neonA, neonB, step(0.5, hash11(bid * 5.7))) * rim * 0.55;

                    //  Glowing micro-window grid
                    vec2 winGrid = vec2(bf * 6.0, (uv.y - horizon) * 75.0);
                    vec2 wf = fract(winGrid);
                    vec2 wid = floor(winGrid) + vec2(bid * 13.0, 0.0);
                    float winOn = step(0.62, hash21(wid));
                    float winBox = step(0.25, wf.x) * step(wf.x, 0.75) * step(0.28, wf.y) * step(wf.y, 0.72);
                    vec3 winCol = mix(neonA, neonB, step(0.5, hash21(wid + 9.2)));
                    col += winCol * winOn * winBox * 0.55;
                }
            }

            //  Perspective scrolling neon floor grid below the horizon
            if (uv.y < horizon)
            {
                float depth = max(0.008, horizon - uv.y);
                float z = 0.34 / depth;
                float x = (uv.x - 0.5) * z + camShift * 1.4;

                float scrollZ = z + time * 3.4;

                //  Crisp anti-aliased perspective grid lines
                float gx = abs(fract(x * 1.35 + 0.5) - 0.5);
                float gz = abs(fract(scrollZ * 0.85) - 0.5);

                float lineWidth = clamp(0.015 + depth * 0.07, 0.015, 0.065);
                float lineX = smoothstep(lineWidth, 0.0, gx);
                float lineZ = smoothstep(lineWidth * 1.15, 0.0, gz);

                //  Soft glowing bloom around grid bars
                float glowX = exp(-gx * 16.0) * 0.38;
                float glowZ = exp(-gz * 14.0) * 0.34;

                float fade = smoothstep(0.0, 0.14, depth) * (0.45 + 0.55 * smoothstep(0.45, 0.02, depth));
                float pulseWave = 0.5 + 0.5 * sin(scrollZ * 0.55 - time * 5.0);

                vec3 floorBase = vec3(0.025, 0.01, 0.075) * (0.6 + 0.4 * (1.0 - depth));
                vec3 gridCol = neonA * (lineX + glowX) * (0.85 + 0.35 * pulseWave)
                             + neonB * (lineZ + glowZ) * (0.78 + 0.42 * (1.0 - pulseWave));

                //  Wet rain reflection streak down the center highway
                float reflection = exp(-abs(uv.x - 0.5 + camShift * 0.15) * 7.5) * exp(-depth * 3.2);
                col = floorBase + gridCol * fade + mix(neonB, neonA, 0.4) * reflection * 0.5;
            }

            //  Bright laser horizon line
            float laser = exp(-abs(uv.y - horizon) * 95.0);
            col += mix(vec3(1.0, 0.92, 1.0), neonA, 0.45) * laser * 1.25;

            //  Two parallax layers of diagonal neon-lit cyberpunk rain streaks
            float rainNear = rainLayer(uv, 42.0, 1.85, 0.16);
            float rainFar = rainLayer(uv + vec2(0.37, 0.19), 76.0, 1.25, 0.12);
            col += mix(neonA, vec3(0.88, 0.98, 1.0), 0.4) * rainNear * 0.52;
            col += mix(neonB, neonA, 0.5) * rainFar * 0.30;

            return col;
        }

        void main ()
        {
            vec2 uv = outTexCoord;
            vec3 neonA = getPrimaryNeon();
            vec3 neonB = getSecondaryNeon();

            //  Glitch horizontal slice displacement driven by periodic & click pulses
            float bandId = floor(uv.y * 26.0 + floor(time * 18.0) * 0.37);
            float bandRnd = hash11(bandId + floor(time * 14.0) * 19.1);
            float glitchMask = step(0.84 - uGlitch * 0.42, bandRnd) * uGlitch;
            float shift = (hash11(bandId * 3.1 + floor(time * 24.0)) - 0.5) * 0.085 * glitchMask;

            vec2 guv = vec2(uv.x + shift, uv.y);

            //  Chromatic RGB split during glitch pulses
            float rgbSplit = 0.002 + uGlitch * 0.014 * (0.35 + 0.65 * glitchMask);
            vec3 baseCol = sampleScene(guv, neonA, neonB);
            vec3 colR = sampleScene(guv + vec2(rgbSplit, 0.0), neonA, neonB);
            vec3 colB = sampleScene(guv - vec2(rgbSplit, 0.0), neonA, neonB);

            vec3 col = vec3(colR.r, baseCol.g, colB.b);

            //  Electric glitch flash band highlight
            col += mix(neonA, neonB, bandRnd) * glitchMask * 0.24;

            //  Crisp subtle scanlines & vignette framing
            float scanline = 0.91 + 0.09 * sin(uv.y * resolution.y * 1.5 + time * 6.0);
            col *= scanline;

            vec2 centered = uv - 0.5;
            float vig = 1.0 - dot(centered, centered) * 0.95;
            col *= clamp(vig, 0.35, 1.0);

            gl_FragColor = vec4(col, 1.0);
        }
        `;

        this.bgShader = this.add.shader({
            name: 'CyberpunkTitleNeonGridShader',
            fragmentSource: frag,
            initialUniforms: {
                resolution: [ 800, 600 ],
                uPointer: [ 0.5, 0.5 ],
                uGlitch: 0.25,
                uTheme: 0.0
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('uPointer', [ this.pointerX, this.pointerY ]);
                setUniform('uGlitch', this.glitchPower);
                setUniform('uTheme', this.themeIndex);
            }
        }, 400, 300, 800, 600).setDepth(0);

        //  Additive neon spark emitter for drone trails and glitch bursts
        this.sparkEmitter = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'red', 'white' ],
            speed: { min: 45, max: 190 },
            scale: { start: 0.28, end: 0.0 },
            alpha: { start: 0.9, end: 0.0 },
            lifespan: 420,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(14);

        //  Hovering UFO security drones with sweeping scanner cones
        const droneSpecs = [
            { baseX: 168, baseY: 315, ampX: 46, ampY: 16, speed: 1.15, phase: 0.2, scale: 1.5, tint: 0x6ef7ff, coneColor: 0x00eeff },
            { baseX: 632, baseY: 300, ampX: 52, ampY: 18, speed: 0.95, phase: 2.1, scale: 1.6, tint: 0xff8ce2, coneColor: 0xff2ec4 },
            { baseX: 400, baseY: 375, ampX: 115, ampY: 12, speed: 0.72, phase: 4.3, scale: 1.25, tint: 0x8ef9ff, coneColor: 0x38f2ff }
        ];

        for (let i = 0; i < droneSpecs.length; i++)
        {
            const spec = droneSpecs[i];

            const cone = this.add.triangle(
                spec.baseX,
                spec.baseY + 46,
                0, 0,
                -42, 92,
                42, 92,
                spec.coneColor,
                0.18
            ).setBlendMode(Phaser.BlendModes.ADD).setDepth(6);

            const ring = this.add.ellipse(spec.baseX, spec.baseY + 12, 54 * spec.scale, 14 * spec.scale, spec.coneColor, 0.28)
                .setBlendMode(Phaser.BlendModes.ADD)
                .setDepth(7);

            const sprite = this.add.image(spec.baseX, spec.baseY, 'ufo')
                .setScale(spec.scale)
                .setTint(spec.tint)
                .setDepth(8);

            this.drones.push({
                spec,
                cone,
                ring,
                sprite
            });
        }

        //  Layered neon sign centerpiece: 'CYBER PULSE'
        const signStyle = {
            fontFamily: 'monospace',
            fontSize: '74px',
            fontStyle: 'bold',
            letterSpacing: 6
        };

        this.titleGlowMagenta = this.add.text(404, 186, 'CYBER PULSE', {
            ...signStyle,
            color: '#ff22aa',
            stroke: '#ff1493',
            strokeThickness: 14
        }).setOrigin(0.5).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.65).setDepth(10);

        this.titleGlowCyan = this.add.text(396, 182, 'CYBER PULSE', {
            ...signStyle,
            color: '#00f6ff',
            stroke: '#00d8ff',
            strokeThickness: 12
        }).setOrigin(0.5).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.72).setDepth(11);

        this.titleMain = this.add.text(400, 184, 'CYBER PULSE', {
            ...signStyle,
            color: '#e8feff',
            stroke: '#0a1026',
            strokeThickness: 6
        }).setOrigin(0.5).setDepth(12);

        //  Neon underline bars & cyberpunk subtitle
        this.neonBarTop = this.add.rectangle(400, 134, 520, 3, 0x00f6ff, 0.85)
            .setBlendMode(Phaser.BlendModes.ADD)
            .setDepth(12);

        this.neonBarBottom = this.add.rectangle(400, 232, 520, 3, 0xff22aa, 0.85)
            .setBlendMode(Phaser.BlendModes.ADD)
            .setDepth(12);

        this.subtitleText = this.add.text(400, 252, 'SECTOR 09  //  NEURAL OVERDRIVE PROTOCOL', {
            fontFamily: 'monospace',
            fontSize: '15px',
            color: '#9ef8ff',
            stroke: '#0b0520',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(12);

        //  Pulsing arcade press-start prompt badge
        this.startPrompt = this.add.text(400, 488, '[  CLICK OR PRESS SPACE FOR GLITCH SURGE  ]', {
            fontFamily: 'monospace',
            fontSize: '17px',
            fontStyle: 'bold',
            color: '#ff9ce6',
            stroke: '#120424',
            strokeThickness: 5
        }).setOrigin(0.5).setDepth(15);

        //  Top HUD title & theme readout
        this.add.text(400, 24, 'Neon Cyberpunk Title Screen', {
            fontFamily: 'monospace',
            fontSize: '21px',
            color: '#a8f8ff',
            stroke: '#08041a',
            strokeThickness: 5
        }).setOrigin(0.5).setDepth(20);

        this.themeBadge = this.add.text(400, 50, 'Theme: Cyan / Magenta', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#ff8ce0',
            stroke: '#08041a',
            strokeThickness: 3
        }).setOrigin(0.5).setDepth(20);

        //  Bottom control hint
        this.add.text(400, 572, 'Move Mouse: Parallax & Drones  |  Click / SPACE: Glitch Pulse  |  1-3: Neon Palette', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#c8f8ff',
            stroke: '#08041a',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);

        //  Pointer & keyboard interactions (Scene-scoped, zero Phaser.Input.Keyboard globals)
        this.input.on('pointermove', (pointer) =>
        {
            this.targetPointerX = Phaser.Math.Clamp(pointer.x / 800, 0.0, 1.0);
            this.targetPointerY = Phaser.Math.Clamp(1.0 - pointer.y / 600, 0.0, 1.0);
        });

        this.input.on('pointerdown', (pointer) =>
        {
            this.triggerGlitchPulse(pointer.x, pointer.y);
        });

        this.input.keyboard.addKey('SPACE').on('down', () => this.triggerGlitchPulse(400, 184));
        this.input.keyboard.addKey('ENTER').on('down', () => this.triggerGlitchPulse(400, 184));
        this.input.keyboard.addKey('ONE').on('down', () => this.setTheme(0));
        this.input.keyboard.addKey('TWO').on('down', () => this.setTheme(1));
        this.input.keyboard.addKey('THREE').on('down', () => this.setTheme(2));
    }

    setTheme (index)
    {
        this.themeIndex = index;

        const themes = [
            { name: 'Cyan / Magenta', primary: '#00f6ff', secondary: '#ff22aa', barA: 0x00f6ff, barB: 0xff22aa },
            { name: 'Acid / Electric', primary: '#32ff88', secondary: '#14d8ff', barA: 0x32ff88, barB: 0x14d8ff },
            { name: 'Amber / Hot Pink', primary: '#ffb824', secondary: '#ff2470', barA: 0xffb824, barB: 0xff2470 }
        ];

        const t = themes[index];
        this.themeBadge.setText('Theme: ' + t.name);
        this.titleGlowCyan.setColor(t.primary).setStroke(t.primary, 12);
        this.titleGlowMagenta.setColor(t.secondary).setStroke(t.secondary, 14);
        this.neonBarTop.setFillStyle(t.barA, 0.85);
        this.neonBarBottom.setFillStyle(t.barB, 0.85);
        this.triggerGlitchPulse(400, 184);
    }

    triggerGlitchPulse (x, y)
    {
        this.glitchPower = 1.0;
        this.glitchTimer = 0;
        this.sparkEmitter.explode(16, x, y);
        this.cameras.main.shake(120, 0.004);
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        const t = time / 1000;

        //  Smoothly ease pointer parallax
        this.pointerX = Phaser.Math.Linear(this.pointerX, this.targetPointerX, 0.08);
        this.pointerY = Phaser.Math.Linear(this.pointerY, this.targetPointerY, 0.08);

        //  Periodic subtle glitch pulses for a live cyberpunk attract screen
        this.glitchTimer += delta;

        if (this.glitchTimer > 2800)
        {
            this.glitchTimer = 0;
            this.glitchPower = Math.max(this.glitchPower, 0.65);
        }

        if (this.glitchPower > 0.04)
        {
            this.glitchPower = Math.max(0.04, this.glitchPower - dt * 1.45);
        }

        //  Animate neon title sign flicker and glitch chromatic jitter
        const jitterX = (this.glitchPower > 0.25) ? Phaser.Math.Between(-5, 5) * this.glitchPower : 0;
        const flicker = 0.82 + 0.18 * Math.sin(t * 11.0) * Math.sin(t * 2.7);

        this.titleMain.setPosition(400 + jitterX, 184);
        this.titleGlowCyan.setPosition(396 - jitterX * 1.4 - this.glitchPower * 5, 182);
        this.titleGlowMagenta.setPosition(404 + jitterX * 1.4 + this.glitchPower * 5, 186);
        this.titleGlowCyan.setAlpha(0.55 + 0.35 * flicker);
        this.titleGlowMagenta.setAlpha(0.45 + 0.35 * (1.0 - flicker * 0.4));

        //  Pulse the arcade prompt text smoothly
        this.startPrompt.setAlpha(0.55 + 0.45 * Math.sin(t * 4.2));

        //  Update hovering UFO security drones and sweeping scanner cones
        const biasX = (this.pointerX - 0.5) * 44;
        const biasY = (0.5 - this.pointerY) * 26;

        for (let i = 0; i < this.drones.length; i++)
        {
            const drone = this.drones[i];
            const s = drone.spec;

            const x = s.baseX + Math.sin(t * s.speed + s.phase) * s.ampX + biasX * (0.45 + i * 0.2);
            const y = s.baseY + Math.cos(t * (s.speed * 1.6) + s.phase) * s.ampY + biasY * 0.5;
            const sway = Math.cos(t * s.speed + s.phase) * 0.12;

            drone.sprite.setPosition(x, y);
            drone.sprite.setRotation(sway);

            drone.ring.setPosition(x, y + 12 * s.scale);
            drone.ring.setScale(1.0 + 0.1 * Math.sin(t * 6.0 + i));

            drone.cone.setPosition(x, y + 48);
            drone.cone.setRotation(Math.sin(t * 1.5 + s.phase) * 0.22 - sway);
            drone.cone.setAlpha(0.14 + 0.08 * Math.sin(t * 5.0 + s.phase));
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#050212',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
