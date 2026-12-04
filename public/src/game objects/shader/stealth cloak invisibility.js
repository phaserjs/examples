class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.cloaked = true;
        this.cloakLevel = 1.0;
        this.targetCloak = 1.0;
        this.autoPatrol = true;

        this.knightBase = null;
        this.knightMask = null;
        this.knightShader = null;
        this.knightGlow = null;
        this.knightDir = 1;
        this.knightAttackTimer = 0;

        this.ufoBase = null;
        this.ufoMask = null;
        this.ufoShader = null;
        this.ufoGlow = null;

        this.cursors = null;
        this.keys = null;
        this.statusText = null;
    }

    preload ()
    {
        this.load.image('cavern', 'assets/skies/cavern1.png');
        this.load.image('ufo', 'assets/sprites/ufo.png');
        this.load.atlas('knight', 'assets/animations/knight.png', 'assets/animations/knight.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Cavern background (800x600)
        this.add.image(400, 300, 'cavern').setDepth(0);

        //  Ambient floating cavern dust motes for atmosphere
        this.add.particles(400, 300, 'flares', {
            frame: [ 'blue', 'white' ],
            x: { min: -380, max: 380 },
            y: { min: -250, max: 240 },
            speedY: { min: -14, max: -4 },
            speedX: { min: -10, max: 10 },
            scale: { start: 0.12, end: 0.0 },
            alpha: { start: 0.35, end: 0.0 },
            lifespan: 3400,
            frequency: 160,
            blendMode: 'ADD'
        }).setDepth(1);

        //  Register knight animations safely
        if (!this.anims.exists('stealth-knight-run'))
        {
            this.anims.create({
                key: 'stealth-knight-run',
                frames: this.anims.generateFrameNames('knight', {
                    prefix: 'run/frame',
                    start: 0,
                    end: 7,
                    zeroPad: 4
                }),
                frameRate: 12,
                repeat: -1
            });
        }

        if (!this.anims.exists('stealth-knight-idle'))
        {
            this.anims.create({
                key: 'stealth-knight-idle',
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

        if (!this.anims.exists('stealth-knight-attack'))
        {
            this.anims.create({
                key: 'stealth-knight-attack',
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

        //  Shared refractive active-camo shader sampling cavern1 with UV ripple & cyan Fresnel
        const frag = `
        #ifdef GL_FRAGMENT_PRECISION_HIGH
        precision highp float;
        #else
        precision mediump float;
        #endif

        uniform sampler2D iChannel0;
        uniform float time;
        uniform vec2 resolution;
        uniform vec2 uEntityCenter;
        uniform vec2 uEntityRadius;
        uniform float uCloak;

        varying vec2 outTexCoord;

        void main ()
        {
            if (uCloak <= 0.005)
            {
                gl_FragColor = vec4(0.0);
                return;
            }

            vec2 uv = outTexCoord;

            //  Normalized offset from patrolling entity center (WebGL Y-up)
            vec2 delta = (uv - uEntityCenter) / max(uEntityRadius, vec2(0.001));
            float dist = length(delta);

            //  Smooth spherical lens warp + shimmering sci-fi UV ripple
            float waveA = sin(uv.y * 58.0 - time * 6.2 + uv.x * 16.0);
            float waveB = cos(uv.x * 46.0 + time * 4.5 - uv.y * 22.0);
            vec2 ripple = vec2(waveA * 0.0085, waveB * 0.0065);
            vec2 lens = delta * (0.018 * exp(-dist * 1.1));

            vec2 refrUV = clamp(uv + (ripple + lens) * uCloak, vec2(0.002), vec2(0.998));

            //  Chromatic dispersion across R, G, B channels for optical active-camo refraction
            vec2 disp = vec2(0.0038, 0.0015) * uCloak;
            float r = texture2D(iChannel0, clamp(refrUV + disp, vec2(0.002), vec2(0.998))).r;
            float g = texture2D(iChannel0, refrUV).g;
            float b = texture2D(iChannel0, clamp(refrUV - disp, vec2(0.002), vec2(0.998))).b;
            vec3 refrCol = vec3(r, g, b);

            //  Cyan Fresnel rim energy + holographic scanlines + cloak transition wipe
            float fresnel = pow(clamp(dist * 0.85, 0.0, 1.0), 2.1);
            float scanline = 0.5 + 0.5 * sin(uv.y * 190.0 - time * 9.0);
            float hexPulse = 0.5 + 0.5 * sin(uv.x * 95.0 + uv.y * 65.0 - time * 5.0);
            float engageFlash = sin(uCloak * 3.14159) * 0.85;

            vec3 cyanEdge = vec3(0.14, 0.92, 1.0);
            vec3 whiteEdge = vec3(0.75, 0.99, 1.0);

            vec3 col = refrCol * (1.06 + 0.14 * scanline);
            col += cyanEdge * (0.16 + 0.42 * fresnel + 0.14 * scanline * hexPulse);
            col += whiteEdge * (pow(fresnel, 2.6) * 0.45 + engageFlash * 0.55);

            float alpha = clamp(uCloak, 0.0, 1.0);
            gl_FragColor = vec4(col * alpha, alpha);
        }
        `;

        //  Patrolling Stealth Knight (base sprite + invisible mask sprite + masked refractive shader)
        this.knightBase = this.add.sprite(240, 442, 'knight', 'run/frame0000')
            .setScale(2.8)
            .setDepth(4);
        this.knightBase.play('stealth-knight-run');

        this.knightMask = this.add.sprite(240, 442, 'knight', 'run/frame0000')
            .setScale(2.8)
            .setVisible(false);

        this.knightShader = this.add.shader({
            name: 'StealthCloakKnight',
            fragmentSource: frag,
            initialUniforms: {
                iChannel0: 0,
                resolution: [ 800, 600 ],
                uEntityCenter: [ 240 / 800, 1.0 - 442 / 600 ],
                uEntityRadius: [ 0.11, 0.16 ],
                uCloak: 1.0
            },
            setupUniforms: (setUniform) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ 800, 600 ]);
                setUniform('uEntityCenter', [ this.knightBase.x / 800, 1.0 - this.knightBase.y / 600 ]);
                setUniform('uEntityRadius', [ 0.11, 0.16 ]);
                setUniform('uCloak', this.cloakLevel);
            }
        }, 400, 300, 800, 600, [ 'cavern' ]).setDepth(6);

        this.knightShader.enableFilters();
        this.knightShader.filters.external.addMask(this.knightMask, false);
        this.knightGlow = this.knightShader.filters.external.addGlow(0x28f2ff, 2.4, 0.8, 1, false, 12, 12);

        //  Patrolling Stealth UFO overhead (base sprite + invisible mask sprite + masked refractive shader)
        this.ufoBase = this.add.image(540, 220, 'ufo')
            .setScale(3.4)
            .setDepth(4);

        this.ufoMask = this.add.image(540, 220, 'ufo')
            .setScale(3.4)
            .setVisible(false);

        this.ufoShader = this.add.shader({
            name: 'StealthCloakUfo',
            fragmentSource: frag,
            initialUniforms: {
                iChannel0: 0,
                resolution: [ 800, 600 ],
                uEntityCenter: [ 540 / 800, 1.0 - 220 / 600 ],
                uEntityRadius: [ 0.08, 0.09 ],
                uCloak: 1.0
            },
            setupUniforms: (setUniform) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ 800, 600 ]);
                setUniform('uEntityCenter', [ this.ufoBase.x / 800, 1.0 - this.ufoBase.y / 600 ]);
                setUniform('uEntityRadius', [ 0.08, 0.09 ]);
                setUniform('uCloak', this.cloakLevel);
            }
        }, 400, 300, 800, 600, [ 'cavern' ]).setDepth(7);

        this.ufoShader.enableFilters();
        this.ufoShader.filters.external.addMask(this.ufoMask, false);
        this.ufoGlow = this.ufoShader.filters.external.addGlow(0x28f2ff, 2.4, 0.8, 1, false, 12, 12);

        //  Input controls
        this.cursors = this.input.keyboard.createCursorKeys();
        this.keys = this.input.keyboard.addKeys('A,D');

        const spaceKey = this.input.keyboard.addKey('SPACE');
        spaceKey.on('down', () => this.toggleCloak());

        const resetKey = this.input.keyboard.addKey('R');
        resetKey.on('down', () =>
        {
            this.autoPatrol = true;
        });

        this.input.on('pointerdown', () => this.toggleCloak());

        //  HUD title, status, and control hint
        this.add.text(400, 24, 'Stealth Cloak Invisibility', {
            fontFamily: 'monospace',
            fontSize: '22px',
            color: '#9bf8ff',
            stroke: '#04141c',
            strokeThickness: 5
        }).setOrigin(0.5).setDepth(20);

        this.statusText = this.add.text(400, 50, 'Active Camo: ENGAGED', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#5ef2ff',
            stroke: '#04141c',
            strokeThickness: 3
        }).setOrigin(0.5).setDepth(20);

        this.add.text(400, 572, 'Click or SPACE: Toggle Cloak  |  A/D or Left/Right: Walk Knight  |  R: Auto-Patrol', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#c8f8ff',
            stroke: '#04141c',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);
    }

    toggleCloak ()
    {
        this.cloaked = !this.cloaked;
        this.targetCloak = this.cloaked ? 1.0 : 0.0;
        this.statusText.setText(this.cloaked ? 'Active Camo: ENGAGED' : 'Active Camo: DISENGAGED');
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        const t = time / 1000;

        //  Smooth cloak engage / disengage transition
        this.cloakLevel = Phaser.Math.Linear(this.cloakLevel, this.targetCloak, Math.min(1, dt * 5.5));

        const baseAlpha = 1.0 - this.cloakLevel * 0.88;
        this.knightBase.setAlpha(baseAlpha);
        this.ufoBase.setAlpha(baseAlpha);

        const glowStrength = 2.4 * this.cloakLevel;
        this.knightGlow.outerStrength = glowStrength;
        this.knightGlow.innerStrength = 0.8 * this.cloakLevel;
        this.ufoGlow.outerStrength = glowStrength;
        this.ufoGlow.innerStrength = 0.8 * this.cloakLevel;

        //  Knight movement (manual A/D or Arrows, else smooth auto-patrol)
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
            this.knightBase.x = Phaser.Math.Clamp(this.knightBase.x + moveX * 185 * dt, 100, 700);
            this.knightBase.setFlipX(moveX < 0);
            this.knightBase.play('stealth-knight-run', true);
        }
        else if (this.autoPatrol)
        {
            this.knightAttackTimer += delta;

            if (this.knightAttackTimer > 3800 && this.knightBase.anims.currentAnim && this.knightBase.anims.currentAnim.key !== 'stealth-knight-attack')
            {
                this.knightAttackTimer = 0;
                this.knightBase.play('stealth-knight-attack');
            }
            else if (!this.knightBase.anims.isPlaying || this.knightBase.anims.currentAnim.key === 'stealth-knight-run')
            {
                this.knightBase.play('stealth-knight-run', true);
                this.knightBase.x += this.knightDir * 125 * dt;

                if (this.knightBase.x > 650)
                {
                    this.knightDir = -1;
                }
                else if (this.knightBase.x < 150)
                {
                    this.knightDir = 1;
                }

                this.knightBase.setFlipX(this.knightDir < 0);
            }
        }
        else
        {
            this.knightBase.play('stealth-knight-idle', true);
        }

        //  Sync hidden mask sprite to the animated knight's exact position, flip, and current frame
        this.knightMask.setPosition(this.knightBase.x, this.knightBase.y);
        this.knightMask.setFlipX(this.knightBase.flipX);
        this.knightMask.setFrame(this.knightBase.frame.name);

        //  Patrolling stealth UFO gliding in a smooth figure-8 above the cavern
        const ufoX = 400 + Math.sin(t * 0.72) * 245;
        const ufoY = 210 + Math.sin(t * 1.44) * 52;
        const ufoTilt = Math.cos(t * 0.72) * 0.14;

        this.ufoBase.setPosition(ufoX, ufoY).setRotation(ufoTilt);
        this.ufoMask.setPosition(ufoX, ufoY).setRotation(ufoTilt);
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#050a10',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
