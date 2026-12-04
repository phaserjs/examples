class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.monsters = [];
        this.autoSweep = true;
        this.focusedBeam = false;
        this.lightX = 400;
        this.lightY = 300;
        this.targetX = 400;
        this.targetY = 300;
        this.aimX = 1.0;
        this.aimY = 0.0;
        this.beamRadius = 1.0;
        this.flareBoost = 0.0;
        this.modeText = null;
    }

    preload ()
    {
        this.load.image('cavern', 'assets/skies/cavern1.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.image('skullcandle', 'assets/sprites/skullcandle.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Dungeon cavern backdrop
        this.add.image(400, 300, 'cavern')
            .setDisplaySize(800, 600)
            .setDepth(0);

        //  Atmospheric skull candles placed along the dungeon floor
        const candlePositions = [
            { x: 112, y: 492 },
            { x: 688, y: 496 }
        ];

        for (let i = 0; i < candlePositions.length; i++)
        {
            const cp = candlePositions[i];
            this.add.image(cp.x, cp.y, 'skullcandle')
                .setScale(0.9)
                .setDepth(3);

            this.add.particles(cp.x, cp.y - 24, 'flares', {
                frame: [ 'yellow', 'red' ],
                speedY: { min: -28, max: -12 },
                speedX: { min: -8, max: 8 },
                scale: { start: 0.16, end: 0.0 },
                alpha: { start: 0.75, end: 0.0 },
                lifespan: 650,
                frequency: 90,
                blendMode: Phaser.BlendModes.ADD
            }).setDepth(4);
        }

        //  Populate the dungeon chamber with monsters atlas sprites waiting in the dark
        const monsterSpecs = [
            { frame: 'magmagolem', x: 165, y: 205, scale: 0.48, flip: false, bob: 5, speed: 1.7 },
            { frame: 'icegolem', x: 635, y: 205, scale: 0.46, flip: true, bob: 5, speed: 1.5 },
            { frame: 'stonegolem', x: 400, y: 175, scale: 0.45, flip: false, bob: 4, speed: 1.3 },
            { frame: 'troll', x: 255, y: 345, scale: 0.50, flip: false, bob: 6, speed: 2.0 },
            { frame: 'ogre', x: 540, y: 345, scale: 0.50, flip: true, bob: 6, speed: 1.8 },
            { frame: 'giantspider', x: 410, y: 445, scale: 0.54, flip: false, bob: 7, speed: 2.6 },
            { frame: 'slime', x: 155, y: 430, scale: 0.48, flip: false, bob: 8, speed: 3.1 },
            { frame: 'zombie', x: 640, y: 430, scale: 0.68, flip: true, bob: 5, speed: 2.2 }
        ];

        for (let i = 0; i < monsterSpecs.length; i++)
        {
            const spec = monsterSpecs[i];
            const sprite = this.add.image(spec.x, spec.y, 'monsters', spec.frame)
                .setScale(spec.scale)
                .setFlipX(spec.flip)
                .setDepth(6 + (i % 3));

            this.monsters.push({
                sprite: sprite,
                baseX: spec.x,
                baseY: spec.y,
                baseScale: spec.scale,
                bob: spec.bob,
                speed: spec.speed,
                phase: i * 0.95
            });
        }

        //  Smooth radial torchlight + directional flashlight fog-of-war overlay.
        //  Uses 3-octave value noise (classic 2D hash noise) and premultiplied alpha output.
        const frag = `
        #ifdef GL_FRAGMENT_PRECISION_HIGH
        precision highp float;
        #else
        precision mediump float;
        #endif

        uniform float time;
        uniform vec2 resolution;
        uniform vec2 uLightPos;
        uniform vec2 uAimDir;
        uniform float uBeamRadius;
        uniform float uFocusMode;
        uniform float uFlare;

        varying vec2 outTexCoord;

        float hash21 (vec2 p)
        {
            p = fract(p * vec2(127.1, 311.7));
            p += dot(p, p + 34.53);
            return fract(p.x * p.y);
        }

        float noise2d (vec2 p)
        {
            vec2 i = floor(p);
            vec2 f = fract(p);
            vec2 u = f * f * (3.0 - 2.0 * f);

            float a = hash21(i + vec2(0.0, 0.0));
            float b = hash21(i + vec2(1.0, 0.0));
            float c = hash21(i + vec2(0.0, 1.0));
            float d = hash21(i + vec2(1.0, 1.0));

            return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
        }

        float fbmFog (vec2 p)
        {
            float v = 0.0;
            float a = 0.5;
            mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);

            for (int i = 0; i < 3; i++)
            {
                v += a * noise2d(p);
                p = rot * p * 2.05 + vec2(11.3, 17.7);
                a *= 0.5;
            }

            return v;
        }

        void main ()
        {
            vec2 uv = outTexCoord;
            float aspect = resolution.x / resolution.y;
            vec2 delta = (uv - uLightPos) * vec2(aspect, 1.0);
            float dist = length(delta);
            vec2 dir = delta / max(dist, 0.0001);

            //  Subtle warm torch flame flicker
            float flicker = 1.0
                + 0.028 * sin(time * 10.5)
                + 0.018 * sin(time * 22.3 + 1.7);

            //  Drifting dungeon mist texture inside the darkness
            vec2 fogUv = vec2(uv.x * aspect, uv.y) * 3.4 + vec2(time * 0.09, -time * 0.06);
            float mist = fbmFog(fogUv);
            float mistDetail = fbmFog(fogUv * 1.9 - vec2(time * 0.14, time * 0.05));
            float fogPattern = mist * 0.65 + mistDetail * 0.35;

            //  Smooth radial torch pool around the pointer
            float baseRadius = mix(0.27, 0.17, uFocusMode) * uBeamRadius * flicker + uFlare * 0.14;
            float radialLight = 1.0 - smoothstep(baseRadius * 0.32, baseRadius, dist);

            //  Directional flashlight cone extending along aim vector
            vec2 aim = normalize(uAimDir);
            float align = dot(dir, aim);
            float coneInner = mix(0.64, 0.82, uFocusMode);
            float coneOuter = mix(0.92, 0.97, uFocusMode);
            float coneAngle = smoothstep(coneInner, coneOuter, align);
            float coneRange = mix(0.56, 0.84, uFocusMode) * uBeamRadius * flicker + uFlare * 0.18;
            float coneFalloff = 1.0 - smoothstep(0.04, coneRange, dist);
            float coneLight = coneAngle * coneFalloff * mix(0.86, 1.0, uFocusMode);

            //  Soft secondary warm glow near the two floor skull candles
            vec2 cLeft = (uv - vec2(0.14, 0.18)) * vec2(aspect, 1.0);
            vec2 cRight = (uv - vec2(0.86, 0.17)) * vec2(aspect, 1.0);
            float candleGlow = (1.0 - smoothstep(0.02, 0.17 * flicker, length(cLeft))) * 0.32
                + (1.0 - smoothstep(0.02, 0.17 * flicker, length(cRight))) * 0.32;

            //  Combine total illumination and convert into darkness opacity
            float totalLight = clamp(max(radialLight, coneLight) + radialLight * 0.25 + candleGlow, 0.0, 1.0);
            float darkness = 1.0 - totalLight;

            //  Eerie indigo-charcoal fog-of-war with warm amber torchlight rim falloff
            vec3 deepShadow = vec3(0.015, 0.018, 0.042);
            vec3 mistTint = vec3(0.055, 0.075, 0.135);
            vec3 warmRim = vec3(0.42, 0.22, 0.06);

            float rimBand = smoothstep(0.05, 0.45, darkness) * (1.0 - smoothstep(0.45, 0.88, darkness));
            vec3 col = mix(deepShadow, mistTint, fogPattern * 0.85);
            col = mix(col, warmRim, rimBand * (0.48 + uFlare * 0.35));

            //  Deep darkness reaches 0.94 alpha; illuminated core is completely clear
            float alpha = clamp(darkness * (0.88 + fogPattern * 0.08), 0.0, 0.95);

            //  Premultiplied alpha output for smooth compositing over sprites
            gl_FragColor = vec4(col * alpha, alpha);
        }
        `;

        this.add.shader({
            name: 'InteractiveFlashlightFogOfWar',
            fragmentSource: frag,
            initialUniforms: {
                resolution: [ 800, 600 ],
                uLightPos: [ 0.5, 0.5 ],
                uAimDir: [ 1.0, 0.0 ],
                uBeamRadius: 1.0,
                uFocusMode: 0.0,
                uFlare: 0.0
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('uLightPos', [ this.lightX / 800, 1.0 - (this.lightY / 600) ]);
                setUniform('uAimDir', [ this.aimX, -this.aimY ]);
                setUniform('uBeamRadius', this.beamRadius);
                setUniform('uFocusMode', this.focusedBeam ? 1.0 : 0.0);
                setUniform('uFlare', this.flareBoost);
            }
        }, 400, 300, 800, 600).setDepth(15);

        //  Pointer follows flashlight; auto-sweeps until pointer moves
        this.input.on('pointermove', (pointer) =>
        {
            this.autoSweep = false;
            this.targetX = Phaser.Math.Clamp(pointer.x, 20, 780);
            this.targetY = Phaser.Math.Clamp(pointer.y, 20, 580);
        });

        this.input.on('pointerdown', (pointer) =>
        {
            this.autoSweep = false;
            this.targetX = Phaser.Math.Clamp(pointer.x, 20, 780);
            this.targetY = Phaser.Math.Clamp(pointer.y, 20, 580);
            this.focusedBeam = !this.focusedBeam;
            this.flareBoost = 1.0;
            this.modeText.setText(this.focusedBeam ? 'BEAM: FOCUSED' : 'BEAM: WIDE TORCH');
        });

        const resetKey = this.input.keyboard.addKey('R');
        resetKey.on('down', () =>
        {
            this.autoSweep = true;
        });

        //  HUD above the fog overlay
        this.add.text(400, 24, 'Interactive Flashlight Fog of War', {
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: '22px',
            fontStyle: 'bold',
            color: '#ffefc8',
            stroke: '#0a0814',
            strokeThickness: 5
        }).setOrigin(0.5).setDepth(25);

        this.modeText = this.add.text(780, 24, 'BEAM: WIDE TORCH', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#ffd480',
            stroke: '#0a0814',
            strokeThickness: 4
        }).setOrigin(1, 0.5).setDepth(25);

        this.add.text(400, 572, 'Move mouse to sweep flashlight  |  Click: Toggle beam focus  |  R: Auto-sweep', {
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: '13px',
            color: '#e8d8b8',
            stroke: '#080710',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(25);
    }

    update (time, delta)
    {
        const dt = Math.min(delta / 1000, 0.05);
        const t = time / 1000;

        //  Auto-sweep across the monster-filled cavern until the user moves the pointer
        if (this.autoSweep)
        {
            this.targetX = 400 + Math.sin(t * 0.72) * 235;
            this.targetY = 315 + Math.sin(t * 1.44) * 115;
        }

        const prevX = this.lightX;
        const prevY = this.lightY;

        this.lightX = Phaser.Math.Linear(this.lightX, this.targetX, Math.min(1, dt * 8.5));
        this.lightY = Phaser.Math.Linear(this.lightY, this.targetY, Math.min(1, dt * 8.5));

        //  Smoothly orient the directional beam along movement velocity (or gentle scan sweep when still)
        const vx = this.lightX - prevX;
        const vy = this.lightY - prevY;
        const speed = Math.hypot(vx, vy);

        let desiredAimX = this.aimX;
        let desiredAimY = this.aimY;

        if (speed > 0.35)
        {
            desiredAimX = vx / speed;
            desiredAimY = vy / speed;
        }
        else
        {
            const sweepAngle = Math.sin(t * 0.9) * 0.85 - 0.35;
            desiredAimX = Math.cos(sweepAngle);
            desiredAimY = Math.sin(sweepAngle);
        }

        this.aimX = Phaser.Math.Linear(this.aimX, desiredAimX, Math.min(1, dt * 5.0));
        this.aimY = Phaser.Math.Linear(this.aimY, desiredAimY, Math.min(1, dt * 5.0));

        const aimLen = Math.hypot(this.aimX, this.aimY) || 1;
        this.aimX /= aimLen;
        this.aimY /= aimLen;

        this.flareBoost = Math.max(0.0, this.flareBoost - dt * 2.4);

        //  Animate dungeon monsters with idle breathing and subtle startled hop when lit
        for (let i = 0; i < this.monsters.length; i++)
        {
            const m = this.monsters[i];
            const dist = Phaser.Math.Distance.Between(m.baseX, m.baseY, this.lightX, this.lightY);
            const litFactor = Phaser.Math.Clamp(1.0 - dist / 240, 0.0, 1.0);

            const breathe = Math.sin(t * m.speed + m.phase);
            m.sprite.y = m.baseY + breathe * m.bob - litFactor * 5.0;

            const scalePulse = 1.0 + breathe * 0.025 + litFactor * 0.06;
            m.sprite.setScale(m.baseScale * scalePulse, m.baseScale * (2.0 - scalePulse));
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    parent: 'phaser-example',
    width: 800,
    height: 600,
    backgroundColor: '#05060d',
    scene: Example
};

const game = new Phaser.Game(config);
