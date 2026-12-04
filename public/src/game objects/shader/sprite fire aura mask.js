class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.wind = 0.0;
        this.targetWind = 0.0;
        this.intensity = 1.0;
        this.targetIntensity = 1.0;
        this.pointerActive = false;
        this.paletteIndex = 0;
        this.useKnight = false;
        this.paletteNames = [ 'Solar Inferno', 'Arcane Blue', 'Soulfire Emerald' ];
    }

    preload ()
    {
        this.load.image('bg', 'assets/skies/cavern1.png');
        this.load.image('phaserLarge', 'assets/sprites/phaser-large.png');
        this.load.atlas('knight', 'assets/animations/knight.png', 'assets/animations/knight.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Darkened cavern backdrop so the blazing silhouette pops dramatically
        this.add.image(400, 300, 'bg').setDisplaySize(800, 600).setTint(0x4a3d46);

        //  Warm pulsing underglow beneath the fiery subject
        this.groundGlow = this.add.ellipse(400, 405, 580, 120, 0xff5a14, 0.24);
        this.groundGlow.setBlendMode(Phaser.BlendModes.ADD);

        //  Create knight running animation for silhouette toggle
        if (!this.anims.exists('fire-knight-run'))
        {
            this.anims.create({
                key: 'fire-knight-run',
                frames: this.anims.generateFrameNames('knight', {
                    prefix: 'run/frame',
                    start: 0,
                    end: 7,
                    zeroPad: 4
                }),
                frameRate: 11,
                repeat: -1
            });
        }

        //  Roaring procedural FBM fire fragment shader (shared by aura & masked silhouettes)
        const auraFrag = `
        #ifdef GL_FRAGMENT_PRECISION_HIGH
        precision highp float;
        #else
        precision mediump float;
        #endif

        uniform float time;
        uniform vec2 resolution;
        uniform float wind;
        uniform float intensity;
        uniform float palette;

        varying vec2 outTexCoord;

        //  Value noise & FBM inspired by The Book of Shaders / Inigo Quilez
        float hash21 (vec2 p)
        {
            p = fract(p * vec2(127.1, 311.7));
            p += dot(p, p + 34.53);
            return fract(p.x * p.y);
        }

        float noise (vec2 p)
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
            float value = 0.0;
            float amp = 0.5;
            mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);

            for (int i = 0; i < 5; i++)
            {
                value += amp * noise(p);
                p = rot * p * 2.03 + vec2(17.1, 31.7);
                amp *= 0.5;
            }

            return value;
        }

        vec3 fireRamp (float heat, float pal)
        {
            vec3 c1;
            vec3 c2;
            vec3 c3;
            vec3 c4;

            if (pal < 0.5)
            {
                c1 = vec3(0.45, 0.03, 0.01);
                c2 = vec3(0.95, 0.24, 0.02);
                c3 = vec3(1.0, 0.68, 0.08);
                c4 = vec3(1.0, 0.98, 0.82);
            }
            else if (pal < 1.5)
            {
                c1 = vec3(0.04, 0.08, 0.42);
                c2 = vec3(0.08, 0.36, 0.96);
                c3 = vec3(0.24, 0.84, 1.0);
                c4 = vec3(0.88, 0.98, 1.0);
            }
            else
            {
                c1 = vec3(0.02, 0.26, 0.12);
                c2 = vec3(0.06, 0.72, 0.26);
                c3 = vec3(0.48, 1.0, 0.34);
                c4 = vec3(0.92, 1.0, 0.84);
            }

            vec3 col = mix(c1, c2, smoothstep(0.0, 0.35, heat));
            col = mix(col, c3, smoothstep(0.32, 0.70, heat));
            col = mix(col, c4, smoothstep(0.68, 1.0, heat));
            return col;
        }

        void main ()
        {
            vec2 uv = outTexCoord;
            vec2 p = uv * 2.0 - 1.0;

            //  Horizontal wind lean increases with height
            float h = clamp(uv.y, 0.0, 1.0);
            vec2 flowUV = vec2(uv.x - wind * h * 0.32, uv.y);

            //  Domain-warped rising flame field
            vec2 q = vec2(
                fbm(flowUV * vec2(4.2, 3.0) - vec2(0.0, time * 1.55)),
                fbm(flowUV * vec2(4.2, 3.0) - vec2(4.3, time * 2.15))
            );

            float flames = fbm(flowUV * vec2(5.4, 3.8) + q * 1.35 - vec2(wind * 0.8, time * 2.45));

            //  Elliptical rising plume envelope for outer additive aura
            float horiz = abs(p.x - wind * h * 0.25);
            float plumeShape = 1.0 - smoothstep(0.15, 0.92, horiz + h * 0.38);
            float vertFade = smoothstep(0.0, 0.18, uv.y) * (1.0 - smoothstep(0.42, 0.98, uv.y));

            float heat = (flames * 1.32 * intensity) * plumeShape * vertFade;
            float alpha = smoothstep(0.16, 0.62, heat) * 0.75;
            vec3 col = fireRamp(clamp(heat * 1.15, 0.0, 1.0), palette);

            gl_FragColor = vec4(col * alpha, alpha);
        }
        `;

        const maskedFireFrag = `
        #ifdef GL_FRAGMENT_PRECISION_HIGH
        precision highp float;
        #else
        precision mediump float;
        #endif

        uniform float time;
        uniform vec2 resolution;
        uniform float wind;
        uniform float intensity;
        uniform float palette;

        varying vec2 outTexCoord;

        //  Value noise & FBM inspired by The Book of Shaders / Inigo Quilez
        float hash21 (vec2 p)
        {
            p = fract(p * vec2(127.1, 311.7));
            p += dot(p, p + 34.53);
            return fract(p.x * p.y);
        }

        float noise (vec2 p)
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
            float value = 0.0;
            float amp = 0.5;
            mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);

            for (int i = 0; i < 5; i++)
            {
                value += amp * noise(p);
                p = rot * p * 2.04 + vec2(11.3, 27.9);
                amp *= 0.5;
            }

            return value;
        }

        vec3 fireRamp (float heat, float pal)
        {
            vec3 c1;
            vec3 c2;
            vec3 c3;
            vec3 c4;

            if (pal < 0.5)
            {
                c1 = vec3(0.55, 0.05, 0.01);
                c2 = vec3(0.98, 0.28, 0.02);
                c3 = vec3(1.0, 0.72, 0.10);
                c4 = vec3(1.0, 0.99, 0.88);
            }
            else if (pal < 1.5)
            {
                c1 = vec3(0.06, 0.12, 0.52);
                c2 = vec3(0.10, 0.44, 0.98);
                c3 = vec3(0.32, 0.88, 1.0);
                c4 = vec3(0.92, 0.99, 1.0);
            }
            else
            {
                c1 = vec3(0.03, 0.34, 0.14);
                c2 = vec3(0.08, 0.78, 0.28);
                c3 = vec3(0.56, 1.0, 0.36);
                c4 = vec3(0.94, 1.0, 0.88);
            }

            vec3 col = mix(c1, c2, smoothstep(0.0, 0.30, heat));
            col = mix(col, c3, smoothstep(0.28, 0.66, heat));
            col = mix(col, c4, smoothstep(0.64, 0.98, heat));
            return col;
        }

        void main ()
        {
            vec2 uv = outTexCoord;
            float aspect = resolution.x / max(resolution.y, 1.0);
            vec2 p = vec2((uv.x - 0.5) * aspect, uv.y);

            //  Wind skew + multi-layer domain-warped FBM flames
            p.x -= wind * uv.y * 0.42;

            vec2 warp = vec2(
                fbm(p * 3.8 - vec2(0.0, time * 1.85)),
                fbm(p * 3.8 + vec2(5.2, -time * 2.35))
            );

            float n1 = fbm(p * 5.2 + warp * 1.15 - vec2(wind * 0.6, time * 2.9));
            float n2 = fbm(p * 9.5 - warp * 0.65 - vec2(0.0, time * 4.2));

            //  Hot incandescent core along the base, roaring flame tongues above
            float verticalBoost = mix(1.05, 0.55, uv.y);
            float heat = clamp((n1 * 0.85 + n2 * 0.42) * verticalBoost * intensity + 0.18, 0.0, 1.0);

            //  Subtle bright plasma veins through the silhouette
            float veins = smoothstep(0.62, 0.92, n1 * 0.7 + n2 * 0.55);
            vec3 col = fireRamp(heat, palette);
            col += fireRamp(1.0, palette) * veins * 0.32;

            gl_FragColor = vec4(col, 1.0);
        }
        `;

        //  Background blazing fire aura licking upward behind the silhouette
        this.auraShader = this.add.shader({
            name: 'FbmFireOuterAuraShader',
            fragmentSource: auraFrag,
            initialUniforms: {
                resolution: [ 720, 380 ],
                wind: 0.0,
                intensity: 1.0,
                palette: 0.0
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('wind', this.wind);
                setUniform('intensity', this.intensity);
                setUniform('palette', this.paletteIndex);
            }
        }, 400, 260, 720, 380);
        this.auraShader.setBlendMode(Phaser.BlendModes.ADD);

        //  Mode 1: Phaser Logo silhouette masked FBM fire shader
        this.logoMask = this.add.image(400, 310, 'phaserLarge').setScale(1.08).setVisible(false);
        this.logoFireShader = this.add.shader({
            name: 'FbmFireLogoMaskShader',
            fragmentSource: maskedFireFrag,
            initialUniforms: {
                resolution: [ 680, 200 ],
                wind: 0.0,
                intensity: 1.0,
                palette: 0.0
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('wind', this.wind);
                setUniform('intensity', this.intensity);
                setUniform('palette', this.paletteIndex);
            }
        }, 400, 310, 680, 200);
        this.logoFireShader.enableFilters().filters.external.addMask(this.logoMask, false);

        //  Mode 2: Animated Knight silhouette masked FBM fire shader
        this.knightMask = this.add.sprite(400, 310, 'knight').setScale(4.8).setVisible(false);
        this.knightMask.play('fire-knight-run');
        this.knightFireShader = this.add.shader({
            name: 'FbmFireKnightMaskShader',
            fragmentSource: maskedFireFrag,
            initialUniforms: {
                resolution: [ 420, 340 ],
                wind: 0.0,
                intensity: 1.0,
                palette: 0.0
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('wind', this.wind);
                setUniform('intensity', this.intensity);
                setUniform('palette', this.paletteIndex);
            }
        }, 400, 310, 420, 340);
        this.knightFireShader.enableFilters().filters.external.addMask(this.knightMask, false);
        this.knightFireShader.setVisible(false);

        //  Rising glowing ember flares streaming off the silhouette
        this.embers = this.add.particles(400, 340, 'flares', {
            frame: [ 'yellow', 'red', 'white' ],
            x: { min: -290, max: 290 },
            y: { min: -45, max: 35 },
            speedY: { min: -175, max: -65 },
            speedX: { min: -35, max: 35 },
            scale: { start: 0.24, end: 0.0 },
            alpha: { start: 0.9, end: 0.0 },
            lifespan: { min: 900, max: 2100 },
            frequency: 36,
            quantity: 2,
            blendMode: 'ADD'
        });
        this.embers.fastForward(1400, 40);

        //  Interactive pointer controls wind bend and flame intensity
        this.input.on('pointermove', (pointer) =>
        {
            this.pointerActive = true;
            this.targetWind = Phaser.Math.Clamp((pointer.x - 400) / 320, -1.0, 1.0);
            this.targetIntensity = Phaser.Math.Clamp(1.38 - (pointer.y / 600) * 0.65, 0.72, 1.38);
        });

        //  Click cycles flame color palette
        this.input.on('pointerdown', () =>
        {
            this.paletteIndex = (this.paletteIndex + 1) % this.paletteNames.length;
            this.applyPaletteStyling();
            this.updateHud();
        });

        //  Space swaps mask silhouette between Phaser Logo and Animated Knight
        this.spaceKey = this.input.keyboard.addKey('SPACE');
        this.spaceKey.on('down', () =>
        {
            this.useKnight = !this.useKnight;
            this.logoFireShader.setVisible(!this.useKnight);
            this.knightFireShader.setVisible(this.useKnight);

            const spread = this.useKnight ? 140 : 290;
            this.embers.updateConfig({
                x: { min: -spread, max: spread }
            });
            this.updateHud();
        });

        //  Top title and bottom controls footer
        this.add.text(400, 24, 'Sprite Fire Aura Mask Shader', {
            fontFamily: 'Arial, sans-serif',
            fontSize: '22px',
            fontStyle: 'bold',
            color: '#fff2dc',
            stroke: '#1c0904',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.hintText = this.add.text(400, 572, '', {
            fontFamily: 'Arial, sans-serif',
            fontSize: '14px',
            color: '#ffd9b3',
            stroke: '#120604',
            strokeThickness: 3
        }).setOrigin(0.5);

        this.applyPaletteStyling();
        this.updateHud();
    }

    applyPaletteStyling ()
    {
        const glowColors = [ 0xff5a14, 0x1e88ff, 0x22e868 ];
        const frameSets = [
            [ 'yellow', 'red', 'white' ],
            [ 'blue', 'white' ],
            [ 'green', 'yellow', 'white' ]
        ];

        this.groundGlow.setFillStyle(glowColors[this.paletteIndex], 0.26);
        this.embers.setEmitterFrame(frameSets[this.paletteIndex]);
    }

    updateHud ()
    {
        const shapeLabel = this.useKnight ? 'Knight' : 'Phaser Logo';
        this.hintText.setText(`Move mouse for wind & heat  |  Click: ${this.paletteNames[this.paletteIndex]}  |  SPACE: Mask (${shapeLabel})`);
    }

    update (time, delta)
    {
        const t = time * 0.001;

        if (!this.pointerActive)
        {
            this.targetWind = Math.sin(t * 1.1) * 0.42;
            this.targetIntensity = 1.05 + Math.sin(t * 2.4) * 0.14;
        }

        const lerpRate = Math.min(1.0, delta * 0.008);
        this.wind = Phaser.Math.Linear(this.wind, this.targetWind, lerpRate);
        this.intensity = Phaser.Math.Linear(this.intensity, this.targetIntensity, lerpRate);

        //  Sync ground glow pulse and ember horizontal wind drift
        this.groundGlow.setScale(1.0 + Math.sin(t * 6.5) * 0.04, 1.0 + Math.cos(t * 5.2) * 0.08);
        this.groundGlow.setAlpha(0.2 + this.intensity * 0.08);
        this.embers.gravityX = this.wind * 180;
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#12090a',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
