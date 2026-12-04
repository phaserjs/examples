class Example extends Phaser.Scene
{
    constructor ()
    {
        super();
    }

    preload ()
    {
        this.load.spritesheet('fish', 'assets/sprites/fish-136x80.png', { frameWidth: 136, frameHeight: 80 });
        this.load.image('bubble', 'assets/sprites/orb-blue.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Voronoi / Worley cellular caustics (Steven Worley / Inigo Quilez cellular distance)
        //  layered with volumetric sunbeam shafts over a shaded reef floor.
        const frag = `
        #ifdef GL_FRAGMENT_PRECISION_HIGH
        precision highp float;
        #else
        precision mediump float;
        #endif

        uniform float time;
        uniform vec2 resolution;
        uniform vec2 sunPos;
        uniform float surge;

        varying vec2 outTexCoord;

        vec2 hash22 (vec2 p)
        {
            p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
            return fract(sin(p) * 43758.5453);
        }

        float voronoiCaustic (vec2 p, float t)
        {
            vec2 n = floor(p);
            vec2 f = fract(p);
            float md = 8.0;

            for (int j = -1; j <= 1; j++)
            {
                for (int i = -1; i <= 1; i++)
                {
                    vec2 g = vec2(float(i), float(j));
                    vec2 o = hash22(n + g);
                    o = 0.5 + 0.45 * sin(t + 6.2831 * o);
                    vec2 r = g + o - f;
                    float d = dot(r, r);
                    md = min(md, d);
                }
            }

            return sqrt(md);
        }

        void main ()
        {
            vec2 uv = outTexCoord;
            float aspect = resolution.x / resolution.y;
            vec2 p = vec2(uv.x * aspect, uv.y);

            //  Deep teal ocean vertical gradient
            vec3 shallowCol = vec3(0.05, 0.56, 0.66);
            vec3 midCol = vec3(0.02, 0.25, 0.38);
            vec3 deepCol = vec3(0.01, 0.08, 0.16);
            vec3 col = mix(deepCol, midCol, smoothstep(0.0, 0.55, uv.y));
            col = mix(col, shallowCol, smoothstep(0.45, 1.0, uv.y));

            //  Gentle water refraction wobble
            vec2 warp = vec2(
                sin(p.y * 4.5 + time * 1.1) * 0.035,
                cos(p.x * 3.8 - time * 0.9) * 0.025
            );

            //  Two drifting Voronoi caustic layers
            vec2 cUv = (p + warp) * 5.2;
            float c1 = voronoiCaustic(cUv + vec2(time * 0.22, -time * 0.14), time * 1.25);
            float c2 = voronoiCaustic(cUv * 1.48 + vec2(-time * 0.18, time * 0.12) + vec2(3.7, 1.9), -time * 0.95);
            float causticWeb = pow(clamp(c1 * 0.58 + c2 * 0.52, 0.0, 1.0), 3.2);
            float causticSharp = pow(clamp(min(c1, c2) * 1.15, 0.0, 1.0), 4.0);
            float caustics = causticWeb * 0.85 + causticSharp * 0.65;

            //  Volumetric sunbeam shafts radiating from the surface
            vec2 sunOrigin = vec2(sunPos.x * aspect, 1.18);
            vec2 toSun = p - sunOrigin;
            float rayAngle = atan(toSun.x, -toSun.y);
            float beams = 0.0;
            beams += pow(max(sin(rayAngle * 9.0 + time * 0.55), 0.0), 3.0) * 0.55;
            beams += pow(max(sin(rayAngle * 17.0 - time * 0.85 + 1.2), 0.0), 4.0) * 0.40;
            beams += pow(max(sin(rayAngle * 5.0 + time * 0.30 + 2.4), 0.0), 2.0) * 0.35;
            float beamFalloff = smoothstep(0.08, 0.98, uv.y) * exp(-rayAngle * rayAngle * 1.85);
            float sunGlow = exp(-length(toSun) * 1.65) * 0.45;

            vec3 rayCol = vec3(0.45, 0.96, 1.0);
            col += rayCol * (beams * beamFalloff * (0.48 + surge * 0.25) + sunGlow);

            //  Suspended mid-water caustics strongest near the surface
            float waterCausticMask = smoothstep(0.10, 0.95, uv.y);
            col += vec3(0.32, 0.92, 0.95) * caustics * waterCausticMask * (0.58 + surge * 0.35);

            //  Interactive click surge ripple
            vec2 clickPt = vec2(sunPos.x * aspect, sunPos.y);
            float ringDist = length(p - clickPt);
            float ripple = exp(-abs(ringDist - (1.0 - surge) * 0.75) * 18.0) * surge;
            col += vec3(0.55, 1.0, 0.98) * ripple * 0.65;

            //  Distant reef silhouette
            float backReefY = 0.19
                + 0.045 * sin(uv.x * 5.2 + 0.4)
                + 0.025 * sin(uv.x * 12.5 - 1.1)
                + 0.012 * cos(uv.x * 23.0 + 0.7);
            float backReefMask = smoothstep(backReefY + 0.015, backReefY - 0.008, uv.y);
            vec3 backReefCol = vec3(0.02, 0.14, 0.22) + vec3(0.08, 0.42, 0.48) * caustics * 0.45;
            col = mix(col, backReefCol, backReefMask * 0.85);

            //  Foreground sandy reef floor catching bright caustic nets
            float sandY = 0.115
                + 0.024 * sin(uv.x * 4.0 - 0.5)
                + 0.010 * cos(uv.x * 10.5 + 0.8);
            float sandMask = smoothstep(sandY + 0.010, sandY - 0.006, uv.y);
            float sandDepth = clamp(uv.y / max(sandY, 0.001), 0.0, 1.0);
            vec2 floorUv = vec2(p.x * 6.5, (uv.y / max(sandY, 0.02)) * 2.4);
            float floorCaustic = pow(voronoiCaustic(floorUv + vec2(time * 0.25, 0.0), time * 1.3), 2.8);
            vec3 sandCol = mix(vec3(0.04, 0.16, 0.22), vec3(0.14, 0.38, 0.40), sandDepth);
            sandCol += vec3(0.45, 0.98, 0.92) * (caustics * 0.55 + floorCaustic * 0.85) * (0.5 + 0.5 * sandDepth);
            col = mix(col, sandCol, sandMask);

            //  Surface shimmer band at very top
            float surfaceGlint = smoothstep(0.91, 1.0, uv.y) * (0.55 + 0.45 * sin(uv.x * 24.0 + time * 2.6));
            col += vec3(0.55, 0.98, 1.0) * surfaceGlint * 0.38;

            //  Subtle underwater depth vignette
            float vig = 1.0 - 0.26 * dot(uv - 0.5, uv - 0.5) * 2.2;
            col *= clamp(vig, 0.65, 1.0);

            gl_FragColor = vec4(col, 1.0);
        }
        `;

        this.sunTargetX = 0.36;
        this.sunTargetY = 0.65;
        this.sunX = 0.36;
        this.sunY = 0.65;
        this.surge = 0.35;
        this.currentDir = 1;

        this.add.shader({
            name: 'UnderwaterCausticsReef',
            fragmentSource: frag,
            initialUniforms: {
                resolution: [ 800, 600 ],
                sunPos: [ 0.36, 0.65 ],
                surge: 0.35
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('sunPos', [ this.sunX, this.sunY ]);
                setUniform('surge', this.surge);
            }
        }, 400, 300, 800, 600);

        //  Ambient rising reef bubbles from vents along the seabed
        this.ambientBubbles = this.add.particles(0, 0, 'bubble', {
            x: { min: 40, max: 760 },
            y: 565,
            lifespan: { min: 3200, max: 5800 },
            speedY: { min: -75, max: -135 },
            speedX: { min: -16, max: 16 },
            scale: { start: 0.22, end: 0.52 },
            alpha: { start: 0.55, end: 0.0 },
            tint: [ 0x8ef7ff, 0xccfaff, 0x62d9f5 ],
            blendMode: Phaser.BlendModes.ADD,
            frequency: 140,
            quantity: 1
        });

        //  Pre-warm ambient bubbles so the reef looks lively on frame 1
        this.ambientBubbles.fastForward(2800);

        //  Burst emitter for click bubble surges
        this.bubbleBurst = this.add.particles(0, 0, 'bubble', {
            lifespan: { min: 1400, max: 2600 },
            speedY: { min: -110, max: -230 },
            speedX: { min: -70, max: 70 },
            scale: { start: 0.25, end: 0.62 },
            alpha: { start: 0.85, end: 0.0 },
            tint: [ 0xa6fcff, 0xffffff, 0x67e8ff ],
            blendMode: Phaser.BlendModes.ADD,
            emitting: false
        });

        this.sparkleBurst = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'white' ],
            lifespan: { min: 700, max: 1300 },
            speed: { min: 30, max: 120 },
            scale: { start: 0.28, end: 0.0 },
            alpha: { start: 0.75, end: 0.0 },
            blendMode: Phaser.BlendModes.ADD,
            emitting: false
        });

        //  Create a layered school of 11 swimming fish (frames 0, 1, 2 face RIGHT)
        this.school = [];
        const layers = [
            { count: 4, scale: 0.38, speed: 52, alpha: 0.65, tint: 0x6ac8d6, yMin: 120, yMax: 340, depth: 2 },
            { count: 4, scale: 0.56, speed: 82, alpha: 0.90, tint: 0xbaf2f8, yMin: 170, yMax: 440, depth: 4 },
            { count: 3, scale: 0.74, speed: 112, alpha: 1.0, tint: 0xffffff, yMin: 230, yMax: 470, depth: 6 }
        ];

        let idx = 0;
        for (const layer of layers)
        {
            for (let i = 0; i < layer.count; i++)
            {
                const startX = 70 + ((idx * 173) % 680);
                const baseY = Phaser.Math.Between(layer.yMin, layer.yMax);
                const frame = idx % 3;
                const sprite = this.add.sprite(startX, baseY, 'fish', frame);

                sprite.setScale(layer.scale);
                sprite.setAlpha(layer.alpha);
                sprite.setDepth(layer.depth);

                if (layer.tint !== 0xffffff)
                {
                    sprite.setTint(layer.tint);
                }

                this.school.push({
                    sprite: sprite,
                    baseScale: layer.scale,
                    baseY: baseY,
                    speed: layer.speed + Phaser.Math.Between(-12, 16),
                    boost: 0,
                    bobAmp: Phaser.Math.Between(12, 28),
                    bobFreq: 1.4 + (idx % 4) * 0.35,
                    phase: idx * 1.15,
                    wiggleFreq: 5.5 + (idx % 3) * 1.2
                });

                idx++;
            }
        }

        //  Pointer & keyboard interactivity
        this.pointerActive = false;
        this.pointerX = 400;
        this.pointerY = 260;

        this.input.on('pointermove', (pointer) =>
        {
            this.pointerActive = true;
            this.pointerX = pointer.x;
            this.pointerY = pointer.y;
            this.sunTargetX = Phaser.Math.Clamp(pointer.x / 800, 0.12, 0.88);
            this.sunTargetY = Phaser.Math.Clamp(1.0 - (pointer.y / 600), 0.15, 0.90);
        });

        this.input.on('pointerdown', (pointer) =>
        {
            this.sunTargetX = Phaser.Math.Clamp(pointer.x / 800, 0.12, 0.88);
            this.sunTargetY = Phaser.Math.Clamp(1.0 - (pointer.y / 600), 0.15, 0.90);
            this.surge = 1.0;

            this.bubbleBurst.explode(18, pointer.x, pointer.y);
            this.sparkleBurst.explode(14, pointer.x, pointer.y);

            //  Give nearby fish a playful dart boost
            for (const f of this.school)
            {
                const dist = Phaser.Math.Distance.Between(f.sprite.x, f.sprite.y, pointer.x, pointer.y);
                if (dist < 220)
                {
                    f.boost = 150;
                }
            }
        });

        this.spaceKey = this.input.keyboard.addKey('SPACE');
        this.spaceKey.on('down', () =>
        {
            this.currentDir *= -1;
            this.surge = 0.75;
        });

        //  Clean HUD title and controls footer
        this.add.text(400, 24, 'Underwater Caustics Reef', {
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: '22px',
            fontStyle: 'bold',
            color: '#e6ffff',
            stroke: '#042636',
            strokeThickness: 5
        }).setOrigin(0.5).setDepth(20);

        this.add.text(400, 572, 'Move mouse to shift sunbeams  |  Click for bubble surge  |  SPACE to reverse school', {
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: '13px',
            color: '#c7f6ff',
            stroke: '#031d29',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);
    }

    update (time, delta)
    {
        const dt = Math.min(delta / 1000, 0.05);
        const t = time / 1000;

        //  Smooth sunbeam drift when idle, or track pointer smoothly
        if (!this.pointerActive)
        {
            this.sunTargetX = 0.5 + Math.sin(t * 0.35) * 0.22;
            this.sunTargetY = 0.62;
        }

        this.sunX = Phaser.Math.Linear(this.sunX, this.sunTargetX, dt * 3.5);
        this.sunY = Phaser.Math.Linear(this.sunY, this.sunTargetY, dt * 3.5);
        this.surge = Math.max(0.0, this.surge - dt * 0.95);

        //  Animate school of fish
        for (const f of this.school)
        {
            f.boost = Phaser.Math.Linear(f.boost, 0, dt * 3.0);

            const vx = (f.speed + f.boost) * this.currentDir;
            f.sprite.x += vx * dt;

            //  Wrap cleanly off-screen
            if (this.currentDir > 0 && f.sprite.x > 890)
            {
                f.sprite.x = -90;
            }
            else if (this.currentDir < 0 && f.sprite.x < -90)
            {
                f.sprite.x = 890;
            }

            //  Vertical sinusoidal swim with gentle cursor avoidance
            let targetY = f.baseY + Math.sin(t * f.bobFreq + f.phase) * f.bobAmp;

            if (this.pointerActive)
            {
                const dx = f.sprite.x - this.pointerX;
                const dy = f.sprite.y - this.pointerY;
                const dist = Math.hypot(dx, dy);

                if (dist < 130 && dist > 1)
                {
                    targetY += (dy / dist) * (130 - dist) * 0.45;
                }
            }

            const prevY = f.sprite.y;
            f.sprite.y = Phaser.Math.Linear(f.sprite.y, Phaser.Math.Clamp(targetY, 75, 505), dt * 4.5);

            const vy = (f.sprite.y - prevY) / Math.max(dt, 0.001);
            f.sprite.setFlipX(this.currentDir < 0);

            //  Subtle pitch tilt matching climb/dive and fin wiggle squash-stretch
            const tilt = Phaser.Math.Clamp(vy * 0.0022 * this.currentDir, -0.22, 0.22);
            f.sprite.setRotation(tilt);

            const wiggle = Math.sin(t * f.wiggleFreq + f.phase) * 0.045;
            f.sprite.setScale(f.baseScale * (1.0 + wiggle), f.baseScale * (1.0 - wiggle * 0.7));
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    parent: 'phaser-example',
    width: 800,
    height: 600,
    backgroundColor: '#041824',
    scene: Example
};

const game = new Phaser.Game(config);
