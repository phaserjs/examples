class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.portalX = 400;
        this.portalY = 304;
        this.vortexBoost = 0.0;
        this.warpOffsetX = 0.0;
        this.warpOffsetY = 0.0;
        this.targetWarpX = 0.0;
        this.targetWarpY = 0.0;
        this.orbList = [];
        this.orbitSparks = [];
        this.orbSpawnTimer = 0.0;
        this.knightCycle = 0.42;
        this.knightDirection = 1;
    }

    preload ()
    {
        this.load.image('bg', 'assets/skies/cavern1.png');
        this.load.atlas('knight', 'assets/animations/knight.png', 'assets/animations/knight.json');
        this.load.image('orbBlue', 'assets/sprites/orb-blue.png');
        this.load.image('orbRed', 'assets/sprites/orb-red.png');
        this.load.image('orbGreen', 'assets/sprites/orb-green.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Mystical dark violet cavern backdrop
        this.add.image(400, 300, 'bg').setDisplaySize(800, 600).setTint(0x4b4478);

        //  Arcane floor reflection pool under the portal gateway
        this.floorGlow = this.add.ellipse(400, 488, 360, 74, 0x6f42ff, 0.28);
        this.floorGlow.setBlendMode(Phaser.BlendModes.ADD);

        //  Generate a smooth anti-aliased elliptical gateway texture to mask the vortex shader
        if (!this.textures.exists('portalEllipticalMask'))
        {
            const canvasTex = this.textures.createCanvas('portalEllipticalMask', 320, 420);
            const ctx = canvasTex.getContext();
            ctx.clearRect(0, 0, 320, 420);
            ctx.save();
            ctx.translate(160, 210);
            ctx.scale(1.0, 420 / 320);

            const grad = ctx.createRadialGradient(0, 0, 118, 0, 0, 146);
            grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
            grad.addColorStop(0.84, 'rgba(255, 255, 255, 1.0)');
            grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');

            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(0, 0, 146, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
            canvasTex.refresh();
        }

        //  Glowing outer plasma halo behind the masked portal gateway
        const coronaFrag = `
        #ifdef GL_FRAGMENT_PRECISION_HIGH
        precision highp float;
        #else
        precision mediump float;
        #endif

        uniform float time;
        uniform vec2 resolution;
        uniform float boost;

        varying vec2 outTexCoord;

        void main ()
        {
            vec2 p = (outTexCoord - 0.5) * 2.0;
            //  Elliptical distance matching the 320x420 gateway proportions
            vec2 ep = vec2(p.x / 0.64, p.y / 0.78);
            float r = length(ep);
            float angle = atan(ep.y, ep.x);

            float wave = sin(angle * 7.0 - time * 3.4) * 0.04 + cos(angle * 13.0 + time * 4.8) * 0.02;
            float ringDist = abs(r - (1.0 + wave));
            float rimGlow = exp(-ringDist * 8.5);
            float outerAura = exp(-max(0.0, r - 0.92) * 3.2) * 0.65;

            vec3 cyan = vec3(0.18, 0.94, 1.0);
            vec3 purple = vec3(0.68, 0.22, 1.0);
            vec3 col = mix(purple, cyan, 0.5 + 0.5 * sin(angle * 3.0 - time * 2.5));
            col *= (rimGlow * (1.25 + boost * 0.8) + outerAura);

            float alpha = clamp(rimGlow * 0.95 + outerAura * 0.55, 0.0, 1.0);
            gl_FragColor = vec4(col * alpha, alpha);
        }
        `;

        this.coronaShader = this.add.shader({
            name: 'MagicPortalCoronaShader',
            fragmentSource: coronaFrag,
            initialUniforms: {
                resolution: [ 440, 520 ],
                boost: 0.0
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('boost', this.vortexBoost);
            }
        }, this.portalX, this.portalY, 440, 520);
        this.coronaShader.setBlendMode(Phaser.BlendModes.ADD);

        //  Swirling purple/cyan dimensional vortex fragment shader
        const vortexFrag = `
        #ifdef GL_FRAGMENT_PRECISION_HIGH
        precision highp float;
        #else
        precision mediump float;
        #endif

        uniform float time;
        uniform vec2 resolution;
        uniform float boost;
        uniform vec2 warpOffset;

        varying vec2 outTexCoord;

        //  Value noise & FBM inspired by The Book of Shaders / Inigo Quilez
        float hash21 (vec2 p)
        {
            p = fract(p * vec2(127.1, 311.7));
            p += dot(p, p + 34.53);
            return fract(p.x * p.y);
        }

        float noise (vec2 p)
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
            float sum = 0.0;
            float amp = 0.5;
            mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);

            for (int i = 0; i < 4; i++)
            {
                sum += amp * noise(p);
                p = rot * p * 2.02 + vec2(9.2, 23.4);
                amp *= 0.5;
            }

            return sum;
        }

        void main ()
        {
            vec2 p = (outTexCoord - 0.5) * 2.0 - warpOffset * 0.22;
            float r = length(p);
            float angle = atan(p.y, p.x);

            //  Logarithmic dimensional swirl pulled inward toward the core
            float swirlSpeed = time * (2.2 + boost * 1.4);
            float twist = angle + 4.8 / (r + 0.34) - swirlSpeed;

            //  Layered spiral energy arms + FBM plasma turbulence
            float armsA = sin(twist * 3.0 + fbm(p * 3.2 - time * 0.9) * 3.6) * 0.5 + 0.5;
            float armsB = sin(twist * 5.0 - time * 1.8 + r * 5.0) * 0.5 + 0.5;
            float nebula = fbm(vec2(cos(twist), sin(twist)) * (r * 3.4) + vec2(time * 0.5, -time * 0.7));

            float energy = armsA * 0.55 + armsB * 0.25 + nebula * 0.55;

            //  Deep cosmic void core -> vivid royal violet -> luminous electric cyan rim
            vec3 voidCore = vec3(0.05, 0.02, 0.16);
            vec3 deepPurple = vec3(0.42, 0.10, 0.88);
            vec3 brightViolet = vec3(0.76, 0.26, 1.0);
            vec3 electricCyan = vec3(0.14, 0.94, 1.0);
            vec3 whiteHot = vec3(0.92, 0.98, 1.0);

            vec3 col = mix(voidCore, deepPurple, smoothstep(0.06, 0.45, r + energy * 0.22));
            col = mix(col, brightViolet, smoothstep(0.32, 0.82, energy) * smoothstep(0.08, 0.55, r));
            col = mix(col, electricCyan, smoothstep(0.55, 1.02, energy * 0.78 + r * 0.45));

            //  Bright glowing portal singularity center & shimmering outer event-horizon rim
            float coreFlash = exp(-r * 5.2) * (0.65 + 0.35 * sin(time * 6.0));
            float rimHighlight = smoothstep(0.66, 0.94, r) * (0.75 + 0.25 * armsB);
            col += mix(electricCyan, whiteHot, 0.55) * (coreFlash * 0.9 + rimHighlight * (0.95 + boost * 0.55));

            //  Subtle twinkling dimensional stars pulled along the spiral
            float stars = smoothstep(0.76, 0.95, fbm(vec2(angle * 3.5 + r * 6.0, r * 10.0 - time * 3.0)));
            col += whiteHot * stars * 0.55;

            gl_FragColor = vec4(col, 1.0);
        }
        `;

        //  Apply the elliptical portal mask to the swirling vortex shader
        this.portalMask = this.add.image(this.portalX, this.portalY, 'portalEllipticalMask').setVisible(false);
        this.vortexShader = this.add.shader({
            name: 'MagicPortalVortexMaskShader',
            fragmentSource: vortexFrag,
            initialUniforms: {
                resolution: [ 320, 420 ],
                boost: 0.0,
                warpOffset: [ 0.0, 0.0 ]
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('boost', this.vortexBoost);
                setUniform('warpOffset', [ this.warpOffsetX, this.warpOffsetY ]);
            }
        }, this.portalX, this.portalY, 320, 420);
        this.vortexShader.enableFilters().filters.external.addMask(this.portalMask, false);

        //  Swirling dimensional spark emitter along the portal edge
        this.portalSparks = this.add.particles(this.portalX, this.portalY, 'flares', {
            frame: [ 'blue', 'white', 'red' ],
            x: { min: -135, max: 135 },
            y: { min: -185, max: 185 },
            speed: { min: 18, max: 64 },
            angle: { min: 0, max: 360 },
            scale: { start: 0.22, end: 0.0 },
            alpha: { start: 0.85, end: 0.0 },
            lifespan: { min: 900, max: 1800 },
            frequency: 60,
            blendMode: 'ADD',
            advance: 1200
        });

        //  Burst emitter when clicking to surge the portal
        this.surgeEmitter = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'white' ],
            speed: { min: 90, max: 260 },
            angle: { min: 0, max: 360 },
            scale: { start: 0.34, end: 0.0 },
            alpha: { start: 1.0, end: 0.0 },
            lifespan: { min: 450, max: 900 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Animated knight emerging from the dimensional portal
        if (!this.anims.exists('portal-knight-run'))
        {
            this.anims.create({
                key: 'portal-knight-run',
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

        this.knight = this.add.sprite(this.portalX, this.portalY + 45, 'knight');
        this.knight.play('portal-knight-run');
        this.knight.setDepth(12);

        //  Pre-populate glowing dimensional orbs already emerging from the vortex
        for (let i = 0; i < 6; i++)
        {
            this.spawnOrb(i / 6.0);
        }

        //  Orbiting arcane rim sparks circling the elliptical gateway
        const sparkFrames = [ 'blue', 'white', 'blue', 'red' ];

        for (let i = 0; i < 14; i++)
        {
            const spark = this.add.image(this.portalX, this.portalY, 'flares', sparkFrames[i % sparkFrames.length]);
            spark.setBlendMode(Phaser.BlendModes.ADD);
            spark.setDepth(15);

            this.orbitSparks.push({
                sprite: spark,
                angle: (i / 14) * Math.PI * 2,
                speed: 1.15 + (i % 3) * 0.28,
                rx: 146 + (i % 2) * 14,
                ry: 196 + (i % 3) * 10,
                baseScale: 0.18 + (i % 4) * 0.06
            });
        }

        //  Pointer gently warps the vortex center toward the cursor
        this.input.on('pointermove', (pointer) =>
        {
            this.targetWarpX = Phaser.Math.Clamp((pointer.x - this.portalX) / 360, -1.0, 1.0);
            this.targetWarpY = Phaser.Math.Clamp((this.portalY - pointer.y) / 280, -1.0, 1.0);
        });

        //  Click triggers a dimensional surge & launches a wave of glowing orbs
        this.input.on('pointerdown', () =>
        {
            this.triggerPortalSurge();
        });

        //  Space immediately summons a fresh knight emergence from the portal
        this.spaceKey = this.input.keyboard.addKey('SPACE');
        this.spaceKey.on('down', () =>
        {
            this.knightCycle = 0.05;
            this.knightDirection = -this.knightDirection;
            this.triggerPortalSurge();
        });

        //  Top title and bottom controls hint
        this.add.text(400, 24, 'Magic Portal Vortex Mask Shader', {
            fontFamily: 'Arial, sans-serif',
            fontSize: '22px',
            fontStyle: 'bold',
            color: '#e8f7ff',
            stroke: '#120828',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);

        this.add.text(400, 572, 'Move mouse to warp vortex  |  Click: Dimensional Surge & Orbs  |  SPACE: Summon Knight', {
            fontFamily: 'Arial, sans-serif',
            fontSize: '14px',
            color: '#b7ecff',
            stroke: '#0d061f',
            strokeThickness: 3
        }).setOrigin(0.5).setDepth(20);
    }

    triggerPortalSurge ()
    {
        this.vortexBoost = 1.45;
        this.surgeEmitter.explode(24, this.portalX, this.portalY);

        for (let i = 0; i < 4; i++)
        {
            this.spawnOrb(0.0);
        }
    }

    spawnOrb (initialAge)
    {
        const orbKeys = [ 'orbBlue', 'orbGreen', 'orbRed' ];
        const key = orbKeys[Phaser.Math.Between(0, orbKeys.length - 1)];
        const sprite = this.add.image(this.portalX, this.portalY, key);
        sprite.setBlendMode(Phaser.BlendModes.ADD);
        sprite.setDepth(11);

        this.orbList.push({
            sprite: sprite,
            age: initialAge,
            duration: Phaser.Math.FloatBetween(2.6, 3.8),
            angle: Phaser.Math.FloatBetween(0.0, Math.PI * 2),
            spin: Phaser.Math.FloatBetween(1.4, 2.4) * (Math.random() < 0.5 ? 1 : -1),
            maxRadiusX: Phaser.Math.FloatBetween(210, 340),
            maxRadiusY: Phaser.Math.FloatBetween(150, 240)
        });
    }

    update (time, delta)
    {
        const dt = delta * 0.001;
        const t = time * 0.001;

        //  Smooth vortex boost decay and pointer warp follow
        this.vortexBoost = Math.max(0.0, this.vortexBoost - dt * 1.15);
        this.warpOffsetX = Phaser.Math.Linear(this.warpOffsetX, this.targetWarpX, Math.min(1.0, dt * 6.0));
        this.warpOffsetY = Phaser.Math.Linear(this.warpOffsetY, this.targetWarpY, Math.min(1.0, dt * 6.0));

        //  Pulse floor reflection under the portal
        this.floorGlow.setScale(1.0 + Math.sin(t * 3.5) * 0.06 + this.vortexBoost * 0.12, 1.0);
        this.floorGlow.setAlpha(0.24 + Math.sin(t * 4.2) * 0.06 + this.vortexBoost * 0.12);

        //  Animate knight emerging from the vortex center and charging outward
        this.knightCycle += dt * 0.24;

        if (this.knightCycle >= 1.0)
        {
            this.knightCycle = 0.0;
            this.knightDirection = -this.knightDirection;
        }

        const p = this.knightCycle;
        const easeOut = 1.0 - Math.pow(1.0 - p, 2.2);
        const knightX = this.portalX + this.knightDirection * easeOut * 290.0;
        const knightY = this.portalY + 28.0 + easeOut * 88.0 - Math.sin(p * Math.PI) * 18.0;
        const knightScale = Phaser.Math.Linear(0.55, 2.55, Math.min(1.0, p * 1.45));
        const fadeIn = Phaser.Math.Clamp(p * 5.0, 0.0, 1.0);
        const fadeOut = Phaser.Math.Clamp((1.0 - p) * 5.5, 0.0, 1.0);

        this.knight.setPosition(knightX, knightY);
        this.knight.setScale(knightScale);
        this.knight.setFlipX(this.knightDirection < 0);
        this.knight.setAlpha(Math.min(fadeIn, fadeOut));

        //  Spawn and update glowing orbs spiraling outward from the portal core
        this.orbSpawnTimer += dt;

        if (this.orbSpawnTimer >= 0.55 && this.orbList.length < 18)
        {
            this.orbSpawnTimer = 0.0;
            this.spawnOrb(0.0);
        }

        for (let i = this.orbList.length - 1; i >= 0; i--)
        {
            const orb = this.orbList[i];
            orb.age += dt / orb.duration;

            if (orb.age >= 1.0)
            {
                orb.sprite.destroy();
                this.orbList.splice(i, 1);
                continue;
            }

            const progress = orb.age;
            const radiusEase = Math.pow(progress, 0.85);
            const curAngle = orb.angle + progress * orb.spin * 2.2;

            orb.sprite.setPosition(
                this.portalX + Math.cos(curAngle) * orb.maxRadiusX * radiusEase,
                this.portalY + Math.sin(curAngle) * orb.maxRadiusY * radiusEase
            );

            const orbScale = Phaser.Math.Linear(0.2, 1.25, Math.sin(progress * Math.PI));
            const orbAlpha = Math.min(progress * 4.5, (1.0 - progress) * 3.5, 1.0);
            orb.sprite.setScale(orbScale);
            orb.sprite.setAlpha(orbAlpha);
        }

        //  Orbit sparks smoothly around the glowing elliptical portal rim
        for (let i = 0; i < this.orbitSparks.length; i++)
        {
            const item = this.orbitSparks[i];
            item.angle += dt * (item.speed + this.vortexBoost * 1.6);

            const x = this.portalX + Math.cos(item.angle) * item.rx;
            const y = this.portalY + Math.sin(item.angle) * item.ry;
            const pulse = 0.78 + 0.35 * Math.sin(t * 7.0 + i * 1.3);

            item.sprite.setPosition(x, y);
            item.sprite.setScale(item.baseScale * pulse * (1.0 + this.vortexBoost * 0.25));
            item.sprite.setAlpha(0.55 + 0.45 * Math.sin(item.angle + 0.6));
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#09061a',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
