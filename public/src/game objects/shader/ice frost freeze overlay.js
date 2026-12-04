class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.autoCycle = true;
        this.autoTime = 0.0;
        this.freezeAmount = 0.58;
        this.targetFreeze = 0.58;
        this.manualFrozen = true;
        this.lightX = 0.35;
        this.lightY = 0.42;
        this.shader = null;
        this.snowEmitter = null;
        this.burstEmitter = null;
        this.statusText = null;
    }

    preload ()
    {
        this.load.image('sinon', 'assets/pics/sao-sinon.png');
        this.load.image('bg', 'assets/skies/space3.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Deep glacial midnight backdrop so crystalline highlights pop
        this.add.image(400, 300, 'bg').setDisplaySize(800, 600).setTint(0x28476e);

        //  Soft icy aura glow behind the character portrait
        const halo = this.add.graphics();
        halo.fillStyle(0x3ba6ff, 0.16);
        halo.fillCircle(400, 306, 265);
        halo.fillStyle(0x9be7ff, 0.12);
        halo.fillCircle(400, 306, 200);

        //  Crystalline Voronoi ice frost creep shader (WebGL1 / GLSL ES 1.00)
        //  2D rounded box SDF inspired by Inigo Quilez (https://iquilezles.org/articles/distfunctions2d/)
        //  Voronoi / Worley cellular crystal distance inspired by classic cellular noise techniques.
        const frag = `
        #ifdef GL_FRAGMENT_PRECISION_HIGH
        precision highp float;
        #else
        precision mediump float;
        #endif

        uniform sampler2D iChannel0;
        uniform float time;
        uniform vec2 resolution;
        uniform float uFreeze;
        uniform vec2 uLight;

        varying vec2 outTexCoord;

        float sdRoundedBox (vec2 p, vec2 b, float r)
        {
            vec2 q = abs(p) - b + r;
            return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
        }

        vec2 hash22 (vec2 p)
        {
            vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
            p3 += dot(p3, p3.yzx + 33.33);
            return fract((p3.xx + p3.yz) * p3.zy);
        }

        float valueNoise (vec2 p)
        {
            vec2 i = floor(p);
            vec2 f = fract(p);
            vec2 u = f * f * (3.0 - 2.0 * f);

            float a = hash22(i + vec2(0.0, 0.0)).x;
            float b = hash22(i + vec2(1.0, 0.0)).x;
            float c = hash22(i + vec2(0.0, 1.0)).x;
            float d = hash22(i + vec2(1.0, 1.0)).x;

            return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
        }

        float fbm (vec2 p)
        {
            float v = 0.0;
            float amp = 0.5;
            for (int i = 0; i < 4; i++)
            {
                v += amp * valueNoise(p);
                p = p * 2.04 + vec2(17.1, 31.7);
                amp *= 0.5;
            }
            return v;
        }

        //  Returns vec4(f1, edgeDist = f2 - f1, cellHashX, cellHashY)
        vec4 voronoiCrystal (vec2 x)
        {
            vec2 n = floor(x);
            vec2 f = fract(x);

            float f1 = 8.0;
            float f2 = 8.0;
            vec2 bestId = vec2(0.0);

            for (int j = -1; j <= 1; j++)
            {
                for (int i = -1; i <= 1; i++)
                {
                    vec2 g = vec2(float(i), float(j));
                    vec2 rnd = hash22(n + g);
                    vec2 r = g + rnd - f;
                    float d = dot(r, r);

                    if (d < f1)
                    {
                        f2 = f1;
                        f1 = d;
                        bestId = rnd;
                    }
                    else if (d < f2)
                    {
                        f2 = d;
                    }
                }
            }

            float dist1 = sqrt(f1);
            float dist2 = sqrt(f2);
            return vec4(dist1, dist2 - dist1, bestId.x, bestId.y);
        }

        void main ()
        {
            vec2 uv = outTexCoord;
            vec2 centered = uv * 2.0 - 1.0;

            float frameSDF = sdRoundedBox(centered, vec2(0.94, 0.94), 0.07);
            if (frameSDF > 0.04)
            {
                gl_FragColor = vec4(0.0);
                return;
            }

            //  Multi-scale Voronoi crystal facets for layered frost needles and glass shards
            vec4 vLarge = voronoiCrystal(uv * 8.5 + vec2(1.3, 2.7));
            vec4 vFine = voronoiCrystal(uv * 22.0 + vec2(vLarge.z, vLarge.w) * 1.4);
            float dendrite = fbm(uv * 9.5 + vec2(vLarge.z * 2.1, -vLarge.w * 2.1));

            //  Compute border-inward creep field: 0.0 at outer edge, 1.0 at center
            vec2 borderDistVec = min(uv, 1.0 - uv);
            float boxEdge = min(borderDistVec.x, borderDistVec.y) * 2.0;
            float radialEdge = 1.0 - clamp(length(centered) * 0.72, 0.0, 1.0);
            float inwardDist = mix(boxEdge, radialEdge, 0.42);

            //  Perturb freeze front with jagged Voronoi shards and dendritic frost spikes
            float crystalPerturb = (vLarge.x * 0.34 + vFine.x * 0.16 + dendrite * 0.36) - 0.32;
            float frostCoord = inwardDist + crystalPerturb * 0.55;

            //  Map uFreeze [0.0..1.0] so 0.0 is completely thawed and 1.0 encases the portrait
            float threshold = mix(-0.24, 1.18, uFreeze);
            float frostMask = smoothstep(threshold + 0.09, threshold - 0.07, frostCoord);

            //  Sharp crystalline hoarfrost rim right along the advancing freeze front
            float frontBand = smoothstep(0.11, 0.0, abs(frostCoord - threshold)) * smoothstep(0.02, 0.12, uFreeze) * smoothstep(1.02, 0.92, uFreeze);

            //  Per-facet crystal surface normal for refractive distortion and ice glints
            vec2 facetSlope = (vec2(vLarge.z, vLarge.w) - 0.5) * 1.35 + (vec2(vFine.z, vFine.w) - 0.5) * 0.65;
            vec3 normal = normalize(vec3(facetSlope, 0.85));

            //  Refract the underlying character portrait through the ice crystal facets
            vec2 refractUV = clamp(uv + facetSlope * frostMask * 0.016, 0.002, 0.998);
            vec4 baseTex = texture2D(iChannel0, uv);
            vec4 refractedTex = texture2D(iChannel0, refractUV);

            //  Cool frost color grading inside the frozen shell
            float luma = dot(refractedTex.rgb, vec3(0.299, 0.587, 0.114));
            vec3 deepIce = vec3(0.16, 0.44, 0.72);
            vec3 glacierIce = vec3(0.58, 0.88, 1.00);
            vec3 frostWhite = vec3(0.90, 0.97, 1.00);

            vec3 icyBase = mix(refractedTex.rgb, mix(deepIce, glacierIce, clamp(luma * 1.15, 0.0, 1.0)), 0.56);
            icyBase = mix(icyBase, frostWhite, vLarge.x * 0.24 + dendrite * 0.22);

            //  Crisp Voronoi crystal fracture veins and micro-cracks
            float majorVein = smoothstep(0.085, 0.008, vLarge.y);
            float fineVein = smoothstep(0.075, 0.008, vFine.y);
            float crackGlow = majorVein * 0.85 + fineVein * 0.42;

            //  Directional specular ice glints reacting to pointer and gentle time shimmer
            vec3 lightDir = normalize(vec3(uLight.x, uLight.y, 0.9));
            vec3 halfVec = normalize(lightDir + vec3(0.0, 0.0, 1.0));
            float specFacet = pow(max(dot(normal, halfVec), 0.0), 14.0);

            float shimmerPhase = (vLarge.z * 11.0 + vFine.w * 17.0) + time * 2.2 + dot(centered, uLight) * 3.5;
            float sparkleGlint = pow(0.5 + 0.5 * sin(shimmerPhase), 16.0) * smoothstep(0.35, 0.95, vFine.z);

            //  Combine thawed portrait with translucent crystalline frost shell
            vec3 col = mix(baseTex.rgb, icyBase, frostMask * 0.86);
            col += mix(glacierIce, frostWhite, 0.65) * crackGlow * frostMask * 0.72;
            col += vec3(0.82, 0.96, 1.0) * specFacet * frostMask * 0.68;
            col += vec3(1.0, 1.0, 1.0) * sparkleGlint * frostMask * 1.35;
            col += vec3(0.75, 0.95, 1.0) * frontBand * (0.65 + 0.55 * fineVein);

            //  Frosted crystalline frame bevel that intensifies as freeze progresses
            float borderLine = smoothstep(0.032, 0.0, abs(frameSDF + 0.012));
            vec3 rimCol = mix(vec3(0.35, 0.62, 0.88), vec3(0.86, 0.98, 1.0), 0.35 + 0.65 * uFreeze);
            col = mix(col, rimCol, borderLine * 0.82);

            float innerAlpha = smoothstep(0.015, -0.005, frameSDF);
            float outerGlow = exp(-max(frameSDF, 0.0) * 48.0) * (0.28 + 0.45 * uFreeze);
            float finalAlpha = clamp(innerAlpha + outerGlow, 0.0, 1.0);
            vec3 outCol = mix(vec3(0.55, 0.88, 1.0), col, innerAlpha);

            gl_FragColor = vec4(outCol * finalAlpha, finalAlpha);
        }
        `;

        //  Preserve 1:1 square aspect ratio of sao-sinon.png (1024x1024 -> 446x446)
        this.shader = this.add.shader({
            name: 'IceFrostFreezeOverlayShader',
            fragmentSource: frag,
            initialUniforms: {
                iChannel0: 0,
                resolution: [ 446, 446 ],
                uFreeze: 0.58,
                uLight: [ 0.35, 0.42 ]
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('uFreeze', this.freezeAmount);
                setUniform('uLight', [ this.lightX, this.lightY ]);
            }
        }, 400, 306, 446, 446, [ 'sinon' ]);

        //  Drifting icy snow and diamond dust motes around the portrait
        this.snowEmitter = this.add.particles(400, 306, 'flares', {
            frame: [ 'blue', 'white' ],
            x: { min: -350, max: 350 },
            y: { min: -260, max: 260 },
            speedY: { min: 14, max: 42 },
            speedX: { min: -18, max: 18 },
            scale: { start: 0.14, end: 0.0 },
            alpha: { start: 0.7, end: 0.0 },
            lifespan: { min: 2200, max: 3800 },
            frequency: 75,
            blendMode: 'ADD',
            advance: 2000
        });

        //  Crisp frost burst emitter for manual freeze/thaw toggles
        this.burstEmitter = this.add.particles(0, 0, 'flares', {
            frame: [ 'white', 'blue' ],
            speed: { min: 65, max: 195 },
            scale: { start: 0.24, end: 0.0 },
            alpha: { start: 0.9, end: 0.0 },
            lifespan: { min: 550, max: 1050 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Click or SPACE toggles full freeze / thaw directly
        this.input.on('pointerdown', () => this.toggleFreeze());

        const spaceKey = this.input.keyboard.addKey('SPACE');
        spaceKey.on('down', () => this.toggleFreeze());

        //  A resumes smooth automatic freeze-thaw showcase
        const autoKey = this.input.keyboard.addKey('A');
        autoKey.on('down', () =>
        {
            this.autoCycle = true;
            this.updateStatus();
        });

        //  Pointer angles the specular ice glints across Voronoi facets
        this.input.on('pointermove', (pointer) =>
        {
            this.lightX = Phaser.Math.Clamp((pointer.x - 400) / 280, -1.0, 1.0);
            this.lightY = Phaser.Math.Clamp(-(pointer.y - 306) / 260, -1.0, 1.0);
        });

        //  Top title, live freeze readout, and bottom control hint
        this.add.text(400, 24, 'Ice Frost Freeze Overlay', {
            fontFamily: 'Arial, sans-serif',
            fontSize: '22px',
            fontStyle: 'bold',
            color: '#dff6ff',
            stroke: '#071a2e',
            strokeThickness: 5
        }).setOrigin(0.5);

        this.statusText = this.add.text(400, 52, '', {
            fontFamily: 'monospace',
            fontSize: '14px',
            color: '#9ee4ff',
            stroke: '#061526',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.add.text(400, 572, 'Click / SPACE: Toggle Freeze  |  A: Auto-Cycle  |  Move Pointer: Specular Ice Glints', {
            fontFamily: 'Arial, sans-serif',
            fontSize: '13px',
            color: '#c2ecff',
            stroke: '#061424',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.updateStatus();
    }

    toggleFreeze ()
    {
        if (this.autoCycle)
        {
            this.autoCycle = false;
            this.manualFrozen = this.freezeAmount < 0.6;
        }
        else
        {
            this.manualFrozen = !this.manualFrozen;
        }

        this.targetFreeze = this.manualFrozen ? 1.0 : 0.0;
        this.burstEmitter.explode(22, 400, 306);
        this.updateStatus();
    }

    updateStatus ()
    {
        const pct = Math.round(this.freezeAmount * 100);
        const mode = this.autoCycle ? 'Auto-Cycle' : (this.manualFrozen ? 'Frozen' : 'Thawed');
        this.statusText.setText(`Mode: ${mode}  |  Frost Coverage: ${pct}%`);
    }

    update (time, delta)
    {
        const dt = delta * 0.001;

        if (this.autoCycle)
        {
            //  Start mid-freeze so crystalline frost creep is immediately vivid within 800ms
            this.autoTime += dt;
            this.targetFreeze = 0.56 + 0.42 * Math.sin(this.autoTime * 0.85 + 0.2);
        }

        const speed = this.autoCycle ? 5.0 : 2.8;
        this.freezeAmount = Phaser.Math.Linear(this.freezeAmount, this.targetFreeze, Math.min(1.0, dt * speed));
        this.updateStatus();
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#071426',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
