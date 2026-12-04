class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.ripples = [];
        this.rippleCursor = 0;
        this.autoTimer = 0;
        this.dragCooldown = 0;
        this.lastDragX = 0;
        this.lastDragY = 0;
        this.school = [];
        this.splashBubbles = null;
        this.ambientBubbles = null;
    }

    preload ()
    {
        this.load.image('underwater1', 'assets/skies/underwater1.png');
        this.load.spritesheet('fish', 'assets/sprites/fish-136x80.png', { frameWidth: 136, frameHeight: 80 });
        this.load.image('bubble', 'assets/sprites/orb-blue.png');
    }

    create ()
    {
        //  Interactive pond surface shader with 6 simultaneous concentric refractive ripples
        //  and Blinn-Phong specular crest highlights over underwater1.
        const frag = `
        #ifdef GL_FRAGMENT_PRECISION_HIGH
        precision highp float;
        #else
        precision mediump float;
        #endif

        uniform sampler2D iChannel0;
        uniform float time;
        uniform vec2 resolution;
        uniform vec4 uRipple0;
        uniform vec4 uRipple1;
        uniform vec4 uRipple2;
        uniform vec4 uRipple3;
        uniform vec4 uRipple4;
        uniform vec4 uRipple5;

        varying vec2 outTexCoord;

        vec2 evalRippleGrad (vec2 uv, vec4 rp, float aspect, out float ringCrest)
        {
            ringCrest = 0.0;

            if (rp.w <= 0.001 || rp.z >= 1.0)
            {
                return vec2(0.0);
            }

            vec2 diff = (uv - rp.xy) * vec2(aspect, 1.0);
            float dist = length(diff);
            vec2 dir = diff / max(dist, 0.0001);

            float radius = rp.z * 0.72;
            float band = dist - radius;
            float env = exp(-band * band * 110.0) * exp(-dist * 1.75) * (1.0 - rp.z) * rp.w;

            //  Multi-ring damped wave slope for refraction normal and crest highlight
            float phase = band * 54.0;
            float slope = cos(phase) * env;
            float crest = max(0.0, sin(phase)) * env;

            ringCrest = crest;
            return dir * slope;
        }

        void main ()
        {
            vec2 uv = outTexCoord;
            float aspect = resolution.x / resolution.y;

            //  Gentle ambient pond undulation so the water feels alive between drops
            vec2 ambientGrad = vec2(
                cos(uv.x * 11.0 + time * 1.45 + sin(uv.y * 6.0 - time * 0.8)) * 0.06,
                sin(uv.y * 9.5 - time * 1.20 + cos(uv.x * 7.0 + time * 0.7)) * 0.06
            );

            //  Accumulate refractive gradients and crest highlights from all 6 ripples
            vec2 grad = ambientGrad;
            float c0 = 0.0;
            float c1 = 0.0;
            float c2 = 0.0;
            float c3 = 0.0;
            float c4 = 0.0;
            float c5 = 0.0;

            grad += evalRippleGrad(uv, uRipple0, aspect, c0);
            grad += evalRippleGrad(uv, uRipple1, aspect, c1);
            grad += evalRippleGrad(uv, uRipple2, aspect, c2);
            grad += evalRippleGrad(uv, uRipple3, aspect, c3);
            grad += evalRippleGrad(uv, uRipple4, aspect, c4);
            grad += evalRippleGrad(uv, uRipple5, aspect, c5);

            float totalCrest = c0 + c1 + c2 + c3 + c4 + c5;

            //  Refract underwater1 with subtle RGB dispersion across wave slopes
            vec2 refractOffset = vec2(grad.x / aspect, grad.y) * 0.036;
            vec2 uvR = clamp(uv + refractOffset * 1.12, 0.002, 0.998);
            vec2 uvG = clamp(uv + refractOffset * 1.00, 0.002, 0.998);
            vec2 uvB = clamp(uv + refractOffset * 0.88, 0.002, 0.998);

            float r = texture2D(iChannel0, uvR).r;
            float g = texture2D(iChannel0, uvG).g;
            float b = texture2D(iChannel0, uvB).b;
            vec3 col = vec3(r, g, b);

            //  Deep aquatic color grading + crisp surface normal for Blinn-Phong specular
            vec3 normal = normalize(vec3(-grad.x * 1.45, -grad.y * 1.45, 1.0));
            vec3 lightDir = normalize(vec3(-0.42, 0.58, 0.70));
            vec3 viewDir = vec3(0.0, 0.0, 1.0);
            vec3 halfVec = normalize(lightDir + viewDir);

            float diffLight = max(dot(normal, lightDir), 0.0);
            float spec = pow(max(dot(normal, halfVec), 0.0), 42.0);
            float broadGlint = pow(max(dot(normal, halfVec), 0.0), 10.0);

            //  Blend aqua surface sheen, caustic crest glow, and crisp sunlight glints
            col *= 0.84 + 0.24 * diffLight;
            col += vec3(0.16, 0.58, 0.72) * totalCrest * 0.36;
            col += vec3(0.68, 0.96, 1.0) * broadGlint * (0.06 + totalCrest * 0.38);
            col += vec3(0.92, 0.99, 1.0) * spec * (0.18 + totalCrest * 1.35);

            //  Soft pond edge vignette
            float vig = 1.0 - 0.28 * dot(uv - 0.5, uv - 0.5) * 2.2;
            col *= clamp(vig, 0.68, 1.0);

            gl_FragColor = vec4(col, 1.0);
        }
        `;

        //  Initialize 6 ripple uniform slots (x, y in WebGL UV 0..1, age 0..1, strength)
        for (let i = 0; i < 6; i++)
        {
            this.ripples.push({ x: 0.5, y: 0.5, age: 1.0, strength: 0.0, speed: 0.42 });
        }

        //  Pre-warm 3 staggered ripples so the pond shimmers vividly on frame 1
        this.ripples[0] = { x: 0.30, y: 0.62, age: 0.16, strength: 1.0, speed: 0.40 };
        this.ripples[1] = { x: 0.68, y: 0.40, age: 0.38, strength: 0.95, speed: 0.38 };
        this.ripples[2] = { x: 0.48, y: 0.28, age: 0.60, strength: 0.85, speed: 0.40 };
        this.rippleCursor = 3;

        this.add.shader({
            name: 'InteractiveWaterRipples',
            fragmentSource: frag,
            initialUniforms: {
                iChannel0: 0,
                resolution: [ 800, 600 ],
                uRipple0: [ 0.30, 0.62, 0.16, 1.0 ],
                uRipple1: [ 0.68, 0.40, 0.38, 0.95 ],
                uRipple2: [ 0.48, 0.28, 0.60, 0.85 ],
                uRipple3: [ 0.5, 0.5, 1.0, 0.0 ],
                uRipple4: [ 0.5, 0.5, 1.0, 0.0 ],
                uRipple5: [ 0.5, 0.5, 1.0, 0.0 ]
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);

                for (let i = 0; i < 6; i++)
                {
                    const rp = this.ripples[i];
                    setUniform('uRipple' + i, [ rp.x, rp.y, rp.age, rp.strength ]);
                }
            }
        }, 400, 300, 800, 600, [ 'underwater1' ]).setDepth(0);

        //  Gentle ambient bubbles drifting upward through the pond
        this.ambientBubbles = this.add.particles(0, 0, 'bubble', {
            x: { min: 40, max: 760 },
            y: 580,
            lifespan: { min: 3200, max: 5200 },
            speedY: { min: -55, max: -110 },
            speedX: { min: -14, max: 14 },
            scale: { start: 0.18, end: 0.42 },
            alpha: { start: 0.42, end: 0.0 },
            tint: [ 0x8ef7ff, 0xccfaff ],
            blendMode: Phaser.BlendModes.ADD,
            frequency: 220,
            quantity: 1
        }).setDepth(2);

        this.ambientBubbles.fastForward(2400);

        //  Splash bubble ring emitted at each drop location
        this.splashBubbles = this.add.particles(0, 0, 'bubble', {
            lifespan: { min: 520, max: 920 },
            speed: { min: 25, max: 85 },
            scale: { start: 0.24, end: 0.0 },
            alpha: { start: 0.72, end: 0.0 },
            tint: [ 0xb6fbff, 0xffffff, 0x62d9ff ],
            blendMode: Phaser.BlendModes.ADD,
            emitting: false
        }).setDepth(8);

        //  Create a layered school of 9 swimming fish beneath the pond surface
        const fishSpecs = [
            { x: 140, y: 155, frame: 0, scale: 0.44, speed: 62, dir: 1, depth: 3, tint: 0x7fd8e8, alpha: 0.78 },
            { x: 520, y: 195, frame: 1, scale: 0.48, speed: 58, dir: -1, depth: 3, tint: 0x8ce2f0, alpha: 0.80 },
            { x: 310, y: 265, frame: 2, scale: 0.62, speed: 84, dir: 1, depth: 5, tint: 0xd0f7ff, alpha: 0.92 },
            { x: 660, y: 310, frame: 0, scale: 0.66, speed: 78, dir: -1, depth: 5, tint: 0xdcfaff, alpha: 0.94 },
            { x: 210, y: 365, frame: 1, scale: 0.74, speed: 96, dir: 1, depth: 6, tint: 0xffffff, alpha: 1.0 },
            { x: 470, y: 425, frame: 2, scale: 0.58, speed: 74, dir: -1, depth: 4, tint: 0xaeeef8, alpha: 0.88 },
            { x: 610, y: 140, frame: 1, scale: 0.42, speed: 54, dir: 1, depth: 3, tint: 0x76cfe0, alpha: 0.72 },
            { x: 120, y: 465, frame: 0, scale: 0.68, speed: 92, dir: 1, depth: 6, tint: 0xe6fbff, alpha: 0.96 },
            { x: 390, y: 320, frame: 2, scale: 0.54, speed: 70, dir: -1, depth: 4, tint: 0xbaf2fa, alpha: 0.86 }
        ];

        for (let i = 0; i < fishSpecs.length; i++)
        {
            const spec = fishSpecs[i];
            const sprite = this.add.sprite(spec.x, spec.y, 'fish', spec.frame)
                .setScale(spec.scale)
                .setAlpha(spec.alpha)
                .setDepth(spec.depth);

            if (spec.tint !== 0xffffff)
            {
                sprite.setTint(spec.tint);
            }

            sprite.setFlipX(spec.dir < 0);

            this.school.push({
                sprite: sprite,
                baseScale: spec.scale,
                baseY: spec.y,
                speed: spec.speed,
                dir: spec.dir,
                boost: 0,
                bobAmp: 10 + (i % 4) * 5,
                bobFreq: 1.3 + (i % 3) * 0.45,
                phase: i * 1.25,
                wiggleFreq: 5.2 + (i % 3) * 1.1
            });
        }

        //  Click or drag across the pond to spawn expanding ripples
        this.input.on('pointerdown', (pointer) =>
        {
            this.spawnRipple(pointer.x, pointer.y, 1.15, true);
            this.lastDragX = pointer.x;
            this.lastDragY = pointer.y;
            this.dragCooldown = 70;
        });

        this.input.on('pointermove', (pointer) =>
        {
            if (pointer.isDown && this.dragCooldown <= 0)
            {
                const moved = Phaser.Math.Distance.Between(pointer.x, pointer.y, this.lastDragX, this.lastDragY);

                if (moved >= 34)
                {
                    this.spawnRipple(pointer.x, pointer.y, 0.85, false);
                    this.lastDragX = pointer.x;
                    this.lastDragY = pointer.y;
                    this.dragCooldown = 75;
                }
            }
        });

        //  SPACE drops a synchronized triple splash burst
        const spaceKey = this.input.keyboard.addKey('SPACE');
        spaceKey.on('down', () =>
        {
            this.spawnRipple(220, 260, 1.1, true);
            this.spawnRipple(400, 320, 1.2, true);
            this.spawnRipple(580, 260, 1.1, true);
        });

        //  Clean HUD title and bottom control hint
        this.add.text(400, 24, 'Interactive Water Ripples', {
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: '22px',
            fontStyle: 'bold',
            color: '#e8ffff',
            stroke: '#042230',
            strokeThickness: 5
        }).setOrigin(0.5).setDepth(20);

        this.add.text(400, 572, 'Click or drag to spawn water ripples  |  SPACE: Ripple burst', {
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: '13px',
            color: '#c8f6ff',
            stroke: '#041d29',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);
    }

    spawnRipple (worldX, worldY, strength, withBubbles)
    {
        const slot = this.ripples[this.rippleCursor];
        slot.x = Phaser.Math.Clamp(worldX / 800, 0.04, 0.96);
        slot.y = Phaser.Math.Clamp(1.0 - (worldY / 600), 0.04, 0.96);
        slot.age = 0.0;
        slot.strength = strength;
        slot.speed = Phaser.Math.FloatBetween(0.38, 0.48);

        this.rippleCursor = (this.rippleCursor + 1) % this.ripples.length;

        if (withBubbles)
        {
            this.splashBubbles.explode(10, worldX, worldY);
        }

        //  Startle nearby swimming fish so they dart away from the splash
        for (let i = 0; i < this.school.length; i++)
        {
            const f = this.school[i];
            const dist = Phaser.Math.Distance.Between(f.sprite.x, f.sprite.y, worldX, worldY);

            if (dist < 175)
            {
                f.boost = Math.max(f.boost, 130 * (1.0 - dist / 175));

                if (Math.abs(f.sprite.x - worldX) > 12)
                {
                    f.dir = (f.sprite.x >= worldX) ? 1 : -1;
                }
            }
        }
    }

    update (time, delta)
    {
        const dt = Math.min(delta / 1000, 0.05);
        const t = time / 1000;

        if (this.dragCooldown > 0)
        {
            this.dragCooldown -= delta;
        }

        //  Advance expanding ripple rings
        for (let i = 0; i < this.ripples.length; i++)
        {
            const rp = this.ripples[i];

            if (rp.age < 1.0)
            {
                rp.age = Math.min(1.0, rp.age + dt * rp.speed);
            }
        }

        //  Auto-drop gentle pond ripples so the scene stays lively without input
        this.autoTimer += delta;

        if (this.autoTimer >= 920)
        {
            this.autoTimer = 0;
            const rx = Phaser.Math.Between(110, 690);
            const ry = Phaser.Math.Between(95, 505);
            this.spawnRipple(rx, ry, Phaser.Math.FloatBetween(0.85, 1.10), true);
        }

        //  Update swimming fish school
        for (let i = 0; i < this.school.length; i++)
        {
            const f = this.school[i];
            f.boost = Phaser.Math.Linear(f.boost, 0, dt * 2.8);

            const vx = (f.speed + f.boost) * f.dir;
            f.sprite.x += vx * dt;

            if (f.dir > 0 && f.sprite.x > 890)
            {
                f.sprite.x = -90;
            }
            else if (f.dir < 0 && f.sprite.x < -90)
            {
                f.sprite.x = 890;
            }

            const prevY = f.sprite.y;
            const targetY = f.baseY + Math.sin(t * f.bobFreq + f.phase) * f.bobAmp;
            f.sprite.y = Phaser.Math.Linear(f.sprite.y, targetY, dt * 4.0);

            const vy = (f.sprite.y - prevY) / Math.max(dt, 0.001);
            f.sprite.setFlipX(f.dir < 0);
            f.sprite.setRotation(Phaser.Math.Clamp(vy * 0.0024 * f.dir, -0.20, 0.20));

            const wiggle = Math.sin(t * f.wiggleFreq + f.phase) * 0.045;
            f.sprite.setScale(f.baseScale * (1.0 + wiggle), f.baseScale * (1.0 - wiggle * 0.65));
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    parent: 'phaser-example',
    width: 800,
    height: 600,
    backgroundColor: '#05202e',
    scene: Example
};

const game = new Phaser.Game(config);
