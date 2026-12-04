class Example extends Phaser.Scene
{
    constructor ()
    {
        super();
    }

    preload ()
    {
        this.load.spritesheet('dragon', 'assets/sprites/stormlord-dragon96x64.png', { frameWidth: 96, frameHeight: 64 });
        this.load.atlas('knight', 'assets/animations/knight.png', 'assets/animations/knight.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Multi-octave turbulent rising flame wall shader using rotated-octave FBM
        //  and domain warping (adapted from Inigo Quilez's FBM domain warping technique).
        const frag = `
        #ifdef GL_FRAGMENT_PRECISION_HIGH
        precision highp float;
        #else
        precision mediump float;
        #endif

        uniform float time;
        uniform vec2 resolution;
        uniform vec2 flarePos;
        uniform float flameBoost;
        uniform float wind;
        uniform float retroMode;

        varying vec2 outTexCoord;

        float hash21 (vec2 p)
        {
            p = fract(p * vec2(127.1, 311.7));
            p += dot(p, p + 34.23);
            return fract(p.x * p.y);
        }

        float valueNoise (vec2 p)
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

        float fbm (vec2 p)
        {
            float value = 0.0;
            float amp = 0.5;
            mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);

            for (int i = 0; i < 5; i++)
            {
                value += amp * valueNoise(p);
                p = rot * p * 2.04 + vec2(11.3, 5.7);
                amp *= 0.5;
            }

            return value;
        }

        vec3 flamePalette (float heat)
        {
            vec3 smokeCol = vec3(0.09, 0.05, 0.06);
            vec3 darkRed = vec3(0.48, 0.03, 0.01);
            vec3 brightOrange = vec3(0.98, 0.34, 0.03);
            vec3 goldYellow = vec3(1.0, 0.80, 0.14);
            vec3 hotCore = vec3(1.0, 0.98, 0.86);

            vec3 col = mix(smokeCol, darkRed, smoothstep(0.14, 0.34, heat));
            col = mix(col, brightOrange, smoothstep(0.32, 0.58, heat));
            col = mix(col, goldYellow, smoothstep(0.56, 0.80, heat));
            col = mix(col, hotCore, smoothstep(0.80, 0.98, heat));
            return col;
        }

        void main ()
        {
            vec2 uv = outTexCoord;
            float aspect = resolution.x / resolution.y;
            vec2 p = vec2(uv.x * aspect, uv.y);

            //  Dark forge dungeon stone wall backdrop with warm fire-lit atmosphere
            float brickY = floor(uv.y * 14.0);
            float brickX = fract(uv.x * 9.0 + mod(brickY, 2.0) * 0.5);
            float mortar = smoothstep(0.03, 0.06, brickX) * smoothstep(0.04, 0.09, fract(uv.y * 14.0));
            float stoneTex = fbm(p * 4.5);
            vec3 backdrop = vec3(0.04, 0.02, 0.035) + vec3(0.045, 0.02, 0.025) * stoneTex * mortar;

            //  Upward-scrolling turbulent coordinates bent by horizontal wind draft
            float windLean = wind * uv.y * 0.65;
            vec2 flow = vec2(p.x * 2.8 - windLean, p.y * 2.3 - time * 1.45);

            //  Two-stage domain warp for curling arcade flame tongues
            float warpA = fbm(flow * 1.35 + vec2(0.0, -time * 0.75));
            float warpB = fbm(flow * 2.45 + vec2(warpA * 1.35, -time * 1.15));
            vec2 warped = flow + vec2((warpA - 0.5) * 1.15, (warpB - 0.5) * 0.85);

            float turb = fbm(warped * 1.9);
            float detail = fbm(warped * 4.2 + vec2(time * 0.4, -time * 1.8));
            float flameNoise = turb * 0.68 + detail * 0.32;

            //  Interactive thermal flare pillar under the active cursor / dragon surge
            float flareDistX = abs(uv.x - flarePos.x);
            float flareColumn = exp(-flareDistX * flareDistX * 26.0) * (0.14 + flameBoost * 0.24);

            //  Height falloff shapes the roaring wall of fire across the lower half
            float wallHeight = 0.56 + flameBoost * 0.14 + flareColumn + 0.05 * sin(uv.x * 9.0 + time * 2.2);
            float verticalGrad = 1.0 - smoothstep(0.02, wallHeight, uv.y);

            //  Combine base heat + rising licking tongues
            float rawHeat = verticalGrad * 0.76 + (flameNoise - 0.34) * (1.28 - uv.y * 0.78);
            rawHeat += smoothstep(0.16, 0.0, uv.y) * 0.55;
            rawHeat += flareColumn * (1.0 - smoothstep(0.15, 0.82, uv.y)) * 0.72;
            float heat = clamp(rawHeat, 0.0, 1.0);

            //  Optional retro 16-bit stepped colour banding mode
            float bandedHeat = floor(heat * 8.0) / 8.0;
            float paletteHeat = mix(heat, bandedHeat, retroMode);

            //  Billowing dark smoke plumes curling above the flame tongues
            vec2 smokeUv = vec2(p.x * 2.1 - windLean * 1.4, p.y * 1.8 - time * 0.45);
            float smokeFbm = fbm(smokeUv + vec2(warpA * 0.65, 0.0));
            float smokeBand = smoothstep(0.18, 0.54, uv.y) * smoothstep(0.98, 0.42, uv.y);
            float smokeDensity = smoothstep(0.36, 0.74, smokeFbm) * smokeBand * 0.75;

            //  Warm flickering furnace glow illuminating the upper smoke & dungeon stone
            float flicker = 0.90 + 0.10 * sin(time * 7.4 + uv.x * 5.0) + flameBoost * 0.22;
            float skyGlow = exp(-max(uv.y - 0.22, 0.0) * 3.1) * flicker;
            vec3 col = backdrop + vec3(0.68, 0.18, 0.03) * skyGlow * (0.65 + 0.35 * warpA);

            //  Layer dark backlit smoke behind and above the flame crest
            vec3 smokeTint = vec3(0.08, 0.04, 0.05) + vec3(0.28, 0.07, 0.02) * exp(-max(uv.y - 0.35, 0.0) * 4.2);
            col = mix(col, smokeTint, smokeDensity);

            //  Composite the roaring fire wall smoothly over the smoky backdrop
            vec3 fireCol = flamePalette(paletteHeat);
            float fireMask = smoothstep(0.16, 0.34, heat);
            col = mix(col, fireCol, fireMask);

            //  Crisp incandescent white-yellow ember rim right along the hottest tongues
            float hotCoreMask = smoothstep(0.82, 0.98, heat);
            col += vec3(0.35, 0.28, 0.12) * hotCoreMask;

            //  Floating procedural sparks dancing in the rising draft
            vec2 sparkCell = vec2(p.x * 16.0 - windLean * 4.0, p.y * 14.0 - time * 3.2);
            vec2 sId = floor(sparkCell);
            vec2 sLocal = fract(sparkCell) - 0.5;
            float sRnd = hash21(sId);

            if (sRnd > 0.92)
            {
                vec2 sOff = vec2(sin(time * 4.0 + sRnd * 31.0) * 0.24, fract(sRnd * 19.3) - 0.5) * 0.55;
                float sDist = length(sLocal - sOff);
                float spark = smoothstep(0.14, 0.02, sDist) * smoothstep(0.95, 0.25, uv.y);
                col += vec3(1.0, 0.72, 0.22) * spark * (0.75 + flameBoost * 0.5);
            }

            //  Subtle retro horizontal CRT scanlines when retro band mode is enabled
            float scanline = 1.0 - retroMode * 0.10 * (0.5 + 0.5 * sin(uv.y * resolution.y * 1.5));
            col *= scanline;

            //  Soft edge vignette to focus attention on the blazing wall and flyers
            float vig = smoothstep(1.38, 0.32, length((uv - 0.5) * vec2(1.15, 1.05)));
            col *= (0.78 + 0.22 * vig);

            gl_FragColor = vec4(col, 1.0);
        }
        `;

        this.flareX = 0.5;
        this.flareY = 0.35;
        this.flameBoost = 0.22;
        this.wind = 0.12;
        this.retroMode = 0.0;

        this.fireShader = this.add.shader({
            name: 'RetroFireFlameWall',
            fragmentSource: frag,
            initialUniforms: {
                resolution: [ 800, 600 ],
                flarePos: [ 0.5, 0.35 ],
                flameBoost: 0.22,
                wind: 0.12,
                retroMode: 0.0
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('flarePos', [ this.flareX, this.flareY ]);
                setUniform('flameBoost', this.flameBoost);
                setUniform('wind', this.wind);
                setUniform('retroMode', this.retroMode);
            }
        }, 400, 300, 800, 600);

        //  Create animations for the stormlord dragon and leaping knight
        if (!this.anims.exists('fire-dragon-right'))
        {
            this.anims.create({
                key: 'fire-dragon-right',
                frames: this.anims.generateFrameNumbers('dragon', { start: 0, end: 5 }),
                frameRate: 11,
                repeat: -1
            });
        }

        if (!this.anims.exists('fire-dragon-left'))
        {
            this.anims.create({
                key: 'fire-dragon-left',
                frames: this.anims.generateFrameNumbers('dragon', { start: 6, end: 11 }),
                frameRate: 11,
                repeat: -1
            });
        }

        if (!this.anims.exists('fire-knight-run'))
        {
            this.anims.create({
                key: 'fire-knight-run',
                frames: this.anims.generateFrameNames('knight', { prefix: 'run/frame', start: 0, end: 7, zeroPad: 4 }),
                frameRate: 12,
                repeat: -1
            });
        }

        //  Charred stone ledges suspended just above the licking flames for the leaping hero
        this.ledges = [
            { x: 145, y: 360, w: 122 },
            { x: 400, y: 332, w: 132 },
            { x: 655, y: 356, w: 122 }
        ];

        const ledgeGfx = this.add.graphics().setDepth(4);

        for (let i = 0; i < this.ledges.length; i++)
        {
            const ledge = this.ledges[i];
            const left = ledge.x - ledge.w * 0.5;

            //  Stone block silhouette
            ledgeGfx.fillStyle(0x1b1216, 0.96);
            ledgeGfx.fillRoundedRect(left, ledge.y, ledge.w, 22, 6);

            //  Warm fiery rim light along the bottom edge facing the flame wall
            ledgeGfx.fillStyle(0xff6b1a, 0.85);
            ledgeGfx.fillRoundedRect(left + 4, ledge.y + 18, ledge.w - 8, 4, 2);

            //  Cooler charred top bevel
            ledgeGfx.lineStyle(2, 0x4b2b28, 0.9);
            ledgeGfx.strokeRoundedRect(left, ledge.y, ledge.w, 22, 6);
        }

        //  Rising glowing ember particles pre-warmed so frame 1 looks alive
        const embers = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'red', 'white' ],
            x: { min: 20, max: 780 },
            y: { min: 410, max: 590 },
            lifespan: { min: 1500, max: 3200 },
            speedY: { min: -165, max: -75 },
            speedX: { min: -40, max: 65 },
            scale: { start: 0.22, end: 0.0 },
            alpha: { start: 0.9, end: 0.0 },
            blendMode: Phaser.BlendModes.ADD,
            frequency: 55,
            quantity: 2
        }).setDepth(5);

        embers.fastForward(2000);

        //  Surge burst emitter fired on click / spacebar
        this.surgeEmitter = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'red', 'white' ],
            lifespan: { min: 550, max: 1150 },
            speedY: { min: -310, max: -120 },
            speedX: { min: -130, max: 130 },
            scale: { start: 0.42, end: 0.0 },
            alpha: { start: 1.0, end: 0.0 },
            blendMode: Phaser.BlendModes.ADD,
            emitting: false
        }).setDepth(6);

        //  Leaping armoured hero hopping from stone ledge to stone ledge over the fire wall
        this.knight = this.add.sprite(145, 336, 'knight', 'run/frame0000')
            .setScale(1.35)
            .setTint(0xffcf9e)
            .setDepth(7);
        this.knight.play('fire-knight-run');

        this.knightFromIndex = 0;
        this.knightToIndex = 1;
        this.knightLeapT = 0.42;
        this.knightArcHeight = 96;

        //  Flying dragon gliding safely above the flame wall
        this.dragon = this.add.sprite(300, 170, 'dragon', 0)
            .setScale(1.45)
            .setTint(0xffe0ba)
            .setDepth(8);
        this.dragon.play('fire-dragon-right');
        this.dragonFacing = 1;

        this.dragonTargetX = 420;
        this.dragonTargetY = 165;
        this.manualUntil = 0;

        //  Pointer & keyboard controls
        this.input.on('pointermove', (pointer) =>
        {
            this.dragonTargetX = Phaser.Math.Clamp(pointer.x, 85, 715);
            this.dragonTargetY = Phaser.Math.Clamp(pointer.y, 82, 265);
            this.manualUntil = this.time.now + 3500;
        });

        this.input.on('pointerdown', (pointer) =>
        {
            this.dragonTargetX = Phaser.Math.Clamp(pointer.x, 85, 715);
            this.dragonTargetY = Phaser.Math.Clamp(pointer.y, 82, 265);
            this.manualUntil = this.time.now + 3500;
            this.stokeFlameSurge(pointer.x);
        });

        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys('W,A,S,D');

        this.spaceKey = this.input.keyboard.addKey('SPACE');
        this.spaceKey.on('down', () =>
        {
            this.stokeFlameSurge(this.dragon.x);
        });

        this.modeKey = this.input.keyboard.addKey('M');
        this.modeKey.on('down', () =>
        {
            this.retroMode = this.retroMode > 0.5 ? 0.0 : 1.0;
            this.modeBadge.setText(this.retroMode > 0.5 ? 'MODE: RETRO BANDS' : 'MODE: SMOOTH FLAME');
        });

        //  HUD title, mode badge, and bottom control hint
        this.add.text(400, 24, 'Retro Fire Flame Wall', {
            fontFamily: 'Arial',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#fff4d6',
            stroke: '#2a0904',
            strokeThickness: 5
        }).setOrigin(0.5).setDepth(20);

        this.modeBadge = this.add.text(776, 24, 'MODE: SMOOTH FLAME', {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#ffd27a',
            backgroundColor: '#260a05cc',
            padding: { x: 8, y: 4 }
        }).setOrigin(1, 0.5).setDepth(20);

        this.add.text(400, 572, 'Move / Arrows / WASD: Steer Dragon & Wind   |   Click / Space: Stoke Surge   |   M: Retro Bands', {
            fontFamily: 'Arial',
            fontSize: '13px',
            color: '#ffe6c2',
            backgroundColor: '#1b0704bb',
            padding: { x: 10, y: 5 }
        }).setOrigin(0.5).setDepth(20);
    }

    stokeFlameSurge (worldX)
    {
        this.flameBoost = 0.95;
        this.flareX = Phaser.Math.Clamp(worldX / 800, 0.08, 0.92);
        this.knightArcHeight = 135;

        this.surgeEmitter.explode(26, Phaser.Math.Clamp(worldX, 60, 740), 470);
    }

    update (time, delta)
    {
        const dt = Math.min(delta / 1000, 0.05);
        const t = time * 0.001;

        //  Keyboard steering for the gliding dragon
        const moveSpeed = 300;
        let kbX = 0;
        let kbY = 0;

        if (this.cursors.left.isDown || this.wasd.A.isDown)
        {
            kbX -= 1;
        }
        else if (this.cursors.right.isDown || this.wasd.D.isDown)
        {
            kbX += 1;
        }

        if (this.cursors.up.isDown || this.wasd.W.isDown)
        {
            kbY -= 1;
        }
        else if (this.cursors.down.isDown || this.wasd.S.isDown)
        {
            kbY += 1;
        }

        if (kbX !== 0 || kbY !== 0)
        {
            this.dragonTargetX = Phaser.Math.Clamp(this.dragon.x + kbX * moveSpeed * dt * 2.4, 85, 715);
            this.dragonTargetY = Phaser.Math.Clamp(this.dragon.y + kbY * moveSpeed * dt * 2.4, 82, 265);
            this.manualUntil = this.time.now + 3500;
        }
        else if (this.time.now > this.manualUntil)
        {
            //  Scenic auto-glide riding thermal updrafts safely above the flames
            this.dragonTargetX = 400 + Math.sin(t * 0.72) * 265;
            this.dragonTargetY = 165 + Math.sin(t * 1.44 + 0.5) * 46;
        }

        const prevDragonX = this.dragon.x;
        this.dragon.x = Phaser.Math.Linear(this.dragon.x, this.dragonTargetX, 1 - Math.exp(-5.2 * dt));
        this.dragon.y = Phaser.Math.Linear(this.dragon.y, this.dragonTargetY, 1 - Math.exp(-5.2 * dt));

        const vx = (this.dragon.x - prevDragonX) / Math.max(dt, 0.001);

        if (vx > 12 && this.dragonFacing !== 1)
        {
            this.dragonFacing = 1;
            this.dragon.play('fire-dragon-right');
        }
        else if (vx < -12 && this.dragonFacing !== -1)
        {
            this.dragonFacing = -1;
            this.dragon.play('fire-dragon-left');
        }

        this.dragon.setRotation(Phaser.Math.Clamp(vx * 0.0005, -0.14, 0.14));

        //  Smoothly align wind draft and thermal flare column with the dragon's horizontal glide
        const targetWind = Phaser.Math.Clamp((this.dragon.x - 400) / 400 * 0.48, -0.5, 0.5);
        this.wind = Phaser.Math.Linear(this.wind, targetWind, 1 - Math.exp(-3.5 * dt));
        this.flareX = Phaser.Math.Linear(this.flareX, this.dragon.x / 800, 1 - Math.exp(-3.0 * dt));
        this.flameBoost = Math.max(0.16, this.flameBoost - dt * 0.72);

        //  Leaping knight arcing heroically between scorched stone ledges above the fire wall
        this.knightLeapT += dt * 0.72;

        if (this.knightLeapT >= 1.0)
        {
            this.knightLeapT -= 1.0;
            this.knightFromIndex = this.knightToIndex;

            if (this.knightFromIndex === 0)
            {
                this.knightToIndex = 1;
            }
            else if (this.knightFromIndex === 2)
            {
                this.knightToIndex = 1;
            }
            else
            {
                this.knightToIndex = Math.random() < 0.5 ? 0 : 2;
            }

            this.knightArcHeight = 90 + this.flameBoost * 34;
        }

        const fromLedge = this.ledges[this.knightFromIndex];
        const toLedge = this.ledges[this.knightToIndex];
        const u = this.knightLeapT;

        //  Brief grounded run on the ledge before springing cleanly into the next jump
        if (u < 0.24)
        {
            const stepT = u / 0.24;
            const dir = Math.sign(toLedge.x - fromLedge.x) || 1;
            this.knight.setFlipX(dir < 0);
            this.knight.x = fromLedge.x + (stepT - 0.5) * 34 * dir;
            this.knight.y = fromLedge.y - 26;
            this.knight.setRotation(0);
        }
        else
        {
            const airT = (u - 0.24) / 0.76;
            const dir = Math.sign(toLedge.x - fromLedge.x) || 1;
            this.knight.setFlipX(dir < 0);
            const startX = fromLedge.x + 17 * dir;
            const endX = toLedge.x - 17 * dir;
            this.knight.x = Phaser.Math.Linear(startX, endX, airT);
            const baseY = Phaser.Math.Linear(fromLedge.y - 26, toLedge.y - 26, airT);
            const arc = 4.0 * airT * (1.0 - airT) * this.knightArcHeight;
            this.knight.y = baseY - arc;
            this.knight.setRotation((airT - 0.5) * 0.28 * dir);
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
