const nebulaFrag = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform float time;
uniform vec2 resolution;
uniform vec2 steerOffset;

varying vec2 outTexCoord;

//  Deterministic 2D hash
float hash21 (vec2 p)
{
    p = fract(p * vec2(234.34, 435.345));
    p += dot(p, p + 34.23);
    return fract(p.x * p.y);
}

//  Smooth 2D value noise
float noise2d (vec2 p)
{
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);

    float a = hash21(i + vec2(0.0, 0.0));
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));

    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

//  5-octave Fractional Brownian Motion (FBM)
float fbm (vec2 p)
{
    float value = 0.0;
    float amp = 0.5;
    mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);

    for (int i = 0; i < 5; i++)
    {
        value += amp * noise2d(p);
        p = rot * p * 2.04 + vec2(17.1, 31.7);
        amp *= 0.5;
    }

    return value;
}

//  Twinkling drifting star layer
float starField (vec2 uv, float scale, float speed, float seed)
{
    vec2 p = uv * scale + vec2(0.0, time * speed);
    vec2 id = floor(p);
    vec2 gv = fract(p) - 0.5;

    float n = hash21(id + seed);

    if (n < 0.72)
    {
        return 0.0;
    }

    vec2 offset = vec2(fract(n * 43.17) - 0.5, fract(n * 191.73) - 0.5) * 0.72;
    float d = length(gv - offset);
    float twinkle = 0.65 + 0.35 * sin(time * (2.5 + fract(n * 17.3) * 4.0) + n * 62.8318);
    float glow = 0.014 / (d + 0.012);
    float mask = 1.0 - smoothstep(0.18, 0.45, d);

    return glow * mask * twinkle;
}

