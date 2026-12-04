class Example extends Phaser.Scene
{
    constructor ()
    {
        super();
    }

    preload ()
    {
        this.load.image('plane', 'assets/sprites/ww2plane.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Rolling FBM thunderclouds (rotated-octave FBM inspired by Inigo Quilez)
        //  with procedural branching lightning flashes illuminating the cloud deck.
        const frag = `
        #ifdef GL_FRAGMENT_PRECISION_HIGH
        precision highp float;
        #else
        precision mediump float;
        #endif

        uniform float time;
        uniform vec2 resolution;
        uniform float flash;
        uniform float boltX;
        uniform float boltSeed;
        uniform float windShift;

        varying vec2 outTexCoord;

        float hash21 (vec2 p)
        {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }

        float valueNoise (vec2 p)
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

        float fbm (vec2 p)
        {
            float v = 0.0;
            float amp = 0.5;
            mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);

            for (int i = 0; i < 5; i++)
            {
                v += amp * valueNoise(p);
                p = rot * p * 2.03;
                amp *= 0.5;
            }

            return v;
        }

        float boltCenter (float y, float bx, float seed)
        {
            float jag = 0.055 * sin(y * 12.0 + seed * 13.7);
            jag += 0.026 * sin(y * 31.0 - seed * 27.3);
            jag += 0.011 * sin(y * 79.0 + seed * 43.1);
            jag += 0.005 * sin(y * 157.0 - seed * 19.4);
            return bx + jag * smoothstep(1.02, 0.72, y);
        }

        void main ()
        {
            vec2 uv = outTexCoord;
            float aspect = resolution.x / resolution.y;
            vec2 p = vec2(uv.x * aspect, uv.y);

            //  Two parallax layers of rolling FBM thunderclouds
            vec2 driftSlow = vec2(time * 0.22 + windShift * 0.4, -time * 0.04);
            vec2 driftFast = vec2(time * 0.46 + windShift * 0.8, -time * 0.09);

            float cBase = fbm(p * vec2(2.2, 2.7) + driftSlow);
            float cDetail = fbm(p * vec2(3.8, 4.4) + driftFast + vec2(cBase * 0.75, -cBase * 0.35));
            float cloudDensity = clamp(cBase * 0.55 + cDetail * 0.65, 0.0, 1.0);

            //  Brooding storm sky and shadowed cloud undersides
            vec3 skyDark = vec3(0.05, 0.08, 0.16);
            vec3 cloudMid = vec3(0.16, 0.22, 0.34);
            vec3 cloudRim = vec3(0.38, 0.48, 0.64);

            vec3 col = mix(skyDark, cloudMid, smoothstep(0.22, 0.72, cloudDensity));
            col = mix(col, cloudRim, smoothstep(0.65, 0.96, cDetail) * smoothstep(0.15, 0.95, uv.y) * 0.65);

            //  Distant storm horizon haze
            float horizonMist = exp(-uv.y * 4.2);
            col += vec3(0.05, 0.08, 0.13) * horizonMist;

            //  Branching lightning bolt SDF & cloud internal illumination
            if (flash > 0.005)
            {
                //  Internal sheet-lightning illumination scattering through clouds
                float boltProx = exp(-abs(uv.x - boltX) * 2.4);
                float cloudLit = (0.35 + 0.85 * pow(cloudDensity, 1.4)) * boltProx;
                col += vec3(0.45, 0.58, 0.95) * cloudLit * flash * 0.95;
                col += vec3(0.20, 0.26, 0.45) * flash * 0.35;

                //  Main jagged trunk descending from upper clouds
                float mainX = boltCenter(uv.y, boltX, boltSeed);
                float dMain = abs(uv.x - mainX);
                float trunkMask = smoothstep(0.02, 0.12, uv.y) * smoothstep(1.0, 0.86, uv.y);

                //  Primary right/left fork splitting off at y = 0.72
                float dir1 = (fract(boltSeed * 7.3) > 0.5) ? 1.0 : -1.0;
                float start1X = boltCenter(0.72, boltX, boltSeed);
                float b1Offset = (0.72 - uv.y) * 0.42 * dir1
                    + 0.018 * sin(uv.y * 44.0 + boltSeed * 19.0)
                    + 0.008 * sin(uv.y * 102.0 - boltSeed * 31.0);
                float dBranch1 = abs(uv.x - (start1X + b1Offset));
                float b1Mask = smoothstep(0.74, 0.68, uv.y) * smoothstep(0.24, 0.36, uv.y);

                //  Secondary opposite fork splitting off at y = 0.52
                float start2X = boltCenter(0.52, boltX, boltSeed);
                float b2Offset = (0.52 - uv.y) * 0.38 * (-dir1)
                    + 0.015 * sin(uv.y * 52.0 - boltSeed * 23.0)
                    + 0.007 * sin(uv.y * 118.0 + boltSeed * 17.0);
                float dBranch2 = abs(uv.x - (start2X + b2Offset));
                float b2Mask = smoothstep(0.54, 0.48, uv.y) * smoothstep(0.14, 0.25, uv.y);

                //  Combine bolt core and electric glow
                float coreMain = (0.0028 / (dMain + 0.0020)) * trunkMask;
                float coreB1 = (0.0017 / (dBranch1 + 0.0020)) * b1Mask;
                float coreB2 = (0.0014 / (dBranch2 + 0.0022)) * b2Mask;
                float boltCore = (coreMain + coreB1 + coreB2) * flash;

                float haloMain = (0.022 / (dMain + 0.026)) * trunkMask;
                float haloB1 = (0.012 / (dBranch1 + 0.026)) * b1Mask;
                float haloB2 = (0.010 / (dBranch2 + 0.026)) * b2Mask;
                float boltHalo = (haloMain + haloB1 + haloB2) * flash;

                col += vec3(0.45, 0.65, 1.0) * boltHalo * 0.72;
                col += vec3(0.92, 0.96, 1.0) * boltCore * 1.15;
            }

            //  Storm vignette
            float vig = 1.0 - 0.34 * dot(uv - 0.5, uv - 0.5) * 2.0;
            col *= clamp(vig, 0.58, 1.0);

            gl_FragColor = vec4(col, 1.0);
        }
        `;

        this.flash = 0.0;
        this.boltX = 0.62;
        this.boltSeed = 1.73;
        this.windShift = 0.0;
        this.nextStrikeTime = 1150;
        this.flickerTimer = 0;

        this.add.shader({
            name: 'StormyLightningClouds',
            fragmentSource: frag,
            initialUniforms: {
                resolution: [ 800, 600 ],
                flash: 0.0,
                boltX: 0.62,
                boltSeed: 1.73,
                windShift: 0.0
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('flash', this.flash);
                setUniform('boltX', this.boltX);
                setUniform('boltSeed', this.boltSeed);
                setUniform('windShift', this.windShift);
            }
        }, 400, 300, 800, 600);

        //  Wingtip moisture trails behind the banking plane
        this.wingTrail = this.add.particles(0, 0, 'flares', {
            frame: [ 'white', 'blue' ],
            lifespan: { min: 260, max: 520 },
            speed: { min: 15, max: 50 },
            scale: { start: 0.16, end: 0.0 },
            alpha: { start: 0.35, end: 0.0 },
            blendMode: Phaser.BlendModes.ADD,
            emitting: false
        }).setDepth(7);

        //  Banking WWII plane cutting through the squall (faces UP; rotated to fly across storm)
        this.plane = this.add.image(340, 310, 'plane')
            .setScale(1.3)
            .setDepth(9);

        this.planeVx = 0;
        this.planeVy = 0;
        this.bankAmount = 0;

        //  Slanted storm rain streaks drawn cleanly every frame
        this.rainGfx = this.add.graphics().setDepth(12);
        this.rainDrops = [];

        for (let i = 0; i < 90; i++)
        {
            const near = i % 3 === 0;
            this.rainDrops.push({
                x: Math.random() * 960,
                y: Math.random() * 640,
                len: near ? Phaser.Math.Between(22, 34) : Phaser.Math.Between(12, 20),
                speed: near ? Phaser.Math.Between(680, 860) : Phaser.Math.Between(420, 580),
                alpha: near ? 0.42 : 0.24,
                width: near ? 1.8 : 1.1
            });
        }

        //  Input: click triggers thunderbolt, mouse or WASD/Arrows banks the plane
        this.manualUntil = 0;
        this.targetX = 360;
        this.targetY = 300;

        this.input.on('pointermove', (pointer) =>
        {
            this.targetX = Phaser.Math.Clamp(pointer.x, 85, 715);
            this.targetY = Phaser.Math.Clamp(pointer.y, 90, 500);
            this.manualUntil = this.time.now + 3500;
        });

        this.input.on('pointerdown', (pointer) =>
        {
            this.triggerLightning(Phaser.Math.Clamp(pointer.x / 800, 0.10, 0.90));
        });

        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys('W,A,S,D');
        this.spaceKey = this.input.keyboard.addKey('SPACE');
        this.spaceKey.on('down', () =>
        {
            this.triggerLightning(Phaser.Math.FloatBetween(0.18, 0.82));
        });

        //  Title and bottom control hint
        this.add.text(400, 24, 'Stormy Lightning Clouds', {
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: '22px',
            fontStyle: 'bold',
            color: '#e6f0ff',
            stroke: '#070b18',
            strokeThickness: 5
        }).setOrigin(0.5).setDepth(20);

        this.add.text(400, 572, 'Click anywhere for thunderbolt  |  Move mouse or WASD to bank plane', {
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: '13px',
            color: '#c4d8f8',
            stroke: '#070b16',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);
    }

    triggerLightning (normX)
    {
        this.boltX = normX;
        this.boltSeed = Phaser.Math.FloatBetween(1.0, 99.0);
        this.flash = 1.0;
        this.flickerTimer = 0.14;
        this.nextStrikeTime = this.time.now + Phaser.Math.Between(2200, 3600);

        this.cameras.main.shake(140, 0.0045);
    }

    update (time, delta)
    {
        const dt = Math.min(delta / 1000, 0.05);
        const t = time / 1000;

        //  Periodic automatic thunderbolts
        if (time >= this.nextStrikeTime)
        {
            this.triggerLightning(Phaser.Math.FloatBetween(0.16, 0.84));
        }

        //  Double-flicker decay curve for realistic lightning flash
        if (this.flickerTimer > 0)
        {
            this.flickerTimer -= dt;
            if (this.flickerTimer <= 0)
            {
                this.flash = Math.max(this.flash, 0.85);
            }
        }

        this.flash = Math.max(0.0, this.flash - dt * 2.75);

        //  Keyboard pilot control overrides auto-patrol
        const moveX = (this.cursors.right.isDown || this.wasd.D.isDown ? 1 : 0)
            - (this.cursors.left.isDown || this.wasd.A.isDown ? 1 : 0);
        const moveY = (this.cursors.down.isDown || this.wasd.S.isDown ? 1 : 0)
            - (this.cursors.up.isDown || this.wasd.W.isDown ? 1 : 0);

        if (moveX !== 0 || moveY !== 0)
        {
            this.targetX = Phaser.Math.Clamp(this.targetX + moveX * 290 * dt, 85, 715);
            this.targetY = Phaser.Math.Clamp(this.targetY + moveY * 250 * dt, 90, 500);
            this.manualUntil = time + 3500;
        }
        else if (time > this.manualUntil)
        {
            //  Auto-demo banking patrol cutting through the tempest
            this.targetX = 390 + Math.sin(t * 0.78) * 210;
            this.targetY = 305 + Math.cos(t * 1.15) * 95;
        }

        const prevX = this.plane.x;
        const prevY = this.plane.y;

        //  Add subtle storm turbulence buffeting
        const turbX = Math.sin(t * 9.5) * 2.2;
        const turbY = Math.cos(t * 11.2) * 2.6;

        this.plane.x = Phaser.Math.Linear(this.plane.x, this.targetX + turbX, dt * 4.0);
        this.plane.y = Phaser.Math.Linear(this.plane.y, this.targetY + turbY, dt * 4.0);

        const vx = (this.plane.x - prevX) / Math.max(dt, 0.001);
        const vy = (this.plane.y - prevY) / Math.max(dt, 0.001);

        this.planeVx = Phaser.Math.Linear(this.planeVx, vx, dt * 6.0);
        this.planeVy = Phaser.Math.Linear(this.planeVy, vy, dt * 6.0);

        //  Plane cruises forward (rightward) while pitching & banking dynamically
        const pitchAngle = Phaser.Math.Clamp(this.planeVy * 0.0022, -0.42, 0.42);
        const heading = pitchAngle;
        this.plane.setRotation(heading + Math.PI * 0.5);

        //  Visual wing-bank perspective compression when climbing or diving hard
        this.bankAmount = Phaser.Math.Linear(this.bankAmount, Phaser.Math.Clamp(this.planeVy * 0.0018, -0.35, 0.35), dt * 6.0);
        const wingCompression = 1.0 - Math.abs(this.bankAmount) * 0.42;
        this.plane.setScale(1.3 * wingCompression, 1.3);

        //  Flash bright cool-white illumination across the fuselage during lightning
        if (this.flash > 0.25)
        {
            this.plane.setTint(0xdcebff);
        }
        else
        {
            this.plane.setTint(0x7e94ad);
        }

        this.windShift = Phaser.Math.Linear(this.windShift, (this.plane.x / 800 - 0.5) * 0.8, dt * 2.0);

        //  Emit subtle wingtip rain-vortex trails
        if (Math.random() < 0.7)
        {
            const backX = this.plane.x - Math.cos(heading) * 24;
            const backY = this.plane.y - Math.sin(heading) * 24;
            const perpX = -Math.sin(heading) * 28 * wingCompression;
            const perpY = Math.cos(heading) * 28 * wingCompression;
            this.wingTrail.emitParticleAt(backX + perpX, backY + perpY, 1);
            this.wingTrail.emitParticleAt(backX - perpX, backY - perpY, 1);
        }

        //  Render fast slanted rain streaks catching lightning glints
        this.rainGfx.clear();
        const rainTint = this.flash > 0.2 ? 0xd8ecff : 0x8eb2d9;
        const slantX = -0.38;

        for (const r of this.rainDrops)
        {
            r.x += slantX * r.speed * dt;
            r.y += r.speed * dt;

            if (r.y > 625)
            {
                r.y = -25;
                r.x = Math.random() * 1040;
            }
            if (r.x < -40)
            {
                r.x += 1040;
            }

            const alpha = Math.min(1.0, r.alpha + this.flash * 0.32);
            this.rainGfx.lineStyle(r.width, rainTint, alpha);
            this.rainGfx.lineBetween(r.x, r.y, r.x + slantX * r.len, r.y + r.len);
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    parent: 'phaser-example',
    width: 800,
    height: 600,
    backgroundColor: '#070c16',
    scene: Example
};

const game = new Phaser.Game(config);
