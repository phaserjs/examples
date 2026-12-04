//  Layered emerald twilight mist and volumetric moonlight shafts shader
//  with an animated patrolling knight and drifting fireflies.
//  GLSL noise uses classic 2D value noise and fractional Brownian motion (fBM).

const fragmentShader = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform float time;
uniform vec2 resolution;
uniform vec2 moonPos;
uniform vec2 knightUv;
uniform float pulse;

varying vec2 outTexCoord;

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

float fbm (vec2 p)
{
    float value = 0.0;
    float amp = 0.5;
    mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);

    for (int i = 0; i < 5; i++)
    {
        value += amp * valueNoise(p);
        p = rot * p * 2.04 + vec2(11.3, 7.7);
        amp *= 0.5;
    }

    return value;
}

float treeLayer (vec2 uv, float freq, float offset, float baseHeight, float amp)
{
    float x = uv.x * freq + offset;
    float trunks = smoothstep(0.62, 0.96, sin(x * 3.14159) * 0.5 + 0.5);
    float crown = fbm(vec2(x * 0.75, offset * 0.3)) * amp;
    float canopy = baseHeight + crown + trunks * 0.06;
    return smoothstep(canopy + 0.012, canopy - 0.012, uv.y);
}

void main ()
{
    vec2 uv = outTexCoord;
    float aspect = resolution.x / resolution.y;
    vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);
    vec2 moonP = vec2((moonPos.x - 0.5) * aspect, moonPos.y - 0.5);

    //  Deep twilight emerald sky gradient
    vec3 skyTop = vec3(0.02, 0.07, 0.11);
    vec3 skyMid = vec3(0.04, 0.16, 0.17);
    vec3 skyLow = vec3(0.06, 0.24, 0.19);
    vec3 col = mix(skyLow, skyMid, smoothstep(0.12, 0.58, uv.y));
    col = mix(col, skyTop, smoothstep(0.55, 1.0, uv.y));

    //  Subtle twilight stars in the upper canopy clearing
    vec2 starGrid = floor(uv * vec2(90.0, 68.0));
    vec2 starCell = fract(uv * vec2(90.0, 68.0)) - 0.5;
    float starSeed = hash21(starGrid);
    float starTwinkle = 0.55 + 0.45 * sin(time * (1.8 + starSeed * 3.2) + starSeed * 30.0);
    float star = step(0.982, starSeed) * smoothstep(0.24, 0.02, length(starCell)) * starTwinkle;
    col += vec3(0.65, 0.95, 0.88) * star * smoothstep(0.45, 0.92, uv.y);

    //  Moon disc and soft atmospheric halo
    float moonDist = length(p - moonP);
    float moonDisc = smoothstep(0.088, 0.078, moonDist);
    float moonHalo = exp(-moonDist * 3.2) * 0.55 + exp(-moonDist * 9.0) * 0.45;
    col += vec3(0.42, 0.82, 0.72) * moonHalo * 0.65;
    col = mix(col, vec3(0.90, 0.99, 0.95), moonDisc * 0.92);

    //  Distant forest silhouette ridge
    float farTrees = treeLayer(uv, 9.0, 1.4, 0.34, 0.24);
    col = mix(col, vec3(0.025, 0.10, 0.095), farTrees * 0.82);

    //  Drifting background emerald mist
    float mistFar = fbm(vec2(uv.x * 3.2 - time * 0.05, uv.y * 2.4 + 1.2));
    float mistBandFar = smoothstep(0.68, 0.16, uv.y) * smoothstep(0.25, 0.85, mistFar);
    col += vec3(0.08, 0.34, 0.27) * mistBandFar * 0.42;

    //  Midground ancient tree trunks and leafy canopy framing
    float midTrunks = smoothstep(0.78, 0.86, sin(uv.x * 23.0 + 0.6) * 0.5 + 0.5);
    midTrunks *= smoothstep(0.88, 0.22, uv.y);
    float midCanopy = smoothstep(0.62, 0.84, uv.y + fbm(vec2(uv.x * 5.0, 2.3)) * 0.24);
    float midForest = clamp(max(midTrunks * 0.85, midCanopy * 0.78), 0.0, 1.0);
    col = mix(col, vec3(0.015, 0.065, 0.06), midForest * 0.78);

    //  Soft volumetric moonlight shafts slanting through canopy gaps
    vec2 toMoon = p - moonP;
    float rayAngle = atan(toMoon.y, toMoon.x);
    float shaftPattern = sin(rayAngle * 14.0 + fbm(vec2(rayAngle * 3.0, time * 0.08)) * 3.2) * 0.5 + 0.5;
    shaftPattern = pow(shaftPattern, 2.4);
    float shaftPattern2 = sin(rayAngle * 23.0 - time * 0.15) * 0.5 + 0.5;
    shaftPattern2 = pow(shaftPattern2, 3.0);
    float radialFade = exp(-moonDist * 1.15) * smoothstep(0.06, 0.92, uv.y);
    float canopyMask = 1.0 - midCanopy * 0.45;
    float shafts = (shaftPattern * 0.65 + shaftPattern2 * 0.35) * radialFade * canopyMask;
    col += vec3(0.32, 0.86, 0.68) * shafts * (0.58 + pulse * 0.25);

    //  Mossy glade floor at the bottom
    float floorEdge = 0.175 + 0.012 * sin(uv.x * 11.0) + 0.008 * fbm(vec2(uv.x * 7.0, 4.1));
    float groundMask = smoothstep(floorEdge + 0.018, floorEdge - 0.012, uv.y);
    vec3 mossCol = mix(vec3(0.015, 0.055, 0.045), vec3(0.07, 0.24, 0.16), smoothstep(0.02, floorEdge, uv.y));
    float mossTex = fbm(vec2(uv.x * 18.0, uv.y * 14.0));
    mossCol += vec3(0.04, 0.15, 0.09) * mossTex * 0.55;
    col = mix(col, mossCol, groundMask);

    //  Warm-emerald ground glow beneath the patrolling knight
    vec2 kDist = vec2((uv.x - knightUv.x) * aspect, uv.y - knightUv.y);
    float knightGlow = exp(-length(kDist) * 5.2);
    col += vec3(0.18, 0.58, 0.42) * knightGlow * (0.28 + pulse * 0.35);

    //  Layered foreground rolling twilight mist along the glade floor
    float mistNear1 = fbm(vec2(uv.x * 4.4 + time * 0.09, uv.y * 3.6 - time * 0.02));
    float mistNear2 = fbm(vec2(uv.x * 6.5 - time * 0.13, uv.y * 4.2 + 3.7));
    float lowMist = smoothstep(0.42, 0.05, uv.y) * smoothstep(0.32, 0.82, mistNear1 * 0.6 + mistNear2 * 0.4);
    col += vec3(0.15, 0.56, 0.44) * lowMist * 0.44;

    //  Subtle vignette framing the glade
    float vig = smoothstep(1.18, 0.28, length(p * vec2(0.85, 1.05)));
    col *= 0.72 + 0.28 * vig;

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
        this.load.atlas('knight', 'assets/animations/knight.png', 'assets/animations/knight.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.moonTarget = new Phaser.Math.Vector2(0.75, 0.80);
        this.moonCurrent = new Phaser.Math.Vector2(0.75, 0.80);
        this.pointerPos = new Phaser.Math.Vector2(400, 320);
        this.pointerActive = false;
        this.slashPulse = 0;

        this.autoPatrol = true;
        this.patrolDir = 1;
        this.patrolPause = 0;
        this.isAttacking = false;

        //  Full-screen enchanted forest mist & volumetric moonlight shader
        this.forestShader = this.add.shader({
            name: 'EnchantedForestMist',
            fragmentSource: fragmentShader,
            initialUniforms: {
                resolution: [ 800, 600 ],
                moonPos: [ 0.75, 0.80 ],
                knightUv: [ 0.35, 0.22 ],
                pulse: 0.0
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('moonPos', [ this.moonCurrent.x, this.moonCurrent.y ]);
                setUniform('knightUv', [ this.knight.x / 800, 1.0 - (this.knight.y - 40) / 600 ]);
                setUniform('pulse', this.slashPulse);
            }
        }, 400, 300, 800, 600);

        //  Create knight animations safely
        if (!this.anims.exists('knight-run'))
        {
            this.anims.create({
                key: 'knight-run',
                frames: this.anims.generateFrameNames('knight', {
                    prefix: 'run/frame',
                    start: 0,
                    end: 7,
                    zeroPad: 4
                }),
                frameRate: 11,
                repeat: -1
            });
        }

        if (!this.anims.exists('knight-idle'))
        {
            this.anims.create({
                key: 'knight-idle',
                frames: this.anims.generateFrameNames('knight', {
                    prefix: 'idle/frame',
                    start: 0,
                    end: 5,
                    zeroPad: 4
                }),
                frameRate: 7,
                repeat: -1
            });
        }

        if (!this.anims.exists('knight-attack'))
        {
            this.anims.create({
                key: 'knight-attack',
                frames: this.anims.generateFrameNames('knight', {
                    prefix: 'attack_A/frame',
                    start: 0,
                    end: 13,
                    zeroPad: 4
                }),
                frameRate: 16,
                repeat: 0
            });
        }

        //  Soft mossy shadow beneath the knight
        this.knightShadow = this.add.ellipse(270, 496, 86, 18, 0x03110c, 0.58).setDepth(3);

        //  Animated knight patrolling the moonlit glade
        this.knight = this.add.sprite(270, 498, 'knight', 'run/frame0000')
            .setOrigin(0.5, 1.0)
            .setScale(2.35)
            .setDepth(4);

        this.knight.play('knight-run', true);

        this.knight.on('animationcomplete-knight-attack', () =>
        {
            this.isAttacking = false;
            this.knight.play(this.autoPatrol ? 'knight-run' : 'knight-idle', true);
        });

        //  Drifting firefly orbs layered both behind and in front of the knight
        this.fireflies = [];
        const colors = [ 'yellow', 'green', 'white' ];

        for (let i = 0; i < 28; i++)
        {
            const baseX = Phaser.Math.Between(55, 745);
            const baseY = Phaser.Math.Between(95, 480);
            const frame = colors[i % colors.length];
            const inFront = i % 2 === 0;
            const sprite = this.add.image(baseX, baseY, 'flares', frame)
                .setBlendMode(Phaser.BlendModes.ADD)
                .setScale(Phaser.Math.FloatBetween(0.14, 0.34))
                .setAlpha(0.75)
                .setDepth(inFront ? 6 : 2);

            this.fireflies.push({
                sprite,
                homeX: baseX,
                homeY: baseY,
                x: baseX,
                y: baseY,
                phase: Phaser.Math.FloatBetween(0, Math.PI * 2),
                freqX: Phaser.Math.FloatBetween(0.35, 0.85),
                freqY: Phaser.Math.FloatBetween(0.5, 1.15),
                ampX: Phaser.Math.FloatBetween(26, 78),
                ampY: Phaser.Math.FloatBetween(18, 56),
                baseScale: sprite.scaleX
            });
        }

        //  Burst emitter for magical firefly sparks on slash or click
        this.sparkEmitter = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'green', 'white' ],
            speed: { min: 35, max: 155 },
            angle: { min: 0, max: 360 },
            scale: { start: 0.34, end: 0 },
            alpha: { start: 0.95, end: 0 },
            lifespan: { min: 650, max: 1250 },
            gravityY: -28,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(7);

        //  Keyboard controls (Scene-scoped, zero Phaser.Input.Keyboard globals)
        this.cursors = this.input.keyboard.createCursorKeys();
        this.keys = this.input.keyboard.addKeys('A,D,R');
        this.spaceKey = this.input.keyboard.addKey('SPACE');

        this.spaceKey.on('down', () =>
        {
            this.triggerSlash(this.knight.x + (this.knight.flipX ? -48 : 48), this.knight.y - 56);
        });

        this.keys.R.on('down', () =>
        {
            this.autoPatrol = true;
            this.patrolPause = 0;
        });

        //  Mouse shifts moonlight angle and summons firefly bursts on click
        this.input.on('pointermove', (pointer) =>
        {
            this.pointerActive = true;
            this.pointerPos.set(pointer.x, pointer.y);
            this.moonTarget.set(
                Phaser.Math.Clamp(pointer.x / 800, 0.12, 0.88),
                Phaser.Math.Clamp(1.0 - (pointer.y / 600) * 0.55, 0.58, 0.90)
            );
        });

        this.input.on('pointerdown', (pointer) =>
        {
            this.pointerPos.set(pointer.x, pointer.y);
            this.triggerSlash(pointer.x, pointer.y);
        });

        //  Clean HUD framing
        this.add.text(400, 24, 'Enchanted Forest Fireflies', {
            fontFamily: 'Georgia, serif',
            fontSize: '22px',
            color: '#d8fff0',
            stroke: '#041c17',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(10);

        this.add.text(400, 572, 'Move mouse: shift moonlight  |  Click / Space: slash & fireflies  |  A/D or Arrows: patrol  |  R: auto', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#a8e8d0',
            stroke: '#03130f',
            strokeThickness: 3
        }).setOrigin(0.5).setDepth(10);
    }

    triggerSlash (sparkX, sparkY)
    {
        this.slashPulse = 1.0;
        this.sparkEmitter.explode(22, sparkX, sparkY);

        if (!this.isAttacking)
        {
            this.isAttacking = true;
            this.knight.play('knight-attack', true);
        }
    }

    update (time, delta)
    {
        const dt = Math.min(delta / 1000, 0.05);
        const t = time / 1000;

        //  Smoothly glide moonlight and decay slash aura
        this.moonCurrent.x = Phaser.Math.Linear(this.moonCurrent.x, this.moonTarget.x, 1 - Math.exp(-3.5 * dt));
        this.moonCurrent.y = Phaser.Math.Linear(this.moonCurrent.y, this.moonTarget.y, 1 - Math.exp(-3.5 * dt));
        this.slashPulse = Math.max(0, this.slashPulse - dt * 1.4);

        //  Check manual movement input
        const moveLeft = this.cursors.left.isDown || this.keys.A.isDown;
        const moveRight = this.cursors.right.isDown || this.keys.D.isDown;

        if (moveLeft || moveRight)
        {
            this.autoPatrol = false;
        }

        const speed = 135;

        if (!this.isAttacking)
        {
            if (this.autoPatrol)
            {
                if (this.patrolPause > 0)
                {
                    this.patrolPause -= dt;
                    this.knight.play('knight-idle', true);
                }
                else
                {
                    this.knight.x += this.patrolDir * speed * 0.85 * dt;
                    this.knight.setFlipX(this.patrolDir < 0);
                    this.knight.play('knight-run', true);

                    if (this.knight.x >= 655)
                    {
                        this.knight.x = 655;
                        this.patrolDir = -1;
                        this.patrolPause = 0.7;
                    }
                    else if (this.knight.x <= 145)
                    {
                        this.knight.x = 145;
                        this.patrolDir = 1;
                        this.patrolPause = 0.7;
                    }
                }
            }
            else if (moveLeft)
            {
                this.knight.x = Math.max(80, this.knight.x - speed * dt);
                this.knight.setFlipX(true);
                this.knight.play('knight-run', true);
            }
            else if (moveRight)
            {
                this.knight.x = Math.min(720, this.knight.x + speed * dt);
                this.knight.setFlipX(false);
                this.knight.play('knight-run', true);
            }
            else
            {
                this.knight.play('knight-idle', true);
            }
        }

        this.knightShadow.setPosition(this.knight.x, 496);

        //  Update drifting firefly orbs with gentle attraction toward the pointer
        for (let i = 0; i < this.fireflies.length; i++)
        {
            const f = this.fireflies[i];
            let targetX = f.homeX + Math.sin(t * f.freqX + f.phase) * f.ampX;
            let targetY = f.homeY + Math.cos(t * f.freqY + f.phase * 1.3) * f.ampY;

            if (this.pointerActive)
            {
                const dx = this.pointerPos.x - targetX;
                const dy = this.pointerPos.y - targetY;
                const dist = Math.hypot(dx, dy);

                if (dist < 220)
                {
                    const pull = (1 - dist / 220) * 0.42;
                    targetX += dx * pull;
                    targetY += dy * pull;
                }
            }

            f.x = Phaser.Math.Linear(f.x, targetX, 1 - Math.exp(-2.8 * dt));
            f.y = Phaser.Math.Linear(f.y, targetY, 1 - Math.exp(-2.8 * dt));

            const pulseWave = 0.55 + 0.45 * Math.sin(t * 2.6 + f.phase * 2.1);
            f.sprite.setPosition(f.x, f.y);
            f.sprite.setScale(f.baseScale * (0.72 + pulseWave * 0.48));
            f.sprite.setAlpha(0.32 + pulseWave * 0.62);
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
