//  Smooth glowing metaball lava-lamp cavern shader with floating Match3 crystal gems.
//  GLSL blobs use a classic 2D inverse-distance metaball scalar field with gradient shading
//  and an Inigo Quilez cosine palette shift.

const fragmentShader = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform float time;
uniform vec2 resolution;
uniform vec2 pointerUv;
uniform float paletteMode;
uniform float pulse;

varying vec2 outTexCoord;

vec3 cosinePalette (float t, vec3 a, vec3 b, vec3 c, vec3 d)
{
    return a + b * cos(6.28318 * (c * t + d));
}

float metaballField (vec2 p, vec2 ptr)
{
    float field = 0.0;

    //  Eight buoyant lava blobs rising and merging organically
    vec2 c0 = vec2(-0.46 + 0.14 * sin(time * 0.55), -0.34 + 0.52 * sin(time * 0.42 + 0.4));
    vec2 c1 = vec2(-0.22 + 0.18 * cos(time * 0.48 + 1.1), 0.10 + 0.44 * sin(time * 0.51 + 2.0));
    vec2 c2 = vec2(0.06 + 0.20 * sin(time * 0.41 + 2.3), -0.18 + 0.48 * cos(time * 0.39 + 0.8));
    vec2 c3 = vec2(0.32 + 0.15 * cos(time * 0.62 + 0.7), 0.22 + 0.40 * sin(time * 0.46 + 3.7));
    vec2 c4 = vec2(0.50 + 0.12 * sin(time * 0.50 + 4.1), -0.26 + 0.46 * cos(time * 0.44 + 1.9));
    vec2 c5 = vec2(-0.34 + 0.22 * cos(time * 0.37 + 3.2), 0.34 + 0.32 * sin(time * 0.58 + 5.1));
    vec2 c6 = vec2(0.18 + 0.24 * sin(time * 0.33 + 5.0), 0.36 + 0.30 * cos(time * 0.49 + 4.2));
    vec2 c7 = vec2(-0.04 + 0.26 * cos(time * 0.45 + 2.6), -0.42 + 0.18 * sin(time * 0.65 + 1.5));

    field += 0.025 / (dot(p - c0, p - c0) + 0.008);
    field += 0.028 / (dot(p - c1, p - c1) + 0.008);
    field += 0.032 / (dot(p - c2, p - c2) + 0.008);
    field += 0.026 / (dot(p - c3, p - c3) + 0.008);
    field += 0.024 / (dot(p - c4, p - c4) + 0.008);
    field += 0.021 / (dot(p - c5, p - c5) + 0.008);
    field += 0.022 / (dot(p - c6, p - c6) + 0.008);
    field += 0.026 / (dot(p - c7, p - c7) + 0.008);

    //  Interactive pointer-attracted metaball
    float ptrRadius = 0.036 + pulse * 0.016;
    field += ptrRadius / (dot(p - ptr, p - ptr) + 0.007);

    //  Warm molten wax reservoir along the cavern floor
    float floorDist = max(p.y + 0.58, 0.02);
    field += 0.028 / (floorDist * floorDist + 0.035);

    return field;
}

