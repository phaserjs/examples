const frag = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform float time;
uniform vec2 resolution;
uniform vec2 runnerUv;

varying vec2 outTexCoord;

float hash11 (float p)
{
    p = fract(p * 0.1031);
    p *= p + 33.33;
    p *= p + p;
    return fract(p);
}

float hash21 (vec2 p)
{
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.5);
    return fract(p.x * p.y);
}

//  Procedural 5x5 matrix glyph pattern inside each character cell
float matrixGlyph (vec2 cellUv, float seed)
{
    vec2 margin = step(vec2(0.14), cellUv) * step(cellUv, vec2(0.86));
    float inBox = margin.x * margin.y;

    vec2 sub = floor(((cellUv - 0.14) / 0.72) * 5.0);
    float bit = hash21(sub + vec2(floor(seed * 64.0), floor(seed * 19.0)));

    //  Ensure dense readable digital stroke clusters
    float pixelOn = step(0.46, bit);
    float strokeBias = step(0.35, hash21(vec2(sub.x, floor(seed * 37.0)))) * step(1.0, sub.y) * step(sub.y, 3.0);
    return inBox * max(pixelOn, strokeBias * 0.85);
}

vec3 rainLayer (vec2 uv, float cols, float rows, float speedScale, float seedOffset)
{
    //  Convert bottom-up outTexCoord.y to top-down stream coordinate
    float yDown = 1.0 - uv.y;
    vec2 grid = vec2(uv.x * cols, yDown * rows);
    vec2 cellId = floor(grid);
    vec2 cellUv = fract(grid);

    float colSeed = hash11(cellId.x * 1.37 + seedOffset);
    float colSpeed = (4.5 + colSeed * 9.5) * speedScale;
    float streamLen = 10.0 + hash11(cellId.x * 2.91 + seedOffset) * 16.0;
    float cycle = rows + streamLen + 6.0;

    float headPos = mod(time * colSpeed + colSeed * 48.0, cycle) - 3.0;
    float distBehindHead = headPos - cellId.y;

    if (distBehindHead < 0.0 || distBehindHead > streamLen)
    {
        return vec3(0.0);
    }

    float tailFade = pow(max(1.0 - distBehindHead / streamLen, 0.0001), 1.85);
    float headMask = smoothstep(1.35, 0.0, distBehindHead);

    //  Morphing character index per cell over stepped time
    float charTick = floor(time * (4.0 + colSeed * 6.0) + hash21(cellId + seedOffset) * 23.0);
    float glyphSeed = hash21(vec2(cellId.x + seedOffset, cellId.y + charTick));
    float glyph = matrixGlyph(cellUv, glyphSeed);

    vec3 tailCol = vec3(0.04, 0.82, 0.36) * tailFade;
    vec3 headCol = vec3(0.84, 1.0, 0.90) * headMask * 1.45;

    //  Soft glow halo behind bright column heads
    float glow = exp(-length(cellUv - 0.5) * 3.8) * headMask * 0.42;
    return (tailCol + headCol) * glyph + vec3(0.18, 0.95, 0.52) * glow;
}

