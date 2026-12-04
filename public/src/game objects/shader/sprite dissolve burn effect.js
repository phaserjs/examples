class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        //  Start at the beginning of a slow dramatic burn cycle
        this.cyclePhase = 0.0;
        this.progress = 0.0;
        this.seedOffset = 1.4;
        this.manualMode = false;
        this.manualProgress = 0.42;
        this.wasBurning = true;
    }

    preload ()
    {
        this.load.image('bg', 'assets/skies/deep-space.jpg');
        this.load.image('sinon', 'assets/pics/sao-sinon.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Atmospheric dark backdrop so the molten burn rim glows cleanly
        this.add.tileSprite(400, 300, 800, 600, 'bg').setTint(0x667494);

        //  Subtle recessed portrait frame behind the dissolving artwork
        const frame = this.add.graphics();
        frame.fillStyle(0x0b0d16, 0.72);
        frame.fillRoundedRect(174, 80, 452, 452, 12);
        frame.lineStyle(2, 0x3b486b, 0.75);
        frame.strokeRoundedRect(174, 80, 452, 452, 12);

        const frag = `
        #ifdef GL_FRAGMENT_PRECISION_HIGH
        precision highp float;
        #else
        precision mediump float;
        #endif

        uniform float time;
        uniform vec2 resolution;
        uniform float progress;
        uniform float seedOffset;
        uniform sampler2D iChannel0;

        varying vec2 outTexCoord;

        //  2D value noise & FBM inspired by The Book of Shaders / Inigo Quilez
        float hash21 (vec2 p)
        {
            p = fract(p * vec2(127.1, 311.7));
            p += dot(p, p + 34.17);
            return fract(p.x * p.y);
        }

        float valueNoise (vec2 p)
        {
            vec2 i = floor(p);
            vec2 f = fract(p);
            vec2 u = f * f * (3.0 - 2.0 * f);

            float a = hash21(i);
            float b = hash21(i + vec2(1.0, 0.0));
            float c = hash21(i + vec2(0.0, 1.0));
            float d = hash21(i + vec2(1.0, 1.0));

            return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
        }

        float fbm (vec2 p)
        {
            float sum = 0.0;
            float amp = 0.52;
            mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);

            for (int i = 0; i < 5; i++)
            {
                sum += amp * valueNoise(p);
                p = rot * p * 2.05 + vec2(13.7, 29.3);
                amp *= 0.5;
            }

            return sum;
        }

        void main ()
        {
            vec2 uv = outTexCoord;
            vec4 tex = texture2D(iChannel0, uv);

            //  Organic noise field blended with a gentle bottom-up directional burn gradient
            float n = fbm(uv * 5.8 + vec2(seedOffset, seedOffset * 0.63));
            float detail = fbm(uv * 16.0 - vec2(0.0, time * 0.35) + seedOffset);
            float burnField = n * 0.72 + uv.y * 0.28;

            //  Map progress [0.0, 1.0] across the active fbm + gradient range (~0.15 to 0.90)
            float threshold = progress * 0.95 - 0.05;
            float edgeWidth = 0.16;
            float diff = burnField - threshold;

            //  Soft floating ash & ember glow just behind the eroded edge
            if (diff < 0.0)
            {
                float smokeDist = smoothstep(-0.075, 0.0, diff);
                float emberSparks = smoothstep(0.66, 0.92, detail) * smokeDist;
                vec3 ashGlow = vec3(1.0, 0.32, 0.04) * emberSparks * 1.35 + vec3(0.18, 0.08, 0.06) * smokeDist * 0.45;
                float ashAlpha = clamp(emberSparks * 0.85 + smokeDist * 0.22, 0.0, 1.0);
                gl_FragColor = vec4(ashGlow * ashAlpha, ashAlpha);
                return;
            }

            //  Scorched charcoal zone slightly ahead of the molten flame front
            float charBand = 1.0 - smoothstep(edgeWidth * 0.55, edgeWidth * 1.65, diff);
            vec3 col = mix(tex.rgb, tex.rgb * vec3(0.16, 0.09, 0.07), charBand * 0.88);

            //  Molten-orange glowing burn contour
            float edgeT = clamp(diff / edgeWidth, 0.0, 1.0);
            float inBurnEdge = 1.0 - smoothstep(0.0, 1.0, edgeT);

            //  Flickering ember intensity along the active rim
            float flicker = 0.82 + 0.36 * detail + 0.12 * sin(time * 14.0 + uv.x * 22.0);
            vec3 outerRed = vec3(0.88, 0.12, 0.01);
            vec3 midOrange = vec3(1.0, 0.48, 0.04);
            vec3 coreHot = vec3(1.0, 0.96, 0.68);

            vec3 burnCol = mix(coreHot, midOrange, smoothstep(0.0, 0.45, edgeT));
            burnCol = mix(burnCol, outerRed, smoothstep(0.40, 0.92, edgeT));
            burnCol *= flicker * 1.45;

            col = mix(col, burnCol, smoothstep(0.08, 0.72, inBurnEdge));

            //  Soft outer dissolve feather right at diff == 0
            float alpha = tex.a * smoothstep(0.0, 0.018, diff);
            gl_FragColor = vec4(col * alpha, alpha);
        }
        `;

        this.dissolveShader = this.add.shader({
            name: 'SpriteDissolveBurnShader',
            fragmentSource: frag,
            initialUniforms: {
                resolution: [ 432, 432 ],
                progress: this.progress,
                seedOffset: this.seedOffset,
                iChannel0: 0
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('progress', this.progress);
                setUniform('seedOffset', this.seedOffset);
            }
        }, 400, 306, 432, 432, [ 'sinon' ]);

        //  Rising glowing embers spawned along the active burn edge
        this.embers = this.add.particles(400, 340, 'flares', {
            frame: [ 'yellow', 'red', 'white' ],
            x: { min: -200, max: 200 },
            y: { min: -25, max: 25 },
            speedY: { min: -120, max: -40 },
            speedX: { min: -35, max: 35 },
            scale: { start: 0.18, end: 0.0 },
            alpha: { start: 0.9, end: 0.0 },
            lifespan: { min: 700, max: 1600 },
            frequency: 45,
            blendMode: 'ADD',
            advance: 900
        });

        //  Click anywhere to immediately re-trigger a fresh burn with a new noise seed
        this.input.on('pointerdown', () =>
        {
            this.manualMode = false;
            this.seedOffset = Phaser.Math.FloatBetween(0.0, 40.0);
            this.cyclePhase = 0.0;
            this.progress = 0.0;
            this.updateHud();
        });

        //  Move pointer while paused to manually scrub burn progress
        this.input.on('pointermove', (pointer) =>
        {
            if (this.manualMode)
            {
                this.manualProgress = Phaser.Math.Clamp((pointer.x - 160) / 480, 0.0, 1.0);
            }
        });

        //  Space toggles auto-cycle vs manual scrub mode
        this.spaceKey = this.input.keyboard.addKey('SPACE');
        this.spaceKey.on('down', () =>
        {
            this.manualMode = !this.manualMode;
            this.manualProgress = this.progress;
            this.updateHud();
        });

        //  Top title and bottom controls hint
        this.add.text(400, 24, 'Sprite Dissolve Burn Shader', {
            fontFamily: 'Arial, sans-serif',
            fontSize: '22px',
            fontStyle: 'bold',
            color: '#fff1e0',
            stroke: '#160908',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.hintText = this.add.text(400, 572, '', {
            fontFamily: 'Arial, sans-serif',
            fontSize: '14px',
            color: '#ffd4a6',
            stroke: '#10080a',
            strokeThickness: 3
        }).setOrigin(0.5);

        this.updateHud();
    }

    updateHud ()
    {
        if (this.manualMode)
        {
            this.hintText.setText('Manual Scrub: Move mouse left/right  |  Click: Re-trigger burn  |  SPACE: Resume auto-cycle');
        }
        else
        {
            this.hintText.setText('Auto-cycling burn & reform  |  Click: Re-trigger fresh burn  |  SPACE: Manual scrub');
        }
    }

    update (time, delta)
    {
        const dt = delta * 0.001;

        if (this.manualMode)
        {
            this.progress = Phaser.Math.Linear(this.progress, this.manualProgress, Math.min(1.0, dt * 10.0));
        }
        else
        {
            //  Smooth 10.6s loop: slow burn (0 -> 1), brief ash pause, reform (1 -> 0), brief rest
            this.cyclePhase = (this.cyclePhase + dt) % 10.6;

            if (this.cyclePhase < 5.2)
            {
                const t = this.cyclePhase / 5.2;
                this.progress = t * t * (3.0 - 2.0 * t);
            }
            else if (this.cyclePhase < 6.0)
            {
                this.progress = 1.0;
            }
            else if (this.cyclePhase < 9.6)
            {
                const t = (this.cyclePhase - 6.0) / 3.6;
                this.progress = 1.0 - (t * t * (3.0 - 2.0 * t));
            }
            else
            {
                this.progress = 0.0;
            }
        }

        //  Track active burn edge height with rising ember particles
        const activeBurn = this.progress > 0.04 && this.progress < 0.96;
        this.embers.emitting = activeBurn;

        if (activeBurn)
        {
            //  Burn climbs upward as progress increases (bottom y = 510 -> top y = 100)
            this.embers.setPosition(400, Phaser.Math.Linear(480, 125, this.progress));
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#0c0d16',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
