class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.skyShader = null;
        this.customBursts = [
            { x: 0.26, y: 0.72, age: 0.22, hue: 0.12 },
            { x: 0.76, y: 0.68, age: 0.45, hue: 0.58 }
        ];
        this.burstCursor = 0;
        this.themeIndex = 0;
        this.bannerGroup = null;
        this.bannerText = null;
        this.bannerShadow = null;
        this.ratingStars = [];
        this.knight = null;
        this.dudes = [];
        this.gems = [];
        this.sparkEmitter = null;
        this.themeText = null;
        this.salvoTimer = 0;
    }

    preload ()
    {
        this.load.atlas('knight', 'assets/animations/knight.png', 'assets/animations/knight.json');
        this.load.spritesheet('dude', 'src/games/firstgame/assets/dude.png', { frameWidth: 32, frameHeight: 48 });
        this.load.image('star', 'assets/sprites/star.png');
        this.load.image('gem', 'assets/sprites/gem.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Procedural multi-colour bursting fireworks over a starry night sky
        //  Cosine palette formula credited to Inigo Quilez (https://iquilezles.org/articles/palettes/)
        const frag = `
        #ifdef GL_FRAGMENT_PRECISION_HIGH
        precision highp float;
        #else
        precision mediump float;
        #endif

        uniform float time;
        uniform vec2 resolution;
        uniform vec4 uBurst0;
        uniform vec4 uBurst1;
        uniform float uTheme;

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
            p += dot(p, p + 34.53);
            return fract(p.x * p.y);
        }

        vec3 iqPalette (float t)
        {
            if (uTheme < 0.5)
            {
                return 0.58 + 0.42 * cos(6.28318 * (t + vec3(0.0, 0.33, 0.67)));
            }
            if (uTheme < 1.5)
            {
                return mix(vec3(1.0, 0.84, 0.25), vec3(0.18, 0.94, 1.0), 0.5 + 0.5 * sin(t * 6.28318));
            }
            return 0.55 + 0.45 * cos(6.28318 * (t * 0.8 + vec3(0.85, 0.18, 0.48)));
        }

        vec3 evalFirework (vec2 p, vec2 center, float age, float seed, float hue)
        {
            if (age <= 0.0 || age >= 1.0)
            {
                return vec3(0.0);
            }

            vec3 baseCol = iqPalette(hue);
            vec3 accCol = iqPalette(hue + 0.22);
            vec3 outCol = vec3(0.0);

            //  Soft illuminated atmospheric sky flash around the detonation point
            float flash = exp(-length(p - center) * 3.8) * exp(-age * 4.5) * 0.55;
            outCol += mix(baseCol, vec3(1.0, 0.96, 0.88), 0.45) * flash;

            //  Expanding ring of sparkling starburst embers with gravity droop
            float expand = pow(age, 0.58) * 0.36;
            float fade = (1.0 - age) * (1.0 - age);

            for (int j = 0; j < 18; j++)
            {
                float fj = float(j);
                float angle = (fj / 18.0) * 6.28318 + hash11(seed * 17.3 + fj) * 0.28;
                float speedScale = 0.55 + 0.55 * hash11(seed * 31.7 + fj * 3.1);
                vec2 dir = vec2(cos(angle), sin(angle)) * speedScale;

                vec2 pos = center + dir * expand - vec2(0.0, age * age * 0.13);
                float d = length(p - pos);

                //  Core spark + secondary trailing ember behind it
                float twinkle = 0.65 + 0.35 * sin(time * 24.0 + fj * 5.2 + seed * 11.0);
                float spark = (0.00055 / (d * d + 0.00022)) * fade * twinkle;

                vec2 trailPos = center + dir * (expand * 0.84) - vec2(0.0, age * age * 0.10);
                float dtTrail = length(p - trailPos);
                float trail = (0.00022 / (dtTrail * dtTrail + 0.00035)) * fade * 0.65;

                vec3 sparkTint = mix(baseCol, accCol, hash11(fj * 7.1 + seed));
                outCol += sparkTint * (spark + trail) * 0.28;
            }

            //  Bright white-gold core flash right as the shell bursts
            float coreDist = length(p - center);
            float coreBurst = exp(-coreDist * 26.0) * exp(-age * 11.0) * 1.4;
            outCol += vec3(1.0, 0.98, 0.90) * coreBurst;

            return outCol;
        }

        void main ()
        {
            vec2 uv = outTexCoord;
            float aspect = resolution.x / resolution.y;
            vec2 p = vec2((uv.x - 0.5) * aspect, uv.y);

            //  Rich starry night sky gradient
            vec3 zenith = vec3(0.02, 0.03, 0.11);
            vec3 midSky = vec3(0.06, 0.05, 0.20);
            vec3 horizonGlow = vec3(0.16, 0.09, 0.28);
            vec3 col = mix(horizonGlow, midSky, smoothstep(0.08, 0.45, uv.y));
            col = mix(col, zenith, smoothstep(0.45, 0.98, uv.y));

            //  Twinkling procedural starfield
            vec2 starGrid = uv * vec2(88.0, 56.0);
            vec2 sid = floor(starGrid);
            vec2 sf = fract(starGrid) - 0.5;
            float srnd = hash21(sid);

            if (srnd > 0.91 && uv.y > 0.22)
            {
                float dStar = length(sf);
                float twinkle = 0.55 + 0.45 * sin(time * (2.5 + srnd * 5.0) + srnd * 40.0);
                float starDot = smoothstep(0.14, 0.02, dStar) * twinkle;
                col += mix(vec3(0.75, 0.88, 1.0), vec3(1.0, 0.94, 0.78), fract(srnd * 13.7)) * starDot * 0.9;
            }

            //  Six staggered auto-cycling procedural sky fireworks (visible immediately at t=0!)
            for (int i = 0; i < 6; i++)
            {
                float fi = float(i);
                float cycle = 2.4 + fi * 0.27;
                float phase = time + fi * 0.62 + 1.15;
                float id = floor(phase / cycle);
                float tNorm = fract(phase / cycle);

                float seed = id * 13.7 + fi * 41.3;
                float bx = (hash11(seed + 1.1) - 0.5) * aspect * 0.78;
                float by = 0.44 + hash11(seed + 2.7) * 0.40;
                float hue = fract(hash11(seed + 4.9) + fi * 0.17);

                if (tNorm < 0.22)
                {
                    //  Rising rocket streak up to detonation height
                    float rise = tNorm / 0.22;
                    vec2 rocketPos = vec2(bx, mix(0.12, by, 1.0 - pow(1.0 - rise, 2.0)));
                    float dRocket = length(p - rocketPos);
                    col += vec3(1.0, 0.88, 0.55) * (0.00035 / (dRocket * dRocket + 0.00025)) * 0.35;
                }
                else
                {
                    float age = (tNorm - 0.22) / 0.78;
                    col += evalFirework(p, vec2(bx, by), age, seed, hue);
                }
            }

            //  Two interactive click-detonated firework bursts
            vec2 c0 = vec2((uBurst0.x - 0.5) * aspect, uBurst0.y);
            vec2 c1 = vec2((uBurst1.x - 0.5) * aspect, uBurst1.y);
            col += evalFirework(p, c0, uBurst0.z, 91.3, uBurst0.w) * 1.25;
            col += evalFirework(p, c1, uBurst1.z, 147.9, uBurst1.w) * 1.25;

            //  Silhouetted festival hills along the bottom horizon
            float hillA = 0.19 + 0.032 * sin(uv.x * 7.5 + 0.8) + 0.014 * cos(uv.x * 16.0);
            float hillB = 0.14 + 0.022 * sin(uv.x * 11.0 + 2.4);

            if (uv.y < hillA)
            {
                col = mix(col * 0.25, vec3(0.05, 0.04, 0.14), 0.88);
            }
            if (uv.y < hillB)
            {
                col = vec3(0.03, 0.03, 0.09);
            }

            //  Gentle tone mapping to keep overlapping fireworks luminous without clipping harshly
            col = col / (vec3(1.0) + col * 0.45);
            gl_FragColor = vec4(col, 1.0);
        }
        `;

        this.skyShader = this.add.shader({
            name: 'VictoryFireworksSkyShader',
            fragmentSource: frag,
            initialUniforms: {
                resolution: [ 800, 600 ],
                uBurst0: [ 0.26, 0.72, 0.22, 0.12 ],
                uBurst1: [ 0.76, 0.68, 0.45, 0.58 ],
                uTheme: 0.0
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('uBurst0', [
                    this.customBursts[0].x,
                    this.customBursts[0].y,
                    this.customBursts[0].age,
                    this.customBursts[0].hue
                ]);
                setUniform('uBurst1', [
                    this.customBursts[1].x,
                    this.customBursts[1].y,
                    this.customBursts[1].age,
                    this.customBursts[1].hue
                ]);
                setUniform('uTheme', this.themeIndex);
            }
        }, 400, 300, 800, 600).setDepth(0);

        //  Sparkle emitter for golden banner & click celebration bursts
        this.sparkEmitter = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'blue', 'red', 'green', 'white' ],
            speed: { min: 70, max: 220 },
            scale: { start: 0.30, end: 0.0 },
            alpha: { start: 0.95, end: 0.0 },
            lifespan: 520,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(14);

        //  Create animations for celebrating knight and Phaser dudes
        if (!this.anims.exists('knight-cheer'))
        {
            this.anims.create({
                key: 'knight-cheer',
                frames: this.anims.generateFrameNames('knight', { prefix: 'attack_A/frame', start: 0, end: 13, zeroPad: 4 }),
                frameRate: 14,
                repeat: -1
            });
        }

        if (!this.anims.exists('dude-left'))
        {
            this.anims.create({
                key: 'dude-left',
                frames: this.anims.generateFrameNumbers('dude', { start: 0, end: 3 }),
                frameRate: 10,
                repeat: -1
            });
        }

        if (!this.anims.exists('dude-turn'))
        {
            this.anims.create({
                key: 'dude-turn',
                frames: [ { key: 'dude', frame: 4 } ],
                frameRate: 10
            });
        }

        if (!this.anims.exists('dude-right'))
        {
            this.anims.create({
                key: 'dude-right',
                frames: this.anims.generateFrameNumbers('dude', { start: 5, end: 8 }),
                frameRate: 10,
                repeat: -1
            });
        }

        //  Celebration podium ground rim
        this.add.ellipse(400, 515, 560, 44, 0x261848, 0.65).setDepth(3);
        this.add.ellipse(400, 512, 460, 26, 0xffe066, 0.16).setBlendMode(Phaser.BlendModes.ADD).setDepth(4);

        //  Celebrating hero knight in the center
        this.knight = this.add.sprite(400, 472, 'knight')
            .setScale(2.15)
            .setDepth(9);
        this.knight.play('knight-cheer');

        //  Four celebrating animated Phaser dudes jumping joyfully on both sides
        const dudeSpecs = [
            { x: 215, y: 492, anim: 'dude-right', phase: 0.0, scale: 1.45 },
            { x: 295, y: 498, anim: 'dude-right', phase: 1.3, scale: 1.55 },
            { x: 505, y: 498, anim: 'dude-left', phase: 2.4, scale: 1.55 },
            { x: 585, y: 492, anim: 'dude-left', phase: 3.6, scale: 1.45 }
        ];

        for (let i = 0; i < dudeSpecs.length; i++)
        {
            const ds = dudeSpecs[i];
            const spr = this.add.sprite(ds.x, ds.y, 'dude')
                .setScale(ds.scale)
                .setDepth(8);
            spr.play(ds.anim);

            this.dudes.push({ sprite: spr, baseY: ds.y, phase: ds.phase });
        }

        //  Spinning victory trophy gems flanking the stage
        const gemPositions = [ 135, 665 ];

        for (let i = 0; i < gemPositions.length; i++)
        {
            const gem = this.add.image(gemPositions[i], 486, 'gem')
                .setScale(1.75)
                .setDepth(8);

            this.gems.push({ sprite: gem, baseY: 486, phase: i * 1.9 });
        }

        //  Bouncing 'STAGE CLEAR!' victory banner with golden glow & rating stars
        this.bannerShadow = this.add.text(404, 174, 'STAGE CLEAR!', {
            fontFamily: 'monospace',
            fontSize: '68px',
            fontStyle: 'bold',
            color: '#ff6f00',
            stroke: '#520f48',
            strokeThickness: 14
        }).setOrigin(0.5).setAlpha(0.75).setDepth(10);

        this.bannerText = this.add.text(400, 170, 'STAGE CLEAR!', {
            fontFamily: 'monospace',
            fontSize: '68px',
            fontStyle: 'bold',
            color: '#fff176',
            stroke: '#1e0b38',
            strokeThickness: 10
        }).setOrigin(0.5).setDepth(11);

        //  Three spinning victory rating stars beneath the banner
        const starOffsets = [ -78, 0, 78 ];

        for (let i = 0; i < starOffsets.length; i++)
        {
            const star = this.add.image(400 + starOffsets[i], 236, 'star')
                .setScale(i === 1 ? 1.85 : 1.45)
                .setTint(0xffe45c)
                .setDepth(11);

            this.ratingStars.push({ sprite: star, baseScale: i === 1 ? 1.85 : 1.45, phase: i * 1.1 });
        }

        this.add.text(400, 278, 'PERFECT VICTORY  //  BONUS +50,000', {
            fontFamily: 'monospace',
            fontSize: '15px',
            fontStyle: 'bold',
            color: '#9efcff',
            stroke: '#120828',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(12);

        //  Top HUD title & colour palette readout
        this.add.text(400, 24, 'Victory Fireworks Celebration', {
            fontFamily: 'monospace',
            fontSize: '21px',
            color: '#fff2a8',
            stroke: '#0c0824',
            strokeThickness: 5
        }).setOrigin(0.5).setDepth(20);

        this.themeText = this.add.text(400, 48, 'Palette: Rainbow Carnival', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#a8e8ff',
            stroke: '#0c0824',
            strokeThickness: 3
        }).setOrigin(0.5).setDepth(20);

        //  Bottom control hint
        this.add.text(400, 572, 'Click Sky: Launch Firework  |  SPACE: Grand Finale Salvo  |  C: Color Palette', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#d8f4ff',
            stroke: '#0c0824',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);

        //  Click anywhere in the sky to detonate a custom procedural shader firework
        this.input.on('pointerdown', (pointer) =>
        {
            this.launchCustomFirework(pointer.x, pointer.y);
        });

        this.input.keyboard.addKey('SPACE').on('down', () => this.triggerGrandFinale());
        this.input.keyboard.addKey('C').on('down', () => this.cycleTheme());
    }

    launchCustomFirework (worldX, worldY)
    {
        const slot = this.customBursts[this.burstCursor];
        slot.x = Phaser.Math.Clamp(worldX / 800, 0.08, 0.92);
        slot.y = Phaser.Math.Clamp(1.0 - worldY / 600, 0.28, 0.92);
        slot.age = 0.02;
        slot.hue = Math.random();

        this.burstCursor = (this.burstCursor + 1) % this.customBursts.length;
        this.sparkEmitter.explode(14, worldX, worldY);
    }

    triggerGrandFinale ()
    {
        this.launchCustomFirework(Phaser.Math.Between(160, 340), Phaser.Math.Between(100, 250));
        this.launchCustomFirework(Phaser.Math.Between(460, 640), Phaser.Math.Between(100, 250));
        this.sparkEmitter.explode(22, 400, 175);
    }

    cycleTheme ()
    {
        this.themeIndex = (this.themeIndex + 1) % 3;
        const names = [ 'Rainbow Carnival', 'Gold & Cyan Royal', 'Neon Festival' ];
        this.themeText.setText('Palette: ' + names[this.themeIndex]);
        this.triggerGrandFinale();
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        const t = time / 1000;

        //  Advance interactive shader firework ages
        for (let i = 0; i < this.customBursts.length; i++)
        {
            if (this.customBursts[i].age > 0.0 && this.customBursts[i].age < 1.0)
            {
                this.customBursts[i].age = Math.min(1.0, this.customBursts[i].age + dt * 0.62);
            }
        }

        //  Bouncing victory banner animation
        const bounce = Math.abs(Math.sin(t * 3.4));
        const bannerY = 170 - bounce * 14;
        const bannerScale = 1.0 + Math.sin(t * 6.8) * 0.035;

        this.bannerText.setPosition(400, bannerY).setScale(bannerScale);
        this.bannerShadow.setPosition(404, bannerY + 4).setScale(bannerScale);

        //  Spinning & pulsing victory rating stars
        for (let i = 0; i < this.ratingStars.length; i++)
        {
            const rs = this.ratingStars[i];
            rs.sprite.setRotation(Math.sin(t * 2.4 + rs.phase) * 0.32);
            rs.sprite.setScale(rs.baseScale + Math.sin(t * 5.0 + rs.phase) * 0.14);
        }

        //  Joyful hopping animation for the hero knight & celebrating dudes
        const knightHop = Math.abs(Math.sin(t * 4.2));
        this.knight.setY(472 - knightHop * 16);

        for (let i = 0; i < this.dudes.length; i++)
        {
            const d = this.dudes[i];
            const hop = Math.abs(Math.sin(t * 5.4 + d.phase));
            d.sprite.setY(d.baseY - hop * 22);
        }

        for (let i = 0; i < this.gems.length; i++)
        {
            const g = this.gems[i];
            g.sprite.setY(g.baseY + Math.sin(t * 3.5 + g.phase) * 9);
            g.sprite.setRotation(Math.sin(t * 2.5 + g.phase) * 0.2);
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#05061a',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
