const starfieldFrag = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform float time;
uniform vec2 resolution;
uniform float warpSpeed;
uniform float warpScroll;
uniform vec2 shipOffset;

varying vec2 outTexCoord;

//  Deterministic 2D hash for procedural star positions
float hash21 (vec2 p)
{
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
}

//  Inigo Quilez cosine palette: https://iquilezles.org/articles/palettes/
vec3 iqPalette (float t, vec3 a, vec3 b, vec3 c, vec3 d)
{
    return a + b * cos(6.28318 * (c * t + d));
}

//  Render one parallax depth layer of twinkling warp-stretched stars
vec3 starLayer (vec2 uv, float scale, float scrollY, float stretch, float seed)
{
    vec2 p = uv * scale;
    p.y += scrollY;

    vec2 gv = fract(p) - 0.5;
    vec2 id = floor(p);

    vec3 col = vec3(0.0);

    for (int y = -1; y <= 1; y++)
    {
        for (int x = -1; x <= 1; x++)
        {
            vec2 offs = vec2(float(x), float(y));
            vec2 cellId = id + offs;
            float n = hash21(cellId + seed);

            if (n > 0.34)
            {
                float n2 = fract(n * 34.57);
                float n3 = fract(n * 197.13);

                vec2 starPos = offs + vec2(n2 - 0.5, n3 - 0.5) * 0.76;
                vec2 diff = gv - starPos;

                //  Elongate stars vertically as warp speed increases
                vec2 streakDiff = vec2(diff.x, diff.y / stretch);
                float d = length(streakDiff);

                float glow = (0.016 + 0.024 * n3) / (d + 0.012);
                float core = 1.0 - smoothstep(0.0, 0.16, d);
                float twinkle = 0.72 + 0.28 * sin(time * (3.0 + n2 * 5.0) + n * 62.8318);

                vec3 starCol = iqPalette(
                    n2 * 0.65 + 0.12,
                    vec3(0.76, 0.82, 0.94),
                    vec3(0.24, 0.18, 0.24),
                    vec3(1.0, 1.0, 1.0),
                    vec3(0.0, 0.14, 0.36)
                );

                //  Soft boundary mask prevents clipping across 3x3 cell edges
                float boundX = 1.0 - smoothstep(0.35, 0.92, abs(diff.x));
                float boundY = 1.0 - smoothstep(0.42, 0.95, abs(diff.y));
                col += starCol * (glow * 0.36 + core * 0.88) * twinkle * boundX * boundY;
            }
        }
    }

    return col;
}

