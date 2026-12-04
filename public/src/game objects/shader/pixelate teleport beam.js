class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.beamModes = [
            { name: 'Cyan Transporter', color: [ 0.14, 0.92, 1.0 ], flare: 'blue', padColor: 0x26e8ff },
            { name: 'Quantum Gold', color: [ 1.0, 0.80, 0.24 ], flare: 'yellow', padColor: 0xffd24c },
            { name: 'Warp Violet', color: [ 0.72, 0.38, 1.0 ], flare: 'white', padColor: 0xbb6bff }
        ];
        this.modeIndex = 0;
        this.beamProgress = 0.46;
        this.beamDirection = 1.0;
        this.phase = 'auto';
        this.cycleTime = 0.95;
        this.manualPhase = 'idle';
        this.manualTimer = 0.0;
        this.pointerShift = 0.0;
        this.backdrop = null;
        this.shader = null;
        this.beamParticles = null;
        this.burstParticles = null;
        this.padGlow = null;
        this.statusText = null;
    }

    preload ()
    {
        this.load.image('deepSpace', 'assets/skies/deep-space.jpg');
        this.load.image('ship', 'assets/sprites/phaser-ship.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Keep the classic 16x14 phaser-ship pixel art crisp inside the transporter beam
        this.textures.get('ship').setFilter(Phaser.Textures.FilterMode.NEAREST);

        //  Scrolling deep-space starfield chamber backdrop
        this.backdrop = this.add.tileSprite(400, 300, 800, 600, 'deepSpace')
            .setTint(0x3a547a);

        //  Sci-fi transporter chamber platform (bottom pad + overhead emitter canopy)
        this.drawTransporterChamber();

        //  Dynamic glowing pad ring that brightens with beam energy
        this.padGlow = this.add.ellipse(400, 474, 240, 44, 0x26e8ff, 0.35)
            .setBlendMode(Phaser.BlendModes.ADD);

        //  Sci-fi cyan transporter column & vertical pixel-scatter dissolve shader (WebGL1 / GLSL ES 1.00)
        //  Hash noise and pixel-grid quantization adapted from classic GLSL procedural dissolve techniques.
        const frag = `
        #ifdef GL_FRAGMENT_PRECISION_HIGH
        precision highp float;
        #else
        precision mediump float;
        #endif

        uniform sampler2D iChannel0;
        uniform float time;
        uniform vec2 resolution;
        uniform float uBeam;
        uniform float uDirection;
        uniform float uShift;
        uniform vec3 uBeamColor;

        varying vec2 outTexCoord;

        float hash21 (vec2 p)
        {
            p = fract(p * vec2(234.34, 435.345));
            p += dot(p, p + 34.23);
            return fract(p.x * p.y);
        }

        float hash11 (float p)
        {
            p = fract(p * 0.1031);
            p *= p + 33.33;
            p *= p + p;
            return fract(p);
        }

        void main ()
        {
            vec2 uv = outTexCoord;
            float cx = uv.x - 0.5 - uShift * 0.04;

            //  Transporter column envelope: subtle standby shimmer + intense active beam
            float active = smoothstep(0.02, 0.28, uBeam);
            float columnHalfW = mix(0.24, 0.31, active) + sin(uv.y * 12.0 - time * 6.0) * 0.008;
            float radial = abs(cx) / columnHalfW;

            float coreBeam = exp(-radial * radial * 3.4);
            float outerHalo = exp(-radial * radial * 1.15);
            float verticalFade = smoothstep(0.0, 0.14, uv.y) * smoothstep(1.0, 0.86, uv.y);

            //  Vertical quantum light curtains streaming up or down inside the beam
            float streamX = floor(uv.x * 54.0);
            float colRand = hash11(streamX);
            float curtain = 0.5 + 0.5 * sin(uv.y * 18.0 - time * (4.5 + colRand * 5.0) * uDirection + colRand * 6.2831);
            curtain = pow(curtain, 3.0) * smoothstep(1.15, 0.1, radial);

            //  Sweeping horizontal transporter scanline rings
            float ringPhase1 = fract(time * 0.85 * uDirection);
            float ringPhase2 = fract(time * 0.85 * uDirection + 0.5);
            float scanRing1 = exp(-pow((uv.y - ringPhase1) * 18.0, 2.0));
            float scanRing2 = exp(-pow((uv.y - ringPhase2) * 18.0, 2.0));
            float scanRings = (scanRing1 + scanRing2) * smoothstep(1.05, 0.0, radial) * (0.25 + 0.85 * active);

            //  Top and bottom transporter emitter flare caps
            float bottomCap = exp(-uv.y * 11.0) * exp(-radial * radial * 2.2);
            float topCap = exp(-(1.0 - uv.y) * 11.0) * exp(-radial * radial * 2.2);

            //  Map centered ship region preserving 16:14 aspect ratio of phaser-ship.png
            vec2 shipSize = vec2(0.50, 0.48);
            vec2 shipUV = (uv - vec2(0.5 + uShift * 0.04, 0.50)) / shipSize + 0.5;

            //  Progressive pixel-grid quantization + vertical pixel-scatter dissolve
            float gridCols = mix(64.0, 22.0, smoothstep(0.05, 0.85, uBeam));
            float gridRows = mix(56.0, 20.0, smoothstep(0.05, 0.85, uBeam));
            vec2 gridRes = vec2(gridCols, gridRows);
            vec2 qCell = floor(shipUV * gridRes);
            vec2 cellUV = fract(shipUV * gridRes);

            float cellHash = hash21(qCell + 13.7);
            float colHash = hash11(qCell.x * 1.37 + 4.1);

            //  Each pixel column scatters vertically as uBeam increases
            float scatterAmt = pow(uBeam, 1.55);
            float verticalDrift = (cellHash - 0.5) * 1.15 + uDirection * (0.35 + colHash * 0.75);
            vec2 scatteredUV = (qCell + 0.5) / gridRes;
            scatteredUV.y -= verticalDrift * scatterAmt * 0.85;

            //  Check bounds and sample phaser-ship cleanly
            float inShip = step(0.0, scatteredUV.x) * step(scatteredUV.x, 1.0)
                         * step(0.0, scatteredUV.y) * step(scatteredUV.y, 1.0);

            //  Blend from crisp native ship UV when materialized to quantized scattered UV during beam
            vec2 sampleUV = mix(shipUV, scatteredUV, smoothstep(0.03, 0.25, uBeam));
            float inSample = step(0.0, sampleUV.x) * step(sampleUV.x, 1.0)
                           * step(0.0, sampleUV.y) * step(sampleUV.y, 1.0);
            vec4 shipTex = texture2D(iChannel0, clamp(sampleUV, 0.001, 0.999)) * inSample * inShip;

            //  Per-pixel dissolve threshold: ship pixels turn into cyan energy sparks then vanish
            float dissolveEdge = uBeam * 1.32 - (cellHash * 0.42 + abs(qCell.y / gridRows - 0.5) * 0.35);
            float pixelAlive = 1.0 - smoothstep(0.08, 0.42, dissolveEdge);
            float energyFlash = smoothstep(-0.18, 0.14, dissolveEdge) * smoothstep(0.55, 0.10, dissolveEdge);

            //  Stretch glowing energy pixels vertically into sci-fi pixel streaks as they dematerialize
            float pixelShape = smoothstep(0.55, 0.18, abs(cellUV.x - 0.5))
                             * smoothstep(0.55, 0.10, abs(cellUV.y - 0.5));
            float shipMask = shipTex.a * mix(1.0, pixelShape, smoothstep(0.12, 0.5, uBeam));

            //  Vertical energy trails emitted from dissolving ship pixels
            float trailBand = smoothstep(0.32, 0.0, abs(cx)) * smoothstep(0.08, 0.5, uBeam) * smoothstep(1.0, 0.68, uBeam);
            float trailSpark = hash21(vec2(floor(uv.x * 46.0), floor(uv.y * 28.0 - time * 9.0 * uDirection)));
            float pixelSparks = step(0.76, trailSpark) * trailBand * (0.45 + 0.55 * coreBeam);

            //  Compose glowing transporter beam behind and around the ship
            float beamStrength = mix(0.18, 1.0, active);
            vec3 beamCol = uBeamColor * (outerHalo * 0.42 + coreBeam * 0.58 + curtain * 0.55 + scanRings * 0.72) * beamStrength * verticalFade;
            beamCol += mix(uBeamColor, vec3(1.0), 0.75) * (bottomCap + topCap) * (0.35 + 0.65 * active);
            beamCol += mix(uBeamColor, vec3(1.0), 0.82) * pixelSparks * 1.15;

            //  Compose ship color transitioning into incandescent cyan transporter energy
            vec3 shipCol = shipTex.rgb;
            vec3 hotEnergy = mix(uBeamColor, vec3(0.95, 1.0, 1.0), 0.72);
            shipCol = mix(shipCol, hotEnergy * 1.35, clamp(energyFlash + uBeam * 0.45, 0.0, 1.0));

            float shipAlpha = shipMask * clamp(pixelAlive + energyFlash * 0.85, 0.0, 1.0);
            float beamAlpha = clamp((outerHalo * 0.38 + coreBeam * 0.48 + curtain * 0.35 + scanRings * 0.45 + pixelSparks * 0.55) * beamStrength * verticalFade + (bottomCap + topCap) * 0.45, 0.0, 0.92);

            float finalAlpha = clamp(max(shipAlpha, beamAlpha), 0.0, 1.0);
            vec3 finalCol = mix(beamCol, shipCol + beamCol * 0.42, shipAlpha);
            finalCol += hotEnergy * energyFlash * shipMask * 0.75;

            gl_FragColor = vec4(finalCol * finalAlpha, finalAlpha);
        }
        `;

        this.shader = this.add.shader({
            name: 'PixelateTeleportBeamShader',
            fragmentSource: frag,
            initialUniforms: {
                iChannel0: 0,
                resolution: [ 440, 380 ],
                uBeam: 0.46,
                uDirection: 1.0,
                uShift: 0.0,
                uBeamColor: [ 0.14, 0.92, 1.0 ]
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                const mode = this.beamModes[this.modeIndex];
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('uBeam', this.beamProgress);
                setUniform('uDirection', this.beamDirection);
                setUniform('uShift', this.pointerShift);
                setUniform('uBeamColor', mode.color);
            }
        }, 400, 294, 440, 380, [ 'ship' ]);

        //  Rising quantum transporter sparkles inside the energy column
        this.beamParticles = this.add.particles(400, 440, 'flares', {
            frame: [ 'blue', 'white' ],
            x: { min: -92, max: 92 },
            y: { min: -20, max: 20 },
            speedY: { min: -230, max: -95 },
            speedX: { min: -12, max: 12 },
            scale: { start: 0.20, end: 0.0 },
            alpha: { start: 0.85, end: 0.0 },
            lifespan: { min: 950, max: 1750 },
            frequency: 42,
            blendMode: 'ADD',
            advance: 1500
        });

        //  Burst particles when teleport beam engages
        this.burstParticles = this.add.particles(0, 0, 'flares', {
            frame: [ 'white', 'blue' ],
            speedX: { min: -95, max: 95 },
            speedY: { min: -240, max: 120 },
            scale: { start: 0.24, end: 0.0 },
            alpha: { start: 0.95, end: 0.0 },
            lifespan: { min: 550, max: 1050 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Click or SPACE triggers a fresh beam-out & beam-in teleport sequence
        this.input.on('pointerdown', () => this.triggerTeleport());

        const spaceKey = this.input.keyboard.addKey('SPACE');
        spaceKey.on('down', () => this.triggerTeleport());

        //  C cycles transporter beam frequency color
        const colorKey = this.input.keyboard.addKey('C');
        colorKey.on('down', () => this.cycleBeamColor());

        //  Pointer subtly shifts the beam alignment
        this.input.on('pointermove', (pointer) =>
        {
            this.pointerShift = Phaser.Math.Clamp((pointer.x - 400) / 360, -1.0, 1.0);
        });

        //  Top title, live transporter status, and bottom control hint
        this.add.text(400, 24, 'Pixelate Teleport Beam', {
            fontFamily: 'Arial, sans-serif',
            fontSize: '22px',
            fontStyle: 'bold',
            color: '#c8f8ff',
            stroke: '#04121f',
            strokeThickness: 5
        }).setOrigin(0.5);

        this.statusText = this.add.text(400, 52, '', {
            fontFamily: 'monospace',
            fontSize: '14px',
            color: '#7ef2ff',
            stroke: '#04121f',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.add.text(400, 572, 'Click / SPACE: Trigger Teleport Beam  |  C: Switch Beam Frequency', {
            fontFamily: 'Arial, sans-serif',
            fontSize: '13px',
            color: '#b4ecff',
            stroke: '#04121f',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.updateStatus();
    }

    drawTransporterChamber ()
    {
        const g = this.add.graphics();

        //  Subtle sci-fi chamber structural struts
        g.lineStyle(2, 0x1d3f5e, 0.65);
        g.lineBetween(220, 108, 250, 474);
        g.lineBetween(580, 108, 550, 474);

        //  Overhead transporter emitter canopy
        g.fillStyle(0x102136, 0.94);
        g.fillEllipse(400, 108, 286, 46);
        g.lineStyle(2, 0x3ac8ff, 0.65);
        g.strokeEllipse(400, 108, 286, 46);
        g.fillStyle(0x1a5678, 0.85);
        g.fillEllipse(400, 112, 210, 26);

        //  Lower circular transporter pad deck
        g.fillStyle(0x0c1b2e, 0.96);
        g.fillEllipse(400, 484, 340, 74);
        g.lineStyle(2, 0x2c8bb8, 0.75);
        g.strokeEllipse(400, 484, 340, 74);

        g.fillStyle(0x132b46, 0.95);
        g.fillEllipse(400, 476, 268, 52);
        g.lineStyle(2, 0x5ee8ff, 0.82);
        g.strokeEllipse(400, 476, 268, 52);

        g.lineStyle(1, 0xa8f6ff, 0.55);
        g.strokeEllipse(400, 474, 186, 32);
    }

    triggerTeleport ()
    {
        this.phase = 'manual';
        this.manualPhase = 'beamOut';
        this.manualTimer = 0.0;
        this.beamDirection = 1.0;
        this.burstParticles.explode(20, 400, 294);
        this.updateStatus();
    }

    cycleBeamColor ()
    {
        this.modeIndex = (this.modeIndex + 1) % this.beamModes.length;
        const mode = this.beamModes[this.modeIndex];
        this.padGlow.setFillStyle(mode.padColor, 0.35);
        this.burstParticles.explode(16, 400, 294);
        this.updateStatus();
    }

    updateStatus ()
    {
        const mode = this.beamModes[this.modeIndex];
        let stateLabel = 'Standby';

        if (this.beamProgress > 0.88)
        {
            stateLabel = 'Dematerialized';
        }
        else if (this.beamProgress < 0.08)
        {
            stateLabel = 'Materialized';
        }
        else if (this.beamDirection > 0.0)
        {
            stateLabel = 'Beaming Out...';
        }
        else
        {
            stateLabel = 'Rematerializing...';
        }

        this.statusText.setText(`${mode.name}  |  Status: ${stateLabel}`);
    }

    update (time, delta)
    {
        const dt = delta * 0.001;
        this.backdrop.tilePositionY -= 12 * dt;

        if (this.phase === 'auto')
        {
            //  Smooth 5.6s auto-cycle: beam out -> vanish -> rematerialize -> hold
            this.cycleTime = (this.cycleTime + dt) % 5.6;

            if (this.cycleTime < 1.7)
            {
                this.beamDirection = 1.0;
                this.beamProgress = Phaser.Math.Easing.Sine.InOut(this.cycleTime / 1.7);
            }
            else if (this.cycleTime < 2.2)
            {
                this.beamDirection = 1.0;
                this.beamProgress = 1.0;
            }
            else if (this.cycleTime < 3.9)
            {
                this.beamDirection = -1.0;
                this.beamProgress = 1.0 - Phaser.Math.Easing.Sine.InOut((this.cycleTime - 2.2) / 1.7);
            }
            else
            {
                this.beamDirection = -1.0;
                this.beamProgress = 0.0;
            }
        }
        else
        {
            this.manualTimer += dt;

            if (this.manualPhase === 'beamOut')
            {
                this.beamDirection = 1.0;
                const p = Math.min(1.0, this.manualTimer / 1.35);
                this.beamProgress = Phaser.Math.Easing.Cubic.InOut(p);

                if (p >= 1.0)
                {
                    this.manualPhase = 'holdOut';
                    this.manualTimer = 0.0;
                }
            }
            else if (this.manualPhase === 'holdOut')
            {
                this.beamProgress = 1.0;

                if (this.manualTimer >= 0.45)
                {
                    this.manualPhase = 'beamIn';
                    this.manualTimer = 0.0;
                    this.beamDirection = -1.0;
                    this.burstParticles.explode(18, 400, 294);
                }
            }
            else if (this.manualPhase === 'beamIn')
            {
                this.beamDirection = -1.0;
                const p = Math.min(1.0, this.manualTimer / 1.35);
                this.beamProgress = 1.0 - Phaser.Math.Easing.Cubic.InOut(p);

                if (p >= 1.0)
                {
                    this.manualPhase = 'idle';
                    this.manualTimer = 0.0;
                    this.beamProgress = 0.0;
                }
            }
            else if (this.manualTimer > 2.8)
            {
                //  Resume smooth showcase after resting materialized
                this.phase = 'auto';
                this.cycleTime = 0.0;
            }
        }

        this.padGlow.setAlpha(0.18 + this.beamProgress * 0.55);
        this.padGlow.setScale(0.92 + this.beamProgress * 0.16);
        this.beamParticles.frequency = Math.round(Phaser.Math.Linear(95, 24, this.beamProgress));
        this.updateStatus();
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#050b16',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