void main ()
{
    float aspect = resolution.x / resolution.y;
    vec2 uv = (outTexCoord - 0.5) * vec2(aspect, 1.0);

    //  Drift upward through the cosmic cloudscape with gentle steering parallax
    vec2 p = uv * 1.9 + vec2(steerOffset.x * 0.28, time * 0.085 + steerOffset.y * 0.14);

    //  Domain-warped FBM inspired by Inigo Quilez: https://iquilezles.org/articles/warp/
    vec2 q = vec2(
        fbm(p + vec2(0.0, 0.0)),
        fbm(p + vec2(5.2, 1.3))
    );

    vec2 r = vec2(
        fbm(p + 3.4 * q + vec2(1.7, 9.2) + vec2(0.0, time * 0.035)),
        fbm(p + 3.4 * q + vec2(8.3, 2.8) - vec2(time * 0.025, 0.0))
    );

    float f = fbm(p + 2.8 * r);

    //  Rich cosmic nebula palette: obsidian -> royal violet -> rose -> electric cyan -> gold core
    vec3 col = vec3(0.018, 0.014, 0.048);
    col = mix(col, vec3(0.16, 0.06, 0.34), smoothstep(0.15, 0.62, f));
    col = mix(col, vec3(0.62, 0.14, 0.46), smoothstep(0.32, 0.80, q.x * f * 1.65));
    col = mix(col, vec3(0.10, 0.58, 0.78), smoothstep(0.35, 0.85, r.y));
    col += vec3(0.95, 0.68, 0.30) * pow(clamp(f * r.x * 1.45, 0.0, 1.0), 3.0) * 0.95;

    //  Luminous ionized ridge filaments
    float ridge = 1.0 - abs(2.0 * f - 1.0);
    col += vec3(0.28, 0.72, 1.0) * pow(ridge, 5.0) * 0.32;

    //  Two parallax layers of drifting twinkling stars
    float starsFar = starField(uv + steerOffset * 0.05, 16.0, 0.26, 11.4);
    float starsNear = starField(uv + steerOffset * 0.12, 9.5, 0.58, 47.9);
    col += vec3(0.82, 0.90, 1.0) * starsFar * 0.75;
    col += vec3(1.0, 0.95, 0.85) * starsNear * 1.05;

    //  Soft cinematic vignette
    float vig = 1.0 - smoothstep(0.45, 1.25, length(uv));
    col *= 0.68 + 0.32 * vig;

    gl_FragColor = vec4(col, 1.0);
}
`;

class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.autoFlight = true;
        this.targetX = 400;
        this.targetY = 395;
        this.steerOffsetX = 0;
        this.steerOffsetY = 0;
        this.formationIndex = 0;
        this.squadron = [];
        this.planets = [];
    }

    preload ()
    {
        this.load.image('ship', 'assets/sprites/xenon2_ship.png');
        this.load.image('planet1', 'assets/sprites/planet1.png');
        this.load.image('planet2', 'assets/sprites/planet2.png');
        this.load.image('planet3', 'assets/sprites/planet3.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Full-screen domain-warped FBM cosmic nebula shader backdrop
        this.nebulaShader = this.add.shader({
            name: 'NebulaCloudscapeShader',
            fragmentSource: nebulaFrag,
            initialUniforms: {
                time: 0,
                resolution: [ 800, 600 ],
                steerOffset: [ 0.0, 0.0 ]
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('steerOffset', [ this.steerOffsetX, this.steerOffsetY ]);
            }
        }, 400, 300, 800, 600);

        //  Three floating parallax planets drifting slowly behind the squadron
        const planetConfigs = [
            { key: 'planet3', x: 315, y: 120, scale: 0.14, speedY: 10, parallax: 14, rotSpeed: 0.04, depth: 2 },
            { key: 'planet1', x: 145, y: 230, scale: 0.22, speedY: 18, parallax: 28, rotSpeed: -0.03, depth: 3 },
            { key: 'planet2', x: 655, y: 285, scale: 0.27, speedY: 25, parallax: 42, rotSpeed: 0.025, depth: 4 }
        ];

        for (let i = 0; i < planetConfigs.length; i++)
        {
            const cfg = planetConfigs[i];
            const sprite = this.add.image(cfg.x, cfg.y, cfg.key)
                .setScale(cfg.scale)
                .setDepth(cfg.depth);

            this.planets.push({
                sprite: sprite,
                baseX: cfg.x,
                y: cfg.y,
                speedY: cfg.speedY,
                parallax: cfg.parallax,
                rotSpeed: cfg.rotSpeed
            });
        }

        //  Three selectable squadron formation patterns
        this.formations = [
            {
                name: 'V-WEDGE',
                slots: [
                    { x: 0, y: 0 },
                    { x: -62, y: 42 },
                    { x: 62, y: 42 },
                    { x: -124, y: 84 },
                    { x: 124, y: 84 }
                ]
            },
            {
                name: 'DIAMOND',
                slots: [
                    { x: 0, y: -32 },
                    { x: -70, y: 26 },
                    { x: 70, y: 26 },
                    { x: -38, y: 82 },
                    { x: 38, y: 82 }
                ]
            },
            {
                name: 'ARROWHEAD',
                slots: [
                    { x: 0, y: -20 },
                    { x: -46, y: 26 },
                    { x: 46, y: 26 },
                    { x: -102, y: 44 },
                    { x: 102, y: 44 }
                ]
            }
        ];

        //  Build 5-ship xenon2_ship squadron with additive flare engine trails
        const shipScales = [ 1.65, 1.42, 1.42, 1.25, 1.25 ];
        const shipLags = [ 7.5, 5.8, 5.8, 4.4, 4.4 ];
        const trailFrames = [
            [ 'white', 'blue' ],
            [ 'blue', 'yellow' ],
            [ 'blue', 'yellow' ],
            [ 'blue', 'green' ],
            [ 'blue', 'green' ]
        ];

        for (let i = 0; i < 5; i++)
        {
            const slot = this.formations[0].slots[i];
            const startX = this.targetX + slot.x;
            const startY = this.targetY + slot.y;

            const ship = this.add.image(startX, startY, 'ship')
                .setScale(shipScales[i])
                .setDepth(12 - Math.floor(i / 2));

            const trail = this.add.particles(0, 0, 'flares', {
                frame: trailFrames[i],
                follow: ship,
                followOffset: { x: 0, y: 18 * shipScales[i] * 0.72 },
                speedY: { min: 110, max: 185 },
                speedX: { min: -14, max: 14 },
                scale: { start: 0.22 * (shipScales[i] / 1.5), end: 0 },
                alpha: { start: 0.85, end: 0 },
                lifespan: 380,
                frequency: 26,
                blendMode: 'ADD'
            }).setDepth(10);

            //  Pre-warm engine trails so bright ribbons are visible immediately
            for (let k = 1; k <= 4; k++)
            {
                trail.emitParticleAt(startX, startY + 18 + k * 14, 1);
            }

            this.squadron.push({
                sprite: ship,
                trail: trail,
                lag: shipLags[i]
            });
        }

        //  Burst emitter when cycling squadron formations
        this.formationBurst = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'white', 'yellow' ],
            speed: { min: 40, max: 130 },
            scale: { start: 0.25, end: 0 },
            alpha: { start: 0.9, end: 0 },
            lifespan: 320,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(14);

        //  Pointer steers squadron; click cycles formation pattern
        this.input.on('pointermove', (pointer) =>
        {
            this.autoFlight = false;
            this.targetX = Phaser.Math.Clamp(pointer.x, 145, 655);
            this.targetY = Phaser.Math.Clamp(pointer.y, 130, 445);
        });

        this.input.on('pointerdown', (pointer) =>
        {
            this.autoFlight = false;
            this.targetX = Phaser.Math.Clamp(pointer.x, 145, 655);
            this.targetY = Phaser.Math.Clamp(pointer.y, 130, 445);

            this.formationIndex = (this.formationIndex + 1) % this.formations.length;
            this.formationText.setText('FORMATION: ' + this.formations[this.formationIndex].name);

            for (let i = 0; i < this.squadron.length; i++)
            {
                const s = this.squadron[i].sprite;
                this.formationBurst.explode(6, s.x, s.y);
            }
        });

        //  HUD
        this.add.text(400, 24, 'NEBULA CLOUDSCAPE FLIGHT', {
            fontFamily: 'monospace',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#f2e8ff',
            stroke: '#100820',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(30);

        this.formationText = this.add.text(782, 24, 'FORMATION: V-WEDGE', {
            fontFamily: 'monospace',
            fontSize: '14px',
            color: '#8ce8ff',
            stroke: '#100820',
            strokeThickness: 3
        }).setOrigin(1, 0.5).setDepth(30);

        this.add.text(400, 572, 'Move mouse to steer squadron  •  Click to change formation', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#d4c8f8',
            stroke: '#100820',
            strokeThickness: 3
        }).setOrigin(0.5).setDepth(30);
    }

    update (time, delta)
    {
        const dt = Math.min(delta / 1000, 0.05);
        const t = time / 1000;

        //  Graceful figure-8 auto-flight through the nebula until pointer moves
        if (this.autoFlight)
        {
            this.targetX = 400 + Math.sin(t * 0.72) * 185;
            this.targetY = 365 + Math.sin(t * 1.44) * 52;
        }

        //  Smooth parallax camera offset derived from squadron leader
        const leader = this.squadron[0].sprite;
        const desiredOffX = (leader.x - 400) / 400;
        const desiredOffY = (300 - leader.y) / 300;
        this.steerOffsetX = Phaser.Math.Linear(this.steerOffsetX, desiredOffX, Math.min(1, dt * 3.5));
        this.steerOffsetY = Phaser.Math.Linear(this.steerOffsetY, desiredOffY, Math.min(1, dt * 3.5));

        //  Drift floating planets with multi-depth horizontal parallax
        for (let i = 0; i < this.planets.length; i++)
        {
            const p = this.planets[i];
            p.y += p.speedY * dt;

            if (p.y > 720)
            {
                p.y = -130;
                p.baseX = Phaser.Math.Between(110, 690);
            }

            p.sprite.x = p.baseX - this.steerOffsetX * p.parallax;
            p.sprite.y = p.y;
            p.sprite.rotation += p.rotSpeed * dt;
        }

        //  Update each squadron ship toward its formation slot with organic banking
        const slots = this.formations[this.formationIndex].slots;

        for (let i = 0; i < this.squadron.length; i++)
        {
            const member = this.squadron[i];
            const slot = slots[i];
            const hoverBob = Math.sin(t * 2.6 + i * 1.1) * 6;
            const goalX = this.targetX + slot.x;
            const goalY = this.targetY + slot.y + hoverBob;

            const prevX = member.sprite.x;
            member.sprite.x = Phaser.Math.Linear(member.sprite.x, goalX, Math.min(1, dt * member.lag));
            member.sprite.y = Phaser.Math.Linear(member.sprite.y, goalY, Math.min(1, dt * member.lag));

            const vx = (member.sprite.x - prevX) / Math.max(dt, 0.001);
            member.sprite.setRotation(Phaser.Math.Clamp(vx * 0.00075, -0.38, 0.38));
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#050410',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
