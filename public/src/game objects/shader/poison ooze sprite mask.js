class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.strains = [
            { name: 'Toxic Acid', index: 0.0, tint: 0x39ff2a, flare: 'green' },
            { name: 'Radioactive Slime', index: 1.0, tint: 0xb8ff2e, flare: 'yellow' },
            { name: 'Mutagenic Venom', index: 2.0, tint: 0x38ffaa, flare: 'green' }
        ];
        this.strainIndex = 0;
        this.stirX = 0.0;
        this.stirY = 0.0;
        this.targetStirX = 0.0;
        this.targetStirY = 0.0;
        this.surge = 0.25;
        this.skullMask = null;
        this.skullShadow = null;
        this.skullHalo = null;
        this.oozeShader = null;
        this.dripEmitter = null;
        this.bubbleEmitter = null;
        this.splashEmitter = null;
        this.strainText = null;
    }

    preload ()
    {
        this.load.image('bg', 'assets/skies/cavern1.png');
        this.load.image('skull', 'assets/sprites/skull.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Keep the 16x16 skull sprite razor-sharp when scaled up as a bold silhouette mask
        this.textures.get('skull').setFilter(Phaser.Textures.FilterMode.NEAREST);

        //  Dark subterranean cavern backdrop tinted deep toxic emerald
        this.add.image(400, 300, 'bg').setDisplaySize(800, 600).setTint(0x1f3624);

        //  Glowing toxic acid pool collecting beneath the dripping skull
        const pool = this.add.graphics();
        pool.fillStyle(0x0b2610, 0.82);
        pool.fillEllipse(400, 504, 520, 96);
        pool.fillStyle(0x289e1c, 0.42);
        pool.fillEllipse(400, 504, 380, 58);
        pool.fillStyle(0x78ff28, 0.28);
        pool.fillEllipse(400, 504, 220, 28);

        //  Ambient radioactive glow behind the skull
        const aura = this.add.graphics();
        aura.fillStyle(0x2ce81c, 0.16);
        aura.fillCircle(400, 272, 220);
        aura.fillStyle(0x88ff2e, 0.12);
        aura.fillCircle(400, 272, 150);

        //  Soft drop shadow and glowing rim behind the masked skull silhouette
        this.skullShadow = this.add.image(400, 284, 'skull')
            .setScale(19.6)
            .setTint(0x031206)
            .setAlpha(0.75);

        this.skullHalo = this.add.image(400, 272, 'skull')
            .setScale(19.4)
            .setTint(0x52ff2a)
            .setAlpha(0.32)
            .setBlendMode(Phaser.BlendModes.ADD);

        //  Hidden scaled skull mask positioned identically to the ooze shader
        this.skullMask = this.add.image(400, 272, 'skull')
            .setScale(19.0)
            .setVisible(false);

        //  Swirling toxic cellular slime shader (WebGL1 / GLSL ES 1.00)
        //  Cellular Worley/Voronoi ooze bubbles adapted from classic cellular noise algorithms.
        const frag = `
        #ifdef GL_FRAGMENT_PRECISION_HIGH
        precision highp float;
        #else
        precision mediump float;
        #endif

        uniform float time;
        uniform vec2 resolution;
        uniform vec2 uStir;
        uniform float uSurge;
        uniform float uStrain;

        varying vec2 outTexCoord;

        vec2 hash22 (vec2 p)
        {
            vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
            p3 += dot(p3, p3.yzx + 33.33);
            return fract((p3.xx + p3.yz) * p3.zy);
        }

        //  Animated Voronoi / Worley cellular slime pockets
        vec3 voronoiSlime (vec2 x, float t)
        {
            vec2 n = floor(x);
            vec2 f = fract(x);

            float f1 = 8.0;
            float f2 = 8.0;
            float cellId = 0.0;

            for (int j = -1; j <= 1; j++)
            {
                for (int i = -1; i <= 1; i++)
                {
                    vec2 g = vec2(float(i), float(j));
                    vec2 rnd = hash22(n + g);
                    vec2 anim = 0.5 + 0.42 * sin(t * 1.45 + 6.2831 * rnd);
                    vec2 r = g + anim - f;
                    float d = dot(r, r);

                    if (d < f1)
                    {
                        f2 = f1;
                        f1 = d;
                        cellId = rnd.x;
                    }
                    else if (d < f2)
                    {
                        f2 = d;
                    }
                }
            }

            float d1 = sqrt(f1);
            float d2 = sqrt(f2);
            return vec3(d1, d2 - d1, cellId);
        }

        vec3 toxicPalette (float v, float strain)
        {
            vec3 darkCol;
            vec3 midCol;
            vec3 brightCol;
            vec3 hotCol;

            if (strain < 0.5)
            {
                darkCol = vec3(0.02, 0.14, 0.04);
                midCol = vec3(0.12, 0.62, 0.10);
                brightCol = vec3(0.46, 0.98, 0.12);
                hotCol = vec3(0.92, 1.00, 0.62);
            }
            else if (strain < 1.5)
            {
                darkCol = vec3(0.05, 0.14, 0.02);
                midCol = vec3(0.44, 0.72, 0.06);
                brightCol = vec3(0.84, 1.00, 0.16);
                hotCol = vec3(1.00, 1.00, 0.78);
            }
            else
            {
                darkCol = vec3(0.01, 0.14, 0.11);
                midCol = vec3(0.06, 0.64, 0.36);
                brightCol = vec3(0.24, 1.00, 0.56);
                hotCol = vec3(0.78, 1.00, 0.88);
            }

            vec3 col = mix(darkCol, midCol, smoothstep(0.0, 0.42, v));
            col = mix(col, brightCol, smoothstep(0.36, 0.76, v));
            col = mix(col, hotCol, smoothstep(0.74, 1.0, v));
            return col;
        }

        void main ()
        {
            vec2 uv = outTexCoord;
            vec2 p = uv - 0.5;

            //  Viscous vortex swirl modulated by pointer movement and surge bursts
            float dist = length(p);
            float swirlAngle = (1.1 + uSurge * 1.4) * exp(-dist * 2.2) * sin(time * 0.9) + dot(uStir, vec2(1.4, -1.2)) * exp(-dist * 1.8);
            float ca = cos(swirlAngle);
            float sa = sin(swirlAngle);
            vec2 sp = vec2(ca * p.x - sa * p.y, sa * p.x + ca * p.y);

            //  Viscous downward ooze flow + organic domain warp
            vec2 flow = sp * 4.6 + vec2(0.0, time * 0.52);
            vec2 warp = vec2(
                sin(flow.y * 1.8 + time * 1.6 + uStir.x * 3.0),
                cos(flow.x * 1.9 - time * 1.3 + uStir.y * 3.0)
            ) * (0.28 + uSurge * 0.14);

            vec3 cellA = voronoiSlime(flow + warp, time * (1.0 + uSurge * 0.65));
            vec3 cellB = voronoiSlime(flow * 2.05 - warp * 1.2 + vec2(0.0, time * 0.85), time * 1.35);

            //  Combine cellular membranes, bulging slime globules, and glossy bubble highlights
            float globule = smoothstep(0.68, 0.08, cellA.x);
            float membrane = smoothstep(0.18, 0.01, cellA.y);
            float microBubbles = smoothstep(0.45, 0.06, cellB.x) * (0.45 + 0.55 * sin(time * 3.0 + cellB.z * 18.0));

            //  Slimy glossy specular highlights near bubble crests
            float bubbleSpec = pow(max(0.0, 1.0 - cellA.x * 1.85), 5.0) * (0.65 + 0.35 * sin(time * 2.4 + cellA.z * 9.0));
            float microSpec = pow(max(0.0, 1.0 - cellB.x * 2.2), 6.0);

            float oozeValue = clamp(globule * 0.58 + membrane * 0.42 + microBubbles * 0.24 + uSurge * 0.16, 0.0, 1.0);
            vec3 col = toxicPalette(oozeValue, uStrain);

            //  Bright radioactive veins and wet slimy sheen
            col += toxicPalette(0.95, uStrain) * (membrane * 0.48 + bubbleSpec * 0.72 + microSpec * 0.38);

            //  Subtle vertical toxic luminescence gradient (brighter toward dripping jaw)
            float dripGlow = smoothstep(0.65, 0.0, uv.y) * 0.25;
            col += toxicPalette(0.82, uStrain) * dripGlow;

            gl_FragColor = vec4(col, 1.0);
        }
        `;

        //  Shader sized snugly around the 304x304 scaled skull mask
        this.oozeShader = this.add.shader({
            name: 'PoisonOozeSkullShader',
            fragmentSource: frag,
            initialUniforms: {
                resolution: [ 320, 320 ],
                uStir: [ 0.0, 0.0 ],
                uSurge: 0.25,
                uStrain: 0.0
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('uStir', [ this.stirX, this.stirY ]);
                setUniform('uSurge', this.surge);
                setUniform('uStrain', this.strains[this.strainIndex].index);
            }
        }, 400, 272, 320, 320);

        //  Mask the poison ooze shader through the scaled skull sprite silhouette
        this.oozeShader.enableFilters().filters.external.addMask(this.skullMask, false);

        //  Dripping neon-green toxic ooze droplets falling from the skull jaw into the pool
        this.dripEmitter = this.add.particles(400, 386, 'flares', {
            frame: [ 'green', 'yellow' ],
            x: { min: -78, max: 78 },
            y: { min: -16, max: 14 },
            speedY: { min: 40, max: 105 },
            speedX: { min: -8, max: 8 },
            gravityY: 220,
            scale: { start: 0.26, end: 0.06 },
            alpha: { start: 0.95, end: 0.15 },
            lifespan: { min: 760, max: 1080 },
            frequency: 62,
            blendMode: 'ADD',
            advance: 1600
        });

        //  Rising toxic gas bubbles & acidic mist from the pool below
        this.bubbleEmitter = this.add.particles(400, 502, 'flares', {
            frame: [ 'green', 'white' ],
            x: { min: -155, max: 155 },
            y: { min: -14, max: 14 },
            speedY: { min: -65, max: -22 },
            speedX: { min: -14, max: 14 },
            scale: { start: 0.22, end: 0.0 },
            alpha: { start: 0.72, end: 0.0 },
            lifespan: { min: 1300, max: 2300 },
            frequency: 78,
            blendMode: 'ADD',
            advance: 1800
        });

        //  Burst emitter for click strain switches and acid surges
        this.splashEmitter = this.add.particles(0, 0, 'flares', {
            frame: [ 'green', 'yellow', 'white' ],
            speed: { min: 70, max: 210 },
            gravityY: 160,
            scale: { start: 0.28, end: 0.0 },
            alpha: { start: 0.95, end: 0.0 },
            lifespan: { min: 650, max: 1150 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Pointer stirs the swirling cellular ooze inside the skull
        this.input.on('pointermove', (pointer) =>
        {
            this.targetStirX = Phaser.Math.Clamp((pointer.x - 400) / 260, -1.0, 1.0);
            this.targetStirY = Phaser.Math.Clamp((pointer.y - 272) / 240, -1.0, 1.0);
        });

        //  Click cycles toxic ooze strain and splashes slime bubbles
        this.input.on('pointerdown', () => this.cycleStrain());

        //  SPACE triggers a bubbling radioactive surge
        const spaceKey = this.input.keyboard.addKey('SPACE');
        spaceKey.on('down', () =>
        {
            this.surge = 1.0;
            this.splashEmitter.explode(22, 400, 320);
        });

        //  Top title, strain readout, and bottom controls hint
        this.add.text(400, 24, 'Poison Ooze Sprite Mask', {
            fontFamily: 'Arial, sans-serif',
            fontSize: '22px',
            fontStyle: 'bold',
            color: '#a8ff6b',
            stroke: '#071c0a',
            strokeThickness: 5
        }).setOrigin(0.5);

        this.strainText = this.add.text(400, 52, 'Strain: ' + this.strains[0].name, {
            fontFamily: 'monospace',
            fontSize: '14px',
            color: '#d4ff9c',
            stroke: '#071c0a',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.add.text(400, 572, 'Move Pointer: Stir Ooze  |  Click: Switch Toxic Strain  |  SPACE: Acid Surge', {
            fontFamily: 'Arial, sans-serif',
            fontSize: '13px',
            color: '#c2ff96',
            stroke: '#071c0a',
            strokeThickness: 4
        }).setOrigin(0.5);
    }

    cycleStrain ()
    {
        this.strainIndex = (this.strainIndex + 1) % this.strains.length;
        const strain = this.strains[this.strainIndex];

        this.strainText.setText('Strain: ' + strain.name);
        this.skullHalo.setTint(strain.tint);
        this.surge = 0.95;
        this.splashEmitter.explode(24, 400, 290);
    }

    update (time, delta)
    {
        const dt = delta * 0.001;
        const t = time * 0.001;

        this.stirX = Phaser.Math.Linear(this.stirX, this.targetStirX, Math.min(1.0, dt * 6.0));
        this.stirY = Phaser.Math.Linear(this.stirY, this.targetStirY, Math.min(1.0, dt * 6.0));
        this.surge = Phaser.Math.Linear(this.surge, 0.22 + 0.14 * Math.sin(t * 2.1), Math.min(1.0, dt * 2.6));

        //  Synchronized hover bob keeping the hidden skull mask locked to the shader
        const bobY = 272 + Math.sin(t * 2.2) * 7.0;
        this.skullMask.setPosition(400, bobY);
        this.oozeShader.setPosition(400, bobY);
        this.skullShadow.setPosition(400, bobY + 12);
        this.skullHalo.setPosition(400, bobY);
        this.skullHalo.setAlpha(0.24 + 0.14 * Math.sin(t * 3.4) + this.surge * 0.18);
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#051208',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
