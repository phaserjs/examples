class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.autoTilt = true;
        this.targetTiltX = 0.0;
        this.targetTiltY = 0.0;
        this.tiltX = 0.0;
        this.tiltY = 0.0;
        this.foilMode = 0;
        this.modeNames = [ 'Prism Foil', 'Starburst Holo', 'Gold Secret Rare' ];
    }

    preload ()
    {
        this.load.image('bg', 'assets/skies/space3.png');
        this.load.image('manaCard', 'assets/sprites/mana_card.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Deep cosmic backdrop dimmed slightly so the holographic foil pops
        this.add.image(400, 300, 'bg').setDisplaySize(800, 600).setTint(0x667799);

        //  Subtle radial table vignette behind the card
        const glow = this.add.graphics();
        glow.fillStyle(0x283868, 0.35);
        glow.fillCircle(400, 308, 250);
        glow.fillStyle(0x4a3088, 0.22);
        glow.fillCircle(400, 308, 170);

        //  Soft drop shadow that shifts opposite to the card tilt
        this.cardShadow = this.add.ellipse(400, 322, 260, 442, 0x050712, 0.62);

        const frag = `
        #ifdef GL_FRAGMENT_PRECISION_HIGH
        precision highp float;
        #else
        precision mediump float;
        #endif

        uniform float time;
        uniform vec2 resolution;
        uniform vec2 tilt;
        uniform float foilMode;
        uniform sampler2D iChannel0;

        varying vec2 outTexCoord;

        //  Cosine iridescent palette inspired by Inigo Quilez (https://iquilezles.org/articles/palettes/)
        vec3 iqPalette (float t, vec3 a, vec3 b, vec3 c, vec3 d)
        {
            return a + b * cos(6.28318 * (c * t + d));
        }

        //  2D rounded box SDF inspired by Inigo Quilez (https://iquilezles.org/articles/distfunctions2d/)
        float sdRoundedBox (vec2 p, vec2 b, float r)
        {
            vec2 q = abs(p) - b + r;
            return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
        }

        float hash21 (vec2 p)
        {
            p = fract(p * vec2(234.34, 435.345));
            p += dot(p, p + 34.23);
            return fract(p.x * p.y);
        }

        float holoSparkles (vec2 uv, vec2 tiltVec, float t)
        {
            vec2 grid = uv * vec2(26.0, 44.0);
            vec2 id = floor(grid);
            vec2 gv = fract(grid) - 0.5;

            float rnd = hash21(id);
            float rnd2 = hash21(id + 19.31);

            vec2 offset = vec2(rnd - 0.5, rnd2 - 0.5) * 0.45;
            vec2 d = gv - offset;

            //  4-point diamond star glint
            float star = max(0.0, 1.0 - (abs(d.x) * 4.5 + abs(d.y) * 4.5));
            float core = smoothstep(0.28, 0.02, length(d));

            //  View-angle dependent facet flash
            float anglePhase = dot(id * 0.17, tiltVec * 3.8) + t * 1.4 + rnd * 6.28318;
            float glint = pow(max(0.0, sin(anglePhase)), 12.0);
            float mask = step(0.62, rnd);

            return (star * 0.75 + core * 0.85) * glint * mask;
        }

        void main ()
        {
            //  Pseudo-3D projective tilt transform
            vec2 centered = outTexCoord - 0.5;
            float persp = 1.0 + centered.x * tilt.x * 0.24 - centered.y * tilt.y * 0.18;
            vec2 uv = centered / persp + 0.5;

            //  Keep a comfortable margin around the tilted card silhouette
            vec2 boxP = (uv - 0.5) * vec2(1.12, 1.12);
            float dist = sdRoundedBox(boxP, vec2(0.49, 0.49), 0.055);
            float cardAlpha = smoothstep(0.012, -0.006, dist);

            if (cardAlpha <= 0.001)
            {
                gl_FragColor = vec4(0.0);
                return;
            }

            //  Map interior box coordinates cleanly to [0.0, 1.0] texture UV
            vec2 texUV = clamp(boxP / 0.98 + 0.5, 0.0, 1.0);
            vec4 tex = texture2D(iChannel0, texUV);
            float luma = dot(tex.rgb, vec3(0.299, 0.587, 0.114));

            //  Diagonal prism diffraction coordinates modulated by pointer tilt
            vec2 tiltDir = normalize(vec2(tilt.x + 0.35, tilt.y + 0.55));
            float diag = dot(texUV - 0.5, vec2(0.75, 0.66)) * 2.2;
            float viewShift = dot(texUV - 0.5, tilt * 1.65) + time * 0.18;

            //  Fine diffraction micro-grooves
            float groove = sin((texUV.x * 54.0 + texUV.y * 32.0 + tilt.x * 10.0)) * 0.5 + 0.5;
            float radial = length((texUV - 0.5) * vec2(0.62, 1.0));

            vec3 rainbow;
            float holoPattern;

            if (foilMode < 0.5)
            {
                //  Mode 0: Classic Prism Rainbow Foil
                float phase = diag + viewShift + groove * 0.14;
                rainbow = iqPalette(
                    phase,
                    vec3(0.55, 0.55, 0.58),
                    vec3(0.48, 0.48, 0.46),
                    vec3(1.0, 1.0, 1.0),
                    vec3(0.0, 0.33, 0.67)
                );
                holoPattern = 0.55 + 0.45 * sin((texUV.x - texUV.y) * 28.0 + tilt.x * 7.5 - tilt.y * 5.0);
            }
            else if (foilMode < 1.5)
            {
                //  Mode 1: Radial Starburst Holo
                float angle = atan(texUV.y - 0.5, texUV.x - 0.5);
                float rays = sin(angle * 16.0 + tilt.x * 5.0 - time * 1.2) * 0.5 + 0.5;
                float rings = sin(radial * 24.0 - time * 2.0 + tilt.y * 6.0) * 0.5 + 0.5;
                float phase = radial * 2.4 + angle * 0.32 + viewShift;
                rainbow = iqPalette(
                    phase,
                    vec3(0.54, 0.56, 0.60),
                    vec3(0.48, 0.46, 0.45),
                    vec3(1.0, 1.0, 1.0),
                    vec3(0.15, 0.48, 0.82)
                );
                holoPattern = mix(rays, rings, 0.45);
            }
            else
            {
                //  Mode 2: Gold Secret Rare Foil
                float phase = diag * 1.4 + viewShift * 1.2 + groove * 0.2;
                rainbow = iqPalette(
                    phase,
                    vec3(0.74, 0.58, 0.26),
                    vec3(0.28, 0.26, 0.24),
                    vec3(1.0, 0.9, 0.6),
                    vec3(0.05, 0.14, 0.32)
                );
                float weave = sin(texUV.x * 70.0 + tilt.x * 8.0) * sin(texUV.y * 70.0 - tilt.y * 8.0);
                holoPattern = 0.65 + 0.35 * (weave * 0.5 + 0.5);
            }

            //  Glossy specular glare band sweeping smoothly across the card
            vec2 lightCenter = vec2(0.5 - tilt.x * 0.42, 0.5 + tilt.y * 0.42);
            float specLine = dot(texUV - lightCenter, tiltDir);
            float glare = exp(-specLine * specLine * 16.0);
            float broadSheen = exp(-length(texUV - lightCenter) * 2.6);

            //  Foil reflects more strongly on brighter highlights and the outer frame
            float borderBand = smoothstep(-0.085, -0.025, dist);
            float foilWeight = clamp(0.26 + luma * 0.52 + borderBand * 0.45, 0.0, 1.0);

            //  Micro-glitter sparkles
            float sparkles = holoSparkles(texUV, tilt, time) + holoSparkles(texUV * 1.37 + 0.19, -tilt, time * 1.25) * 0.65;

            //  Combine base artwork with iridescent foil sheen, specular sweep, and metallic rim
            vec3 foilCol = rainbow * (0.42 + 0.58 * holoPattern);
            vec3 col = mix(tex.rgb, tex.rgb * 0.72 + foilCol * 0.92, foilWeight * 0.62);
            col += rainbow * (glare * 0.44 + broadSheen * 0.22) * (0.45 + luma * 0.55);
            col += vec3(1.0, 0.98, 0.94) * glare * 0.24;
            col += mix(vec3(1.0), rainbow, 0.45) * sparkles * 1.35;

            //  Crisp metallic card bevel highlight along the tilted outer rim
            float bevel = smoothstep(-0.028, -0.008, dist);
            float rimLight = clamp(dot(normalize(boxP + 0.0001), vec2(-tilt.x, tilt.y)) * 0.5 + 0.5, 0.0, 1.0);
            col += mix(rainbow, vec3(1.0, 0.97, 0.9), 0.55) * bevel * (0.35 + 0.65 * rimLight);

            //  Subtle directional card lighting from tilt
            float shade = 1.0 + centered.x * tilt.x * 0.22 - centered.y * tilt.y * 0.20;
            col *= clamp(shade, 0.78, 1.24);

            gl_FragColor = vec4(col * cardAlpha, cardAlpha);
        }
        `;

        //  74x128 card aspect ratio scaled up cleanly with padding for perspective tilt
        this.cardShader = this.add.shader({
            name: 'HolographicFoilCardShader',
            fragmentSource: frag,
            initialUniforms: {
                resolution: [ 284, 488 ],
                tilt: [ 0.0, 0.0 ],
                foilMode: 0.0,
                iChannel0: 0
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('tilt', [ this.tiltX, this.tiltY ]);
                setUniform('foilMode', this.foilMode);
            }
        }, 400, 306, 284, 488, [ 'manaCard' ]);

        //  Ambient iridescent floating motes around the card
        this.add.particles(400, 306, 'flares', {
            frame: [ 'blue', 'white', 'yellow' ],
            x: { min: -175, max: 175 },
            y: { min: -235, max: 235 },
            speedY: { min: -26, max: -8 },
            speedX: { min: -10, max: 10 },
            scale: { start: 0.14, end: 0.0 },
            alpha: { start: 0.65, end: 0.0 },
            lifespan: { min: 1600, max: 3000 },
            frequency: 110,
            blendMode: 'ADD',
            advance: 1500
        });

        //  Pointer tilt tracking
        this.input.on('pointermove', (pointer) =>
        {
            this.autoTilt = false;
            this.targetTiltX = Phaser.Math.Clamp((pointer.x - 400) / 300, -1.0, 1.0);
            this.targetTiltY = Phaser.Math.Clamp((pointer.y - 300) / 240, -1.0, 1.0);
        });

        //  Click cycles holographic foil pattern
        this.input.on('pointerdown', () =>
        {
            this.foilMode = (this.foilMode + 1) % this.modeNames.length;
            this.updateHud();
        });

        //  Space toggles smooth auto-tilt showcase
        this.spaceKey = this.input.keyboard.addKey('SPACE');
        this.spaceKey.on('down', () =>
        {
            this.autoTilt = !this.autoTilt;
            this.updateHud();
        });

        //  Top title and bottom controls hint
        this.add.text(400, 24, 'Holographic Foil Card Shader', {
            fontFamily: 'Arial, sans-serif',
            fontSize: '22px',
            fontStyle: 'bold',
            color: '#f2f6ff',
            stroke: '#0a0f24',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.hintText = this.add.text(400, 572, '', {
            fontFamily: 'Arial, sans-serif',
            fontSize: '14px',
            color: '#c9d8ff',
            stroke: '#070b18',
            strokeThickness: 3
        }).setOrigin(0.5);

        this.updateHud();
    }

    updateHud ()
    {
        const tiltLabel = this.autoTilt ? 'Auto-Tilt' : 'Pointer Tilt';
        this.hintText.setText(`Move mouse to tilt (${tiltLabel})  |  Click: ${this.modeNames[this.foilMode]}  |  SPACE: Toggle Auto-Tilt`);
    }

    update (time, delta)
    {
        const t = time * 0.001;

        if (this.autoTilt)
        {
            //  Smooth figure-8 showcase tilt right from frame 1
            this.targetTiltX = Math.sin(t * 1.15 + 0.6) * 0.78;
            this.targetTiltY = Math.cos(t * 0.85 + 0.3) * 0.58;
        }

        const lerpFactor = Math.min(1.0, delta * 0.009);
        this.tiltX = Phaser.Math.Linear(this.tiltX, this.targetTiltX, lerpFactor);
        this.tiltY = Phaser.Math.Linear(this.tiltY, this.targetTiltY, lerpFactor);

        //  Subtle physical float, rotation, and shadow parallax synced with shader tilt
        const floatY = Math.sin(t * 2.1) * 5.0;
        this.cardShader.setPosition(400 + this.tiltX * 8.0, 306 + floatY + this.tiltY * 6.0);
        this.cardShader.setRotation(this.tiltX * 0.065);

        this.cardShadow.setPosition(400 - this.tiltX * 18.0, 326 + floatY * 0.4 - this.tiltY * 14.0);
        this.cardShadow.setRotation(this.tiltX * 0.05);
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#090d1a',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
