class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.ufo = null;
        this.coreOrb = null;
        this.coreGlow = null;
        this.lightningShader = null;
        this.sparkEmitter = null;
        this.autoOrbit = true;
        this.pointerDown = false;
        this.targetX = 620;
        this.targetY = 235;
        this.strikeStrength = 1.0;
        this.overloadStrength = 0.0;
        this.autoStrikeTimer = 0;
        this.cursors = null;
        this.keys = null;
    }

    preload ()
    {
        this.load.image('spaceBg', 'assets/skies/space3.png');
        this.load.image('ufo', 'assets/sprites/ufo.png');
        this.load.image('orbBlue', 'assets/sprites/orb-blue.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Dark space backdrop so additive electric cyan/white arcs pop sharply
        this.add.image(400, 300, 'spaceBg')
            .setTint(0x667799)
            .setDepth(0);

        //  Glowing plasma core aura behind orb-blue
        this.coreGlow = this.add.image(400, 315, 'flares', 'blue')
            .setBlendMode(Phaser.BlendModes.ADD)
            .setScale(1.3)
            .setAlpha(0.75)
            .setDepth(3);

        //  Floating orb-blue Tesla energy core cradled under the UFO
        this.coreOrb = this.add.image(400, 326, 'orbBlue')
            .setScale(2.2)
            .setDepth(4);

        //  Floating UFO vessel wrapped inside the electric aura
        this.ufo = this.add.image(400, 290, 'ufo')
            .setScale(3.6)
            .setDepth(5);

        //  Electric spark burst emitter at lightning strike impact points
        this.sparkEmitter = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'white' ],
            speed: { min: 65, max: 230 },
            scale: { start: 0.34, end: 0.0 },
            alpha: { start: 1.0, end: 0.0 },
            lifespan: 340,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(12);

        //  Procedural crackling cyan/white Tesla arcs & snapping bolts shader (WebGL1 / GLSL ES 1.00)
        //  Value-noise FBM lightning displacement based on classic 2D procedural FBM techniques.
        const frag = `
        #ifdef GL_FRAGMENT_PRECISION_HIGH
        precision highp float;
        #else
        precision mediump float;
        #endif

        uniform float time;
        uniform vec2 resolution;
        uniform vec2 uCorePos;
        uniform vec2 uTargetPos;
        uniform float uStrike;
        uniform float uOverload;

        varying vec2 outTexCoord;

        float hash11 (float p)
        {
            p = fract(p * 0.1031);
            p *= p + 33.33;
            p *= p + p;
            return fract(p);
        }

        float noise1D (float x)
        {
            float i = floor(x);
            float f = fract(x);
            float u = f * f * (3.0 - 2.0 * f);
            return mix(hash11(i), hash11(i + 1.0), u);
        }

        float fbm1D (float x)
        {
            float v = 0.0;
            float a = 0.5;
            for (int i = 0; i < 4; i++)
            {
                v += a * (noise1D(x) * 2.0 - 1.0);
                x = x * 2.13 + 17.3;
                a *= 0.5;
            }
            return v;
        }

        float boltIntensity (vec2 p, vec2 a, vec2 b, float seed, float width, float jitter)
        {
            vec2 ab = b - a;
            float len = max(length(ab), 0.0001);
            vec2 dir = ab / len;
            vec2 perp = vec2(-dir.y, dir.x);

            vec2 ap = p - a;
            float proj = dot(ap, dir);
            float t = clamp(proj / len, 0.0, 1.0);

            //  Pin bolt strictly to endpoints a and b while crackling wildly in the middle
            float envelope = sin(t * 3.14159);
            float snapTime = floor(time * 24.0) * 1.73 + time * 4.5;
            float disp = fbm1D(t * 7.5 + seed * 13.7 + snapTime) * jitter * envelope;

            vec2 closest = a + dir * (t * len) + perp * disp;
            float d = length(p - closest);

            float endFade = smoothstep(-0.04, 0.01, proj) * smoothstep(len + 0.04, len - 0.01, proj);
            float core = width / (d + width * 0.45);
            return pow(core, 1.85) * endFade;
        }

        void main ()
        {
            float aspect = resolution.x / resolution.y;
            vec2 p = vec2((outTexCoord.x - 0.5) * aspect, outTexCoord.y - 0.5);
            vec2 core = vec2((uCorePos.x - 0.5) * aspect, uCorePos.y - 0.5);
            vec2 target = vec2((uTargetPos.x - 0.5) * aspect, uTargetPos.y - 0.5);

            vec2 rel = p - core;
            float r = length(rel);
            float ang = atan(rel.y, rel.x);

            float energy = 0.0;

            //  1. Four crackling Tesla plasma arcs wrapping continuously around the UFO & orb-blue core
            for (int i = 0; i < 4; i++)
            {
                float fi = float(i);
                float baseR = 0.135 + fi * 0.018 + 0.015 * sin(time * 4.2 + fi * 2.1);
                float spin = time * (2.6 + fi * 0.75) * (mod(fi, 2.0) < 0.5 ? 1.0 : -1.0);
                float jitterR = fbm1D(ang * 2.8 + spin + fi * 9.3 + floor(time * 22.0) * 0.85) * 0.042;
                float ringD = abs(r - (baseR + jitterR));

                //  Intermittent arc segments so electricity snaps and leaps organically
                float seg = smoothstep(-0.15, 0.55, sin(ang * 2.0 + spin * 1.4 + fi * 1.9));
                float arc = (0.0038 / (ringD + 0.0022)) * (0.45 + 0.55 * seg);
                energy += pow(arc, 1.45) * 0.32;
            }

            //  2. Soft electric plasma corona right around the UFO & orb core
            float corona = exp(-r * 7.8) * (0.55 + 0.25 * sin(time * 18.0));
            energy += corona * 0.85;

            //  3. Primary & forked secondary lightning bolts snapping toward pointer / auto-target
            if (uStrike > 0.01)
            {
                float mainBolt = boltIntensity(p, core, target, 1.3, 0.0046, 0.085);
                float secondBolt = boltIntensity(p, core, target, 5.7, 0.0032, 0.115) * 0.65;

                //  Forked branch splitting off mid-bolt
                vec2 mid = mix(core, target, 0.52);
                vec2 perp = normalize(vec2(-(target.y - core.y), target.x - core.x) + vec2(0.0001));
                float side = (hash11(floor(time * 16.0)) > 0.5) ? 1.0 : -1.0;
                vec2 forkEnd = mix(core, target, 0.86) + perp * (0.095 * side);
                float forkBolt = boltIntensity(p, mid, forkEnd, 9.1, 0.0028, 0.055) * 0.55;

                //  Glowing impact plasma flare at target tip
                float tipGlow = exp(-length(p - target) * 18.0) * 1.15;

                energy += (mainBolt + secondBolt + forkBolt + tipGlow) * uStrike;
            }

            //  4. Radial overload discharge burst (triggered via SPACE)
            if (uOverload > 0.01)
            {
                for (int j = 0; j < 6; j++)
                {
                    float fj = float(j);
                    float a = fj * 1.0472 + time * 1.6;
                    vec2 tip = core + vec2(cos(a), sin(a)) * (0.34 + 0.08 * sin(time * 14.0 + fj));
                    energy += boltIntensity(p, core, tip, 20.0 + fj * 3.1, 0.004, 0.07) * uOverload * 0.85;
                }
            }

            //  Electric blue -> vivid cyan -> scorching white-hot filament ramp
            vec3 deepBlue = vec3(0.04, 0.34, 1.0);
            vec3 electricCyan = vec3(0.22, 0.88, 1.0);
            vec3 whiteHot = vec3(0.92, 0.99, 1.0);

            vec3 col = deepBlue * energy * 0.65;
            col += electricCyan * pow(clamp(energy, 0.0, 2.5), 1.25) * 0.72;
            col += whiteHot * smoothstep(0.65, 2.2, energy) * 1.15;

            //  Additive blend mode adds col directly to the scene
            gl_FragColor = vec4(col, 1.0);
        }
        `;

        this.lightningShader = this.add.shader({
            name: 'ElectricLightningAura',
            fragmentSource: frag,
            initialUniforms: {
                resolution: [ 800, 600 ],
                uCorePos: [ 0.5, 0.5 ],
                uTargetPos: [ 620 / 800, 1.0 - 235 / 600 ],
                uStrike: 1.0,
                uOverload: 0.0
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('uCorePos', [ this.ufo.x / 800, 1.0 - (this.ufo.y + 18) / 600 ]);
                setUniform('uTargetPos', [ this.targetX / 800, 1.0 - this.targetY / 600 ]);
                setUniform('uStrike', this.strikeStrength);
                setUniform('uOverload', this.overloadStrength);
            }
        }, 400, 300, 800, 600)
            .setBlendMode(Phaser.BlendModes.ADD)
            .setDepth(10);

        //  Keyboard input (Scene-scoped)
        this.cursors = this.input.keyboard.createCursorKeys();
        this.keys = this.input.keyboard.addKeys('W,A,S,D');

        const spaceKey = this.input.keyboard.addKey('SPACE');
        spaceKey.on('down', () =>
        {
            this.overloadStrength = 1.0;
            this.sparkEmitter.explode(20, this.ufo.x, this.ufo.y + 18);
        });

        const resetKey = this.input.keyboard.addKey('R');
        resetKey.on('down', () =>
        {
            this.autoOrbit = true;
        });

        //  Click or hold & drag anywhere to snap high-voltage lightning bolts to pointer
        this.input.on('pointerdown', (pointer) =>
        {
            this.pointerDown = true;
            this.snapBoltTo(pointer.x, pointer.y);
        });

        this.input.on('pointermove', (pointer) =>
        {
            if (this.pointerDown)
            {
                this.targetX = pointer.x;
                this.targetY = pointer.y;
                this.strikeStrength = 1.0;
            }
        });

        this.input.on('pointerup', () =>
        {
            this.pointerDown = false;
        });

        //  Immediate opening discharge burst so frame 1 is alive with sparks
        this.sparkEmitter.explode(14, this.targetX, this.targetY);

        //  HUD title & bottom control hint
        this.add.text(400, 24, 'Electric Lightning Aura', {
            fontFamily: 'monospace',
            fontSize: '22px',
            color: '#9cf6ff',
            stroke: '#040c1c',
            strokeThickness: 5
        }).setOrigin(0.5).setDepth(20);

        this.add.text(400, 572, 'Click & Drag: Snap Lightning Bolts  |  WASD / Arrows: Move UFO  |  SPACE: Overload', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#c4f8ff',
            stroke: '#040c1c',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);
    }

    snapBoltTo (x, y)
    {
        this.targetX = Phaser.Math.Clamp(x, 20, 780);
        this.targetY = Phaser.Math.Clamp(y, 50, 550);
        this.strikeStrength = 1.0;
        this.sparkEmitter.explode(14, this.targetX, this.targetY);
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        const t = time / 1000;

        //  UFO movement: WASD/Arrows or gentle floating hover orbit
        let moveX = 0;
        let moveY = 0;

        if (this.cursors.left.isDown || this.keys.A.isDown)
        {
            moveX -= 1;
        }
        if (this.cursors.right.isDown || this.keys.D.isDown)
        {
            moveX += 1;
        }
        if (this.cursors.up.isDown || this.keys.W.isDown)
        {
            moveY -= 1;
        }
        if (this.cursors.down.isDown || this.keys.S.isDown)
        {
            moveY += 1;
        }

        if (moveX !== 0 || moveY !== 0)
        {
            this.autoOrbit = false;
            const len = Math.hypot(moveX, moveY);
            this.ufo.x = Phaser.Math.Clamp(this.ufo.x + (moveX / len) * 250 * dt, 100, 700);
            this.ufo.y = Phaser.Math.Clamp(this.ufo.y + (moveY / len) * 250 * dt, 110, 470);
            this.ufo.setRotation(Phaser.Math.Linear(this.ufo.rotation, (moveX / len) * 0.18, 0.14));
        }
        else if (this.autoOrbit)
        {
            this.ufo.x = 400 + Math.sin(t * 0.9) * 85;
            this.ufo.y = 288 + Math.sin(t * 1.8) * 32;
            this.ufo.setRotation(Math.cos(t * 0.9) * 0.12);
        }
        else
        {
            this.ufo.setRotation(Phaser.Math.Linear(this.ufo.rotation, 0, 0.12));
        }

        //  Keep orb-blue Tesla core hovering gently beneath the UFO
        const bob = Math.sin(t * 5.2) * 3.5;
        this.coreOrb.setPosition(this.ufo.x, this.ufo.y + 34 + bob);
        this.coreOrb.rotation += 2.2 * dt;

        const glowPulse = 1.15 + Math.sin(t * 11.0) * 0.22 + this.overloadStrength * 0.7;
        this.coreGlow.setPosition(this.ufo.x, this.ufo.y + 22).setScale(glowPulse);

        //  Maintain or decay active lightning strike and radial overload
        if (this.pointerDown)
        {
            this.strikeStrength = 1.0;

            if (Math.random() < 0.35)
            {
                this.sparkEmitter.emitParticleAt(this.targetX, this.targetY, 1);
            }
        }
        else
        {
            this.strikeStrength = Math.max(0.0, this.strikeStrength - dt * 1.15);

            //  Auto-demo periodic Tesla arcs snapping to random points around the UFO
            this.autoStrikeTimer += delta;
            if (this.autoStrikeTimer >= 920)
            {
                this.autoStrikeTimer = 0;
                const ang = Phaser.Math.FloatBetween(0, Math.PI * 2);
                const dist = Phaser.Math.Between(165, 255);
                this.snapBoltTo(
                    this.ufo.x + Math.cos(ang) * dist,
                    this.ufo.y + Math.sin(ang) * dist * 0.75
                );
            }
        }

        if (this.overloadStrength > 0.0)
        {
            this.overloadStrength = Math.max(0.0, this.overloadStrength - dt * 1.45);
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#040814',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
