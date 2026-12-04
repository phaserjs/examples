class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.starfield = null;
        this.player = null;
        this.thruster = null;
        this.explosionEmitter = null;
        this.crtShader = null;

        this.bullets = [];
        this.enemyBullets = [];
        this.enemies = [];
        this.scorePops = [];

        this.score = 12400;
        this.hiScore = 50000;
        this.wave = 1;
        this.scoreText = null;
        this.presetText = null;

        this.fireCooldown = 0;
        this.enemyFireTimer = 0;
        this.spawnTimer = 0;
        this.autoPilot = true;
        this.crtEnabled = true;
        this.presetIndex = 0;

        this.cursors = null;
        this.keys = null;
        this.spaceKey = null;
        this.pointerDown = false;
    }

    preload ()
    {
        this.load.image('space3', 'assets/skies/space3.png');
        this.load.image('deepSpace', 'assets/skies/deep-space.jpg');
        this.load.image('playerShip', 'assets/sprites/shmup-ship.png');
        this.load.image('enemyUfo', 'assets/sprites/ufo.png');
        this.load.image('enemyShip', 'assets/sprites/xenon2_ship.png');
        this.load.image('orbBlue', 'assets/sprites/orb-blue.png');
        this.load.image('orbRed', 'assets/sprites/orb-red.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Scrolling arcade space shooter backdrop
        this.add.image(400, 300, 'space3').setDisplaySize(800, 600).setDepth(0);

        this.starfield = this.add.tileSprite(400, 300, 800, 600, 'deepSpace')
            .setBlendMode(Phaser.BlendModes.ADD)
            .setAlpha(0.38)
            .setDepth(1);

        //  Player engine thruster particles
        this.thruster = this.add.particles(400, 502, 'flares', {
            frame: [ 'blue', 'white' ],
            speedY: { min: 70, max: 145 },
            speedX: { min: -18, max: 18 },
            scale: { start: 0.22, end: 0.0 },
            alpha: { start: 0.85, end: 0.0 },
            lifespan: 240,
            frequency: 24,
            blendMode: 'ADD'
        }).setDepth(8);

        //  Player fighter (shmup-ship.png faces UP)
        this.player = this.add.image(400, 480, 'playerShip')
            .setScale(2.2)
            .setDepth(10);

        //  Juicy additive explosion bursts
        this.explosionEmitter = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'red', 'white', 'blue' ],
            speed: { min: 70, max: 240 },
            scale: { start: 0.36, end: 0.0 },
            alpha: { start: 1.0, end: 0.0 },
            lifespan: 380,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(16);

        //  In-cabinet retro arcade HUD (sits underneath the CRT glass shader for scanline realism!)
        this.scoreText = this.add.text(56, 56, '1UP  012400    HI  050000    WAVE 01', {
            fontFamily: 'monospace',
            fontSize: '16px',
            fontStyle: 'bold',
            color: '#6effb8',
            stroke: '#041410',
            strokeThickness: 4
        }).setDepth(32);

        this.presetText = this.add.text(744, 56, 'CRT: ARCADE CLASSIC', {
            fontFamily: 'monospace',
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#ffd670',
            stroke: '#160d04',
            strokeThickness: 4
        }).setOrigin(1, 0).setDepth(32);

        //  Pre-populate lively enemy wave & mid-air shots so the arcade cabinet pops immediately
        this.spawnEnemyWave();
        this.firePlayerVolley(400, 445);
        this.firePlayerVolley(365, 340);
        this.spawnEnemyOrb(245, 195);
        this.spawnEnemyOrb(540, 210);
        this.explosionEmitter.explode(14, 485, 225);

        //  ====================================================================
        //  CURVED CRT ARCADE CABINET GLASS OVERLAY SHADER (Premultiplied Alpha)
        //  Rounded box SDF credited to Inigo Quilez (https://iquilezles.org/articles/distfunctions2d/)
        //  ====================================================================
        const crtFrag = `
        #ifdef GL_FRAGMENT_PRECISION_HIGH
        precision highp float;
        #else
        precision mediump float;
        #endif

        uniform float time;
        uniform vec2 resolution;
        uniform float uScanStrength;
        uniform float uCurvature;
        uniform float uWarmth;

        varying vec2 outTexCoord;

        float sdRoundedBox (vec2 p, vec2 b, float r)
        {
            vec2 q = abs(p) - b + vec2(r);
            return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
        }

        void main ()
        {
            vec2 uv = outTexCoord;
            vec2 centered = uv * 2.0 - 1.0;

            //  Subtle CRT glass barrel curvature coordinates
            vec2 curveOffset = centered.yx * centered.yx * uCurvature;
            vec2 curved = centered + centered * curveOffset;

            //  Rounded CRT tube aperture & dark arcade cabinet bezel surround
            float bezelDist = sdRoundedBox(curved, vec2(0.955, 0.935), 0.11);
            float insideTube = 1.0 - smoothstep(-0.015, 0.012, bezelDist);

            if (insideTube < 0.01)
            {
                //  Matte dark arcade bezel plastic with faint cabinet specular bevel
                float bevel = exp(-abs(bezelDist - 0.025) * 45.0) * 0.22;
                vec3 bezelCol = vec3(0.035, 0.038, 0.048) + vec3(0.24, 0.28, 0.34) * bevel;
                gl_FragColor = vec4(bezelCol * 0.94, 0.94);
                return;
            }

            //  Curved inner glass edge shadow & subtle inner phosphor rim
            float tubeEdgeShadow = smoothstep(-0.18, 0.01, bezelDist);
            float rimHighlight = exp(-abs(bezelDist + 0.012) * 58.0) * 0.28;

            //  Phosphor RGB subpixel aperture grille (vertical RGB micro-stripes)
            float px = uv.x * resolution.x;
            float triad = mod(floor(px), 3.0);
            vec3 phosphorMask = vec3(0.08, 0.08, 0.08);

            if (triad < 0.5)
            {
                phosphorMask = vec3(0.18, 0.02, 0.02);
            }
            else if (triad < 1.5)
            {
                phosphorMask = vec3(0.02, 0.18, 0.03);
            }
            else
            {
                phosphorMask = vec3(0.02, 0.05, 0.20);
            }

            //  Crisp horizontal CRT scanlines
            float scanWave = 0.5 + 0.5 * sin(uv.y * resolution.y * 3.14159);
            float scanDark = (1.0 - scanWave) * uScanStrength;

            //  Subtle 60Hz phosphor flicker & slow rolling refresh hum bar
            float flicker = 0.022 * sin(time * 47.0) + 0.014 * cos(time * 23.0);
            float rollPos = fract(uv.y - time * 0.16);
            float rollBar = exp(-abs(rollPos - 0.5) * 26.0) * 0.085;

            //  Curved CRT glass glossy reflection band in upper-left quadrant
            vec2 reflP = centered - vec2(-0.42, 0.44);
            float reflBand = (reflP.x * 0.8 + reflP.y * 1.15) * 4.2;
            float reflDiag = exp(-(reflBand * reflBand));
            float reflClip = smoothstep(0.62, 0.12, length(reflP));
            float glassGlare = reflDiag * reflClip * 0.16;

            //  Organic CRT corner vignette
            float vig = smoothstep(0.55, 1.38, length(centered));

            //  Combine overlay tint + darkening alpha cleanly using premultiplied alpha
            vec3 warmTint = mix(vec3(0.08, 0.16, 0.24), vec3(0.22, 0.16, 0.08), uWarmth);
            vec3 overlayCol = phosphorMask * 0.65
                            + vec3(0.75, 0.88, 1.0) * (glassGlare + rimHighlight)
                            + warmTint * (rollBar + 0.12);

            float darkAlpha = scanDark + vig * 0.42 + tubeEdgeShadow * 0.55 + flicker;
            float glowAlpha = glassGlare + rimHighlight * 0.6 + rollBar * 0.5;
            float alpha = clamp(darkAlpha + glowAlpha, 0.04, 0.88);

            //  Keep scanline valleys dark while letting glass reflections & phosphor glow shine
            vec3 finalRgb = overlayCol * clamp(glowAlpha * 2.2 + 0.35, 0.0, 1.0);
            finalRgb = mix(finalRgb, vec3(0.015, 0.02, 0.03), clamp(tubeEdgeShadow * 0.85, 0.0, 0.85));

            //  Premultiplied alpha output
            gl_FragColor = vec4(finalRgb * alpha, alpha);
        }
        `;

        this.crtShader = this.add.shader({
            name: 'CrtArcadeCabinetOverlayShader',
            fragmentSource: crtFrag,
            initialUniforms: {
                resolution: [ 800, 600 ],
                uScanStrength: 0.28,
                uCurvature: 0.10,
                uWarmth: 0.15
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                const presets = [
                    { scan: 0.28, curve: 0.10, warmth: 0.15 },
                    { scan: 0.44, curve: 0.14, warmth: 0.08 },
                    { scan: 0.32, curve: 0.12, warmth: 0.85 }
                ];
                const p = presets[this.presetIndex];

                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('uScanStrength', p.scan);
                setUniform('uCurvature', p.curve);
                setUniform('uWarmth', p.warmth);
            }
        }, 400, 300, 800, 600).setDepth(50);

        //  Top title & bottom control hint above bezel edge for crystal readability
        this.add.text(400, 20, 'CRT Arcade Cabinet Overlay', {
            fontFamily: 'monospace',
            fontSize: '20px',
            color: '#9efcff',
            stroke: '#040812',
            strokeThickness: 5
        }).setOrigin(0.5).setDepth(60);

        this.add.text(400, 576, 'WASD / Arrows: Fly  |  SPACE / Click: Rapid Fire  |  C: Toggle CRT  |  S: CRT Preset  |  R: Auto', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#d8f4ff',
            stroke: '#040812',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(60);

        //  Scene-scoped keyboard & pointer input (zero Phaser.Input.Keyboard globals)
        this.cursors = this.input.keyboard.createCursorKeys();
        this.keys = this.input.keyboard.addKeys('W,A,S,D');
        this.spaceKey = this.input.keyboard.addKey('SPACE');

        this.input.keyboard.addKey('C').on('down', () => this.toggleCrt());
        this.input.keyboard.addKey('S').on('down', () => this.cyclePreset());
        this.input.keyboard.addKey('R').on('down', () =>
        {
            this.autoPilot = true;
        });

        this.input.on('pointerdown', (pointer) =>
        {
            this.pointerDown = true;
            this.autoPilot = false;
            this.player.x = Phaser.Math.Clamp(pointer.x, 86, 714);
            this.firePlayerVolley(this.player.x, this.player.y - 26);
        });

        this.input.on('pointermove', (pointer) =>
        {
            if (pointer.isDown)
            {
                this.autoPilot = false;
                this.player.x = Phaser.Math.Clamp(pointer.x, 86, 714);
            }
        });

        this.input.on('pointerup', () =>
        {
            this.pointerDown = false;
        });
    }

    toggleCrt ()
    {
        this.crtEnabled = !this.crtEnabled;
        this.crtShader.setVisible(this.crtEnabled);
        this.updatePresetLabel();
    }

    cyclePreset ()
    {
        this.presetIndex = (this.presetIndex + 1) % 3;
        this.crtEnabled = true;
        this.crtShader.setVisible(true);
        this.updatePresetLabel();
    }

    updatePresetLabel ()
    {
        if (!this.crtEnabled)
        {
            this.presetText.setText('CRT: OFF (RAW)');
            return;
        }

        const names = [ 'ARCADE CLASSIC', 'HEAVY SCANLINES', 'WARM VINTAGE' ];
        this.presetText.setText('CRT: ' + names[this.presetIndex]);
    }

    spawnEnemyWave ()
    {
        const cols = 6;
        const startX = 165;
        const gapX = 94;

        for (let i = 0; i < cols; i++)
        {
            const isUfo = (i % 2 === 0);
            const x = startX + i * gapX;
            const y = isUfo ? 155 : 220;

            const sprite = this.add.image(x, y, isUfo ? 'enemyUfo' : 'enemyShip')
                .setScale(isUfo ? 1.45 : 1.05)
                .setRotation(isUfo ? 0 : Math.PI)
                .setDepth(10);

            this.enemies.push({
                sprite,
                baseX: x,
                baseY: y,
                phase: i * 0.85,
                hp: isUfo ? 2 : 1,
                points: isUfo ? 200 : 150
            });
        }
    }

    firePlayerVolley (x, y)
    {
        const offsets = [ -14, 14 ];

        for (let i = 0; i < offsets.length; i++)
        {
            const bolt = this.add.image(x + offsets[i], y, 'orbBlue')
                .setScale(0.72)
                .setDepth(9);

            this.bullets.push({ sprite: bolt, vx: 0, vy: -520 });
        }
    }

    spawnEnemyOrb (x, y)
    {
        const orb = this.add.image(x, y, 'orbRed')
            .setScale(0.78)
            .setDepth(9);

        this.enemyBullets.push({ sprite: orb, vx: Phaser.Math.Between(-35, 35), vy: 215 });
    }

    spawnScorePop (x, y, amount)
    {
        const pop = this.add.text(x, y, '+' + amount, {
            fontFamily: 'monospace',
            fontSize: '15px',
            fontStyle: 'bold',
            color: '#fff176',
            stroke: '#160800',
            strokeThickness: 3
        }).setOrigin(0.5).setDepth(20);

        this.scorePops.push({ text: pop, life: 580 });
    }

    updateScoreHud ()
    {
        if (this.score > this.hiScore)
        {
            this.hiScore = this.score;
        }

        const sStr = String(this.score).padStart(6, '0');
        const hStr = String(this.hiScore).padStart(6, '0');
        const wStr = String(this.wave).padStart(2, '0');
        this.scoreText.setText('1UP  ' + sStr + '    HI  ' + hStr + '    WAVE ' + wStr);
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        const t = time / 1000;

        //  Scroll arcade starfield downward
        this.starfield.tilePositionY -= 92 * dt;

        //  Player movement: manual Arrows / WASD or lively arcade attract-mode auto-pilot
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
            this.autoPilot = false;
            this.player.x = Phaser.Math.Clamp(this.player.x + moveX * 330 * dt, 86, 714);
            this.player.setRotation(Phaser.Math.Linear(this.player.rotation, moveX * 0.20, 0.16));
        }
        else if (this.autoPilot)
        {
            //  Track the nearest enemy smoothly while weaving horizontally
            const targetX = (this.enemies.length > 0)
                ? Phaser.Math.Clamp(this.enemies[0].sprite.x + Math.sin(t * 2.3) * 45, 110, 690)
                : 400 + Math.sin(t * 1.6) * 210;
            const dx = targetX - this.player.x;
            this.player.x = Phaser.Math.Linear(this.player.x, targetX, 0.055);
            this.player.setRotation(Phaser.Math.Clamp(dx * 0.004, -0.22, 0.22));
        }
        else
        {
            this.player.setRotation(Phaser.Math.Linear(this.player.rotation, 0, 0.14));
        }

        this.thruster.setPosition(this.player.x, this.player.y + 22);

        //  Auto-fire in attract mode or rapid-fire when holding SPACE / clicking
        this.fireCooldown -= delta;
        const wantsFire = this.autoPilot || this.spaceKey.isDown || this.pointerDown;

        if (wantsFire && this.fireCooldown <= 0)
        {
            this.fireCooldown = this.autoPilot ? 240 : 145;
            this.firePlayerVolley(this.player.x, this.player.y - 24);
        }

        //  Animate enemy squadron in arcade formation
        for (let i = 0; i < this.enemies.length; i++)
        {
            const e = this.enemies[i];
            e.sprite.x = e.baseX + Math.sin(t * 1.65 + e.phase) * 58;
            e.sprite.y = e.baseY + Math.cos(t * 2.4 + e.phase) * 18;
        }

        //  Periodic enemy return fire
        this.enemyFireTimer += delta;

        if (this.enemyFireTimer >= 720 && this.enemies.length > 0)
        {
            this.enemyFireTimer = 0;
            const shooter = this.enemies[Phaser.Math.Between(0, this.enemies.length - 1)];
            this.spawnEnemyOrb(shooter.sprite.x, shooter.sprite.y + 18);
        }

        //  Respawn fresh wave once cleared
        if (this.enemies.length === 0)
        {
            this.spawnTimer += delta;

            if (this.spawnTimer >= 420)
            {
                this.spawnTimer = 0;
                this.wave++;
                this.spawnEnemyWave();
                this.updateScoreHud();
            }
        }

        //  Update player plasma bolts & check enemy hits
        for (let i = this.bullets.length - 1; i >= 0; i--)
        {
            const b = this.bullets[i];
            b.sprite.x += b.vx * dt;
            b.sprite.y += b.vy * dt;

            let hit = false;

            for (let j = this.enemies.length - 1; j >= 0; j--)
            {
                const e = this.enemies[j];
                const d = Phaser.Math.Distance.Between(b.sprite.x, b.sprite.y, e.sprite.x, e.sprite.y);

                if (d < 30)
                {
                    hit = true;
                    e.hp--;
                    this.explosionEmitter.explode(e.hp <= 0 ? 16 : 6, e.sprite.x, e.sprite.y);

                    if (e.hp <= 0)
                    {
                        this.score += e.points;
                        this.spawnScorePop(e.sprite.x, e.sprite.y, e.points);
                        this.updateScoreHud();
                        e.sprite.destroy();
                        this.enemies.splice(j, 1);
                    }
                    break;
                }
            }

            if (hit || b.sprite.y < 36)
            {
                b.sprite.destroy();
                this.bullets.splice(i, 1);
            }
        }

        //  Update enemy shots
        for (let i = this.enemyBullets.length - 1; i >= 0; i--)
        {
            const eb = this.enemyBullets[i];
            eb.sprite.x += eb.vx * dt;
            eb.sprite.y += eb.vy * dt;
            eb.sprite.rotation += 5.0 * dt;

            const dPlayer = Phaser.Math.Distance.Between(eb.sprite.x, eb.sprite.y, this.player.x, this.player.y);

            if (dPlayer < 26)
            {
                this.explosionEmitter.explode(10, this.player.x, this.player.y);
                eb.sprite.destroy();
                this.enemyBullets.splice(i, 1);
                continue;
            }

            if (eb.sprite.y > 560 || eb.sprite.x < 40 || eb.sprite.x > 760)
            {
                eb.sprite.destroy();
                this.enemyBullets.splice(i, 1);
            }
        }

        //  Float & fade score popups
        for (let i = this.scorePops.length - 1; i >= 0; i--)
        {
            const sp = this.scorePops[i];
            sp.life -= delta;
            sp.text.y -= 42 * dt;
            sp.text.alpha = Math.max(0.0, sp.life / 580);

            if (sp.life <= 0)
            {
                sp.text.destroy();
                this.scorePops.splice(i, 1);
            }
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#03050c',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
