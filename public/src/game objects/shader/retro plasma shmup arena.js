const frag = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform float time;
uniform vec2 resolution;
uniform vec2 shipUv;

varying vec2 outTexCoord;

//  Cosine palette technique adapted from Inigo Quilez
vec3 palette (float t)
{
    vec3 a = vec3(0.45, 0.28, 0.55);
    vec3 b = vec3(0.48, 0.42, 0.45);
    vec3 c = vec3(1.0, 1.0, 1.0);
    vec3 d = vec3(0.05, 0.35, 0.65);
    return a + b * cos(6.28318 * (c * t + d));
}

void main ()
{
    vec2 uv = outTexCoord;
    vec2 p = (uv - 0.5) * vec2(resolution.x / resolution.y, 1.0) * 3.4;

    //  Classic demoscene multi-sine interference plasma
    float v1 = sin(p.x * 2.1 + time * 1.45);
    float v2 = sin(p.y * 2.3 - time * 1.15);
    float v3 = sin((p.x + p.y) * 1.7 + time * 0.95);

    vec2 c1 = p + vec2(sin(time * 0.72) * 1.6, cos(time * 0.58) * 1.2);
    vec2 c2 = p - vec2(cos(time * 0.63) * 1.5, sin(time * 0.81) * 1.3);
    float v4 = sin(length(c1) * 3.6 - time * 2.2);
    float v5 = sin(length(c2) * 3.1 + time * 1.85);

    float wave = (v1 + v2 + v3 + v4 + v5) * 0.2;
    vec3 col = palette(wave * 0.65 + time * 0.08);

    //  Subtle iridescent interference contour lines
    float contour = smoothstep(0.92, 0.99, abs(sin(wave * 9.0)));
    col += vec3(0.25, 0.45, 0.60) * contour * 0.35;

    //  Interactive distortion ripple around the player ship
    vec2 shipDelta = (uv - shipUv) * vec2(resolution.x / resolution.y, 1.0);
    float shipDist = length(shipDelta);
    float shipRing = sin(shipDist * 42.0 - time * 8.0) * exp(-shipDist * 7.5);
    col += vec3(0.15, 0.85, 1.0) * max(shipRing, 0.0) * 0.45;
    col += vec3(0.12, 0.55, 0.95) * exp(-shipDist * 9.0) * 0.25;

    //  Keep contrast dark enough for crisp bullet-hell readability
    float vignette = 1.0 - smoothstep(0.42, 1.05, length(uv - 0.5) * 1.35);
    col *= (0.48 + 0.34 * vignette);

    //  Subtle arcade CRT scanlines
    float scan = 0.94 + 0.06 * sin(uv.y * resolution.y * 1.5);
    col *= scan;

    gl_FragColor = vec4(col, 1.0);
}
`;

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('ship', 'assets/sprites/shmup-ship2.png');
        this.load.image('orbRed', 'assets/sprites/orb-red.png');
        this.load.image('orbBlue', 'assets/sprites/orb-blue.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.autoDemo = true;
        this.shipTarget = new Phaser.Math.Vector2(180, 300);
        this.shipUv = [ 0.225, 0.5 ];
        this.patternTimer = 0;
        this.patternPhase = 0;
        this.fireCooldown = 0;

        //  Full-screen retro demoscene plasma backdrop
        this.shader = this.add.shader({
            name: 'RetroPlasmaArena',
            fragmentSource: frag,
            initialUniforms: {
                resolution: [ 800, 600 ],
                shipUv: [ 0.225, 0.5 ]
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('shipUv', this.shipUv);
            }
        }, 400, 300, 800, 600);

        //  Thruster trail behind shmup-ship2 (which faces RIGHT)
        this.thruster = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'white' ],
            lifespan: { min: 180, max: 340 },
            speedX: { min: -170, max: -90 },
            speedY: { min: -24, max: 24 },
            scale: { start: 0.24, end: 0 },
            alpha: { start: 0.85, end: 0 },
            blendMode: 'ADD',
            frequency: 22
        });

        this.hitSparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'red', 'white' ],
            lifespan: { min: 180, max: 360 },
            speed: { min: 60, max: 190 },
            scale: { start: 0.28, end: 0 },
            alpha: { start: 0.95, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Emitter core glow on the right side of the arena
        this.coreGlow = this.add.image(620, 300, 'flares', 'red').setScale(1.15).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.75);
        this.coreInner = this.add.image(620, 300, 'flares', 'white').setScale(0.5).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.9);

        //  Orb bullet pool and player shot pool
        this.orbs = [];
        this.shots = [];

        //  Player ship
        this.ship = this.add.image(180, 300, 'ship').setScale(1.55);

        //  Pre-warm bullet-hell rings so the arena looks vivid immediately on frame 1
        for (let step = 0; step < 36; step++)
        {
            this.stepArena(0.08, step * 80, false);
        }

        //  Pointer & keyboard interaction
        this.keys = this.input.keyboard.addKeys('UP,DOWN,LEFT,RIGHT,W,A,S,D,SPACE');

        this.input.on('pointermove', (pointer) =>
        {
            this.autoDemo = false;
            this.shipTarget.set(
                Phaser.Math.Clamp(pointer.x, 48, 752),
                Phaser.Math.Clamp(pointer.y, 58, 542)
            );
        });

        this.input.on('pointerdown', (pointer) =>
        {
            this.autoDemo = false;
            this.shipTarget.set(
                Phaser.Math.Clamp(pointer.x, 48, 752),
                Phaser.Math.Clamp(pointer.y, 58, 542)
            );
            this.fireShotSpread();
        });

        //  HUD title and control hint
        this.add.text(400, 24, 'Retro Plasma Shmup Arena', {
            fontFamily: 'monospace',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#1c0533',
            strokeThickness: 5
        }).setOrigin(0.5);

        this.add.text(400, 572, 'Move Pointer or Arrow / WASD keys to weave  •  Click / Space to fire plasma burst', {
            fontFamily: 'monospace',
            fontSize: '14px',
            color: '#b8f3ff',
            stroke: '#16042a',
            strokeThickness: 4
        }).setOrigin(0.5);
    }

    spawnOrbRing (cx, cy, count, speed, baseAngle, isRed, curve)
    {
        const key = isRed ? 'orbRed' : 'orbBlue';
        const step = (Math.PI * 2) / count;

        for (let i = 0; i < count; i++)
        {
            const angle = baseAngle + i * step;
            const sprite = this.add.image(cx, cy, key).setScale(0.86);
            this.orbs.push({
                sprite: sprite,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                curve: curve
            });
        }
    }

    fireShotSpread ()
    {
        const angles = [ -0.14, 0, 0.14 ];
        for (let i = 0; i < angles.length; i++)
        {
            const a = angles[i];
            const bolt = this.add.image(this.ship.x + 26, this.ship.y, 'flares', 'blue')
                .setScale(0.32)
                .setBlendMode(Phaser.BlendModes.ADD);

            this.shots.push({
                sprite: bolt,
                vx: Math.cos(a) * 560,
                vy: Math.sin(a) * 560
            });
        }
    }

    stepArena (dt, elapsedMs, allowAutoFire)
    {
        //  Move bullet emitter core along a graceful figure-eight on the right half
        const coreX = 595 + Math.sin(elapsedMs * 0.0011) * 75;
        const coreY = 300 + Math.sin(elapsedMs * 0.0022) * 140;
        this.coreGlow.setPosition(coreX, coreY).setScale(1.05 + Math.sin(elapsedMs * 0.008) * 0.18);
        this.coreInner.setPosition(coreX, coreY);

        //  Emit alternating geometric rings of red and blue orbs
        this.patternTimer += dt;
        if (this.patternTimer >= 0.44)
        {
            this.patternTimer -= 0.44;
            const isRed = (this.patternPhase % 2 === 0);
            const count = isRed ? 14 : 10;
            const speed = isRed ? 175 : 215;
            const curve = isRed ? 0.24 : -0.30;
            this.spawnOrbRing(coreX, coreY, count, speed, this.patternPhase * 0.34, isRed, curve);
            this.patternPhase++;
        }

        //  Update orbs with slight spiral curvature
        for (let i = this.orbs.length - 1; i >= 0; i--)
        {
            const orb = this.orbs[i];
            const c = Math.cos(orb.curve * dt);
            const s = Math.sin(orb.curve * dt);
            const nvx = orb.vx * c - orb.vy * s;
            const nvy = orb.vx * s + orb.vy * c;
            orb.vx = nvx;
            orb.vy = nvy;

            orb.sprite.x += orb.vx * dt;
            orb.sprite.y += orb.vy * dt;

            if (orb.sprite.x < -30 || orb.sprite.x > 830 || orb.sprite.y < -30 || orb.sprite.y > 630)
            {
                orb.sprite.destroy();
                this.orbs.splice(i, 1);
            }
        }

        //  Update player plasma bolts and check orb collisions
        for (let i = this.shots.length - 1; i >= 0; i--)
        {
            const shot = this.shots[i];
            shot.sprite.x += shot.vx * dt;
            shot.sprite.y += shot.vy * dt;

            let hit = false;
            for (let j = this.orbs.length - 1; j >= 0; j--)
            {
                const orb = this.orbs[j];
                const dx = shot.sprite.x - orb.sprite.x;
                const dy = shot.sprite.y - orb.sprite.y;
                if (dx * dx + dy * dy < 28 * 28)
                {
                    this.hitSparks.explode(8, orb.sprite.x, orb.sprite.y);
                    orb.sprite.destroy();
                    this.orbs.splice(j, 1);
                    hit = true;
                    break;
                }
            }

            if (hit || shot.sprite.x > 830 || shot.sprite.y < -20 || shot.sprite.y > 620)
            {
                shot.sprite.destroy();
                this.shots.splice(i, 1);
            }
        }

        //  Occasional auto-fire during demo mode
        if (allowAutoFire && this.autoDemo)
        {
            this.fireCooldown -= dt;
            if (this.fireCooldown <= 0)
            {
                this.fireCooldown = 1.15;
                this.fireShotSpread();
            }
        }
    }

    update (time, delta)
    {
        const dt = Math.min(delta / 1000, 0.05);

        //  Keyboard movement check
        const moveX = ((this.keys.RIGHT.isDown || this.keys.D.isDown) ? 1 : 0) - ((this.keys.LEFT.isDown || this.keys.A.isDown) ? 1 : 0);
        const moveY = ((this.keys.DOWN.isDown || this.keys.S.isDown) ? 1 : 0) - ((this.keys.UP.isDown || this.keys.W.isDown) ? 1 : 0);

        if (moveX !== 0 || moveY !== 0)
        {
            this.autoDemo = false;
            this.shipTarget.x = Phaser.Math.Clamp(this.shipTarget.x + moveX * 360 * dt, 48, 752);
            this.shipTarget.y = Phaser.Math.Clamp(this.shipTarget.y + moveY * 360 * dt, 58, 542);
        }

        if (this.keys.SPACE.isDown)
        {
            this.autoDemo = false;
            this.fireCooldown -= dt;
            if (this.fireCooldown <= 0)
            {
                this.fireCooldown = 0.22;
                this.fireShotSpread();
            }
        }

        //  Auto-demo smoothly weaves through bullet-hell rings
        if (this.autoDemo)
        {
            let targetX = 185 + Math.sin(time * 0.0017) * 85;
            let targetY = 300 + Math.cos(time * 0.0023) * 145;

            //  Subtle orb avoidance nudge
            for (let i = 0; i < this.orbs.length; i++)
            {
                const orb = this.orbs[i].sprite;
                const dx = this.ship.x - orb.x;
                const dy = this.ship.y - orb.y;
                const distSq = dx * dx + dy * dy;
                if (distSq < 95 * 95 && distSq > 1)
                {
                    const inv = 1 / Math.sqrt(distSq);
                    targetX += dx * inv * 38;
                    targetY += dy * inv * 38;
                }
            }

            this.shipTarget.set(
                Phaser.Math.Clamp(targetX, 68, 360),
                Phaser.Math.Clamp(targetY, 72, 528)
            );
        }

        const prevY = this.ship.y;
        this.ship.x = Phaser.Math.Linear(this.ship.x, this.shipTarget.x, Math.min(1, dt * 10));
        this.ship.y = Phaser.Math.Linear(this.ship.y, this.shipTarget.y, Math.min(1, dt * 10));
        const vy = (this.ship.y - prevY) / Math.max(dt, 0.001);
        this.ship.setRotation(Phaser.Math.Clamp(vy * 0.00075, -0.28, 0.28));

        this.thruster.setPosition(this.ship.x - 28, this.ship.y);
        this.shipUv[0] = this.ship.x / 800;
        this.shipUv[1] = 1 - (this.ship.y / 600);

        this.stepArena(dt, time, true);
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#120426',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
