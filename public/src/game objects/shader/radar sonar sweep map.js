class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.centerX = 400;
        this.centerY = 304;
        this.radarRadius = 232;
        this.sweepAngle = 0.45;
        this.speedModes = [
            { label: 'Standard (1x)', rate: 1.55 },
            { label: 'Fast Scan (2.2x)', rate: 3.4 },
            { label: 'Manual Aim', rate: 0.0 }
        ];
        this.speedIndex = 0;
        this.contacts = [];
        this.pingRings = [];
        this.ringGraphics = null;
        this.pingEmitter = null;
        this.radarShader = null;
        this.leftTelemetry = null;
        this.rightTelemetry = null;
        this.cursorBearing = 0;
        this.cursorRange = 0;
    }

    preload ()
    {
        this.load.image('ufo', 'assets/sprites/ufo.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Tactical dark emerald phosphor scope base beneath the moving UFO blips
        const base = this.add.graphics().setDepth(0);
        base.fillStyle(0x031108, 1.0);
        base.fillCircle(this.centerX, this.centerY, this.radarRadius + 8);
        base.fillStyle(0x062010, 0.9);
        base.fillCircle(this.centerX, this.centerY, this.radarRadius);

        //  Dynamic ping echo rings rendered behind the phosphor sweep overlay
        this.ringGraphics = this.add.graphics().setDepth(4);

        //  Ping flash emitter when the radar beam crosses each enemy contact
        this.pingEmitter = this.add.particles(0, 0, 'flares', {
            frame: [ 'green', 'white' ],
            speed: { min: 10, max: 45 },
            scale: { start: 0.24, end: 0.0 },
            alpha: { start: 0.85, end: 0.0 },
            lifespan: 420,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(6);

        //  Spawn 9 patrolling enemy UFO radar contacts at varied ranges and orbits
        const initialPresets = [
            { r: 72, angle: 0.22, speed: 0.28, wobble: 12 },
            { r: 128, angle: -0.18, speed: -0.22, wobble: 18 },
            { r: 184, angle: 0.05, speed: 0.16, wobble: 14 },
            { r: 152, angle: 1.45, speed: 0.24, wobble: 16 },
            { r: 96, angle: 2.35, speed: -0.31, wobble: 10 },
            { r: 202, angle: 3.12, speed: 0.14, wobble: 12 },
            { r: 142, angle: 4.18, speed: -0.19, wobble: 18 },
            { r: 176, angle: 5.25, speed: 0.21, wobble: 15 },
            { r: 64, angle: 5.85, speed: -0.34, wobble: 8 }
        ];

        for (let i = 0; i < initialPresets.length; i++)
        {
            const p = initialPresets[i];
            const contact = this.createContact(p.r, p.angle, p.speed, p.wobble);

            //  Pre-illuminate contacts immediately behind the initial sweep beam so frame 1 looks alive
            const behind = Phaser.Math.Wrap(this.sweepAngle - p.angle, 0, Math.PI * 2);
            if (behind < 1.55)
            {
                contact.pingGlow = Math.max(0.25, 1.0 - behind / 1.55);
            }
        }

        //  Rotating tactical green radar sweep shader with phosphor afterglow trail (WebGL1 / GLSL ES 1.00)
        const frag = `
        #ifdef GL_FRAGMENT_PRECISION_HIGH
        precision highp float;
        #else
        precision mediump float;
        #endif

        uniform float time;
        uniform vec2 resolution;
        uniform float uSweepAngle;

        varying vec2 outTexCoord;

        float hash21 (vec2 p)
        {
            p = fract(p * vec2(123.34, 456.21));
            p += dot(p, p + 45.32);
            return fract(p.x * p.y);
        }

        void main ()
        {
            //  Normalized disc coordinates: +p.x is right, +p.y is up (screen -Y)
            vec2 p = outTexCoord * 2.0 - 1.0;
            float r = length(p);

            //  Outer metallic tactical bezel ring
            float scopeMask = smoothstep(0.95, 0.935, r);
            float bezelRing = smoothstep(0.036, 0.008, abs(r - 0.955));
            float outerRimGlow = smoothstep(1.0, 0.96, r) * smoothstep(0.92, 0.96, r);

            if (r > 0.995)
            {
                gl_FragColor = vec4(0.0);
                return;
            }

            //  Match Phaser screen-space clockwise angle: atan(-p.y, p.x) == Math.atan2(dy, dx)
            float angle = atan(-p.y, p.x);
            float tau = 6.2831853;
            float diff = mod(uSweepAngle - angle + tau, tau);

            //  Sharp leading radar beam + exponential P7 phosphor afterglow wedge
            float sweepLine = exp(-diff * 42.0) * smoothstep(0.94, 0.02, r);
            float sweepGlow = exp(-diff * 2.65) * smoothstep(2.05, 0.0, diff) * smoothstep(0.94, 0.02, r);

            //  Concentric tactical range rings (4 evenly spaced rings)
            float ringFreq = abs(fract(r * 4.25 + 0.5) - 0.5);
            float rangeRings = smoothstep(0.024, 0.004, ringFreq) * step(0.08, r) * scopeMask;

            //  Subtle Cartesian tactical coordinate grid + main center crosshair
            vec2 grid = abs(fract(p * 4.25 + 0.5) - 0.5);
            float gridLines = (smoothstep(0.018, 0.004, grid.x) + smoothstep(0.018, 0.004, grid.y)) * 0.24 * scopeMask;
            float crossHair = (smoothstep(0.008, 0.002, abs(p.x)) + smoothstep(0.008, 0.002, abs(p.y))) * 0.55 * scopeMask;

            //  Compass degree tick marks around the perimeter every 15 degrees (24 ticks)
            float tickAngle = abs(fract((angle / tau) * 24.0 + 0.5) - 0.5);
            float majorTickAngle = abs(fract((angle / tau) * 8.0 + 0.5) - 0.5);
            float ticks = smoothstep(0.055, 0.012, tickAngle) * step(0.885, r) * scopeMask;
            float majorTicks = smoothstep(0.045, 0.010, majorTickAngle) * step(0.855, r) * scopeMask;

            //  Subtle CRT phosphor scanlines & faint radar static grain
            float scanline = 0.88 + 0.12 * sin(outTexCoord.y * resolution.y * 1.15);
            float staticGrain = hash21(floor(outTexCoord * 240.0) + fract(time * 7.3)) * 0.08;

            //  Center origin emitter dot
            float originDot = smoothstep(0.028, 0.010, r);

            //  Color composition: vivid military phosphor emerald + bright white-green leading edge
            vec3 phosphorGreen = vec3(0.14, 0.96, 0.34);
            vec3 hotPhosphor = vec3(0.76, 1.00, 0.80);
            vec3 gridGreen = vec3(0.10, 0.62, 0.24);
            vec3 bezelCol = vec3(0.16, 0.34, 0.22);

            vec3 col = vec3(0.0);
            col += gridGreen * (rangeRings * 0.72 + gridLines + crossHair + (ticks * 0.55 + majorTicks * 0.85));
            col += phosphorGreen * sweepGlow * (0.68 + staticGrain) * scanline;
            col += hotPhosphor * sweepLine * 1.25;
            col += hotPhosphor * originDot * 0.95;

            //  Brighten range rings and grid dynamically where the phosphor sweep passes
            float litGrid = (rangeRings + crossHair * 0.7) * sweepGlow * 0.85;
            col += hotPhosphor * litGrid;

            //  Subtle curved glass highlight on upper-left lens
            float glassGlare = exp(-length(p - vec2(-0.35, 0.38)) * 3.4) * 0.12 * scopeMask;
            col += vec3(0.55, 0.95, 0.68) * glassGlare;

            //  Blend metallic scope bezel around the outer ring
            col = mix(col, bezelCol + phosphorGreen * outerRimGlow * 0.35, bezelRing * 0.92);

            //  Keep empty scope interior mostly transparent so UFO blips shine crisply underneath
            float overlayAlpha = clamp(
                rangeRings * 0.48
                + gridLines * 0.45
                + crossHair * 0.42
                + (ticks + majorTicks) * 0.55
                + sweepGlow * 0.56
                + sweepLine * 0.92
                + originDot * 0.85
                + glassGlare * 0.5
                + bezelRing * 0.95,
                0.0,
                1.0
            );

            gl_FragColor = vec4(col * overlayAlpha, overlayAlpha);
        }
        `;

        //  Shader overlaid directly over the radar disc and UFO contacts
        this.radarShader = this.add.shader({
            name: 'RadarSonarSweepMapShader',
            fragmentSource: frag,
            initialUniforms: {
                resolution: [ 496, 496 ],
                uSweepAngle: this.sweepAngle
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('uSweepAngle', this.sweepAngle);
            }
        }, this.centerX, this.centerY, 496, 496).setDepth(10);

        //  Click inside radar scope to spawn a new enemy UFO contact + sonar ping
        this.input.on('pointerdown', (pointer) =>
        {
            const dx = pointer.x - this.centerX;
            const dy = pointer.y - this.centerY;
            const dist = Math.hypot(dx, dy);

            if (dist <= this.radarRadius - 14)
            {
                const angle = Math.atan2(dy, dx);
                const orbitSpeed = Phaser.Math.FloatBetween(0.14, 0.32) * (Math.random() < 0.5 ? -1 : 1);
                const contact = this.createContact(Math.max(32, dist), angle, orbitSpeed, Phaser.Math.Between(8, 18));
                contact.pingGlow = 1.0;

                this.spawnPingRing(pointer.x, pointer.y, 44);
                this.pingEmitter.explode(10, pointer.x, pointer.y);

                //  Keep total contacts tidy at max 14
                if (this.contacts.length > 14)
                {
                    const oldest = this.contacts.shift();
                    oldest.sprite.destroy();
                    oldest.halo.destroy();
                }
            }
        });

        //  Pointer move updates live cursor bearing/range telemetry (and aims beam in Manual mode)
        this.input.on('pointermove', (pointer) =>
        {
            const dx = pointer.x - this.centerX;
            const dy = pointer.y - this.centerY;
            const dist = Math.hypot(dx, dy);
            const deg = (Phaser.Math.RadToDeg(Math.atan2(dy, dx)) + 450) % 360;

            this.cursorBearing = Math.round(deg);
            this.cursorRange = Math.min(100, Math.round((dist / this.radarRadius) * 100));

            if (this.speedModes[this.speedIndex].rate === 0.0)
            {
                this.sweepAngle = Phaser.Math.Wrap(Math.atan2(dy, dx), 0, Math.PI * 2);
            }
        });

        //  SPACE cycles sweep speed (Standard -> Fast Scan -> Manual Aim)
        const spaceKey = this.input.keyboard.addKey('SPACE');
        spaceKey.on('down', () =>
        {
            this.speedIndex = (this.speedIndex + 1) % this.speedModes.length;
        });

        //  Top title, tactical corner telemetry, and bottom hint
        this.add.text(400, 24, 'Radar Sonar Sweep Map', {
            fontFamily: 'monospace',
            fontSize: '22px',
            fontStyle: 'bold',
            color: '#7eff9e',
            stroke: '#031207',
            strokeThickness: 5
        }).setOrigin(0.5).setDepth(20);

        this.leftTelemetry = this.add.text(20, 68, '', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#5ae67e',
            lineSpacing: 6
        }).setDepth(20);

        this.rightTelemetry = this.add.text(780, 68, '', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#5ae67e',
            align: 'right',
            lineSpacing: 6
        }).setOrigin(1, 0).setDepth(20);

        this.add.text(400, 572, 'Click Scope: Spawn UFO Contact + Sonar Ping  |  SPACE: Cycle Sweep Speed', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#88f7a4',
            stroke: '#031207',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);
    }

    createContact (radius, angle, angularSpeed, wobbleAmp)
    {
        const x = this.centerX + Math.cos(angle) * radius;
        const y = this.centerY + Math.sin(angle) * radius;

        const halo = this.add.image(x, y, 'flares', 'green')
            .setScale(0.32)
            .setAlpha(0.18)
            .setBlendMode(Phaser.BlendModes.ADD)
            .setDepth(3);

        const sprite = this.add.image(x, y, 'ufo')
            .setScale(0.95)
            .setTint(0x66ff88)
            .setAlpha(0.22)
            .setDepth(5);

        const contact = {
            sprite,
            halo,
            baseRadius: radius,
            angle,
            angularSpeed,
            wobbleAmp,
            wobblePhase: Math.random() * Math.PI * 2,
            pingGlow: 0.2
        };

        this.contacts.push(contact);
        return contact;
    }

    spawnPingRing (x, y, maxRadius)
    {
        this.pingRings.push({
            x,
            y,
            radius: 6,
            maxRadius: maxRadius || 36,
            alpha: 0.95
        });
    }

    update (time, delta)
    {
        const dt = delta * 0.001;
        const t = time * 0.001;
        const mode = this.speedModes[this.speedIndex];

        const prevAngle = this.sweepAngle;
        if (mode.rate > 0.0)
        {
            this.sweepAngle = Phaser.Math.Wrap(this.sweepAngle + mode.rate * dt, 0, Math.PI * 2);
        }

        //  Move UFO contacts and detect exact radar sweep crossings
        for (let i = 0; i < this.contacts.length; i++)
        {
            const c = this.contacts[i];
            c.angle = Phaser.Math.Wrap(c.angle + c.angularSpeed * dt, 0, Math.PI * 2);

            const r = Phaser.Math.Clamp(
                c.baseRadius + Math.sin(t * 0.9 + c.wobblePhase) * c.wobbleAmp,
                28,
                this.radarRadius - 18
            );

            const x = this.centerX + Math.cos(c.angle) * r;
            const y = this.centerY + Math.sin(c.angle) * r;
            c.sprite.setPosition(x, y);
            c.halo.setPosition(x, y);

            //  Check if sweep beam swept across this contact's angle during this step
            const sweepStep = Phaser.Math.Wrap(this.sweepAngle - prevAngle, 0, Math.PI * 2);
            const relFromPrev = Phaser.Math.Wrap(c.angle - prevAngle, 0, Math.PI * 2);
            const manualHit = mode.rate === 0.0 && Math.abs(Phaser.Math.Angle.Wrap(c.angle - this.sweepAngle)) < 0.08;

            if ((sweepStep > 0.0001 && relFromPrev <= sweepStep + 0.02) || manualHit)
            {
                if (c.pingGlow < 0.72)
                {
                    this.spawnPingRing(x, y, 34);
                    this.pingEmitter.explode(6, x, y);
                }
                c.pingGlow = 1.0;
            }
            else
            {
                //  Exponential CRT phosphor persistence decay
                c.pingGlow = Math.max(0.16, c.pingGlow - dt * 0.42);
            }

            //  Brighten UFO blip and glow halo based on pingGlow
            c.sprite.setAlpha(0.18 + c.pingGlow * 0.82);
            c.sprite.setScale(0.82 + c.pingGlow * 0.34);
            c.sprite.setTint(c.pingGlow > 0.78 ? 0xd8ffe0 : 0x4cff72);

            c.halo.setAlpha(c.pingGlow * 0.75);
            c.halo.setScale(0.20 + c.pingGlow * 0.42);
        }

        //  Animate expanding sonar echo rings
        this.ringGraphics.clear();
        for (let i = this.pingRings.length - 1; i >= 0; i--)
        {
            const ring = this.pingRings[i];
            ring.radius += dt * 52;
            ring.alpha -= dt * 1.35;

            if (ring.alpha <= 0.02 || ring.radius >= ring.maxRadius)
            {
                this.pingRings.splice(i, 1);
            }
            else
            {
                this.ringGraphics.lineStyle(2, 0x7eff9e, ring.alpha);
                this.ringGraphics.strokeCircle(ring.x, ring.y, ring.radius);
            }
        }

        //  Update corner tactical HUD telemetry
        const headingDeg = Math.round((Phaser.Math.RadToDeg(this.sweepAngle) + 450) % 360);
        this.leftTelemetry.setText([
            `SCAN: ${mode.label}`,
            `BEAM: ${String(headingDeg).padStart(3, '0')} DEG`,
            `UFOs: ${this.contacts.length} ACTIVE`
        ]);

        this.rightTelemetry.setText([
            'SECTOR: ALPHA-7',
            `CURSOR: ${String(this.cursorBearing).padStart(3, '0')} DEG`,
            `RANGE : ${String(this.cursorRange).padStart(3, '0')} KM`
        ]);
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#030b06',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