void main ()
{
    vec2 uv = outTexCoord;

    //  Deep cybernetic emerald-black backdrop
    vec3 col = mix(vec3(0.01, 0.05, 0.03), vec3(0.0, 0.015, 0.01), uv.y);

    //  Subtle background perspective circuit grid glow near bottom
    float floorGlow = exp(-uv.y * 5.5) * 0.24;
    col += vec3(0.02, 0.42, 0.20) * floorGlow;

    //  Far dim matrix code layer + bright foreground matrix code rain
    vec3 farRain = rainLayer(uv + vec2(0.13, 0.0), 68.0, 44.0, 0.62, 11.7) * 0.42;
    vec3 midRain = rainLayer(uv + vec2(0.41, 0.0), 46.0, 30.0, 0.92, 47.3) * 0.72;
    vec3 nearRain = rainLayer(uv, 32.0, 22.0, 1.25, 83.9) * 1.05;
    col += farRain + midRain + nearRain;

    //  Subtle emerald energy aura following the sprinting knight
    vec2 dRunner = (uv - runnerUv) * vec2(resolution.x / resolution.y, 1.0);
    float runnerAura = exp(-length(dRunner) * 6.5);
    col += vec3(0.08, 0.78, 0.44) * runnerAura * 0.36;

    //  Crisp CRT monitor scanlines & gentle edge vignette
    float scan = 0.92 + 0.08 * sin(uv.y * resolution.y * 1.6);
    float vig = 1.0 - smoothstep(0.48, 1.12, length(uv - 0.5) * 1.35);
    col *= scan * (0.58 + 0.42 * vig);

    gl_FragColor = vec4(col, 1.0);
}
`;

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.atlas('knight', 'assets/animations/knight.png', 'assets/animations/knight.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.autoDemo = true;
        this.scrollSpeed = 270;
        this.runnerUv = [ 0.28, 0.28 ];
        this.velY = 0;
        this.jumpsRemaining = 2;
        this.onGround = true;
        this.strideTimer = 0;

        //  Full-screen cascading emerald Matrix code rain shader
        this.shader = this.add.shader({
            name: 'CyberMatrixRain',
            fragmentSource: frag,
            initialUniforms: {
                resolution: [ 800, 600 ],
                runnerUv: [ 0.28, 0.28 ]
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('runnerUv', this.runnerUv);
            }
        }, 400, 300, 800, 600);

        //  Glowing emerald cyber platforms
        this.platformGraphics = this.add.graphics();
        this.platforms = [
            { x: 0, y: 452, w: 360, tier: 0 },
            { x: 430, y: 392, w: 260, tier: 1 },
            { x: 760, y: 452, w: 310, tier: 0 },
            { x: 1140, y: 368, w: 250, tier: 1 }
        ];

        //  Create knight running animation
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
                frameRate: 14,
                repeat: -1
            });
        }

        //  Boot flare sparks & landing burst particles
        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'green', 'white' ],
            lifespan: { min: 220, max: 460 },
            speedX: { min: -210, max: -75 },
            speedY: { min: -130, max: -20 },
            gravityY: 320,
            scale: { start: 0.24, end: 0 },
            alpha: { start: 0.9, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.jumpBurst = this.add.particles(0, 0, 'flares', {
            frame: [ 'green', 'white', 'yellow' ],
            lifespan: { min: 240, max: 480 },
            speed: { min: 65, max: 195 },
            scale: { start: 0.30, end: 0 },
            alpha: { start: 0.95, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Animated cyber knight runner
        this.knight = this.add.sprite(220, 452, 'knight', 'run/frame0000')
            .setOrigin(0.5, 1)
            .setScale(1.85);
        this.knight.play('knight-run');

        //  Keyboard & click controls using scene Key 'down' events
        this.keys = this.input.keyboard.addKeys('LEFT,RIGHT,UP,A,D,W,SPACE');

        const onJumpInput = () =>
        {
            this.autoDemo = false;
            this.tryJump();
        };

        this.keys.SPACE.on('down', onJumpInput);
        this.keys.UP.on('down', onJumpInput);
        this.keys.W.on('down', onJumpInput);
        this.input.on('pointerdown', onJumpInput);

        //  HUD title and controls
        this.add.text(400, 24, 'Cyber Matrix Rain Runner', {
            fontFamily: 'monospace',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#d8ffe8',
            stroke: '#021b0d',
            strokeThickness: 5
        }).setOrigin(0.5);

        this.add.text(400, 572, 'Click or Space / Up / W to jump (double-jump enabled)  •  Left / Right to shift', {
            fontFamily: 'monospace',
            fontSize: '14px',
            color: '#88ffbe',
            stroke: '#021b0d',
            strokeThickness: 4
        }).setOrigin(0.5);
    }

    tryJump ()
    {
        if (this.jumpsRemaining > 0)
        {
            const isDouble = !this.onGround;
            this.velY = isDouble ? -540 : -610;
            this.onGround = false;
            this.jumpsRemaining--;
            this.jumpBurst.explode(isDouble ? 14 : 9, this.knight.x, this.knight.y - 6);
        }
    }

    update (time, delta)
    {
        const dt = Math.min(delta / 1000, 0.05);

        //  Horizontal position adjustment
        const moveX = ((this.keys.RIGHT.isDown || this.keys.D.isDown) ? 1 : 0) - ((this.keys.LEFT.isDown || this.keys.A.isDown) ? 1 : 0);
        if (moveX !== 0)
        {
            this.autoDemo = false;
            this.knight.x = Phaser.Math.Clamp(this.knight.x + moveX * 260 * dt, 110, 540);
        }

        //  Scroll glowing cyber platforms leftward and recycle off-screen decks
        let rightmost = 0;
        for (let i = 0; i < this.platforms.length; i++)
        {
            const p = this.platforms[i];
            p.x -= this.scrollSpeed * dt;
            if (p.x + p.w > rightmost)
            {
                rightmost = p.x + p.w;
            }
        }

        for (let i = 0; i < this.platforms.length; i++)
        {
            const p = this.platforms[i];
            if (p.x + p.w < -60)
            {
                const gap = Phaser.Math.Between(70, 120);
                p.x = rightmost + gap;
                p.w = Phaser.Math.Between(230, 360);
                p.tier = (p.tier === 0) ? 1 : 0;
                p.y = (p.tier === 0) ? 452 : Phaser.Math.Between(368, 404);
                rightmost = p.x + p.w;
            }
        }

        //  Auto-demo cleanly leaps across gaps or up onto higher cyber decks
        if (this.autoDemo && this.onGround)
        {
            const lookAheadX = this.knight.x + 56;
            let hasSupportAhead = false;
            let higherAhead = false;

            for (let i = 0; i < this.platforms.length; i++)
            {
                const p = this.platforms[i];
                if (lookAheadX >= p.x && lookAheadX <= p.x + p.w && Math.abs(p.y - this.knight.y) < 18)
                {
                    hasSupportAhead = true;
                }
                if (this.knight.x + 95 >= p.x && this.knight.x + 15 <= p.x + p.w && p.y < this.knight.y - 30)
                {
                    higherAhead = true;
                }
            }

            if (!hasSupportAhead || higherAhead)
            {
                this.tryJump();
            }
        }

        //  Vertical gravity and one-way cyber platform landing
        const prevY = this.knight.y;
        this.velY += 1520 * dt;
        this.knight.y += this.velY * dt;

        const wasOnGround = this.onGround;
        this.onGround = false;

        if (this.velY >= 0)
        {
            for (let i = 0; i < this.platforms.length; i++)
            {
                const p = this.platforms[i];
                if (this.knight.x + 18 >= p.x && this.knight.x - 18 <= p.x + p.w)
                {
                    if (prevY <= p.y + 10 && this.knight.y >= p.y)
                    {
                        this.knight.y = p.y;
                        this.velY = 0;
                        this.onGround = true;
                        this.jumpsRemaining = 2;

                        if (!wasOnGround)
                        {
                            this.sparks.explode(10, this.knight.x, p.y - 2);
                        }
                        break;
                    }
                }
            }
        }

        //  Safety rescue beam if the player drops into a gap
        if (this.knight.y > 548)
        {
            this.knight.y = 330;
            this.velY = -280;
            this.jumpsRemaining = 2;
            this.jumpBurst.explode(16, this.knight.x, this.knight.y);
        }

        //  Kick up bright flare sparks with every sprinting stride
        if (this.onGround)
        {
            this.strideTimer += dt;
            if (this.strideTimer >= 0.11)
            {
                this.strideTimer = 0;
                this.sparks.explode(2, this.knight.x - 10, this.knight.y - 3);
            }
            this.knight.setRotation(0);
        }
        else
        {
            this.knight.setRotation(Phaser.Math.Clamp(this.velY * 0.00032, -0.18, 0.18));
        }

        //  Sync runner aura uniform with knight position
        this.runnerUv[0] = this.knight.x / 800;
        this.runnerUv[1] = 1 - ((this.knight.y - 44) / 600);

        this.drawCyberPlatforms(time);
    }

    drawCyberPlatforms (time)
    {
        const g = this.platformGraphics;
        g.clear();

        const pulse = 0.72 + 0.28 * Math.sin(time * 0.006);

        for (let i = 0; i < this.platforms.length; i++)
        {
            const p = this.platforms[i];

            //  Soft emerald under-glow
            g.fillStyle(0x00ff77, 0.14 * pulse);
            g.fillRoundedRect(p.x - 6, p.y - 4, p.w + 12, 26, 6);

            //  Dark translucent cyber deck body
            g.fillStyle(0x032615, 0.88);
            g.fillRoundedRect(p.x, p.y, p.w, 16, 4);

            //  Glowing neon top energy rail
            g.fillStyle(0x28ff8c, 0.95);
            g.fillRect(p.x + 2, p.y, p.w - 4, 3);

            //  Crisp white-mint highlight edge
            g.fillStyle(0xd8ffe8, 0.9);
            g.fillRect(p.x + 6, p.y + 1, p.w - 12, 1);

            //  Digital circuit notches along the platform face
            g.fillStyle(0x00e86e, 0.65);
            for (let tx = p.x + 18; tx < p.x + p.w - 18; tx += 36)
            {
                g.fillRect(tx, p.y + 7, 16, 3);
            }

            //  Side neon end-cap accents
            g.lineStyle(2, 0x22ff88, 0.85);
            g.strokeRoundedRect(p.x, p.y, p.w, 16, 4);
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#010b05',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
