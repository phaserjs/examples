class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.glitchIntensity = 0.92;
        this.flashAmount = 0.45;
        this.hitSeed = 1.37;
        this.hitTimer = 0.65;
        this.autoHits = true;
        this.hitCount = 0;
        this.baseX = 400;
        this.baseY = 304;
    }

    preload ()
    {
        this.load.image('bg', 'assets/skies/space3.png');
        this.load.image('touhou', 'assets/pics/touhou1.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Dark cyber-indigo backdrop
        this.add.image(400, 300, 'bg').setDisplaySize(800, 600).setTint(0x2c345e);

        //  Stylized cyber grid & scanline arena backdrop
        const bgGrid = this.add.graphics();
        bgGrid.lineStyle(1, 0x2de2e6, 0.14);

        for (let x = 0; x <= 800; x += 40)
        {
            bgGrid.lineBetween(x, 0, x, 600);
        }

        for (let y = 0; y <= 600; y += 40)
        {
            bgGrid.lineBetween(0, y, 800, y);
        }

        //  Holographic arena halo behind the character
        this.arenaRing = this.add.ellipse(400, 312, 340, 340, 0x7b2cbf, 0.14);
        this.arenaRing.setStrokeStyle(2, 0x00f5d4, 0.35);

        const frag = `
        #ifdef GL_FRAGMENT_PRECISION_HIGH
        precision highp float;
        #else
        precision mediump float;
        #endif

        uniform float time;
        uniform vec2 resolution;
        uniform float glitchIntensity;
        uniform float flashAmount;
        uniform float hitSeed;
        uniform sampler2D iChannel0;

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
            p += dot(p, p + 41.23);
            return fract(p.x * p.y);
        }

        vec4 sampleSprite (vec2 uv)
        {
            //  Map padded 360x476 shader quad back onto native 262x466 sprite UVs
            vec2 mapped = vec2(
                (uv.x - 0.5) * (360.0 / 262.0) + 0.5,
                (uv.y - 0.5) * (476.0 / 466.0) + 0.5
            );

            if (mapped.x < 0.0 || mapped.x > 1.0 || mapped.y < 0.0 || mapped.y > 1.0)
            {
                return vec4(0.0);
            }

            return texture2D(iChannel0, mapped);
        }

        void main ()
        {
            vec2 uv = outTexCoord;

            //  Subtle ambient interference plus strong damage-burst glitch intensity
            float intensity = max(glitchIntensity, 0.08);
            float tStep = floor(time * 24.0) + hitSeed * 17.0;

            //  Coarse and fine horizontal scanline slice tearing
            float bandId = floor(uv.y * 14.0);
            float bandRnd = hash11(bandId + tStep * 0.37);
            float coarseTrigger = step(1.0 - intensity * 0.62, bandRnd);
            float coarseShift = (hash11(bandId * 3.1 + tStep) - 0.5) * 0.24 * intensity * coarseTrigger;

            float fineId = floor(uv.y * 56.0);
            float fineRnd = hash11(fineId * 1.7 + tStep * 0.91);
            float fineTrigger = step(1.0 - intensity * 0.45, fineRnd);
            float fineShift = (hash11(fineId * 5.3 + tStep) - 0.5) * 0.11 * intensity * fineTrigger;

            //  Subtle horizontal wave jitter during heavy impact
            float wave = sin(uv.y * 90.0 + time * 55.0) * 0.008 * glitchIntensity;

            vec2 tornUV = uv + vec2(coarseShift + fineShift + wave, 0.0);

            //  Chromatic RGB channel split
            float split = (0.006 + 0.048 * glitchIntensity) * (0.7 + 0.6 * hash11(tStep + 2.7));
            float splitY = (hash11(tStep + 9.3) - 0.5) * 0.018 * glitchIntensity;

            vec4 texR = sampleSprite(tornUV + vec2(split, splitY));
            vec4 texG = sampleSprite(tornUV);
            vec4 texB = sampleSprite(tornUV - vec2(split, -splitY * 0.5));

            float alpha = max(texG.a, max(texR.a, texB.a) * 0.92);

            if (alpha <= 0.01)
            {
                //  Occasional stray cyber-static glitch bars in empty space near sprite
                vec2 blockId = floor(uv * vec2(18.0, 44.0));
                float blockRnd = hash21(blockId + tStep);
                float nearCenter = 1.0 - smoothstep(0.18, 0.46, abs(uv.x - 0.5));
                float bar = step(0.986 - glitchIntensity * 0.055, blockRnd) * nearCenter * glitchIntensity;

                if (bar > 0.01)
                {
                    vec3 barCol = mix(vec3(0.0, 0.95, 1.0), vec3(1.0, 0.15, 0.68), hash21(blockId + 3.1));
                    float barAlpha = bar * 0.85;
                    gl_FragColor = vec4(barCol * barAlpha, barAlpha);
                    return;
                }

                gl_FragColor = vec4(0.0);
                return;
            }

            //  Compose RGB split channels with neon magenta/cyan ghost fringes
            vec3 col = vec3(texR.r, texG.g, texB.b);
            float fringeR = max(0.0, texR.a - texG.a);
            float fringeB = max(0.0, texB.a - texG.a);
            col += vec3(1.0, 0.12, 0.45) * fringeR * (0.65 + glitchIntensity * 0.65);
            col += vec3(0.05, 0.92, 1.0) * fringeB * (0.65 + glitchIntensity * 0.65);

            //  Scanline modulation and digital static snow blocks inside the sprite
            float scanline = 0.86 + 0.14 * sin(uv.y * resolution.y * 1.4 + time * 18.0);
            col *= mix(1.0, scanline, 0.35 + glitchIntensity * 0.55);

            vec2 snowCell = floor(uv * vec2(96.0, 140.0));
            float snow = hash21(snowCell + tStep);
            float staticMask = step(0.84 - glitchIntensity * 0.36, snow) * glitchIntensity;
            vec3 staticCol = mix(vec3(0.1, 1.0, 0.95), vec3(1.0, 0.2, 0.72), hash21(snowCell + 7.7));
            col = mix(col, staticCol, staticMask * 0.65);

            //  Brief high-contrast damage impact flash
            col = mix(col, vec3(1.0, 0.92, 0.98), flashAmount * 0.78);

            gl_FragColor = vec4(col * alpha, alpha);
        }
        `;

        //  Padded quad (360x476 for 262x466 sprite) so horizontal slice tearing never clips
        this.glitchShader = this.add.shader({
            name: 'SpriteGlitchDamageHitShader',
            fragmentSource: frag,
            initialUniforms: {
                resolution: [ 360, 476 ],
                glitchIntensity: this.glitchIntensity,
                flashAmount: this.flashAmount,
                hitSeed: this.hitSeed,
                iChannel0: 0
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('glitchIntensity', this.glitchIntensity);
                setUniform('flashAmount', this.flashAmount);
                setUniform('hitSeed', this.hitSeed);
            }
        }, this.baseX, this.baseY, 360, 476, [ 'touhou' ]);

        //  Electric hit-spark burst emitter (manual explode on each damage hit)
        this.hitSparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'red', 'white' ],
            speed: { min: 90, max: 320 },
            angle: { min: 0, max: 360 },
            scale: { start: 0.32, end: 0.0 },
            alpha: { start: 1.0, end: 0.0 },
            lifespan: { min: 260, max: 620 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Trigger an initial burst hit immediately so the showcase starts hot
        this.triggerHit(400, 290, false);

        //  Click anywhere to inflict a heavy glitch hit
        this.input.on('pointerdown', (pointer) =>
        {
            this.triggerHit(pointer.x, pointer.y, true);
        });

        //  Space triggers a critical glitch burst; A toggles auto-hits
        this.spaceKey = this.input.keyboard.addKey('SPACE');
        this.spaceKey.on('down', () =>
        {
            this.triggerHit(400 + Phaser.Math.Between(-50, 50), 280 + Phaser.Math.Between(-60, 60), true);
        });

        this.autoKey = this.input.keyboard.addKey('A');
        this.autoKey.on('down', () =>
        {
            this.autoHits = !this.autoHits;
            this.updateHud();
        });

        //  Top title and bottom controls hint
        this.add.text(400, 24, 'Sprite Glitch Damage Hit Shader', {
            fontFamily: 'Arial, sans-serif',
            fontSize: '22px',
            fontStyle: 'bold',
            color: '#e8fbff',
            stroke: '#120826',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.hintText = this.add.text(400, 572, '', {
            fontFamily: 'Arial, sans-serif',
            fontSize: '14px',
            color: '#9bf6ff',
            stroke: '#0d061c',
            strokeThickness: 3
        }).setOrigin(0.5);

        this.updateHud();
    }

    triggerHit (x, y, withShake)
    {
        this.hitCount++;
        const isCrit = (this.hitCount % 3 === 0);

        this.glitchIntensity = isCrit ? 1.0 : 0.86;
        this.flashAmount = isCrit ? 0.95 : 0.72;
        this.hitSeed = Phaser.Math.FloatBetween(0.0, 99.0);
        this.hitTimer = 1.45;

        const impactX = Phaser.Math.Clamp(x, 300, 500);
        const impactY = Phaser.Math.Clamp(y, 170, 420);

        this.hitSparks.explode(isCrit ? 26 : 16, impactX, impactY);

        if (withShake)
        {
            this.cameras.main.shake(110, isCrit ? 0.009 : 0.005);
        }

        //  Floating neon damage readout
        const dmg = isCrit ? Phaser.Math.Between(220, 390) : Phaser.Math.Between(85, 175);
        const label = isCrit ? `-${dmg} CRIT!` : `-${dmg}`;
        const popup = this.add.text(impactX + Phaser.Math.Between(-24, 24), impactY - 18, label, {
            fontFamily: 'Arial, sans-serif',
            fontSize: isCrit ? '26px' : '21px',
            fontStyle: 'bold',
            color: isCrit ? '#ff3b9a' : '#00f5d4',
            stroke: '#0b0518',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.tweens.add({
            targets: popup,
            y: popup.y - 68,
            alpha: 0,
            scale: isCrit ? 1.25 : 1.08,
            duration: 780,
            ease: 'Cubic.easeOut',
            onComplete: () =>
            {
                popup.destroy();
            }
        });
    }

    updateHud ()
    {
        const autoLabel = this.autoHits ? 'ON' : 'OFF';
        this.hintText.setText(`Click or SPACE: Trigger glitch hit  |  A: Auto-Burst (${autoLabel})`);
    }

    update (time, delta)
    {
        const dt = delta * 0.001;

        //  Exponential decay on glitch severity and impact flash
        this.glitchIntensity = Math.max(0.0, this.glitchIntensity - dt * 1.18);
        this.flashAmount = Math.max(0.0, this.flashAmount - dt * 4.2);

        //  Micro positional knockback jitter while heavily glitched
        const jitter = this.glitchIntensity * this.glitchIntensity * 9.0;
        this.glitchShader.setPosition(
            this.baseX + Phaser.Math.FloatBetween(-jitter, jitter),
            this.baseY + Phaser.Math.FloatBetween(-jitter * 0.4, jitter * 0.4)
        );

        //  Pulse background arena ring with impact energy
        this.arenaRing.setScale(1.0 + this.glitchIntensity * 0.12);
        this.arenaRing.setAlpha(0.35 + this.glitchIntensity * 0.55);

        //  Periodic automatic damage bursts
        if (this.autoHits)
        {
            this.hitTimer -= dt;

            if (this.hitTimer <= 0.0)
            {
                this.triggerHit(
                    400 + Phaser.Math.Between(-65, 65),
                    290 + Phaser.Math.Between(-90, 90),
                    false
                );
            }
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#090717',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
