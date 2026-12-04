class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.waves = [];
        this.waveCursor = 0;
        this.autoTimer = 0;
        this.ships = [];
        this.blastParticles = null;
        this.ringSparks = null;
    }

    preload ()
    {
        this.load.image('space3', 'assets/skies/space3.png');
        this.load.image('ship1', 'assets/sprites/shmup-ship.png');
        this.load.image('ship2', 'assets/sprites/xenon2_ship.png');
        this.load.image('ship3', 'assets/sprites/x2kship.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Expanding refractive shockwave distortion ring shader sampling space3 via iChannel0
        //  with chromatic RGB fringe and luminous energy wavefronts.
        const frag = `
        #ifdef GL_FRAGMENT_PRECISION_HIGH
        precision highp float;
        #else
        precision mediump float;
        #endif

        uniform sampler2D iChannel0;
        uniform float time;
        uniform vec2 resolution;
        uniform vec4 uWave0;
        uniform vec4 uWave1;
        uniform vec4 uWave2;
        uniform vec4 uWave3;

        varying vec2 outTexCoord;

        void accumulateWave (vec2 uv, vec4 w, float aspect, inout vec2 disp, inout float chroma, inout float glow)
        {
            if (w.w <= 0.001 || w.z >= 1.0)
            {
                return;
            }

            vec2 diff = (uv - w.xy) * vec2(aspect, 1.0);
            float dist = length(diff);
            vec2 dir = diff / max(dist, 0.0001);

            float radius = w.z * 0.92;
            float band = dist - radius;
            float fade = (1.0 - w.z) * (1.0 - w.z * 0.35) * w.w;

            //  Primary shockwave ring + tighter secondary trailing ripple
            float b1 = band / 0.052;
            float b2 = (band + 0.055) / 0.028;
            float b3 = band / 0.018;
            float primary = exp(-b1 * b1);
            float trailing = exp(-b2 * b2) * 0.45;
            float waveShape = (primary * sin(band * 46.0 + 1.5707) + trailing * sin((band + 0.055) * 60.0)) * fade;

            disp += dir * waveShape * 0.058;
            chroma += (primary + trailing * 0.5) * fade;

            //  Incandescent leading edge and brief core flash at detonation
            float edgeRing = exp(-b3 * b3) * fade;
            float coreFlash = exp(-dist * 11.0) * max(0.0, 1.0 - w.z * 3.8) * w.w;
            glow += edgeRing * 0.85 + coreFlash * 0.90;
        }

        void main ()
        {
            vec2 uv = outTexCoord;
            float aspect = resolution.x / resolution.y;

            vec2 disp = vec2(0.0);
            float chroma = 0.0;
            float glow = 0.0;

            accumulateWave(uv, uWave0, aspect, disp, chroma, glow);
            accumulateWave(uv, uWave1, aspect, disp, chroma, glow);
            accumulateWave(uv, uWave2, aspect, disp, chroma, glow);
            accumulateWave(uv, uWave3, aspect, disp, chroma, glow);

            //  Convert aspect-corrected displacement back to texture UV space
            vec2 uvDisp = vec2(disp.x / aspect, disp.y);
            vec2 fringeDir = normalize(uvDisp + vec2(0.00001, 0.0));
            float fringeAmt = chroma * 0.014;

            //  Sample space3 with radial RGB chromatic dispersion across the blast ring
            vec2 uvR = clamp(uv - uvDisp * 1.25 - fringeDir * fringeAmt, 0.002, 0.998);
            vec2 uvG = clamp(uv - uvDisp * 1.00, 0.002, 0.998);
            vec2 uvB = clamp(uv - uvDisp * 0.75 + fringeDir * fringeAmt, 0.002, 0.998);

            float r = texture2D(iChannel0, uvR).r;
            float g = texture2D(iChannel0, uvG).g;
            float b = texture2D(iChannel0, uvB).b;

            vec3 col = vec3(r, g, b);

            //  Add subtle electric cyan-magenta chromatic energy sheen on the wavefront
            vec3 ringTint = mix(vec3(0.32, 0.86, 1.0), vec3(1.0, 0.52, 0.92), 0.5 + 0.5 * sin(time * 2.4 + uv.x * 5.0));
            col += ringTint * glow * 0.72;
            col += vec3(0.95, 0.98, 1.0) * glow * glow * 0.42;

            gl_FragColor = vec4(col, 1.0);
        }
        `;

        //  Initialize 4 simultaneous shockwave slots
        for (let i = 0; i < 4; i++)
        {
            this.waves.push({ x: 0.5, y: 0.5, progress: 1.0, strength: 0.0, speed: 0.72, worldX: 400, worldY: 300 });
        }

        //  Pre-warm 2 dramatic rings so the canvas pops within the first 800ms
        this.waves[0] = { x: 0.36, y: 0.54, progress: 0.18, strength: 1.15, speed: 0.62, worldX: 288, worldY: 276 };
        this.waves[1] = { x: 0.66, y: 0.42, progress: 0.46, strength: 1.05, speed: 0.62, worldX: 528, worldY: 348 };
        this.waveCursor = 2;

        this.add.shader({
            name: 'InteractiveShockwaveBlast',
            fragmentSource: frag,
            initialUniforms: {
                iChannel0: 0,
                resolution: [ 800, 600 ],
                uWave0: [ 0.36, 0.54, 0.18, 1.15 ],
                uWave1: [ 0.66, 0.42, 0.46, 1.05 ],
                uWave2: [ 0.5, 0.5, 1.0, 0.0 ],
                uWave3: [ 0.5, 0.5, 1.0, 0.0 ]
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);

                for (let i = 0; i < 4; i++)
                {
                    const w = this.waves[i];
                    setUniform('uWave' + i, [ w.x, w.y, w.progress, w.strength ]);
                }
            }
        }, 400, 300, 800, 600, [ 'space3' ]).setDepth(0);

        //  Detonation spark and flare bursts
        this.blastParticles = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'white', 'yellow', 'red' ],
            speed: { min: 70, max: 240 },
            scale: { start: 0.38, end: 0.0 },
            alpha: { start: 0.95, end: 0.0 },
            lifespan: { min: 380, max: 680 },
            blendMode: Phaser.BlendModes.ADD,
            emitting: false
        }).setDepth(12);

        this.ringSparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'white' ],
            speed: { min: 15, max: 55 },
            scale: { start: 0.20, end: 0.0 },
            alpha: { start: 0.75, end: 0.0 },
            lifespan: 340,
            blendMode: Phaser.BlendModes.ADD,
            emitting: false
        }).setDepth(4);

        //  Patrolling starship squadron (all 3 sprites face UP naturally)
        const shipSpecs = [
            { key: 'ship1', x: 180, y: 195, scale: 1.55, vx: 68, vy: 22, phase: 0.0 },
            { key: 'ship2', x: 615, y: 175, scale: 1.05, vx: -62, vy: 28, phase: 1.1 },
            { key: 'ship3', x: 405, y: 295, scale: 1.25, vx: 54, vy: -30, phase: 2.3 },
            { key: 'ship1', x: 245, y: 425, scale: 1.40, vx: 72, vy: -24, phase: 3.4 },
            { key: 'ship2', x: 565, y: 415, scale: 0.98, vx: -58, vy: -26, phase: 4.5 },
            { key: 'ship3', x: 130, y: 315, scale: 1.15, vx: 64, vy: 34, phase: 5.2 },
            { key: 'ship1', x: 675, y: 300, scale: 1.35, vx: -70, vy: -18, phase: 0.8 }
        ];

        for (let i = 0; i < shipSpecs.length; i++)
        {
            const spec = shipSpecs[i];
            const sprite = this.add.image(spec.x, spec.y, spec.key)
                .setScale(spec.scale)
                .setDepth(6);

            this.ships.push({
                sprite: sprite,
                vx: spec.vx,
                vy: spec.vy,
                pushX: 0,
                pushY: 0,
                jolt: 0,
                phase: spec.phase,
                trailTimer: 0
            });
        }

        //  Click anywhere to detonate a shockwave blast
        this.input.on('pointerdown', (pointer) =>
        {
            this.detonateWave(pointer.x, pointer.y, 1.35);
            this.autoTimer = 0;
        });

        //  SPACE triggers a staggered 3-blast chain detonation
        const spaceKey = this.input.keyboard.addKey('SPACE');
        spaceKey.on('down', () =>
        {
            this.detonateWave(240, 260, 1.25);
            this.time.delayedCall(150, () => this.detonateWave(400, 320, 1.35));
            this.time.delayedCall(300, () => this.detonateWave(560, 260, 1.25));
            this.autoTimer = 0;
        });

        //  HUD title & control hint
        this.add.text(400, 24, 'Interactive Shockwave Blast', {
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: '22px',
            fontStyle: 'bold',
            color: '#e8f6ff',
            stroke: '#070a1c',
            strokeThickness: 5
        }).setOrigin(0.5).setDepth(20);

        this.add.text(400, 572, 'Click anywhere to detonate shockwave  |  SPACE: Chain blast', {
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: '13px',
            color: '#bfe4ff',
            stroke: '#060816',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);
    }

    detonateWave (worldX, worldY, strength)
    {
        const slot = this.waves[this.waveCursor];
        slot.x = Phaser.Math.Clamp(worldX / 800, 0.04, 0.96);
        slot.y = Phaser.Math.Clamp(1.0 - (worldY / 600), 0.04, 0.96);
        slot.progress = 0.0;
        slot.strength = strength;
        slot.speed = Phaser.Math.FloatBetween(0.62, 0.74);
        slot.worldX = worldX;
        slot.worldY = worldY;

        this.waveCursor = (this.waveCursor + 1) % this.waves.length;

        this.blastParticles.explode(20, worldX, worldY);
    }

    update (time, delta)
    {
        const dt = Math.min(delta / 1000, 0.05);
        const t = time / 1000;

        //  Advance shockwave rings and apply physical recoil when a ring sweeps across a ship
        for (let i = 0; i < this.waves.length; i++)
        {
            const w = this.waves[i];

            if (w.progress < 1.0)
            {
                const prevRadius = w.progress * 0.92 * 600;
                w.progress = Math.min(1.0, w.progress + dt * w.speed);
                const currRadius = w.progress * 0.92 * 600;

                for (let j = 0; j < this.ships.length; j++)
                {
                    const ship = this.ships[j];
                    const dx = ship.sprite.x - w.worldX;
                    const dy = ship.sprite.y - w.worldY;
                    const dist = Math.hypot(dx, dy);

                    if (dist >= prevRadius - 12 && dist <= currRadius + 18 && dist > 1)
                    {
                        const nx = dx / dist;
                        const ny = dy / dist;
                        const impulse = 220 * (1.0 - w.progress * 0.6) * w.strength;
                        ship.pushX += nx * impulse;
                        ship.pushY += ny * impulse;
                        ship.jolt = 1.0;
                    }
                }
            }
        }

        //  Auto-fire pulses across space so the arena stays kinetic out of the box
        this.autoTimer += delta;

        if (this.autoTimer >= 1150)
        {
            this.autoTimer = 0;
            const bx = Phaser.Math.Between(140, 660);
            const by = Phaser.Math.Between(120, 480);
            this.detonateWave(bx, by, 1.15);
        }

        //  Update patrolling ships, orientation, thruster trails, and blast recoil
        for (let i = 0; i < this.ships.length; i++)
        {
            const ship = this.ships[i];
            const sp = ship.sprite;

            //  Gentle sinusoidal steering drift
            const steerX = Math.cos(t * 0.8 + ship.phase) * 18;
            const steerY = Math.sin(t * 1.1 + ship.phase) * 18;

            const totalVx = ship.vx + steerX + ship.pushX;
            const totalVy = ship.vy + steerY + ship.pushY;

            sp.x += totalVx * dt;
            sp.y += totalVy * dt;

            //  Soft bounce inside safe play margins
            if (sp.x < 70)
            {
                sp.x = 70;
                ship.vx = Math.abs(ship.vx);
            }
            else if (sp.x > 730)
            {
                sp.x = 730;
                ship.vx = -Math.abs(ship.vx);
            }

            if (sp.y < 85)
            {
                sp.y = 85;
                ship.vy = Math.abs(ship.vy);
            }
            else if (sp.y > 515)
            {
                sp.y = 515;
                ship.vy = -Math.abs(ship.vy);
            }

            //  Decay shockwave knockback smoothly
            ship.pushX = Phaser.Math.Linear(ship.pushX, 0, Math.min(1, dt * 4.5));
            ship.pushY = Phaser.Math.Linear(ship.pushY, 0, Math.min(1, dt * 4.5));
            ship.jolt = Math.max(0.0, ship.jolt - dt * 3.0);

            //  Orient ship nose along flight vector (sprites face UP, so add PI/2)
            const heading = Math.atan2(totalVy, totalVx) + Math.PI * 0.5;
            sp.setRotation(Phaser.Math.Angle.RotateTo(sp.rotation, heading, dt * 5.5));

            if (ship.jolt > 0.05)
            {
                sp.setTint(0x9beeff);
            }
            else
            {
                sp.clearTint();
            }

            //  Subtle engine thruster trail sparks
            ship.trailTimer += delta;

            if (ship.trailTimer >= 65)
            {
                ship.trailTimer = 0;
                const backX = sp.x - Math.sin(sp.rotation) * 18;
                const backY = sp.y + Math.cos(sp.rotation) * 18;
                this.ringSparks.emitParticleAt(backX, backY, 1);
            }
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    parent: 'phaser-example',
    width: 800,
    height: 600,
    backgroundColor: '#040614',
    scene: Example
};

const game = new Phaser.Game(config);
