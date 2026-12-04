//  Bubbling acid-green cellular ooze shader behind leaping monster creatures
//  and rising toxic spore particles.
//  GLSL cellular ooze uses classic 2D Worley / Voronoi F1 & F2 cell distance noise.

const fragmentShader = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform float time;
uniform vec2 resolution;
uniform vec2 pointerUv;
uniform vec2 splashUv;
uniform float splashAge;

varying vec2 outTexCoord;

vec2 hash22 (vec2 p)
{
    p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
    return fract(sin(p) * 43758.5453);
}

float hash21 (vec2 p)
{
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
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

//  2D Worley / Voronoi returning (F1, F2 - F1) for cellular ooze membranes
vec2 voronoi (vec2 x)
{
    vec2 n = floor(x);
    vec2 f = fract(x);

    float f1 = 8.0;
    float f2 = 8.0;

    for (int j = -1; j <= 1; j++)
    {
        for (int i = -1; i <= 1; i++)
        {
            vec2 g = vec2(float(i), float(j));
            vec2 o = hash22(n + g);
            o = 0.5 + 0.44 * sin(time * 1.15 + 6.28318 * o);
            vec2 r = g + o - f;
            float d = dot(r, r);

            if (d < f1)
            {
                f2 = f1;
                f1 = d;
            }
            else if (d < f2)
            {
                f2 = d;
            }
        }
    }

    return vec2(sqrt(f1), sqrt(f2) - sqrt(f1));
}

float bubblingLayer (vec2 p, float scale, float speed, float seed)
{
    vec2 gp = p * scale;
    vec2 id = floor(gp);
    vec2 gv = fract(gp) - 0.5;

    float rnd = hash21(id + seed);
    float cycle = fract(time * speed + rnd);
    vec2 center = (hash22(id + seed * 1.7) - 0.5) * 0.42;

    float dist = length(gv - center);
    float maxR = mix(0.14, 0.34, rnd);
    float radius = maxR * sin(cycle * 3.14159);

    //  Growing glossy bubble orb before pop, then brief expanding ring
    float orb = smoothstep(radius, radius - 0.05, dist) * (1.0 - smoothstep(0.76, 0.88, cycle));
    float rim = smoothstep(0.045, 0.0, abs(dist - radius)) * (1.0 - smoothstep(0.80, 0.98, cycle));
    float popRing = smoothstep(0.035, 0.0, abs(dist - (maxR + (cycle - 0.78) * 0.75))) * smoothstep(0.76, 0.84, cycle) * (1.0 - smoothstep(0.86, 1.0, cycle));

    return clamp(orb * 0.48 + rim * 0.85 + popRing * 0.95, 0.0, 1.0);
}

void main ()
{
    vec2 uv = outTexCoord;
    float aspect = resolution.x / resolution.y;
    vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);

    //  Murky swamp night sky with rising toxic chartreuse haze
    vec3 skyTop = vec3(0.03, 0.07, 0.06);
    vec3 skyLow = vec3(0.10, 0.28, 0.14);
    vec3 col = mix(skyLow, skyTop, smoothstep(0.36, 0.98, uv.y));

    //  Silhouetted bog cypress trunks and gnarled branches in the background
    float treeWave = sin(uv.x * 16.0 + 0.5) * 0.5 + 0.5;
    float trunks = smoothstep(0.76, 0.86, treeWave + valueNoise(vec2(uv.x * 6.0, uv.y * 4.0)) * 0.18);
    float canopy = smoothstep(0.68, 0.86, uv.y + valueNoise(vec2(uv.x * 7.5, 2.2)) * 0.16);
    float bogTrees = clamp(max(trunks * 0.75, canopy * 0.82), 0.0, 1.0);
    col = mix(col, vec3(0.02, 0.05, 0.04), bogTrees * smoothstep(0.38, 0.55, uv.y) * 0.78);

    //  Drifting toxic mist hovering above the swamp surface
    float mist = valueNoise(vec2(uv.x * 5.0 - time * 0.18, uv.y * 4.0 - time * 0.12));
    float mistBand = smoothstep(0.78, 0.38, uv.y) * smoothstep(0.28, 0.52, uv.y);
    col += vec3(0.24, 0.74, 0.22) * mist * mistBand * 0.45;

    //  Shoreline dividing misty swamp background from bubbling ooze pool
    float shore = 0.48 + 0.024 * sin(uv.x * 9.0 + time * 0.7) + 0.014 * cos(uv.x * 19.0 - time * 0.5);
    float inOoze = smoothstep(shore + 0.015, shore - 0.015, uv.y);

    //  Perspective-warped coordinates for the cellular acid-green ooze
    float depth = clamp((shore - uv.y) / shore, 0.0, 1.0);
    vec2 oozeUv = vec2((uv.x - 0.5) * aspect / (0.55 + depth * 0.65), depth * 1.65);
    oozeUv += vec2(sin(oozeUv.y * 4.0 + time * 0.65) * 0.06, -time * 0.14);

    vec2 cell1 = voronoi(oozeUv * 4.6);
    vec2 cell2 = voronoi(oozeUv * 8.8 + vec2(3.1, -time * 0.25));

    float ridge1 = 1.0 - smoothstep(0.02, 0.22, cell1.y);
    float ridge2 = 1.0 - smoothstep(0.02, 0.24, cell2.y);
    float cellCore = smoothstep(0.65, 0.06, cell1.x);

    vec3 deepSludge = vec3(0.03, 0.14, 0.06);
    vec3 midAcid = vec3(0.16, 0.56, 0.14);
    vec3 brightToxic = vec3(0.66, 0.98, 0.20);

    vec3 oozeCol = mix(deepSludge, midAcid, cellCore * 0.80);
    oozeCol = mix(oozeCol, brightToxic, clamp(ridge1 * 0.78 + ridge2 * 0.38, 0.0, 1.0));

    //  Animated swelling and popping toxic bubbles on the ooze surface
    float b1 = bubblingLayer(oozeUv + vec2(0.0, time * 0.08), 3.6, 0.32, 2.1);
    float b2 = bubblingLayer(oozeUv * 1.35 + vec2(4.2, -time * 0.06), 5.4, 0.44, 9.7);
    oozeCol += vec3(0.75, 1.0, 0.34) * (b1 * 0.62 + b2 * 0.45);

    //  Interactive splash ripple ring from leaping creatures or mouse clicks
    vec2 splashDelta = vec2((uv.x - splashUv.x) * aspect, (uv.y - splashUv.y) * 1.45);
    float splashDist = length(splashDelta);
    float waveRadius = splashAge * 0.55;
    float splashRing = smoothstep(0.055, 0.0, abs(splashDist - waveRadius)) * exp(-splashAge * 2.2);
    oozeCol += vec3(0.80, 1.0, 0.38) * splashRing * 1.15;

    //  Pointer-stirred bioluminescent glow in the ooze
    vec2 ptrDelta = vec2((uv.x - pointerUv.x) * aspect, uv.y - pointerUv.y);
    float ptrGlow = exp(-length(ptrDelta) * 5.2);
    oozeCol += vec3(0.42, 0.96, 0.24) * ptrGlow * 0.42;

    //  Glowing acid foam edge along the shoreline
    float foam = smoothstep(0.025, 0.0, abs(uv.y - shore));
    col = mix(col, oozeCol, inOoze);
    col += vec3(0.54, 0.95, 0.24) * foam * 0.52;

    //  Subtle dark marsh vignette
    float vig = smoothstep(1.24, 0.30, length(p * vec2(0.86, 1.04)));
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
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.pointerUv = new Phaser.Math.Vector2(0.5, 0.35);
        this.splashUv = new Phaser.Math.Vector2(0.5, 0.32);
        this.splashAge = 0.2;

        //  Full-screen bubbling acid-green cellular ooze shader
        this.swampShader = this.add.shader({
            name: 'ToxicSwampOoze',
            fragmentSource: fragmentShader,
            initialUniforms: {
                resolution: [ 800, 600 ],
                pointerUv: [ 0.5, 0.35 ],
                splashUv: [ 0.5, 0.32 ],
                splashAge: 0.2
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('pointerUv', [ this.pointerUv.x, this.pointerUv.y ]);
                setUniform('splashUv', [ this.splashUv.x, this.splashUv.y ]);
                setUniform('splashAge', this.splashAge);
            }
        }, 400, 300, 800, 600);

        //  Rising toxic spore particles drifting up from the swamp
        this.sporeEmitter = this.add.particles(400, 540, 'flares', {
            frame: [ 'green', 'yellow' ],
            emitZone: {
                type: 'random',
                source: new Phaser.Geom.Rectangle(-380, -180, 760, 200)
            },
            lifespan: { min: 2200, max: 4200 },
            speedY: { min: -78, max: -28 },
            speedX: { min: -24, max: 24 },
            scale: { start: 0.20, end: 0 },
            alpha: { start: 0.78, end: 0 },
            frequency: 68,
            blendMode: 'ADD'
        }).setDepth(2);

        this.sporeEmitter.fastForward(2200);

        //  Acid ooze splash burst emitter
        this.splashEmitter = this.add.particles(0, 0, 'flares', {
            frame: [ 'green', 'yellow', 'white' ],
            speed: { min: 65, max: 220 },
            angle: { min: 200, max: 340 },
            gravityY: 320,
            scale: { start: 0.28, end: 0 },
            alpha: { start: 0.95, end: 0 },
            lifespan: { min: 450, max: 850 },
            blendMode: 'ADD',
            emitting: false
        }).setDepth(6);

        //  Leaping monsters atlas creatures (slime, troll, ogre, giantspider)
        const roster = [
            { frame: 'slime', x: 135, baseY: 446, scale: 0.50, jumpH: 155, period: 2.05, phase: 0.1 },
            { frame: 'troll', x: 285, baseY: 424, scale: 0.48, jumpH: 145, period: 2.45, phase: 0.7 },
            { frame: 'giantspider', x: 440, baseY: 452, scale: 0.50, jumpH: 165, period: 2.20, phase: 1.35 },
            { frame: 'ogre', x: 585, baseY: 428, scale: 0.47, jumpH: 140, period: 2.60, phase: 1.9 },
            { frame: 'slime', x: 695, baseY: 458, scale: 0.44, jumpH: 150, period: 1.95, phase: 0.45 }
        ];

        this.creatures = [];

        for (let i = 0; i < roster.length; i++)
        {
            const cfg = roster[i];
            const shadow = this.add.ellipse(cfg.x, cfg.baseY + 4, 84, 20, 0x0b2e10, 0.55).setDepth(3);
            const sprite = this.add.sprite(cfg.x, cfg.baseY, 'monsters', cfg.frame)
                .setOrigin(0.5, 0.92)
                .setScale(cfg.scale)
                .setDepth(4);

            this.creatures.push({
                sprite,
                shadow,
                homeX: cfg.x,
                baseY: cfg.baseY,
                baseScale: cfg.scale,
                jumpHeight: cfg.jumpH,
                period: cfg.period,
                timer: cfg.phase,
                wasAirborne: true,
                boostHeight: 0,
                swayAmp: Phaser.Math.Between(18, 34),
                flipDir: i % 2 === 0 ? 1 : -1
            });
        }

        //  Interactive pointer stirring + click bubble burst & creature leap
        this.input.on('pointermove', (pointer) =>
        {
            this.pointerUv.set(
                Phaser.Math.Clamp(pointer.x / 800, 0.0, 1.0),
                Phaser.Math.Clamp(1.0 - pointer.y / 600, 0.0, 1.0)
            );
        });

        this.input.on('pointerdown', (pointer) =>
        {
            const splashY = Math.max(pointer.y, 315);
            this.triggerSplash(pointer.x, splashY, 18);

            //  Launch the closest swamp monster into a big energized leap
            let closest = this.creatures[0];
            let bestDist = Infinity;

            for (let i = 0; i < this.creatures.length; i++)
            {
                const d = Math.abs(this.creatures[i].sprite.x - pointer.x);
                if (d < bestDist)
                {
                    bestDist = d;
                    closest = this.creatures[i];
                }
            }

            closest.timer = 0.02;
            closest.boostHeight = 72;
        });

        this.spaceKey = this.input.keyboard.addKey('SPACE');
        this.spaceKey.on('down', () =>
        {
            for (let i = 0; i < this.creatures.length; i++)
            {
                const c = this.creatures[i];
                c.timer = 0.02 + i * 0.06;
                c.boostHeight = 60;
                this.splashEmitter.explode(10, c.sprite.x, c.baseY);
            }
            this.triggerSplash(400, 430, 14);
        });

        //  Clean HUD framing
        this.add.text(400, 24, 'Toxic Swamp Bubbles', {
            fontFamily: 'Georgia, serif',
            fontSize: '22px',
            color: '#dcff9c',
            stroke: '#0b210c',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(10);

        this.add.text(400, 572, 'Move mouse: stir ooze glow  |  Click: bubble burst & leap  |  Space: all creatures leap', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#b8f285',
            stroke: '#081a09',
            strokeThickness: 3
        }).setOrigin(0.5).setDepth(10);
    }

    triggerSplash (x, y, count)
    {
        this.splashUv.set(
            Phaser.Math.Clamp(x / 800, 0.0, 1.0),
            Phaser.Math.Clamp(1.0 - y / 600, 0.0, 1.0)
        );
        this.splashAge = 0.0;
        this.splashEmitter.explode(count, x, y);
    }

    update (time, delta)
    {
        const dt = Math.min(delta / 1000, 0.05);
        this.splashAge += dt;

        //  Animate leaping creatures with parabolic arcs and squash-and-stretch
        for (let i = 0; i < this.creatures.length; i++)
        {
            const c = this.creatures[i];
            c.timer += dt;

            if (c.timer >= c.period)
            {
                c.timer -= c.period;
                c.boostHeight = 0;
                c.flipDir *= -1;
            }

            const norm = c.timer / c.period;
            const airEnd = 0.72;

            if (norm < airEnd)
            {
                const p = norm / airEnd;
                const arc = 4 * p * (1 - p);
                const height = (c.jumpHeight + c.boostHeight) * arc;
                const offsetX = Math.sin(p * Math.PI) * c.swayAmp * c.flipDir;

                c.sprite.setPosition(c.homeX + offsetX, c.baseY - height);
                c.sprite.setFlipX(c.flipDir < 0);

                //  Stretch upward on takeoff/landing and tilt into the arc
                const stretch = 1 + (0.5 - Math.abs(p - 0.5)) * 0.22;
                c.sprite.setScale(c.baseScale / Math.sqrt(stretch), c.baseScale * stretch);
                c.sprite.setRotation((0.5 - p) * 0.26 * c.flipDir);

                c.shadow.setPosition(c.homeX + offsetX, c.baseY + 4);
                c.shadow.setScale(Math.max(0.38, 1 - arc * 0.58));
                c.shadow.setAlpha(Math.max(0.18, 0.55 - arc * 0.34));
                c.wasAirborne = true;
            }
            else
            {
                //  Splashdown squash and recovery on the ooze surface
                if (c.wasAirborne)
                {
                    c.wasAirborne = false;
                    this.triggerSplash(c.homeX, c.baseY, 12);
                }

                const landP = (norm - airEnd) / (1 - airEnd);
                const squash = Math.sin(landP * Math.PI) * 0.24;

                c.sprite.setPosition(c.homeX, c.baseY + squash * 16);
                c.sprite.setScale(c.baseScale * (1 + squash), c.baseScale * (1 - squash));
                c.sprite.setRotation(0);

                c.shadow.setPosition(c.homeX, c.baseY + 4);
                c.shadow.setScale(1 + squash * 0.5);
                c.shadow.setAlpha(0.58);
            }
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
