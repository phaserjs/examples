class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.holeX = 400;
        this.holeY = 300;
        this.targetX = 400;
        this.targetY = 300;
        this.autoOrbit = true;
        this.mass = 1.0;
        this.surgeActive = false;
        this.planets = [];
        this.orbitSparks = null;
        this.massText = null;
    }

    preload ()
    {
        this.load.image('deepSpace', 'assets/skies/deep-space.jpg');
        this.load.image('planet1', 'assets/sprites/planet1.png');
        this.load.image('planet2', 'assets/sprites/planet2.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Gravitational lensing black-hole warp shader sampling deep-space via iChannel0.
        //  Approximates Einstein ring deflection with frame-dragging swirl and photon ring glow.
        const frag = `
        #ifdef GL_FRAGMENT_PRECISION_HIGH
        precision highp float;
        #else
        precision mediump float;
        #endif

        uniform sampler2D iChannel0;
        uniform float time;
        uniform vec2 resolution;
        uniform vec2 uHolePos;
        uniform float uMass;

        varying vec2 outTexCoord;

        vec2 mirrorTile (vec2 uv)
        {
            vec2 m = mod(uv, 2.0);
            return 1.0 - abs(m - 1.0);
        }

        void main ()
        {
            vec2 uv = outTexCoord;
            float aspect = resolution.x / resolution.y;
            vec2 d = (uv - uHolePos) * vec2(aspect, 1.0);
            float r = length(d);
            float angle = atan(d.y, d.x);

            //  Event horizon and Einstein ring radii scaled by gravitational mass
            float rHorizon = 0.068 * uMass;
            float rEinstein = 0.148 * uMass;

            //  Gravitational light bending (Einstein deflection) + relativistic frame drag
            float deflect = (rEinstein * rEinstein) / max(r * r + 0.0035, 0.0035);
            float swirl = 0.55 * exp(-r * 6.2) * uMass;
            float cs = cos(swirl);
            float sn = sin(swirl);
            vec2 rotD = vec2(d.x * cs - d.y * sn, d.x * sn + d.y * cs);

            //  Subtle starlight drift so deep-space gently glides behind the lens
            vec2 bgDrift = vec2(time * 0.012, -time * 0.007);

            //  Chromatic dispersion across the strongly bent Einstein ring region
            vec2 lensedR = uHolePos + vec2(rotD.x / aspect, rotD.y) * (1.0 - deflect * 0.88) + bgDrift;
            vec2 lensedG = uHolePos + vec2(rotD.x / aspect, rotD.y) * (1.0 - deflect * 0.82) + bgDrift;
            vec2 lensedB = uHolePos + vec2(rotD.x / aspect, rotD.y) * (1.0 - deflect * 0.76) + bgDrift;

            float sr = texture2D(iChannel0, mirrorTile(lensedR)).r;
            float sg = texture2D(iChannel0, mirrorTile(lensedG)).g;
            float sb = texture2D(iChannel0, mirrorTile(lensedB)).b;

            vec3 col = vec3(sr, sg, sb);

            //  Gravitational magnification brightening along the Einstein ring
            float einsteinRing = exp(-abs(r - rEinstein) * 20.0);
            float outerAura = exp(-max(0.0, r - rHorizon) * 6.5);
            col *= 1.0 + einsteinRing * (0.55 + 0.25 * uMass);

            //  Swirling luminous accretion halo and razor-thin golden-cyan photon ring
            float plasmaSwirl = 0.55 + 0.45 * sin(angle * 3.0 - time * 2.8 + 3.2 / (r + 0.08));
            float fineArc = 0.50 + 0.50 * cos(angle * 5.0 + time * 1.9 - r * 24.0);
            float photonRing = exp(-abs(r - rHorizon * 1.12) * 58.0);

            vec3 haloCol = mix(vec3(0.28, 0.62, 1.0), vec3(1.0, 0.72, 0.34), plasmaSwirl);
            col += haloCol * einsteinRing * (0.38 + 0.42 * fineArc) * uMass;
            col += vec3(0.24, 0.36, 0.85) * outerAura * (0.28 + 0.20 * plasmaSwirl);
            col += vec3(1.0, 0.92, 0.72) * photonRing * (1.15 + 0.35 * plasmaSwirl);

            //  Pitch-black Schwarzschild event horizon shadow at center
            float horizonMask = smoothstep(rHorizon * 0.90, rHorizon * 1.06, r);
            col *= horizonMask;

            //  Subtle edge vignette
            float vig = 1.0 - 0.24 * dot(uv - 0.5, uv - 0.5) * 2.1;
            col *= clamp(vig, 0.70, 1.0);

            gl_FragColor = vec4(col, 1.0);
        }
        `;

        this.add.shader({
            name: 'InteractiveGravityLens',
            fragmentSource: frag,
            initialUniforms: {
                iChannel0: 0,
                resolution: [ 800, 600 ],
                uHolePos: [ 0.5, 0.5 ],
                uMass: 1.0
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('uHolePos', [ this.holeX / 800, 1.0 - (this.holeY / 600) ]);
                setUniform('uMass', this.mass);
            }
        }, 400, 300, 800, 600, [ 'deepSpace' ]).setDepth(0);

        //  Subtle orbital stardust trails behind the planets
        this.orbitSparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'yellow', 'white' ],
            speed: { min: 4, max: 22 },
            scale: { start: 0.16, end: 0.0 },
            alpha: { start: 0.55, end: 0.0 },
            lifespan: 520,
            blendMode: Phaser.BlendModes.ADD,
            emitting: false
        }).setDepth(5);

        //  Orbiting planet1 and planet2 sprites circling the singularity
        const planetSpecs = [
            { key: 'planet1', rx: 148, ry: 74, tilt: -0.26, angle: 0.55, speed: 1.05, scale: 0.15, tint: 0xffffff },
            { key: 'planet2', rx: 222, ry: 112, tilt: 0.20, angle: 2.65, speed: 0.68, scale: 0.20, tint: 0xffffff },
            { key: 'planet1', rx: 292, ry: 146, tilt: -0.15, angle: 4.55, speed: 0.44, scale: 0.11, tint: 0xb8e6ff },
            { key: 'planet2', rx: 184, ry: 92, tilt: 0.36, angle: 5.40, speed: -0.82, scale: 0.12, tint: 0xffd8b2 }
        ];

        for (let i = 0; i < planetSpecs.length; i++)
        {
            const spec = planetSpecs[i];
            const sprite = this.add.image(400, 300, spec.key)
                .setScale(spec.scale)
                .setDepth(8);

            if (spec.tint !== 0xffffff)
            {
                sprite.setTint(spec.tint);
            }

            this.planets.push({
                sprite: sprite,
                rx: spec.rx,
                ry: spec.ry,
                tilt: spec.tilt,
                angle: spec.angle,
                speed: spec.speed,
                baseScale: spec.scale,
                baseTint: spec.tint,
                sparkTimer: 0
            });
        }

        //  Pointer drags the gravitational singularity; holding click surges mass
        this.input.on('pointermove', (pointer) =>
        {
            this.autoOrbit = false;
            this.targetX = Phaser.Math.Clamp(pointer.x, 80, 720);
            this.targetY = Phaser.Math.Clamp(pointer.y, 75, 525);
        });

        this.input.on('pointerdown', (pointer) =>
        {
            this.autoOrbit = false;
            this.targetX = Phaser.Math.Clamp(pointer.x, 80, 720);
            this.targetY = Phaser.Math.Clamp(pointer.y, 75, 525);
            this.surgeActive = true;
        });

        this.input.on('pointerup', () =>
        {
            this.surgeActive = false;
        });

        //  SPACE surges gravitational mass; R returns to auto-orbit
        const spaceKey = this.input.keyboard.addKey('SPACE');
        spaceKey.on('down', () =>
        {
            this.surgeActive = true;
        });
        spaceKey.on('up', () =>
        {
            this.surgeActive = false;
        });

        const resetKey = this.input.keyboard.addKey('R');
        resetKey.on('down', () =>
        {
            this.autoOrbit = true;
        });

        //  Clean HUD
        this.add.text(400, 24, 'Interactive Gravity Lens', {
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: '22px',
            fontStyle: 'bold',
            color: '#eef6ff',
            stroke: '#06081a',
            strokeThickness: 5
        }).setOrigin(0.5).setDepth(20);

        this.massText = this.add.text(780, 24, 'MASS: 1.0x', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#ffd68a',
            stroke: '#06081a',
            strokeThickness: 4
        }).setOrigin(1, 0.5).setDepth(20);

        this.add.text(400, 572, 'Move mouse to drag singularity  |  Hold click / SPACE: Mass surge  |  R: Auto-orbit', {
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: '13px',
            color: '#c8dcff',
            stroke: '#06081a',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);
    }

    update (time, delta)
    {
        const dt = Math.min(delta / 1000, 0.05);
        const t = time / 1000;

        //  Auto-orbit the singularity smoothly until the pointer moves
        if (this.autoOrbit)
        {
            this.targetX = 400 + Math.cos(t * 0.58) * 145;
            this.targetY = 300 + Math.sin(t * 1.16) * 78;
        }

        this.holeX = Phaser.Math.Linear(this.holeX, this.targetX, Math.min(1, dt * 6.5));
        this.holeY = Phaser.Math.Linear(this.holeY, this.targetY, Math.min(1, dt * 6.5));

        const targetMass = this.surgeActive ? 1.55 : (1.0 + Math.sin(t * 1.6) * 0.05);
        this.mass = Phaser.Math.Linear(this.mass, targetMass, Math.min(1, dt * 5.0));
        this.massText.setText('MASS: ' + this.mass.toFixed(1) + 'x');

        //  Update orbiting planet1 and planet2 sprites around the moving singularity
        for (let i = 0; i < this.planets.length; i++)
        {
            const p = this.planets[i];
            const orbitalBoost = 1.0 + (this.mass - 1.0) * 1.1;
            p.angle += p.speed * orbitalBoost * dt;

            //  Tighten orbital radius slightly during gravitational mass surges
            const pullScale = 1.0 - (this.mass - 1.0) * 0.24;
            const lx = Math.cos(p.angle) * p.rx * pullScale;
            const ly = Math.sin(p.angle) * p.ry * pullScale;
            const cs = Math.cos(p.tilt);
            const sn = Math.sin(p.tilt);

            const wx = this.holeX + lx * cs - ly * sn;
            const wy = this.holeY + lx * sn + ly * cs;
            const depthFactor = Math.sin(p.angle);

            p.sprite.setPosition(wx, wy);
            p.sprite.setScale(p.baseScale * (0.82 + (depthFactor + 1.0) * 0.19));
            p.sprite.setDepth(depthFactor >= 0 ? 10 + i : 4 + i);
            p.sprite.rotation += 0.32 * orbitalBoost * dt;

            if (depthFactor < -0.2)
            {
                p.sprite.setTint(0x98a6d4);
            }
            else if (p.baseTint !== 0xffffff)
            {
                p.sprite.setTint(p.baseTint);
            }
            else
            {
                p.sprite.clearTint();
            }

            p.sparkTimer += delta;

            if (p.sparkTimer >= 90)
            {
                p.sparkTimer = 0;
                this.orbitSparks.emitParticleAt(wx, wy, 1);
            }
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    parent: 'phaser-example',
    width: 800,
    height: 600,
    backgroundColor: '#03040c',
    scene: Example
};

const game = new Phaser.Game(config);
