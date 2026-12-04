class Example extends Phaser.Scene
{
    constructor ()
    {
        super();
    }

    preload ()
    {
        this.load.image('plane', 'assets/sprites/ww2plane.png');
        this.load.image('lantern-core', 'assets/sprites/orb-red.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Multi-ribbon aurora borealis curtain shader with twinkling starfield,
        //  pine mountain silhouettes, and calm arctic fjord reflections.
        const frag = `
        #ifdef GL_FRAGMENT_PRECISION_HIGH
        precision highp float;
        #else
        precision mediump float;
        #endif

        uniform float time;
        uniform vec2 resolution;
        uniform vec2 windOffset;
        uniform float auroraBoost;

        varying vec2 outTexCoord;

        float hash21 (vec2 p)
        {
            p = fract(p * vec2(123.34, 456.21));
            p += dot(p, p + 45.32);
            return fract(p.x * p.y);
        }

        float starLayer (vec2 uv, float scale, float t)
        {
            vec2 gv = fract(uv * scale) - 0.5;
            vec2 id = floor(uv * scale);
            float n = hash21(id);

            if (n < 0.945)
            {
                return 0.0;
            }

            vec2 offset = vec2(fract(n * 31.7) - 0.5, fract(n * 73.1) - 0.5) * 0.65;
            float d = length(gv - offset);
            float twinkle = 0.55 + 0.45 * sin(t * (2.0 + fract(n * 19.0) * 3.0) + n * 62.8);
            return smoothstep(0.11, 0.01, d) * twinkle;
        }

        vec3 auroraField (vec2 uv, float t, vec2 wind, float boost)
        {
            vec3 acc = vec3(0.0);

            for (int i = 0; i < 6; i++)
            {
                float fi = float(i);
                float waveX = uv.x * (2.4 + fi * 0.42) + t * (0.24 + fi * 0.045) + wind.x * 1.4 + fi * 1.35;
                float fold = 0.085 * sin(waveX) + 0.038 * sin(waveX * 2.15 - t * 0.42 + fi * 2.2);
                float baseY = 0.38 + fi * 0.058 + fold + (wind.y - 0.5) * 0.08;

                float dy = uv.y - baseY;

                //  Crisp glowing lower edge fading smoothly up into vertical curtains
                float lowerEdge = smoothstep(-0.028, 0.018, dy);
                float upperFade = exp(-max(dy, 0.0) * (5.2 + fi * 0.45));
                float curtainMask = lowerEdge * upperFade;

                //  Vertical shimmering ray striations along the ribbon
                float rayPhase = uv.x * (22.0 + fi * 6.5) + sin(uv.x * 5.0 + t * 0.5 + fi) * 2.4;
                float rays = 0.48 + 0.52 * sin(rayPhase + t * (1.05 + fi * 0.18));
                rays = pow(clamp(rays, 0.0, 1.0), 1.6);

                //  Height color gradient: luminous emerald green -> cyan -> violet tips
                float heightT = clamp(dy * 3.2, 0.0, 1.0);
                vec3 greenCol = vec3(0.08, 0.98, 0.56);
                vec3 tealCol = vec3(0.12, 0.76, 0.96);
                vec3 violetCol = vec3(0.62, 0.16, 0.96);

                vec3 ribbonCol = mix(greenCol, tealCol, smoothstep(0.15, 0.55, heightT));
                ribbonCol = mix(ribbonCol, violetCol, smoothstep(0.45, 0.95, heightT));

                float weight = (0.34 - fi * 0.032) * (1.0 + boost * 0.65);
                acc += ribbonCol * curtainMask * (0.45 + 0.75 * rays) * weight;
            }

            return acc;
        }

        void main ()
        {
            vec2 uv = outTexCoord;
            float aspect = resolution.x / resolution.y;
            vec2 p = vec2(uv.x * aspect, uv.y);

            //  Deep arctic midnight sky gradient
            vec3 zenith = vec3(0.01, 0.02, 0.07);
            vec3 horizon = vec3(0.03, 0.10, 0.17);
            vec3 col = mix(horizon, zenith, smoothstep(0.12, 0.95, uv.y));

            //  Two layers of crisp twinkling stars
            float stars = starLayer(p, 46.0, time) * 0.95 + starLayer(p + vec2(4.2, 1.7), 82.0, time * 1.2) * 0.65;
            col += vec3(0.84, 0.93, 1.0) * stars * smoothstep(0.18, 0.45, uv.y);

            //  Aurora borealis ribbon curtains
            vec3 aurora = auroraField(uv, time, windOffset, auroraBoost);
            col += aurora * smoothstep(0.12, 0.34, uv.y);

            //  Distant snow-dusted mountain silhouette
            float farMtn = 0.21
                + 0.065 * sin(uv.x * 5.8 + 0.9)
                + 0.035 * sin(uv.x * 13.5 - 0.6)
                + 0.018 * abs(sin(uv.x * 23.0 + 1.2));
            float farMask = smoothstep(farMtn + 0.008, farMtn - 0.004, uv.y);
            vec3 farCol = vec3(0.025, 0.055, 0.10) + aurora * 0.12;
            col = mix(col, farCol, farMask);

            //  Foreground dark pine ridge silhouette
            float pineNotch = 0.011 * abs(sin(uv.x * 115.0)) + 0.007 * sin(uv.x * 210.0 + 1.3);
            float nearMtn = 0.135
                + 0.032 * sin(uv.x * 4.1 - 0.7)
                + 0.018 * cos(uv.x * 9.8 + 0.3)
                + pineNotch;
            float nearMask = smoothstep(nearMtn + 0.005, nearMtn - 0.003, uv.y);
            vec3 nearCol = vec3(0.012, 0.022, 0.040);
            col = mix(col, nearCol, nearMask);

            //  Calm fjord reflection band along the bottom edge
            float waterLine = 0.088;
            if (uv.y < waterLine)
            {
                vec2 reflUv = vec2(
                    uv.x + sin(uv.y * 140.0 + time * 2.4) * 0.005,
                    waterLine + (waterLine - uv.y) * 4.8 + 0.28
                );
                vec3 reflAurora = auroraField(reflUv, time, windOffset, auroraBoost);
                float waterFade = smoothstep(0.0, waterLine, uv.y);
                vec3 waterCol = vec3(0.015, 0.045, 0.085) + reflAurora * (0.42 + 0.25 * waterFade);
                float shoreMask = smoothstep(waterLine, waterLine - 0.012, uv.y);
                col = mix(col, waterCol, shoreMask);
            }

            //  Subtle night vignette
            float vig = 1.0 - 0.22 * dot(uv - 0.5, uv - 0.5) * 2.0;
            col *= clamp(vig, 0.72, 1.0);

            gl_FragColor = vec4(col, 1.0);
        }
        `;

        this.windX = 0.0;
        this.windY = 0.5;
        this.auroraBoost = 0.35;

        this.add.shader({
            name: 'AuroraBorealisNight',
            fragmentSource: frag,
            initialUniforms: {
                resolution: [ 800, 600 ],
                windOffset: [ 0.0, 0.5 ],
                auroraBoost: 0.35
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('windOffset', [ this.windX, this.windY ]);
                setUniform('auroraBoost', this.auroraBoost);
            }
        }, 400, 300, 800, 600);

        //  Soft wingtip contrail sparkles behind the gliding plane
        this.contrail = this.add.particles(0, 0, 'flares', {
            frame: [ 'white', 'green' ],
            lifespan: { min: 450, max: 850 },
            speed: { min: 4, max: 18 },
            scale: { start: 0.16, end: 0.0 },
            alpha: { start: 0.45, end: 0.0 },
            blendMode: Phaser.BlendModes.ADD,
            emitting: false
        }).setDepth(7);

        //  Gently rising glowing paper lanterns across depth layers
        this.lanterns = [];
        for (let i = 0; i < 14; i++)
        {
            this.spawnLantern(
                Phaser.Math.Between(50, 750),
                Phaser.Math.Between(90, 540),
                0.45 + (i % 4) * 0.22
            );
        }

        //  Gliding WWII plane (sprite faces UP, so rotation = heading + PI / 2)
        this.plane = this.add.image(220, 220, 'plane')
            .setScale(1.15)
            .setTint(0xd8f8ff)
            .setDepth(10);

        this.planeVx = 110;
        this.planeVy = 0;
        this.manualUntil = 0;
        this.targetX = 400;
        this.targetY = 215;

        this.input.on('pointermove', (pointer) =>
        {
            this.targetX = Phaser.Math.Clamp(pointer.x, 60, 740);
            this.targetY = Phaser.Math.Clamp(pointer.y, 70, 440);
            this.manualUntil = this.time.now + 3800;
        });

        this.input.on('pointerdown', (pointer) =>
        {
            this.manualUntil = this.time.now + 3800;
            this.auroraBoost = 1.0;

            for (let i = 0; i < 3; i++)
            {
                const lx = pointer.x + Phaser.Math.Between(-28, 28);
                const ly = pointer.y + Phaser.Math.Between(-16, 16);
                this.spawnLantern(lx, ly, Phaser.Math.FloatBetween(0.65, 1.05));
            }

            //  Cap total active lanterns for clean performance
            while (this.lanterns.length > 26)
            {
                const oldest = this.lanterns.shift();
                oldest.halo.destroy();
                oldest.core.destroy();
            }
        });

        this.spaceKey = this.input.keyboard.addKey('SPACE');
        this.spaceKey.on('down', () =>
        {
            this.auroraBoost = 1.0;
        });

        //  Title and bottom control hint
        this.add.text(400, 24, 'Aurora Borealis Night Flight', {
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: '22px',
            fontStyle: 'bold',
            color: '#d8fff0',
            stroke: '#04121f',
            strokeThickness: 5
        }).setOrigin(0.5).setDepth(20);

        this.add.text(400, 572, 'Move mouse to fly plane  |  Click to release lanterns  |  SPACE for aurora pulse', {
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: '13px',
            color: '#c2e8ff',
            stroke: '#04101c',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);
    }

    spawnLantern (x, y, scale)
    {
        const halo = this.add.image(x, y, 'flares', 'yellow')
            .setScale(scale * 0.58)
            .setAlpha(0.62)
            .setBlendMode(Phaser.BlendModes.ADD)
            .setDepth(5);

        const core = this.add.image(x, y, 'lantern-core')
            .setScale(scale * 0.45, scale * 0.58)
            .setTint(0xffd27a)
            .setDepth(6);

        this.lanterns.push({
            halo: halo,
            core: core,
            baseScale: scale,
            riseSpeed: 18 + scale * 22,
            swayAmp: 12 + scale * 14,
            swayFreq: 0.7 + Math.random() * 0.8,
            phase: Math.random() * Math.PI * 2,
            originX: x
        });
    }

    update (time, delta)
    {
        const dt = Math.min(delta / 1000, 0.05);
        const t = time / 1000;

        this.auroraBoost = Math.max(0.0, this.auroraBoost - dt * 0.55);

        //  Smooth figure-8 night patrol when idle, or glide smoothly toward pointer
        if (time > this.manualUntil)
        {
            this.targetX = 400 + Math.sin(t * 0.58) * 270;
            this.targetY = 235 + Math.sin(t * 1.16) * 85;
        }

        const prevX = this.plane.x;
        const prevY = this.plane.y;

        this.plane.x = Phaser.Math.Linear(this.plane.x, this.targetX, dt * 2.6);
        this.plane.y = Phaser.Math.Linear(this.plane.y, this.targetY, dt * 2.6);

        const vx = (this.plane.x - prevX) / Math.max(dt, 0.001);
        const vy = (this.plane.y - prevY) / Math.max(dt, 0.001);

        if (Math.hypot(vx, vy) > 4)
        {
            this.planeVx = Phaser.Math.Linear(this.planeVx, vx, dt * 6.0);
            this.planeVy = Phaser.Math.Linear(this.planeVy, vy, dt * 6.0);
        }

        //  ww2plane sprite points UP (-PI/2), so add PI/2 to align nose with velocity
        const heading = Math.atan2(this.planeVy, this.planeVx);
        this.plane.setRotation(heading + Math.PI * 0.5);

        //  Subtle wingtip contrails
        const tailDist = 22;
        const wingSpread = 26;
        const backX = this.plane.x - Math.cos(heading) * tailDist;
        const backY = this.plane.y - Math.sin(heading) * tailDist;
        const perpX = -Math.sin(heading) * wingSpread;
        const perpY = Math.cos(heading) * wingSpread;

        if (Math.random() < 0.65)
        {
            this.contrail.emitParticleAt(backX + perpX, backY + perpY, 1);
            this.contrail.emitParticleAt(backX - perpX, backY - perpY, 1);
        }

        //  Gently sway the aurora shader ribbons with the plane's position
        this.windX = Phaser.Math.Linear(this.windX, (this.plane.x / 800 - 0.5) * 0.9, dt * 1.8);
        this.windY = Phaser.Math.Linear(this.windY, 1.0 - (this.plane.y / 600), dt * 1.8);

        //  Update rising glowing lanterns
        for (const l of this.lanterns)
        {
            l.core.y -= l.riseSpeed * dt;
            l.core.x = l.originX + Math.sin(t * l.swayFreq + l.phase) * l.swayAmp;

            if (l.core.y < -35)
            {
                l.core.y = 575;
                l.originX = Phaser.Math.Between(50, 750);
            }

            l.halo.x = l.core.x;
            l.halo.y = l.core.y;

            const flicker = 0.88 + 0.14 * Math.sin(t * 7.5 + l.phase);
            l.halo.setScale(l.baseScale * 0.60 * flicker);
            l.halo.setAlpha(0.55 * flicker);
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    parent: 'phaser-example',
    width: 800,
    height: 600,
    backgroundColor: '#040a18',
    scene: Example
};

const game = new Phaser.Game(config);