void main ()
{
    float aspect = resolution.x / resolution.y;
    vec2 uv = (outTexCoord - 0.5) * vec2(aspect, 1.0);
    float radial = length(uv);

    //  Deep cosmic indigo gradient
    vec3 col = mix(vec3(0.03, 0.04, 0.13), vec3(0.005, 0.008, 0.028), clamp(radial * 1.15, 0.0, 1.0));

    //  Subtle drifting nebula bands behind the starfield
    float neb1 = sin(uv.x * 2.4 + uv.y * 1.3 + warpScroll * 0.18) * 0.5 + 0.5;
    float neb2 = cos(uv.x * 1.7 - uv.y * 2.1 - warpScroll * 0.12) * 0.5 + 0.5;
    col += vec3(0.07, 0.02, 0.15) * neb1 * neb2 * (0.85 + 0.35 * warpSpeed);
    col += vec3(0.01, 0.08, 0.16) * (1.0 - neb1) * neb2 * 0.65;

    float boostFactor = clamp((warpSpeed - 1.0) / 2.6, 0.0, 1.0);

    //  5-layer 3D parallax starfield
    for (int i = 0; i < 5; i++)
    {
        float fi = float(i);
        float depth = 0.36 + fi * 0.40;
        float layerScale = 12.0 - fi * 1.65;
        vec2 parallaxUv = uv + shipOffset * (0.04 + fi * 0.028);
        float layerScroll = warpScroll * (0.65 + fi * 0.72);
        float stretch = 1.0 + boostFactor * (0.95 + fi * 0.42);

        col += starLayer(parallaxUv, layerScale, layerScroll, stretch, fi * 19.37) * depth * 0.76;
    }

    //  Peripheral radial warp speed streaks during boost
    float angle = atan(uv.y, uv.x);
    float speedLines = pow(abs(sin(angle * 28.0 + sin(angle * 7.0) * 1.5)), 12.0);
    float pulse = 0.55 + 0.45 * sin(radial * 18.0 - warpScroll * 9.0 + angle * 3.0);
    float edgeMask = smoothstep(0.22, 0.78, radial);
    vec3 warpCol = mix(vec3(0.15, 0.68, 1.0), vec3(0.75, 0.38, 1.0), 0.5 + 0.5 * sin(angle * 4.0 + time));
    col += warpCol * speedLines * pulse * edgeMask * boostFactor * 0.85;

    //  Warp edge bloom
    col += vec3(0.04, 0.12, 0.26) * edgeMask * boostFactor * 0.45;

    gl_FragColor = vec4(col, 1.0);
}
`;

class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.warpSpeed = 1.0;
        this.targetWarpSpeed = 1.0;
        this.warpScroll = 0;
        this.warpBoostTimer = 0;
        this.pointerDown = false;
        this.autoPilot = true;
        this.targetX = 400;
        this.targetY = 475;
        this.fireCooldown = 0;
        this.score = 0;
        this.lasers = [];
        this.ufos = [];
    }

    preload ()
    {
        this.load.image('shmup-ship', 'assets/sprites/shmup-ship.png');
        this.load.image('ufo', 'assets/sprites/ufo.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Full-screen 3D parallax warp starfield shader backdrop
        this.starShader = this.add.shader({
            name: 'StarfieldWarpShader',
            fragmentSource: starfieldFrag,
            initialUniforms: {
                time: 0,
                resolution: [ 800, 600 ],
                warpSpeed: 1.0,
                warpScroll: 0.0,
                shipOffset: [ 0.0, 0.0 ]
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('warpSpeed', this.warpSpeed);
                setUniform('warpScroll', this.warpScroll);
                setUniform('shipOffset', [
                    (this.ship.x - 400) / 400,
                    (300 - this.ship.y) / 300
                ]);
            }
        }, 400, 300, 800, 600);

        //  Player ship (shmup-ship faces UP)
        this.ship = this.add.image(400, 475, 'shmup-ship')
            .setScale(1.85)
            .setDepth(10);

        //  Additive engine thruster flare trail following the ship
        this.thruster = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'white' ],
            follow: this.ship,
            followOffset: { x: 0, y: 20 },
            speedY: { min: 130, max: 240 },
            speedX: { min: -16, max: 16 },
            scale: { start: 0.24, end: 0 },
            alpha: { start: 0.9, end: 0 },
            lifespan: 240,
            frequency: 24,
            blendMode: 'ADD'
        }).setDepth(9);

        //  Explosion particle emitter for destroyed UFOs
        this.explosionEmitter = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'red', 'white' ],
            speed: { min: 65, max: 220 },
            scale: { start: 0.36, end: 0 },
            alpha: { start: 1, end: 0 },
            lifespan: 420,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(15);

        //  Populate weaving UFO enemies immediately so the scene is lively on frame 1
        const initialUfos = [
            { x: 160, y: 120, phase: 0.2, amp: 85, freq: 1.6, speed: 68 },
            { x: 320, y: 185, phase: 1.4, amp: 95, freq: 1.9, speed: 74 },
            { x: 480, y: 105, phase: 2.8, amp: 90, freq: 1.5, speed: 64 },
            { x: 635, y: 170, phase: 4.1, amp: 80, freq: 2.1, speed: 78 },
            { x: 250, y: 270, phase: 0.9, amp: 110, freq: 1.7, speed: 72 },
            { x: 540, y: 250, phase: 3.5, amp: 105, freq: 1.8, speed: 70 },
            { x: 400, y: 65, phase: 5.0, amp: 120, freq: 1.4, speed: 66 }
        ];

        for (let i = 0; i < initialUfos.length; i++)
        {
            const cfg = initialUfos[i];
            const sprite = this.add.image(cfg.x, cfg.y, 'ufo')
                .setScale(1.65)
                .setDepth(8);

            this.ufos.push({
                sprite: sprite,
                baseX: cfg.x,
                phase: cfg.phase,
                amp: cfg.amp,
                freq: cfg.freq,
                speed: cfg.speed
            });
        }

        //  Pre-warm a few glowing laser bolts already mid-flight
        this.spawnLaser(384, 385);
        this.spawnLaser(416, 385);
        this.spawnLaser(384, 280);
        this.spawnLaser(416, 280);

        //  Pointer steering switches seamlessly out of auto-pilot; click boosts warp speed
        this.input.on('pointermove', (pointer) =>
        {
            this.autoPilot = false;
            this.targetX = Phaser.Math.Clamp(pointer.x, 48, 752);
            this.targetY = Phaser.Math.Clamp(pointer.y, 120, 530);
        });

        this.input.on('pointerdown', (pointer) =>
        {
            this.autoPilot = false;
            this.pointerDown = true;
            this.warpBoostTimer = 1.35;
            this.targetX = Phaser.Math.Clamp(pointer.x, 48, 752);
            this.targetY = Phaser.Math.Clamp(pointer.y, 120, 530);
        });

        this.input.on('pointerup', () =>
        {
            this.pointerDown = false;
        });

        //  HUD
        this.add.text(400, 24, 'STARFIELD WARP SPACE SHOOTER', {
            fontFamily: 'monospace',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#e6f4ff',
            stroke: '#081024',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(30);

        this.scoreText = this.add.text(18, 24, 'SCORE: 0', {
            fontFamily: 'monospace',
            fontSize: '15px',
            color: '#7ce8ff',
            stroke: '#081024',
            strokeThickness: 3
        }).setOrigin(0, 0.5).setDepth(30);

        this.warpText = this.add.text(782, 24, 'WARP: 1.0x', {
            fontFamily: 'monospace',
            fontSize: '15px',
            color: '#c9a6ff',
            stroke: '#081024',
            strokeThickness: 3
        }).setOrigin(1, 0.5).setDepth(30);

        this.add.text(400, 572, 'Move pointer to steer (auto-pilot until moved)  •  Click to boost warp speed', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#b7d7f5',
            stroke: '#081024',
            strokeThickness: 3
        }).setOrigin(0.5).setDepth(30);
    }

    spawnLaser (x, y)
    {
        const bolt = this.add.image(x, y, 'flares', 'blue')
            .setBlendMode(Phaser.BlendModes.ADD)
            .setScale(0.14, 0.52)
            .setDepth(9);

        const core = this.add.image(x, y, 'flares', 'white')
            .setBlendMode(Phaser.BlendModes.ADD)
            .setScale(0.07, 0.34)
            .setDepth(9);

        this.lasers.push({
            bolt: bolt,
            core: core,
            speed: 560
        });
    }

    respawnUfo (ufo)
    {
        ufo.baseX = Phaser.Math.Between(120, 680);
        ufo.sprite.y = Phaser.Math.Between(-90, -32);
        ufo.phase = Phaser.Math.FloatBetween(0, Math.PI * 2);
        ufo.amp = Phaser.Math.FloatBetween(65, 115);
        ufo.freq = Phaser.Math.FloatBetween(1.4, 2.2);
        ufo.speed = Phaser.Math.FloatBetween(64, 88);
    }

    update (time, delta)
    {
        const dt = Math.min(delta / 1000, 0.05);
        const t = time / 1000;

        //  Smooth warp speed ramp on click/hold
        if (this.warpBoostTimer > 0)
        {
            this.warpBoostTimer = Math.max(0, this.warpBoostTimer - dt);
        }

        this.targetWarpSpeed = (this.pointerDown || this.warpBoostTimer > 0) ? 3.6 : 1.0;
        this.warpSpeed = Phaser.Math.Linear(this.warpSpeed, this.targetWarpSpeed, Math.min(1, dt * 5.0));
        this.warpScroll += dt * this.warpSpeed;

        //  Auto-pilot gently tracks incoming UFOs until the player moves the pointer
        if (this.autoPilot)
        {
            let leadUfo = this.ufos[0];

            for (let i = 1; i < this.ufos.length; i++)
            {
                if (this.ufos[i].sprite.y > leadUfo.sprite.y && this.ufos[i].sprite.y < 410)
                {
                    leadUfo = this.ufos[i];
                }
            }

            const patrolX = 400 + Math.sin(t * 1.15) * 190;
            this.targetX = Phaser.Math.Clamp(
                Phaser.Math.Linear(patrolX, leadUfo.sprite.x, 0.55),
                90,
                710
            );
            this.targetY = 475 + Math.sin(t * 2.1) * 28;
        }

        const prevX = this.ship.x;
        this.ship.x = Phaser.Math.Linear(this.ship.x, this.targetX, Math.min(1, dt * 8.5));
        this.ship.y = Phaser.Math.Linear(this.ship.y, this.targetY, Math.min(1, dt * 8.5));

        //  Bank the ship subtly into horizontal motion
        const vx = (this.ship.x - prevX) / Math.max(dt, 0.001);
        this.ship.setRotation(Phaser.Math.Clamp(vx * 0.00055, -0.32, 0.32));

        //  Boost thruster output during warp
        this.thruster.frequency = this.warpSpeed > 1.8 ? 10 : 24;

        //  Fire twin glowing laser bolts continuously (faster during warp boost)
        this.fireCooldown -= dt;
        const fireInterval = this.warpSpeed > 1.8 ? 0.12 : 0.19;

        if (this.fireCooldown <= 0)
        {
            this.fireCooldown = fireInterval;
            this.spawnLaser(this.ship.x - 16, this.ship.y - 18);
            this.spawnLaser(this.ship.x + 16, this.ship.y - 18);
        }

        //  Update weaving UFO enemies
        for (let i = 0; i < this.ufos.length; i++)
        {
            const ufo = this.ufos[i];
            ufo.sprite.y += ufo.speed * (0.75 + this.warpSpeed * 0.25) * dt;
            ufo.sprite.x = Phaser.Math.Clamp(
                ufo.baseX + Math.sin(t * ufo.freq + ufo.phase) * ufo.amp,
                54,
                746
            );
            ufo.sprite.setRotation(Math.sin(t * ufo.freq * 2.0 + ufo.phase) * 0.16);

            if (ufo.sprite.y > 635)
            {
                this.respawnUfo(ufo);
            }
        }

        //  Update laser bolts and check hits against UFOs
        for (let i = this.lasers.length - 1; i >= 0; i--)
        {
            const laser = this.lasers[i];
            const moveY = (laser.speed + (this.warpSpeed - 1.0) * 120) * dt;
            laser.bolt.y -= moveY;
            laser.core.y -= moveY;

            let hit = false;

            for (let j = 0; j < this.ufos.length; j++)
            {
                const ufo = this.ufos[j];
                const dx = laser.bolt.x - ufo.sprite.x;
                const dy = laser.bolt.y - ufo.sprite.y;

                if (dx * dx + dy * dy < 30 * 30)
                {
                    this.explosionEmitter.explode(14, ufo.sprite.x, ufo.sprite.y);
                    this.score += 100;
                    this.scoreText.setText('SCORE: ' + this.score);
                    this.respawnUfo(ufo);
                    hit = true;
                    break;
                }
            }

            if (hit || laser.bolt.y < -30)
            {
                laser.bolt.destroy();
                laser.core.destroy();
                this.lasers.splice(i, 1);
            }
        }

        //  Update HUD warp indicator
        const warpDisplay = this.warpSpeed.toFixed(1);
        this.warpText.setText(this.warpSpeed > 1.8 ? 'WARP: ' + warpDisplay + 'x BOOST' : 'WARP: ' + warpDisplay + 'x');
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#040610',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
