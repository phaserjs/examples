const frag = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform float time;
uniform vec2 resolution;
uniform vec2 bossUv;
uniform float hitFlash;

varying vec2 outTexCoord;

//  Cosine palette technique adapted from Inigo Quilez
vec3 vortexPalette (float t)
{
    vec3 a = vec3(0.36, 0.05, 0.34);
    vec3 b = vec3(0.50, 0.16, 0.44);
    vec3 c = vec3(1.0, 0.85, 1.0);
    vec3 d = vec3(0.0, 0.22, 0.58);
    return a + b * cos(6.28318 * (c * t + d));
}

void main ()
{
    vec2 uv = outTexCoord;
    float aspect = resolution.x / resolution.y;
    vec2 p = (uv - bossUv) * vec2(aspect, 1.0);

    float r = length(p);
    float angle = atan(p.y, p.x + 0.0001);
    float safeR = max(r, 0.015);

    //  Counter-rotating psychedelic crimson & violet logarithmic spiral arms
    float spiral1 = sin(angle * 6.0 + log(safeR) * 6.5 - time * 3.1);
    float spiral2 = sin(angle * 4.0 - log(safeR) * 5.0 + time * 2.2);
    float radialPulse = sin(safeR * 18.0 - time * 4.4);

    float warp = spiral1 * 0.5 + spiral2 * 0.32 + radialPulse * 0.28;
    vec3 col = vortexPalette(warp * 0.45 + safeR * 0.55 - time * 0.14);

    //  Electric magenta/crimson energy filaments along spiral crests
    float ridge = smoothstep(0.62, 0.98, abs(spiral1 * 0.65 + spiral2 * 0.35));
    col += vec3(1.0, 0.14, 0.42) * ridge * 0.55;

    //  Concentric hypnotic shockwave rings radiating from the boss
    float ring = smoothstep(0.90, 0.99, sin(safeR * 26.0 - time * 5.2));
    col += vec3(0.78, 0.25, 1.0) * ring * 0.32 * exp(-safeR * 1.1);

    //  Blazing crimson-violet vortex core directly behind the boss UFO
    float coreGlow = exp(-safeR * 5.6);
    col += vec3(1.0, 0.32, 0.68) * coreGlow * 0.95;

    //  Reactive shockwave flash when the player's volley strikes the boss
    float hitWave = exp(-abs(safeR - (1.0 - hitFlash) * 0.75) * 18.0) * hitFlash;
    col += vec3(1.0, 0.78, 0.95) * (hitFlash * 0.32 * coreGlow + hitWave * 0.65);

    //  Deep arena edge vignette so orbs and player ship pop with high contrast
    float vig = 1.0 - smoothstep(0.38, 1.22, length((uv - 0.5) * vec2(aspect, 1.0)));
    col *= (0.42 + 0.58 * vig);

    gl_FragColor = vec4(col, 1.0);
}
`;

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('boss', 'assets/sprites/ufo.png');
        this.load.image('ship', 'assets/sprites/phaser-ship.png');
        this.load.image('orbRed', 'assets/sprites/orb-red.png');
        this.load.image('orbBlue', 'assets/sprites/orb-blue.png');
        this.load.image('orbGreen', 'assets/sprites/orb-green.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.autoDemo = true;
        this.bossUv = [ 0.5, 0.69 ];
        this.hitFlash = 0;
        this.bossPulse = 0;
        this.orbTimer = 0;
        this.orbPhase = 0;
        this.autoFireTimer = 0.5;
        this.shipTarget = new Phaser.Math.Vector2(400, 468);

        //  Hypnotic spiralling crimson/violet boss vortex backdrop
        this.shader = this.add.shader({
            name: 'PsychedelicBossVortex',
            fragmentSource: frag,
            initialUniforms: {
                resolution: [ 800, 600 ],
                bossUv: [ 0.5, 0.69 ],
                hitFlash: 0
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('bossUv', this.bossUv);
                setUniform('hitFlash', this.hitFlash);
            }
        }, 400, 300, 800, 600);

        //  Boss aura flares & giant pulsing boss UFO
        this.bossAuraOuter = this.add.image(400, 184, 'flares', 'red')
            .setScale(2.1)
            .setBlendMode(Phaser.BlendModes.ADD)
            .setAlpha(0.65);

        this.bossAuraInner = this.add.image(400, 184, 'flares', 'blue')
            .setScale(1.15)
            .setBlendMode(Phaser.BlendModes.ADD)
            .setAlpha(0.55);

        this.boss = this.add.image(400, 184, 'boss').setScale(5.2);

        //  Energy orbs and player volley pools
        this.orbs = [];
        this.volleys = [];

        //  Boss impact spark emitter
        this.impactSparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'red', 'yellow', 'white', 'blue' ],
            lifespan: { min: 200, max: 440 },
            speed: { min: 70, max: 230 },
            scale: { start: 0.34, end: 0 },
            alpha: { start: 0.95, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Player phaser-ship (faces RIGHT at angle 0, so we aim it directly at the boss)
        this.shipGlow = this.add.image(400, 468, 'flares', 'blue')
            .setScale(0.42)
            .setBlendMode(Phaser.BlendModes.ADD)
            .setAlpha(0.65);

        this.ship = this.add.image(400, 468, 'ship').setScale(2.4);

        //  Pre-warm rotating energy orbs so the arena is alive on frame 1
        for (let step = 0; step < 30; step++)
        {
            this.stepBossBattle(0.08, step * 80, false);
        }

        //  Pointer & keyboard controls
        this.keys = this.input.keyboard.addKeys('UP,DOWN,LEFT,RIGHT,W,A,S,D,SPACE');

        this.input.on('pointermove', (pointer) =>
        {
            this.autoDemo = false;
            this.shipTarget.set(
                Phaser.Math.Clamp(pointer.x, 48, 752),
                Phaser.Math.Clamp(pointer.y, 260, 540)
            );
        });

        this.input.on('pointerdown', (pointer) =>
        {
            this.autoDemo = false;
            this.shipTarget.set(
                Phaser.Math.Clamp(pointer.x, 48, 752),
                Phaser.Math.Clamp(pointer.y, 260, 540)
            );
            this.fireVolley();
        });

        this.keys.SPACE.on('down', () =>
        {
            this.autoDemo = false;
            this.fireVolley();
        });

        //  HUD title and controls
        this.add.text(400, 24, 'Psychedelic Boss Vortex', {
            fontFamily: 'monospace',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#ffe8ff',
            stroke: '#24022e',
            strokeThickness: 5
        }).setOrigin(0.5);

        this.add.text(400, 572, 'Move Pointer or Arrow / WASD keys to dodge  •  Click / Space to fire volley', {
            fontFamily: 'monospace',
            fontSize: '14px',
            color: '#ffb8f6',
            stroke: '#22022b',
            strokeThickness: 4
        }).setOrigin(0.5);
    }

    fireVolley ()
    {
        const aim = Phaser.Math.Angle.Between(this.ship.x, this.ship.y, this.boss.x, this.boss.y);
        const spread = [ -0.16, 0, 0.16 ];

        for (let i = 0; i < spread.length; i++)
        {
            const a = aim + spread[i];
            const bolt = this.add.image(
                this.ship.x + Math.cos(a) * 18,
                this.ship.y + Math.sin(a) * 18,
                'flares',
                (i === 1) ? 'white' : 'yellow'
            ).setScale(0.32).setBlendMode(Phaser.BlendModes.ADD);

            this.volleys.push({
                sprite: bolt,
                vx: Math.cos(a) * 580,
                vy: Math.sin(a) * 580
            });
        }
    }

    spawnBossOrbs ()
    {
        const keys = [ 'orbRed', 'orbBlue', 'orbGreen' ];
        const key = keys[this.orbPhase % keys.length];
        const arms = 6;
        const baseAngle = this.orbPhase * 0.42;
        const speed = 155 + (this.orbPhase % 3) * 26;
        const spin = (this.orbPhase % 2 === 0) ? 0.55 : -0.55;

        for (let i = 0; i < arms; i++)
        {
            const a = baseAngle + (i * Math.PI * 2) / arms;
            const sprite = this.add.image(this.boss.x, this.boss.y, key).setScale(0.92);
            this.orbs.push({
                sprite: sprite,
                angle: a,
                radius: 36,
                radialSpeed: speed,
                angularSpeed: spin
            });
        }

        this.orbPhase++;
    }

    stepBossBattle (dt, elapsedMs, allowAutoFire)
    {
        const t = elapsedMs * 0.001;

        //  Giant boss hovers and pulses smoothly in upper center arena
        const bx = 400 + Math.sin(t * 0.95) * 95;
        const by = 182 + Math.sin(t * 1.9) * 24;
        const pulseScale = 5.1 + Math.sin(t * 5.2) * 0.32 + this.bossPulse * 0.65;

        this.boss.setPosition(bx, by).setScale(pulseScale).setRotation(Math.sin(t * 1.6) * 0.08);
        this.bossAuraOuter.setPosition(bx, by).setScale(2.0 + Math.sin(t * 4.5) * 0.25 + this.hitFlash * 0.55);
        this.bossAuraInner.setPosition(bx, by).setScale(1.1 + Math.cos(t * 6.0) * 0.16);

        this.bossUv[0] = bx / 800;
        this.bossUv[1] = 1 - (by / 600);

        this.hitFlash = Math.max(0, this.hitFlash - dt * 2.4);
        this.bossPulse = Math.max(0, this.bossPulse - dt * 4.0);

        //  Emit rotating energy orb spirals
        this.orbTimer += dt;
        if (this.orbTimer >= 0.36)
        {
            this.orbTimer -= 0.36;
            this.spawnBossOrbs();
        }

        for (let i = this.orbs.length - 1; i >= 0; i--)
        {
            const o = this.orbs[i];
            o.radius += o.radialSpeed * dt;
            o.angle += o.angularSpeed * dt;

            o.sprite.x = bx + Math.cos(o.angle) * o.radius;
            o.sprite.y = by + Math.sin(o.angle) * o.radius;

            if (o.radius > 540)
            {
                o.sprite.destroy();
                this.orbs.splice(i, 1);
            }
        }

        //  Advance player volley bolts and check boss hits
        for (let i = this.volleys.length - 1; i >= 0; i--)
        {
            const v = this.volleys[i];
            v.sprite.x += v.vx * dt;
            v.sprite.y += v.vy * dt;

            const dx = v.sprite.x - bx;
            const dy = v.sprite.y - by;
            if (dx * dx + dy * dy < 66 * 66)
            {
                this.hitFlash = 1.0;
                this.bossPulse = 1.0;
                this.impactSparks.explode(10, v.sprite.x, v.sprite.y);
                v.sprite.destroy();
                this.volleys.splice(i, 1);
                continue;
            }

            if (v.sprite.x < -30 || v.sprite.x > 830 || v.sprite.y < -30 || v.sprite.y > 630)
            {
                v.sprite.destroy();
                this.volleys.splice(i, 1);
            }
        }

        //  Periodic volley during auto-demo
        if (allowAutoFire && this.autoDemo)
        {
            this.autoFireTimer -= dt;
            if (this.autoFireTimer <= 0)
            {
                this.autoFireTimer = 0.85;
                this.fireVolley();
            }
        }
    }

    update (time, delta)
    {
        const dt = Math.min(delta / 1000, 0.05);

        const moveX = ((this.keys.RIGHT.isDown || this.keys.D.isDown) ? 1 : 0) - ((this.keys.LEFT.isDown || this.keys.A.isDown) ? 1 : 0);
        const moveY = ((this.keys.DOWN.isDown || this.keys.S.isDown) ? 1 : 0) - ((this.keys.UP.isDown || this.keys.W.isDown) ? 1 : 0);

        if (moveX !== 0 || moveY !== 0)
        {
            this.autoDemo = false;
            this.shipTarget.x = Phaser.Math.Clamp(this.shipTarget.x + moveX * 360 * dt, 48, 752);
            this.shipTarget.y = Phaser.Math.Clamp(this.shipTarget.y + moveY * 320 * dt, 260, 540);
        }

        if (this.autoDemo)
        {
            const t = time * 0.001;
            let tx = 400 + Math.sin(t * 1.45) * 235;
            let ty = 468 + Math.cos(t * 2.3) * 52;

            //  Gentle dodge away from nearby orbs
            for (let i = 0; i < this.orbs.length; i++)
            {
                const orb = this.orbs[i].sprite;
                const dx = this.ship.x - orb.x;
                const dy = this.ship.y - orb.y;
                const distSq = dx * dx + dy * dy;
                if (distSq < 88 * 88 && distSq > 1)
                {
                    const inv = 1 / Math.sqrt(distSq);
                    tx += dx * inv * 44;
                    ty += dy * inv * 44;
                }
            }

            this.shipTarget.set(
                Phaser.Math.Clamp(tx, 70, 730),
                Phaser.Math.Clamp(ty, 330, 535)
            );
        }

        this.ship.x = Phaser.Math.Linear(this.ship.x, this.shipTarget.x, Math.min(1, dt * 10));
        this.ship.y = Phaser.Math.Linear(this.ship.y, this.shipTarget.y, Math.min(1, dt * 10));
        this.ship.setRotation(Phaser.Math.Angle.Between(this.ship.x, this.ship.y, this.boss.x, this.boss.y));
        this.shipGlow.setPosition(this.ship.x, this.ship.y);

        this.stepBossBattle(dt, time, true);
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#16021e',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
