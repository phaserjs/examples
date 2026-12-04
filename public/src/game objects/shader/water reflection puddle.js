class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.waterLine = 380;
        this.reflTex = null;
        this.waterShader = null;
        this.cavernBg = null;
        this.knight = null;
        this.candleLeft = null;
        this.candleRight = null;
        this.flameGlowLeft = null;
        this.flameGlowRight = null;
        this.flameEmitterLeft = null;
        this.flameEmitterRight = null;
        this.ripples = [
            { x: 0.35, y: 0.68, strength: 0.75 },
            { x: 0.68, y: 0.52, strength: 0.0 },
            { x: 0.50, y: 0.40, strength: 0.0 }
        ];
        this.rippleCursor = 1;
        this.dropTimer = 0;
        this.autoPatrol = true;
        this.knightDir = 1;
        this.knightTargetX = null;
        this.attackTimer = 0;
        this.cursors = null;
        this.keys = null;
    }

    preload ()
    {
        this.load.image('cavern', 'assets/skies/cavern1.png');
        this.load.image('skullcandle', 'assets/sprites/skullcandle.png');
        this.load.atlas('knight', 'assets/animations/knight.png', 'assets/animations/knight.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Upper cavern grotto backdrop
        this.cavernBg = this.add.image(400, 300, 'cavern').setDepth(0);

        //  Register knight animations safely
        if (!this.anims.exists('puddle-knight-run'))
        {
            this.anims.create({
                key: 'puddle-knight-run',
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

        if (!this.anims.exists('puddle-knight-idle'))
        {
            this.anims.create({
                key: 'puddle-knight-idle',
                frames: this.anims.generateFrameNames('knight', {
                    prefix: 'idle/frame',
                    start: 0,
                    end: 5,
                    zeroPad: 4
                }),
                frameRate: 8,
                repeat: -1
            });
        }

        if (!this.anims.exists('puddle-knight-attack'))
        {
            this.anims.create({
                key: 'puddle-knight-attack',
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

        //  Glowing skullcandle props flanking the shoreline bank
        this.candleLeft = this.add.image(165, this.waterLine - 2, 'skullcandle')
            .setOrigin(0.5, 1.0)
            .setScale(1.15)
            .setDepth(4);

        this.candleRight = this.add.image(635, this.waterLine - 2, 'skullcandle')
            .setOrigin(0.5, 1.0)
            .setScale(1.15)
            .setFlipX(true)
            .setDepth(4);

        //  Warm flickering flame halos above each skullcandle (also captured in reflection)
        this.flameGlowLeft = this.add.image(165, this.waterLine - 102, 'flares', 'yellow')
            .setBlendMode(Phaser.BlendModes.ADD)
            .setScale(0.75)
            .setAlpha(0.8)
            .setDepth(5);

        this.flameGlowRight = this.add.image(635, this.waterLine - 102, 'flares', 'yellow')
            .setBlendMode(Phaser.BlendModes.ADD)
            .setScale(0.75)
            .setAlpha(0.8)
            .setDepth(5);

        this.flameEmitterLeft = this.add.particles(165, this.waterLine - 102, 'flares', {
            frame: [ 'yellow', 'red' ],
            speedY: { min: -42, max: -18 },
            speedX: { min: -10, max: 10 },
            scale: { start: 0.24, end: 0.0 },
            alpha: { start: 0.85, end: 0.0 },
            lifespan: 460,
            frequency: 55,
            blendMode: 'ADD'
        }).setDepth(6);

        this.flameEmitterRight = this.add.particles(635, this.waterLine - 102, 'flares', {
            frame: [ 'yellow', 'red' ],
            speedY: { min: -42, max: -18 },
            speedX: { min: -10, max: 10 },
            scale: { start: 0.24, end: 0.0 },
            alpha: { start: 0.85, end: 0.0 },
            lifespan: 460,
            frequency: 55,
            blendMode: 'ADD'
        }).setDepth(6);

        //  Animated knight standing and patrolling beside the pool
        this.knight = this.add.sprite(380, this.waterLine + 2, 'knight', 'run/frame0000')
            .setOrigin(0.5, 1.0)
            .setScale(2.7)
            .setDepth(7);
        this.knight.play('puddle-knight-run');

        //  DynamicTexture capturing the live upper scene for the water reflection shader
        if (this.textures.exists('reflectionPool'))
        {
            this.textures.remove('reflectionPool');
        }
        this.reflTex = this.textures.addDynamicTexture('reflectionPool', 800, this.waterLine);

        //  Rippling horizontal wave reflection shader (WebGL1 / GLSL ES 1.00)
        const frag = `
        #ifdef GL_FRAGMENT_PRECISION_HIGH
        precision highp float;
        #else
        precision mediump float;
        #endif

        uniform sampler2D iChannel0;
        uniform float time;
        uniform vec2 resolution;
        uniform vec3 uRipple0;
        uniform vec3 uRipple1;
        uniform vec3 uRipple2;

        varying vec2 outTexCoord;

        vec2 evalDropRipple (vec2 uv, vec3 rip, float aspect)
        {
            if (rip.z <= 0.001)
            {
                return vec2(0.0);
            }

            vec2 diff = uv - rip.xy;
            diff.x *= aspect;
            float dist = length(diff);
            float progress = 1.0 - rip.z;
            float ringR = 0.03 + progress * 0.65;
            float envelope = exp(-pow((dist - ringR) * 14.0, 2.0)) * rip.z;
            float wave = sin((dist - ringR) * 58.0) * envelope;
            vec2 dir = diff / max(dist, 0.001);

            return vec2(dir.x * wave * 0.018, dir.y * wave * 0.012);
        }

        void main ()
        {
            vec2 uv = outTexCoord;
            float aspect = resolution.x / resolution.y;

            //  depth = 0.0 at shoreline (top of quad), 1.0 at bottom of canvas
            float depth = 1.0 - uv.y;

            //  Vertical mirror sample into the 800x380 upper scene texture (WebGL Y-up)
            float baseReflY = depth * (245.0 / 380.0);

            //  Layered horizontal water waves growing gently with distance from shore
            float amp = 0.0022 + depth * 0.0135;
            float wave1 = sin(depth * 42.0 - time * 3.4 + uv.x * 9.0);
            float wave2 = sin(depth * 85.0 - time * 5.2 - uv.x * 16.0) * 0.45;
            float wave3 = cos(depth * 24.0 + time * 2.1 + uv.x * 5.0) * 0.35;

            float waveX = (wave1 + wave2 + wave3) * amp;
            float waveY = (wave1 * 0.4 + wave2 * 0.35) * (0.002 + depth * 0.006);

            //  Add interactive concentric droplet ripples
            vec2 dropOffset = vec2(0.0);
            dropOffset += evalDropRipple(uv, uRipple0, aspect);
            dropOffset += evalDropRipple(uv, uRipple1, aspect);
            dropOffset += evalDropRipple(uv, uRipple2, aspect);

            vec2 sampleUV = vec2(
                clamp(uv.x + waveX + dropOffset.x, 0.002, 0.998),
                clamp(baseReflY + waveY + dropOffset.y, 0.002, 0.995)
            );

            //  Slight chromatic shimmer along wave crests
            float disp = abs(wave1) * 0.0022 + length(dropOffset) * 0.25;
            float r = texture2D(iChannel0, vec2(clamp(sampleUV.x + disp, 0.002, 0.998), sampleUV.y)).r;
            float g = texture2D(iChannel0, sampleUV).g;
            float b = texture2D(iChannel0, vec2(clamp(sampleUV.x - disp, 0.002, 0.998), sampleUV.y)).b;
            vec3 reflCol = vec3(r, g, b);

            //  Water absorption and cool cavern pool tint deepening away from shore
            vec3 shallowTint = vec3(0.56, 0.78, 0.92);
            vec3 deepWater = vec3(0.04, 0.12, 0.21);
            vec3 waterCol = mix(reflCol * shallowTint, deepWater, clamp(0.18 + depth * 0.56, 0.0, 0.82));

            //  Warm candle reflection glitter dancing on horizontal ripple crests
            float luma = dot(reflCol, vec3(0.299, 0.587, 0.114));
            float crest = smoothstep(0.55, 0.98, wave1 * 0.65 + wave2 * 0.65);
            float glitter = crest * smoothstep(0.45, 0.95, luma) * (1.0 - depth * 0.45);
            waterCol += vec3(1.0, 0.82, 0.44) * glitter * 0.65;

            //  Highlight rings on active water droplets
            float ringHighlight = clamp(length(dropOffset) * 28.0, 0.0, 0.75);
            waterCol += vec3(0.55, 0.88, 1.0) * ringHighlight * 0.55;

            //  Soft shoreline foam / meniscus line right where bank meets water
            float shoreEdge = exp(-depth * 42.0);
            float shoreShimmer = 0.65 + 0.35 * sin(uv.x * 48.0 + time * 2.8);
            waterCol = mix(waterCol, vec3(0.58, 0.84, 0.98), shoreEdge * 0.38 * shoreShimmer);

            //  Subtle dark rocky puddle edge vignette at far left/right and bottom
            float bankCurve = smoothstep(0.0, 0.09, uv.x) * smoothstep(1.0, 0.91, uv.x);
            waterCol *= (0.72 + 0.28 * bankCurve) * (1.0 - depth * 0.22);

            gl_FragColor = vec4(waterCol, 1.0);
        }
        `;

        const waterHeight = 600 - this.waterLine;
        this.waterShader = this.add.shader({
            name: 'WaterReflectionPuddle',
            fragmentSource: frag,
            initialUniforms: {
                iChannel0: 0,
                resolution: [ 800, waterHeight ],
                uRipple0: [ 0.35, 0.68, 0.75 ],
                uRipple1: [ 0.68, 0.52, 0.0 ],
                uRipple2: [ 0.50, 0.40, 0.0 ]
            },
            setupUniforms: (setUniform) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ 800, waterHeight ]);
                setUniform('uRipple0', [ this.ripples[0].x, this.ripples[0].y, this.ripples[0].strength ]);
                setUniform('uRipple1', [ this.ripples[1].x, this.ripples[1].y, this.ripples[1].strength ]);
                setUniform('uRipple2', [ this.ripples[2].x, this.ripples[2].y, this.ripples[2].strength ]);
            }
        }, 400, this.waterLine + waterHeight * 0.5, 800, waterHeight, [ 'reflectionPool' ]).setDepth(8);

        //  Input controls
        this.cursors = this.input.keyboard.createCursorKeys();
        this.keys = this.input.keyboard.addKeys('A,D');

        const spaceKey = this.input.keyboard.addKey('SPACE');
        spaceKey.on('down', () =>
        {
            this.knight.play('puddle-knight-attack');
        });

        const resetKey = this.input.keyboard.addKey('R');
        resetKey.on('down', () =>
        {
            this.autoPatrol = true;
            this.knightTargetX = null;
        });

        //  Click pool to drop ripple, or click bank to walk the knight there
        this.input.on('pointerdown', (pointer) =>
        {
            if (pointer.y >= this.waterLine)
            {
                this.spawnRippleAt(pointer.x, pointer.y);
            }
            else
            {
                this.autoPatrol = false;
                this.knightTargetX = Phaser.Math.Clamp(pointer.x, 220, 580);
            }
        });

        //  Initial reflection pass so frame 0 renders immediately
        this.updateReflectionTexture();

        //  HUD title & bottom control hint
        this.add.text(400, 24, 'Water Reflection Puddle', {
            fontFamily: 'monospace',
            fontSize: '22px',
            color: '#c4f0ff',
            stroke: '#06111c',
            strokeThickness: 5
        }).setOrigin(0.5).setDepth(20);

        this.add.text(400, 572, 'Click Pool: Drop Ripple  |  Click Bank or A/D: Walk Knight  |  SPACE: Attack', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#cbeeff',
            stroke: '#06111c',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);
    }

    spawnRippleAt (worldX, worldY)
    {
        const waterHeight = 600 - this.waterLine;
        const uvX = Phaser.Math.Clamp(worldX / 800, 0.05, 0.95);
        const uvY = Phaser.Math.Clamp(1.0 - (worldY - this.waterLine) / waterHeight, 0.08, 0.92);

        const slot = this.ripples[this.rippleCursor];
        slot.x = uvX;
        slot.y = uvY;
        slot.strength = 1.0;

        this.rippleCursor = (this.rippleCursor + 1) % this.ripples.length;
    }

    updateReflectionTexture ()
    {
        this.reflTex.clear();
        this.reflTex.draw([
            this.cavernBg,
            this.candleLeft,
            this.candleRight,
            this.flameGlowLeft,
            this.flameGlowRight,
            this.knight
        ]);
        this.reflTex.render();
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        const t = time / 1000;

        //  Flicker warm skullcandle halos
        const flickerL = 0.68 + Math.sin(t * 11.3) * 0.12 + Math.sin(t * 23.7) * 0.06;
        const flickerR = 0.68 + Math.cos(t * 10.1) * 0.12 + Math.sin(t * 19.4) * 0.06;
        this.flameGlowLeft.setScale(flickerL).setAlpha(0.72 + Math.sin(t * 14.0) * 0.16);
        this.flameGlowRight.setScale(flickerR).setAlpha(0.72 + Math.cos(t * 12.5) * 0.16);

        //  Update knight patrolling or player movement along the pool bank
        const isAttacking = this.knight.anims.isPlaying && this.knight.anims.currentAnim && this.knight.anims.currentAnim.key === 'puddle-knight-attack';
        let moveX = 0;

        if (this.cursors.left.isDown || this.keys.A.isDown)
        {
            moveX -= 1;
        }
        if (this.cursors.right.isDown || this.keys.D.isDown)
        {
            moveX += 1;
        }

        if (moveX !== 0)
        {
            this.autoPatrol = false;
            this.knightTargetX = null;

            if (!isAttacking)
            {
                this.knight.x = Phaser.Math.Clamp(this.knight.x + moveX * 155 * dt, 225, 575);
                this.knight.setFlipX(moveX < 0);
                this.knight.play('puddle-knight-run', true);
            }
        }
        else if (this.knightTargetX !== null)
        {
            const dx = this.knightTargetX - this.knight.x;

            if (Math.abs(dx) > 6 && !isAttacking)
            {
                const dir = Math.sign(dx);
                this.knight.x += dir * 155 * dt;
                this.knight.setFlipX(dir < 0);
                this.knight.play('puddle-knight-run', true);
            }
            else if (!isAttacking)
            {
                this.knightTargetX = null;
                this.knight.play('puddle-knight-idle', true);
            }
        }
        else if (this.autoPatrol)
        {
            this.attackTimer += delta;

            if (this.attackTimer > 3600 && !isAttacking)
            {
                this.attackTimer = 0;
                this.knight.play('puddle-knight-attack');
            }
            else if (!isAttacking)
            {
                this.knight.play('puddle-knight-run', true);
                this.knight.x += this.knightDir * 95 * dt;

                if (this.knight.x > 545)
                {
                    this.knightDir = -1;
                }
                else if (this.knight.x < 255)
                {
                    this.knightDir = 1;
                }

                this.knight.setFlipX(this.knightDir < 0);
            }
        }
        else if (!isAttacking)
        {
            this.knight.play('puddle-knight-idle', true);
        }

        //  Decay active water ripples and trigger periodic ambient cavern water drops
        for (let i = 0; i < this.ripples.length; i++)
        {
            if (this.ripples[i].strength > 0.0)
            {
                this.ripples[i].strength = Math.max(0.0, this.ripples[i].strength - dt * 0.52);
            }
        }

        this.dropTimer += delta;
        if (this.dropTimer >= 1850)
        {
            this.dropTimer = 0;
            this.spawnRippleAt(Phaser.Math.Between(160, 640), Phaser.Math.Between(420, 540));
        }

        //  Refresh live reflection DynamicTexture every frame
        this.updateReflectionTexture();
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#050b14',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