void main ()
{
    vec2 uv = outTexCoord;
    float aspect = resolution.x / resolution.y;
    vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);
    vec2 ptr = vec2((pointerUv.x - 0.5) * aspect, pointerUv.y - 0.5);

    //  Deep velvety cavern backdrop warmed from below
    vec3 bgTop = vec3(0.06, 0.02, 0.11);
    vec3 bgMid = vec3(0.14, 0.03, 0.18);
    vec3 bgLow = vec3(0.30, 0.06, 0.20);
    vec3 bg = mix(bgLow, bgMid, smoothstep(0.0, 0.55, uv.y));
    bg = mix(bg, bgTop, smoothstep(0.50, 1.0, uv.y));

    //  Subtle glowing cavern arch silhouettes on left and right edges
    float arch = smoothstep(0.62, 0.92, abs(p.x) + 0.16 * sin(p.y * 5.0 + 1.0));
    bg *= 1.0 - arch * 0.45;

    //  Evaluate metaball field and finite-difference normal for liquid gloss
    float eps = 0.006;
    float f = metaballField(p, ptr);
    float fx = metaballField(p + vec2(eps, 0.0), ptr) - f;
    float fy = metaballField(p + vec2(0.0, eps), ptr) - f;
    vec3 normal = normalize(vec3(-fx, -fy, 0.18));

    //  Select warm amber/magenta palette or shifted modes
    vec3 rimCol = vec3(0.92, 0.14, 0.56);
    vec3 midCol = vec3(1.00, 0.42, 0.18);
    vec3 coreCol = vec3(1.00, 0.86, 0.34);

    if (paletteMode > 0.5 && paletteMode < 1.5)
    {
        rimCol = vec3(0.58, 0.16, 0.96);
        midCol = vec3(0.96, 0.24, 0.62);
        coreCol = vec3(1.00, 0.78, 0.46);
    }
    else if (paletteMode >= 1.5)
    {
        vec3 shiftA = cosinePalette(uv.y * 0.55 + time * 0.08, vec3(0.55, 0.32, 0.52), vec3(0.45, 0.35, 0.40), vec3(1.0, 1.0, 1.0), vec3(0.05, 0.22, 0.48));
        rimCol = vec3(0.24, 0.58, 0.98);
        midCol = shiftA;
        coreCol = vec3(1.00, 0.82, 0.42);
    }

    //  Soft ambient lava halo around the blobs
    float halo = smoothstep(0.32, 1.15, f);
    vec3 col = bg + mix(rimCol, midCol, smoothstep(0.45, 1.05, f)) * halo * 0.52;

    //  Smooth liquid wax surface with subsurface core glow and specular highlight
    float surface = smoothstep(0.96, 1.06, f);
    float depthFactor = clamp((f - 1.0) * 0.65, 0.0, 1.0);
    vec3 lavaCol = mix(rimCol, midCol, smoothstep(0.0, 0.45, depthFactor));
    lavaCol = mix(lavaCol, coreCol, smoothstep(0.35, 1.0, depthFactor));

    vec3 lightDir = normalize(vec3(-0.35, 0.65, 0.68));
    float spec = pow(max(dot(normal, lightDir), 0.0), 16.0);
    float fresnel = pow(1.0 - max(normal.z, 0.0), 2.5);
    lavaCol += vec3(1.0, 0.94, 0.82) * spec * 0.55;
    lavaCol += rimCol * fresnel * 0.42;

    col = mix(col, lavaCol, surface);

    //  Subtle luminous ring where the pointer attracts the metaball
    float ptrHalo = exp(-length(p - ptr) * 6.5) * (0.22 + pulse * 0.40);
    col += coreCol * ptrHalo;

    //  Warm cavern vignette
    float vig = smoothstep(1.22, 0.30, length(p * vec2(0.84, 1.02)));
    col *= 0.78 + 0.22 * vig;

    gl_FragColor = vec4(col, 1.0);
}
`;

class Example extends Phaser.Scene
{
    constructor ()
    {
        super();
    }

    preload ()
    {
        this.load.atlas('match3', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.pointerActive = false;
        this.pointerTarget = new Phaser.Math.Vector2(400, 300);
        this.pointerSmooth = new Phaser.Math.Vector2(400, 300);
        this.paletteMode = 0;
        this.pulse = 0;

        //  Full-screen glowing lava-lamp metaball shader
        this.lavaShader = this.add.shader({
            name: 'LavaLampMetaballs',
            fragmentSource: fragmentShader,
            initialUniforms: {
                resolution: [ 800, 600 ],
                pointerUv: [ 0.5, 0.5 ],
                paletteMode: 0.0,
                pulse: 0.0
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('pointerUv', [ this.pointerSmooth.x / 800, 1.0 - this.pointerSmooth.y / 600 ]);
                setUniform('paletteMode', this.paletteMode);
                setUniform('pulse', this.pulse);
            }
        }, 400, 300, 800, 600);

        //  Floating Match3 crystal gems bouncing gently through the glowing blobs
        const gemFrames = [
            'Match3_Icon_09',
            'Match3_Icon_10',
            'Match3_Icon_12',
            'Match3_Icon_15',
            'Match3_Icon_17',
            'Match3_Icon_18',
            'Match3_Icon_20',
            'Match3_Icon_22',
            'Match3_Icon_24',
            'Match3_Icon_25'
        ];

        this.gems = [];

        for (let i = 0; i < gemFrames.length; i++)
        {
            const startX = 115 + (i % 5) * 142 + Phaser.Math.Between(-24, 24);
            const startY = 175 + Math.floor(i / 5) * 205 + Phaser.Math.Between(-35, 35);
            const scale = Phaser.Math.FloatBetween(0.24, 0.31);

            const glow = this.add.image(startX, startY, 'flares', i % 2 === 0 ? 'yellow' : 'red')
                .setBlendMode(Phaser.BlendModes.ADD)
                .setScale(0.55)
                .setAlpha(0.36)
                .setDepth(2);

            const sprite = this.add.image(startX, startY, 'match3', gemFrames[i])
                .setScale(scale)
                .setDepth(3);

            this.gems.push({
                sprite,
                glow,
                x: startX,
                y: startY,
                vx: Phaser.Math.FloatBetween(-68, 68),
                vy: Phaser.Math.FloatBetween(-64, 64),
                radius: 34,
                spin: Phaser.Math.FloatBetween(-0.85, 0.85),
                phase: Phaser.Math.FloatBetween(0, Math.PI * 2),
                baseScale: scale
            });
        }

        //  Rising warm ambient sparks inside the lava cavern
        this.ambientSparks = this.add.particles(400, 580, 'flares', {
            frame: [ 'yellow', 'red', 'white' ],
            emitZone: {
                type: 'random',
                source: new Phaser.Geom.Rectangle(-370, 0, 740, 20)
            },
            lifespan: { min: 2200, max: 3800 },
            speedY: { min: -75, max: -32 },
            speedX: { min: -16, max: 16 },
            scale: { start: 0.16, end: 0 },
            alpha: { start: 0.65, end: 0 },
            frequency: 110,
            blendMode: 'ADD'
        }).setDepth(4);

        this.ambientSparks.fastForward(2000);

        //  Click pulse burst emitter
        this.pulseEmitter = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'red', 'white' ],
            speed: { min: 55, max: 195 },
            angle: { min: 0, max: 360 },
            scale: { start: 0.36, end: 0 },
            alpha: { start: 0.9, end: 0 },
            lifespan: { min: 550, max: 1050 },
            blendMode: 'ADD',
            emitting: false
        }).setDepth(5);

        //  Input: pointer attracts a metaball, click pulses gems, Space shifts palette
        this.input.on('pointermove', (pointer) =>
        {
            this.pointerActive = true;
            this.pointerTarget.set(
                Phaser.Math.Clamp(pointer.x, 40, 760),
                Phaser.Math.Clamp(pointer.y, 55, 545)
            );
        });

        this.input.on('pointerdown', (pointer) =>
        {
            this.pointerActive = true;
            this.pointerTarget.set(pointer.x, pointer.y);
            this.triggerThermalPulse(pointer.x, pointer.y);
        });

        this.spaceKey = this.input.keyboard.addKey('SPACE');
        this.spaceKey.on('down', () =>
        {
            this.paletteMode = (this.paletteMode + 1) % 3;
            this.pulse = 0.8;
        });

        //  Clean HUD framing
        this.add.text(400, 24, 'Lava Lamp Cavern Bounce', {
            fontFamily: 'Georgia, serif',
            fontSize: '22px',
            color: '#fff1d6',
            stroke: '#240519',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(10);

        this.add.text(400, 572, 'Move mouse: attract lava metaball  |  Click: thermal bounce pulse  |  Space: shift palette', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#ffd2a6',
            stroke: '#1c0414',
            strokeThickness: 3
        }).setOrigin(0.5).setDepth(10);
    }

    triggerThermalPulse (x, y)
    {
        this.pulse = 1.0;
        this.pulseEmitter.explode(20, x, y);

        for (let i = 0; i < this.gems.length; i++)
        {
            const gem = this.gems[i];
            const dx = gem.x - x;
            const dy = gem.y - y;
            const dist = Math.max(Math.hypot(dx, dy), 24);

            if (dist < 280)
            {
                const force = (1 - dist / 280) * 260;
                gem.vx += (dx / dist) * force;
                gem.vy += (dy / dist) * force - 65;
            }
        }
    }

    update (time, delta)
    {
        const dt = Math.min(delta / 1000, 0.05);
        const t = time / 1000;

        this.pulse = Math.max(0, this.pulse - dt * 1.6);

        //  Orbit the interactive metaball smoothly when idle
        if (!this.pointerActive)
        {
            this.pointerTarget.set(
                400 + Math.cos(t * 0.75) * 185,
                300 + Math.sin(t * 1.15) * 115
            );
        }

        this.pointerSmooth.x = Phaser.Math.Linear(this.pointerSmooth.x, this.pointerTarget.x, 1 - Math.exp(-6.5 * dt));
        this.pointerSmooth.y = Phaser.Math.Linear(this.pointerSmooth.y, this.pointerTarget.y, 1 - Math.exp(-6.5 * dt));

        //  Buoyant gem motion, cavern wall bounces, and gentle gem-to-gem separation
        const minX = 62;
        const maxX = 738;
        const minY = 78;
        const maxY = 524;

        for (let i = 0; i < this.gems.length; i++)
        {
            const g = this.gems[i];

            //  Gentle thermal current swirl
            g.vx += Math.sin(t * 0.9 + g.phase) * 26 * dt;
            g.vy += Math.cos(t * 1.1 + g.phase * 1.3) * 26 * dt;

            //  Soft attraction/swirl near the pointer metaball
            const pdx = this.pointerSmooth.x - g.x;
            const pdy = this.pointerSmooth.y - g.y;
            const pDist = Math.hypot(pdx, pdy);

            if (pDist > 42 && pDist < 185)
            {
                const pull = (1 - pDist / 185) * 85 * dt;
                g.vx += (pdx / pDist) * pull - (pdy / pDist) * pull * 0.55;
                g.vy += (pdy / pDist) * pull + (pdx / pDist) * pull * 0.55;
            }

            //  Keep speeds smooth and buoyant
            g.vx *= Math.pow(0.985, dt * 60);
            g.vy *= Math.pow(0.985, dt * 60);

            const speed = Math.hypot(g.vx, g.vy);
            if (speed > 210)
            {
                g.vx = (g.vx / speed) * 210;
                g.vy = (g.vy / speed) * 210;
            }
            else if (speed < 36)
            {
                g.vx += Math.cos(g.phase + t) * 14 * dt;
                g.vy += Math.sin(g.phase + t) * 14 * dt;
            }

            g.x += g.vx * dt;
            g.y += g.vy * dt;

            if (g.x < minX)
            {
                g.x = minX;
                g.vx = Math.abs(g.vx) * 0.92;
            }
            else if (g.x > maxX)
            {
                g.x = maxX;
                g.vx = -Math.abs(g.vx) * 0.92;
            }

            if (g.y < minY)
            {
                g.y = minY;
                g.vy = Math.abs(g.vy) * 0.92;
            }
            else if (g.y > maxY)
            {
                g.y = maxY;
                g.vy = -Math.abs(g.vy) * 0.92;
            }
        }

        //  Elastic bounce between overlapping gems
        for (let i = 0; i < this.gems.length; i++)
        {
            for (let j = i + 1; j < this.gems.length; j++)
            {
                const a = this.gems[i];
                const b = this.gems[j];
                const dx = b.x - a.x;
                const dy = b.y - a.y;
                const dist = Math.hypot(dx, dy);
                const minDist = a.radius + b.radius;

                if (dist > 0.001 && dist < minDist)
                {
                    const nx = dx / dist;
                    const ny = dy / dist;
                    const overlap = (minDist - dist) * 0.5;

                    a.x -= nx * overlap;
                    a.y -= ny * overlap;
                    b.x += nx * overlap;
                    b.y += ny * overlap;

                    const relVn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
                    if (relVn < 0)
                    {
                        const imp = -relVn * 0.85;
                        a.vx -= nx * imp;
                        a.vy -= ny * imp;
                        b.vx += nx * imp;
                        b.vy += ny * imp;
                    }
                }
            }
        }

        for (let i = 0; i < this.gems.length; i++)
        {
            const g = this.gems[i];
            const bobScale = g.baseScale * (1.0 + Math.sin(t * 2.4 + g.phase) * 0.05);
            g.sprite.setPosition(g.x, g.y);
            g.sprite.setRotation(g.sprite.rotation + g.spin * dt);
            g.sprite.setScale(bobScale);

            g.glow.setPosition(g.x, g.y);
            g.glow.setScale(0.52 + Math.sin(t * 3.0 + g.phase) * 0.08);
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
