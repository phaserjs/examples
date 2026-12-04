class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.modes = [
            { label: 'Super Gold (100%)', intensity: 1.0, sparkle: 1.0, prismatic: 0.15 },
            { label: 'Hyper Invincible (145%)', intensity: 1.45, sparkle: 1.55, prismatic: 0.72 },
            { label: 'Subtle Lustre (45%)', intensity: 0.45, sparkle: 0.45, prismatic: 0.0 }
        ];
        this.modeIndex = 0;
        this.currentIntensity = 1.0;
        this.currentSparkle = 1.0;
        this.currentPrismatic = 0.15;
        this.lightX = 0.35;
        this.lightY = 0.25;
        this.shader = null;
        this.auraEmitter = null;
        this.modeText = null;
        this.backdrop = null;
    }

    preload ()
    {
        this.load.image('sinon', 'assets/pics/sao-sinon.png');
        this.load.image('deepSpace', 'assets/skies/deep-space.jpg');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Warm cosmic gold-indigo backdrop
        this.backdrop = this.add.tileSprite(400, 300, 800, 600, 'deepSpace')
            .setTint(0x2a1f44)
            .setDepth(0);

        //  Radiant golden power-up aura particles rising behind the portrait
        this.auraEmitter = this.add.particles(400, 310, 'flares', {
            frame: [ 'yellow', 'white' ],
            x: { min: -245, max: 245 },
            y: { min: -210, max: 225 },
            speedY: { min: -55, max: -18 },
            speedX: { min: -14, max: 14 },
            scale: { start: 0.32, end: 0.0 },
            alpha: { start: 0.85, end: 0.0 },
            lifespan: 1400,
            frequency: 55,
            blendMode: 'ADD'
        }).setDepth(2);

        //  Metallic gold specular lustre & twinkling star glints shader (WebGL1 / GLSL ES 1.00)
        //  Palette and 4-point star glint math adapted from classic GLSL procedural sparkle techniques.
        const frag = `
        #ifdef GL_FRAGMENT_PRECISION_HIGH
        precision highp float;
        #else
        precision mediump float;
        #endif

        uniform sampler2D iChannel0;
        uniform float time;
        uniform vec2 resolution;
        uniform float uIntensity;
        uniform float uSparkle;
        uniform float uPrismatic;
        uniform vec2 uLightDir;

        varying vec2 outTexCoord;

        float hash21 (vec2 p)
        {
            p = fract(p * vec2(234.34, 435.345));
            p += dot(p, p + 34.23);
            return fract(p.x * p.y);
        }

        float roundedBoxSDF (vec2 p, vec2 b, float r)
        {
            vec2 q = abs(p) - b + r;
            return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
        }

        vec3 goldRamp (float t)
        {
            //  Rich 4-stop metallic 24k gold ramp from burnished bronze to white-gold highlights
            vec3 c0 = vec3(0.24, 0.13, 0.02);
            vec3 c1 = vec3(0.72, 0.48, 0.09);
            vec3 c2 = vec3(1.00, 0.83, 0.28);
            vec3 c3 = vec3(1.00, 0.98, 0.84);

            vec3 col = mix(c0, c1, smoothstep(0.0, 0.38, t));
            col = mix(col, c2, smoothstep(0.35, 0.72, t));
            col = mix(col, c3, smoothstep(0.70, 1.0, t));
            return col;
        }

        float starGlint (vec2 uv, float t, float seed)
        {
            float angle = t * (0.9 + seed * 0.7) + seed * 6.2831;
            float ca = cos(angle);
            float sa = sin(angle);
            vec2 ruv = vec2(ca * uv.x - sa * uv.y, sa * uv.x + ca * uv.y);

            float d = length(ruv);
            float rays = max(0.0, 1.0 - abs(ruv.x * ruv.y * 140.0));
            float cross = exp(-abs(ruv.x) * 26.0) * exp(-abs(ruv.y) * 5.0)
                        + exp(-abs(ruv.y) * 26.0) * exp(-abs(ruv.x) * 5.0);
            float core = exp(-d * 14.0);
            float twinkle = pow(0.5 + 0.5 * sin(t * (3.2 + seed * 3.5) + seed * 18.0), 4.0);

            return (core * 1.15 + cross * 0.85 + rays * core * 0.35) * twinkle;
        }

        void main ()
        {
            vec2 uv = outTexCoord;
            vec2 centered = uv * 2.0 - 1.0;

            //  Sculpted golden power-up portrait card mask
            float cardSDF = roundedBoxSDF(centered, vec2(0.95, 0.95), 0.08);
            if (cardSDF > 0.03)
            {
                gl_FragColor = vec4(0.0);
                return;
            }

            vec4 tex = texture2D(iChannel0, uv);
            float luma = dot(tex.rgb, vec3(0.299, 0.587, 0.114));

            //  Estimate surface relief gradient from neighbor luminance taps for metallic bevel sheen
            vec2 px = vec2(2.5 / resolution.x, 2.5 / resolution.y);
            float lR = dot(texture2D(iChannel0, clamp(uv + vec2(px.x, 0.0), 0.0, 1.0)).rgb, vec3(0.299, 0.587, 0.114));
            float lL = dot(texture2D(iChannel0, clamp(uv - vec2(px.x, 0.0), 0.0, 1.0)).rgb, vec3(0.299, 0.587, 0.114));
            float lU = dot(texture2D(iChannel0, clamp(uv + vec2(0.0, px.y), 0.0, 1.0)).rgb, vec3(0.299, 0.587, 0.114));
            float lD = dot(texture2D(iChannel0, clamp(uv - vec2(0.0, px.y), 0.0, 1.0)).rgb, vec3(0.299, 0.587, 0.114));

            vec3 normal = normalize(vec3((lL - lR) * 3.2, (lD - lU) * 3.2, 0.65));
            vec3 lightVec = normalize(vec3(uLightDir.x, uLightDir.y, 0.85));
            vec3 halfVec = normalize(lightVec + vec3(0.0, 0.0, 1.0));

            float ndotl = max(dot(normal, lightVec), 0.0);
            float spec = pow(max(dot(normal, halfVec), 0.0), 18.0);

            //  Dual sweeping diagonal metallic lustre bands
            float diag = uv.x * 0.82 + uv.y * 0.58 + uLightDir.x * 0.25;
            float sweepPos = fract(time * 0.36) * 2.4 - 0.7;
            float broadBand = exp(-pow((diag - sweepPos) * 4.8, 2.0));
            float razorGlint = exp(-pow((diag - sweepPos) * 18.0, 2.0));

            float sweepPos2 = fract(time * 0.36 + 0.52) * 2.4 - 0.7;
            float secondaryBand = exp(-pow((diag - sweepPos2) * 9.5, 2.0)) * 0.55;

            float lustre = (broadBand * 0.55 + razorGlint * 1.15 + secondaryBand) * (0.35 + 0.65 * luma);

            //  Metallic gold grading blended by uIntensity
            float metalTone = clamp(luma * (0.85 + 0.35 * ndotl) + spec * 0.32 + lustre * 0.38, 0.0, 1.0);
            vec3 goldCol = goldRamp(metalTone);

            //  Optional super-star prismatic iridescence in Hyper mode
            vec3 rainbow = 0.5 + 0.5 * cos(time * 3.4 + diag * 8.0 + vec3(0.0, 2.094, 4.188));
            goldCol += rainbow * uPrismatic * (0.22 + 0.45 * razorGlint + 0.25 * spec);

            float goldMix = clamp(uIntensity * 0.78, 0.0, 0.94);
            vec3 col = mix(tex.rgb, goldCol, goldMix);

            //  Add blazing specular sweep and relief highlights
            col += vec3(1.0, 0.94, 0.68) * lustre * (0.55 + 0.45 * uIntensity);
            col += vec3(1.0, 0.97, 0.85) * spec * 0.42 * uIntensity;

            //  Twinkling 4-point star glints anchored over bright highlights
            vec2 gridUV = uv * 6.0;
            vec2 cellID = floor(gridUV);
            vec2 cellLocal = fract(gridUV) - 0.5;
            float sparkles = 0.0;

            for (int y = -1; y <= 1; y++)
            {
                for (int x = -1; x <= 1; x++)
                {
                    vec2 offset = vec2(float(x), float(y));
                    vec2 id = cellID + offset;
                    float h = hash21(id);
                    if (h > 0.38)
                    {
                        vec2 jitter = (vec2(hash21(id + 13.7), hash21(id + 47.2)) - 0.5) * 0.55;
                        vec2 starPos = offset + jitter;
                        vec2 sampleUV = clamp((id + 0.5 + jitter) / 6.0, 0.02, 0.98);
                        float cellLuma = dot(texture2D(iChannel0, sampleUV).rgb, vec3(0.299, 0.587, 0.114));
                        float g = starGlint(cellLocal - starPos, time, h);
                        sparkles += g * smoothstep(0.25, 0.85, cellLuma);
                    }
                }
            }

            vec3 glintTint = mix(vec3(1.0, 0.95, 0.72), vec3(1.0, 1.0, 1.0), 0.45);
            col += glintTint * sparkles * uSparkle * 1.15;

            //  Bevelled gleaming gold border rim around the card
            float borderBand = smoothstep(0.035, 0.0, abs(cardSDF + 0.015));
            float rimSweep = 0.65 + 0.35 * sin(atan(centered.y, centered.x) * 3.0 - time * 3.5);
            vec3 borderCol = mix(vec3(0.92, 0.66, 0.16), vec3(1.0, 0.98, 0.82), rimSweep);
            col = mix(col, borderCol * (1.0 + 0.35 * uIntensity), borderBand * 0.88);

            float outerAlpha = smoothstep(0.02, -0.005, cardSDF);
            float outerGlow = exp(-max(cardSDF, 0.0) * 55.0) * 0.55 * clamp(uIntensity, 0.3, 1.4);
            float finalAlpha = clamp(outerAlpha + outerGlow, 0.0, 1.0);
            vec3 outCol = mix(vec3(1.0, 0.82, 0.25), col, outerAlpha);

            gl_FragColor = vec4(outCol * finalAlpha, finalAlpha);
        }
        `;

        //  Preserve 1:1 square aspect ratio of sao-sinon.png (1024x1024 -> 450x450)
        this.shader = this.add.shader({
            name: 'GoldenPowerupShimmer',
            fragmentSource: frag,
            initialUniforms: {
                iChannel0: 0,
                resolution: [ 450, 450 ],
                uIntensity: 1.0,
                uSparkle: 1.0,
                uPrismatic: 0.15,
                uLightDir: [ 0.35, 0.25 ]
            },
            setupUniforms: (setUniform) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ 450, 450 ]);
                setUniform('uIntensity', this.currentIntensity);
                setUniform('uSparkle', this.currentSparkle);
                setUniform('uPrismatic', this.currentPrismatic);
                setUniform('uLightDir', [ this.lightX, this.lightY ]);
            }
        }, 400, 305, 450, 450, [ 'sinon' ]).setDepth(5);

        //  Click or SPACE toggles power-up shimmer intensity tier
        this.input.on('pointerdown', () => this.cycleMode());

        const spaceKey = this.input.keyboard.addKey('SPACE');
        spaceKey.on('down', () => this.cycleMode());

        //  Pointer movement subtly angles the metallic specular light
        this.input.on('pointermove', (pointer) =>
        {
            this.lightX = Phaser.Math.Clamp((pointer.x - 400) / 260, -1.0, 1.0);
            this.lightY = Phaser.Math.Clamp(-(pointer.y - 305) / 260, -1.0, 1.0);
        });

        //  HUD title, mode badge, and bottom hint
        this.add.text(400, 24, 'Golden Power-Up Shimmer', {
            fontFamily: 'monospace',
            fontSize: '22px',
            color: '#ffe885',
            stroke: '#241404',
            strokeThickness: 5
        }).setOrigin(0.5).setDepth(20);

        this.modeText = this.add.text(400, 52, 'Mode: ' + this.modes[0].label, {
            fontFamily: 'monospace',
            fontSize: '14px',
            color: '#fff4c2',
            stroke: '#241404',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);

        this.add.text(400, 572, 'Click or SPACE: Toggle Shimmer Intensity  |  Move Pointer: Angle Specular Light', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#ffebb0',
            stroke: '#241404',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);
    }

    cycleMode ()
    {
        this.modeIndex = (this.modeIndex + 1) % this.modes.length;
        const m = this.modes[this.modeIndex];
        this.modeText.setText('Mode: ' + m.label);

        //  Burst of golden sparkles on tier switch
        this.auraEmitter.explode(18, 400, 305);
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        const target = this.modes[this.modeIndex];

        this.backdrop.tilePositionX += 10 * dt;
        this.backdrop.tilePositionY -= 6 * dt;

        //  Smoothly transition shader intensity and sparkle levels
        this.currentIntensity = Phaser.Math.Linear(this.currentIntensity, target.intensity, Math.min(1, dt * 6.5));
        this.currentSparkle = Phaser.Math.Linear(this.currentSparkle, target.sparkle, Math.min(1, dt * 6.5));
        this.currentPrismatic = Phaser.Math.Linear(this.currentPrismatic, target.prismatic, Math.min(1, dt * 6.5));

        //  Gentle power-up levitation bob
        const bobY = 305 + Math.sin(time / 1000 * 1.9) * 5;
        this.shader.setPosition(400, bobY);
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#120c1c',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
