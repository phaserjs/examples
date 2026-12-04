class Example extends Phaser.Scene
{
    constructor ()
    {
        super();
    }

    preload ()
    {
        this.load.spritesheet('dragon', 'assets/sprites/stormlord-dragon96x64.png', { frameWidth: 96, frameHeight: 64 });
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Boiling magma river shader using Voronoi cellular crack distances (F2 - F1,
        //  adapted from Inigo Quilez's Voronoi borders algorithm) and rotated-octave FBM.
        const frag = `
        #ifdef GL_FRAGMENT_PRECISION_HIGH
        precision highp float;
        #else
        precision mediump float;
        #endif

        uniform float time;
        uniform vec2 resolution;
        uniform vec2 heatPos;
        uniform float eruption;

        varying vec2 outTexCoord;

        vec2 hash22 (vec2 p)
        {
            p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
            return fract(sin(p) * 43758.5453);
        }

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

            for (int i = 0; i < 4; i++)
            {
                v += amp * valueNoise(p);
                p = rot * p * 2.05;
                amp *= 0.5;
            }

            return v;
        }

        //  Returns vec2(nearestDist, borderEdgeDist)
        vec2 voronoiCracks (vec2 p, float t)
        {
            vec2 n = floor(p);
            vec2 f = fract(p);
            float f1 = 8.0;
            float f2 = 8.0;

            for (int j = -1; j <= 1; j++)
            {
                for (int i = -1; i <= 1; i++)
                {
                    vec2 g = vec2(float(i), float(j));
                    vec2 o = hash22(n + g);
                    o = 0.5 + 0.42 * sin(t + 6.2831 * o);
                    vec2 r = g + o - f;
                    float d = dot(r, r);

                    if (d < f1)
                    {
                        f2 = f1;
                        f1 = d;
                    }
                    else if (d < f2)
                    {
                        f2 = d;
                    }
                }
            }

            float d1 = sqrt(f1);
            float d2 = sqrt(f2);
            return vec2(d1, d2 - d1);
        }

        vec3 lavaPalette (float heat)
        {
            vec3 basalt = vec3(0.07, 0.03, 0.03);
            vec3 crimson = vec3(0.62, 0.05, 0.01);
            vec3 orange = vec3(1.0, 0.40, 0.04);
            vec3 yellow = vec3(1.0, 0.94, 0.58);

            vec3 col = mix(basalt, crimson, smoothstep(0.08, 0.35, heat));
            col = mix(col, orange, smoothstep(0.32, 0.68, heat));
            col = mix(col, yellow, smoothstep(0.68, 0.98, heat));
            return col;
        }

        void main ()
        {
            vec2 uv = outTexCoord;
            float aspect = resolution.x / resolution.y;
            vec2 p = vec2(uv.x * aspect, uv.y);

            float riverLine = 0.44 + 0.025 * sin(uv.x * 5.0 + 0.5) + 0.015 * fbm(vec2(uv.x * 8.0, 1.2));

            //  Cavern background rock & smoky fiery atmosphere
            float smoke = fbm(vec2(p.x * 2.6 - time * 0.14, p.y * 2.8 - time * 0.28));
            float wallRock = fbm(vec2(p.x * 5.5, p.y * 4.2));
            vec3 cavernCol = vec3(0.09, 0.03, 0.04) + vec3(0.08, 0.025, 0.02) * wallRock;

            //  Warm under-lighting rising from the magma river below
            float underGlow = exp(-max(uv.y - riverLine, 0.0) * 3.4);
            float flicker = 0.88 + 0.12 * sin(time * 5.3 + uv.x * 6.0) + eruption * 0.35;
            cavernCol += vec3(0.88, 0.24, 0.03) * underGlow * (0.52 + 0.38 * smoke) * flicker;

            //  Distant magma waterfalls / wall fissures on back rock
            float wallVein = smoothstep(0.68, 0.82, fbm(vec2(p.x * 6.5, p.y * 2.4 + time * 0.22)));
            cavernCol += vec3(0.95, 0.30, 0.04) * wallVein * smoothstep(0.82, 0.42, uv.y) * 0.35;

            //  Dynamic fire glow tracking the dragon / active fireball
            vec2 heatP = vec2(heatPos.x * aspect, heatPos.y);
            float fireGlow = exp(-length(p - heatP) * 3.2);
            cavernCol += vec3(1.0, 0.48, 0.12) * fireGlow * (0.38 + eruption * 0.45);

            //  Perspective boiling magma river in the lower half
            float depthY = max(riverLine - uv.y, 0.001);
            float persp = 1.0 / (depthY + 0.18);
            vec2 flowUv = vec2((uv.x - 0.5) * aspect * persp * 1.35 + time * 0.48, persp * 0.85);

            //  Domain warp the basalt plates for organic molten flow
            float warpN = fbm(flowUv * 1.4 - vec2(time * 0.25, 0.0));
            vec2 warpedUv = flowUv + vec2(warpN * 0.65, sin(flowUv.x * 1.8 + time) * 0.18);

            vec2 cracks = voronoiCracks(warpedUv * 1.85, time * 0.9);
            float crustDetail = fbm(warpedUv * 5.2);

            float fissure = smoothstep(0.24 + eruption * 0.08, 0.015, cracks.y);
            float boilPulse = 0.5 + 0.5 * sin(time * 3.2 + warpN * 6.0);
            float magmaHeat = clamp(
                fissure * (0.85 + 0.25 * boilPulse + eruption * 0.35)
                + crustDetail * 0.22
                + (1.0 - cracks.x) * 0.14,
                0.0,
                1.0
            );

            vec3 magmaCol = lavaPalette(magmaHeat);
            //  Shoreline heat haze blending river edge into cavern wall
            float riverMask = smoothstep(riverLine + 0.02, riverLine - 0.015, uv.y);
            vec3 col = mix(cavernCol, magmaCol, riverMask);

            //  Bright glowing bank rim where magma meets cavern rock
            float shoreRim = exp(-abs(uv.y - riverLine) * 32.0);
            col += vec3(1.0, 0.45, 0.08) * shoreRim * (0.45 + 0.35 * flicker);

            //  Jagged stalactite cavern ceiling silhouette
            float ceilingY = 0.91
                - 0.055 * abs(sin(uv.x * 9.5 + 0.4))
                - 0.040 * fbm(vec2(uv.x * 11.0, 2.3));
            float ceilMask = smoothstep(ceilingY - 0.012, ceilingY + 0.008, uv.y);
            vec3 stalactiteCol = vec3(0.04, 0.015, 0.02) + vec3(0.32, 0.08, 0.02) * underGlow;
            col = mix(col, stalactiteCol, ceilMask);

            //  Subtle fiery vignette
            float vig = 1.0 - 0.30 * dot(uv - 0.5, uv - 0.5) * 2.0;
            col *= clamp(vig, 0.65, 1.0);

            gl_FragColor = vec4(col, 1.0);
        }
        `;

        this.heatX = 0.5;
        this.heatY = 0.65;
        this.eruption = 0.25;

        this.add.shader({
            name: 'BoilingMagmaCavern',
            fragmentSource: frag,
            initialUniforms: {
                resolution: [ 800, 600 ],
                heatPos: [ 0.5, 0.65 ],
                eruption: 0.25
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('heatPos', [ this.heatX, this.heatY ]);
                setUniform('eruption', this.eruption);
            }
        }, 400, 300, 800, 600);

        //  Dragon animations: frames 0-5 face RIGHT, frames 6-11 face LEFT
        if (!this.anims.exists('dragon-right'))
        {
            this.anims.create({
                key: 'dragon-right',
                frames: this.anims.generateFrameNumbers('dragon', { start: 0, end: 5 }),
                frameRate: 10,
                repeat: -1
            });
        }

        if (!this.anims.exists('dragon-left'))
        {
            this.anims.create({
                key: 'dragon-left',
                frames: this.anims.generateFrameNumbers('dragon', { start: 6, end: 11 }),
                frameRate: 10,
                repeat: -1
            });
        }

        //  Rising volcanic embers drifting from the magma river
        const embers = this.add.particles(0, 0, 'flares', {
            frame: [ 'red', 'yellow' ],
            x: { min: 20, max: 780 },
            y: { min: 360, max: 590 },
            lifespan: { min: 2000, max: 4200 },
            speedY: { min: -45, max: -120 },
            speedX: { min: -35, max: 55 },
            scale: { start: 0.18, end: 0.0 },
            alpha: { start: 0.85, end: 0.0 },
            blendMode: Phaser.BlendModes.ADD,
            frequency: 65,
            quantity: 2
        });

        embers.fastForward(2000);

        //  Fireball trail & splash explosion emitters
        this.fireTrail = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'red' ],
            lifespan: { min: 240, max: 460 },
            speed: { min: 15, max: 65 },
            scale: { start: 0.45, end: 0.0 },
            alpha: { start: 0.95, end: 0.0 },
            blendMode: Phaser.BlendModes.ADD,
            emitting: false
        }).setDepth(9);

        this.fireSplash = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'red', 'white' ],
            lifespan: { min: 450, max: 900 },
            speedY: { min: -220, max: -55 },
            speedX: { min: -140, max: 140 },
            gravityY: 360,
            scale: { start: 0.55, end: 0.0 },
            alpha: { start: 1.0, end: 0.0 },
            blendMode: Phaser.BlendModes.ADD,
            emitting: false
        }).setDepth(11);

        //  Distant smaller cavern dragon patrolling in the smoky background
        this.bgDragon = this.add.sprite(620, 155, 'dragon', 6)
            .setScale(0.85)
            .setTint(0xc85842)
            .setAlpha(0.75)
            .setDepth(4);
        this.bgDragon.play('dragon-left');

        //  Hero flying stormlord dragon
        this.dragon = this.add.sprite(280, 210, 'dragon', 0)
            .setScale(1.55)
            .setDepth(8);
        this.dragon.play('dragon-right');
        this.dragonFacing = 1;

        this.fireballs = [];
        this.nextAutoFire = 450;

        //  Pointer & keyboard controls
        this.manualUntil = 0;
        this.targetX = 400;
        this.targetY = 205;

        this.input.on('pointermove', (pointer) =>
        {
            this.targetX = Phaser.Math.Clamp(pointer.x, 90, 710);
            this.targetY = Phaser.Math.Clamp(pointer.y, 90, 340);
            this.manualUntil = this.time.now + 3500;
        });

        this.input.on('pointerdown', (pointer) =>
        {
            this.manualUntil = this.time.now + 3500;
            this.breatheFireball(pointer.x, pointer.y);
        });

        this.spaceKey = this.input.keyboard.addKey('SPACE');
        this.spaceKey.on('down', () =>
        {
            this.breatheFireball(this.dragon.x + this.dragonFacing * 240, 440);
        });

        //  Title and bottom control hint
        this.add.text(400, 24, 'Boiling Magma Cavern', {
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: '22px',
            fontStyle: 'bold',
            color: '#ffe8b8',
            stroke: '#2a0804',
            strokeThickness: 5
        }).setOrigin(0.5).setDepth(20);

        this.add.text(400, 572, 'Move mouse to guide dragon  |  Click or SPACE to breathe fireballs', {
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: '13px',
            color: '#ffd09c',
            stroke: '#220603',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);
    }

    breatheFireball (aimX, aimY)
    {
        //  Turn dragon toward the target before breathing fire
        if (aimX < this.dragon.x - 15)
        {
            this.dragonFacing = -1;
            this.dragon.play('dragon-left', true);
        }
        else if (aimX > this.dragon.x + 15)
        {
            this.dragonFacing = 1;
            this.dragon.play('dragon-right', true);
        }

        const mouthX = this.dragon.x + this.dragonFacing * 58;
        const mouthY = this.dragon.y + 8;

        const angle = Phaser.Math.Angle.Between(mouthX, mouthY, aimX, Math.max(aimY, mouthY + 40));
        const speed = 350;

        const core = this.add.image(mouthX, mouthY, 'flares', 'yellow')
            .setScale(0.65)
            .setBlendMode(Phaser.BlendModes.ADD)
            .setDepth(10);

        const halo = this.add.image(mouthX, mouthY, 'flares', 'red')
            .setScale(1.1)
            .setAlpha(0.75)
            .setBlendMode(Phaser.BlendModes.ADD)
            .setDepth(9);

        this.fireballs.push({
            core: core,
            halo: halo,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed
        });

        this.fireTrail.explode(10, mouthX, mouthY);
        this.eruption = Math.min(1.0, this.eruption + 0.45);
    }

    update (time, delta)
    {
        const dt = Math.min(delta / 1000, 0.05);
        const t = time / 1000;

        this.eruption = Math.max(0.0, this.eruption - dt * 0.65);

        //  Background dragon sweeping arc
        const prevBgX = this.bgDragon.x;
        this.bgDragon.x = 400 + Math.cos(t * 0.42 + 1.2) * 320;
        this.bgDragon.y = 148 + Math.sin(t * 0.95) * 32;
        if (this.bgDragon.x >= prevBgX)
        {
            this.bgDragon.play('dragon-right', true);
        }
        else
        {
            this.bgDragon.play('dragon-left', true);
        }

        //  Hero dragon auto-patrol or smooth pointer steering
        if (time > this.manualUntil)
        {
            this.targetX = 400 + Math.sin(t * 0.72) * 245;
            this.targetY = 210 + Math.sin(t * 1.44) * 58;
        }

        const prevX = this.dragon.x;
        this.dragon.x = Phaser.Math.Linear(this.dragon.x, this.targetX, dt * 3.2);
        this.dragon.y = Phaser.Math.Linear(this.dragon.y, this.targetY, dt * 3.2) + Math.sin(t * 5.2) * 0.4;

        const dx = this.dragon.x - prevX;
        if (dx > 0.35 && this.dragonFacing !== 1)
        {
            this.dragonFacing = 1;
            this.dragon.play('dragon-right', true);
        }
        else if (dx < -0.35 && this.dragonFacing !== -1)
        {
            this.dragonFacing = -1;
            this.dragon.play('dragon-left', true);
        }

        //  Periodic automatic fireball breath
        if (time >= this.nextAutoFire)
        {
            this.nextAutoFire = time + 1900;
            this.breatheFireball(this.dragon.x + this.dragonFacing * 230, 455);
        }

        //  Update active fireballs and heat light tracking
        let heatTrackX = this.dragon.x;
        let heatTrackY = this.dragon.y;

        for (let i = this.fireballs.length - 1; i >= 0; i--)
        {
            const fb = this.fireballs[i];
            fb.vy += 320 * dt;
            fb.core.x += fb.vx * dt;
            fb.core.y += fb.vy * dt;
            fb.halo.x = fb.core.x;
            fb.halo.y = fb.core.y;

            const pulse = 0.62 + Math.sin(t * 28.0 + i) * 0.14;
            fb.core.setScale(pulse);
            fb.halo.setScale(pulse * 1.7);

            this.fireTrail.emitParticleAt(fb.core.x, fb.core.y, 2);

            heatTrackX = fb.core.x;
            heatTrackY = fb.core.y;

            //  Splash into the boiling magma river
            if (fb.core.y >= 425 || fb.core.x < -40 || fb.core.x > 840)
            {
                this.fireSplash.explode(24, fb.core.x, Math.min(fb.core.y, 445));
                this.eruption = 1.0;
                fb.core.destroy();
                fb.halo.destroy();
                this.fireballs.splice(i, 1);
            }
        }

        this.heatX = Phaser.Math.Linear(this.heatX, Phaser.Math.Clamp(heatTrackX / 800, 0.0, 1.0), dt * 8.0);
        this.heatY = Phaser.Math.Linear(this.heatY, Phaser.Math.Clamp(1.0 - (heatTrackY / 600), 0.0, 1.0), dt * 8.0);
    }
}

const config = {
    type: Phaser.WEBGL,
    parent: 'phaser-example',
    width: 800,
    height: 600,
    backgroundColor: '#120504',
    scene: Example
};

const game = new Phaser.Game(config);
