class Example extends Phaser.Scene
{
    constructor ()
    {
        super();
    }

    preload ()
    {
        this.load.image('car', 'assets/sprites/car-yellow.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Blazing desert sky, oversized sun, shimmering heat-haze mirage distortion,
        //  and 4 parallax scrolling sand dune layers synchronized with the racing car.
        const frag = `
        #ifdef GL_FRAGMENT_PRECISION_HIGH
        precision highp float;
        #else
        precision mediump float;
        #endif

        uniform float time;
        uniform vec2 resolution;
        uniform float scrollDist;
        uniform float heatIntensity;

        varying vec2 outTexCoord;

        float hash21 (vec2 p)
        {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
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

        float fgDuneHeight (float x, float scroll)
        {
            float phase = x * 3.4 + scroll;
            return 0.235 + 0.044 * sin(phase) + 0.017 * sin(phase * 2.1 + 1.2);
        }

        float fgDuneSlope (float x, float scroll)
        {
            float phase = x * 3.4 + scroll;
            return 3.4 * (0.044 * cos(phase) + 0.0357 * cos(phase * 2.1 + 1.2));
        }

        void main ()
        {
            vec2 uv = outTexCoord;
            float aspect = resolution.x / resolution.y;

            //  Rising desert heat-haze mirage shimmer strongest near the horizon & mid-dunes
            float heatDy = (uv.y - 0.44) * 3.6;
            float heatBand = exp(-(heatDy * heatDy));
            float wave1 = sin(uv.y * 74.0 - time * 7.8 + sin(uv.x * 14.0 + time * 1.9) * 1.6);
            float wave2 = cos(uv.x * 46.0 + uv.y * 58.0 - time * 6.4);
            vec2 mirageOffset = vec2(wave1 * 0.0068, wave2 * 0.0042) * heatIntensity * heatBand;
            vec2 mUv = uv + mirageOffset;

            //  Blazing desert sky gradient
            float skyT = clamp((mUv.y - 0.36) / 0.64, 0.0, 1.0);
            vec3 horizonGold = vec3(1.0, 0.87, 0.52);
            vec3 midAmber = vec3(0.98, 0.50, 0.16);
            vec3 upperRust = vec3(0.74, 0.27, 0.14);
            vec3 zenithDusk = vec3(0.26, 0.17, 0.31);

            vec3 col = mix(horizonGold, midAmber, smoothstep(0.0, 0.34, skyT));
            col = mix(col, upperRust, smoothstep(0.30, 0.72, skyT));
            col = mix(col, zenithDusk, smoothstep(0.68, 1.0, skyT));

            //  Oversized blazing desert sun distorted slightly by rising heat waves
            vec2 p = vec2(mUv.x * aspect, mUv.y);
            vec2 sunPos = vec2(0.70 * aspect, 0.72);
            float sunDist = length(p - sunPos);

            float sunGlow = exp(-sunDist * 2.5) * 0.68 + exp(-sunDist * 6.5) * 0.55;
            float coronaRing = exp(-abs(sunDist - 0.215) * 28.0) * (0.20 + 0.10 * sin(time * 4.0));
            float sunDisc = smoothstep(0.168, 0.150, sunDist);

            col += vec3(1.0, 0.65, 0.22) * (sunGlow + coronaRing);
            col = mix(col, vec3(1.0, 0.97, 0.84), sunDisc);

            //  Layer 0: Distant hazy dunes + shimmering mirage lake illusion at base
            float p0 = mUv.x * 2.8 + scrollDist * 0.18;
            float d0 = 0.455 + 0.055 * sin(p0) + 0.025 * cos(p0 * 2.3 + 0.9);
            float s0 = cos(p0) * 0.5 + 0.5;
            if (uv.y < d0)
            {
                vec3 d0Col = mix(vec3(0.72, 0.36, 0.22), vec3(0.95, 0.64, 0.34), s0);
                float miragePool = exp(-abs(uv.y - 0.405) * 44.0) * (0.55 + 0.45 * wave1);
                d0Col = mix(d0Col, vec3(1.0, 0.92, 0.76), miragePool * 0.55 * heatIntensity);
                col = mix(col, d0Col, smoothstep(d0, d0 - 0.012, uv.y));
            }

            //  Layer 1: Mid-far sweeping dunes
            float p1 = mUv.x * 3.3 + scrollDist * 0.38 + 1.7;
            float d1 = 0.385 + 0.052 * sin(p1) + 0.022 * sin(p1 * 2.15 - 0.6);
            float slope1 = cos(p1) + 0.85 * cos(p1 * 2.15 - 0.6);
            if (uv.y < d1)
            {
                vec3 shade1 = vec3(0.58, 0.24, 0.12);
                vec3 lit1 = vec3(0.96, 0.60, 0.24);
                vec3 d1Col = mix(shade1, lit1, smoothstep(-0.9, 1.1, slope1));
                float ridgeRim1 = exp(-abs(uv.y - d1) * 65.0);
                d1Col += vec3(1.0, 0.84, 0.45) * ridgeRim1 * 0.35;
                col = mix(col, d1Col, smoothstep(d1, d1 - 0.008, uv.y));
            }

            //  Layer 2: Mid-near warm ochre dunes
            float p2 = uv.x * 3.1 + scrollDist * 0.68 + 3.4;
            float d2 = 0.312 + 0.048 * sin(p2) + 0.020 * cos(p2 * 2.25 + 0.4);
            float slope2 = cos(p2) - 0.85 * sin(p2 * 2.25 + 0.4);
            if (uv.y < d2)
            {
                vec3 shade2 = vec3(0.46, 0.18, 0.09);
                vec3 lit2 = vec3(0.92, 0.54, 0.18);
                vec3 d2Col = mix(shade2, lit2, smoothstep(-1.0, 1.0, slope2));
                float grain2 = valueNoise(vec2(uv.x * 28.0 + scrollDist * 5.8, uv.y * 42.0));
                d2Col *= 0.92 + 0.14 * grain2;
                float ridgeRim2 = exp(-abs(uv.y - d2) * 70.0);
                d2Col += vec3(1.0, 0.82, 0.42) * ridgeRim2 * 0.40;
                col = mix(col, d2Col, smoothstep(d2, d2 - 0.007, uv.y));
            }

            //  Layer 3: Foreground racing dune ridge (exact contour shared with JS car)
            float d3 = fgDuneHeight(uv.x, scrollDist);
            float slope3 = fgDuneSlope(uv.x, scrollDist);
            if (uv.y < d3)
            {
                vec3 shade3 = vec3(0.38, 0.14, 0.06);
                vec3 lit3 = vec3(0.94, 0.58, 0.20);
                vec3 d3Col = mix(shade3, lit3, smoothstep(-0.35, 0.38, slope3));

                //  Wind-carved sand ripples scrolling beneath the tires
                float ripple = sin((uv.x * 3.4 + scrollDist) * 14.0 + uv.y * 78.0) * 0.5 + 0.5;
                float sandTex = valueNoise(vec2(uv.x * 40.0 + scrollDist * 11.7, uv.y * 55.0));
                d3Col *= 0.88 + 0.12 * ripple + 0.08 * sandTex;

                //  Darker tire-track sand strip right near the foreground crest
                float depthBelow = d3 - uv.y;
                float trackDy = (depthBelow - 0.025) * 42.0;
                float trackBand = exp(-(trackDy * trackDy));
                d3Col = mix(d3Col, d3Col * 0.78, trackBand * 0.55);

                //  Sunlit golden crest edge
                float ridgeRim3 = exp(-depthBelow * 75.0);
                d3Col += vec3(1.0, 0.88, 0.52) * ridgeRim3 * 0.48;

                //  Darker warm sand near the very bottom of the viewport
                d3Col *= mix(0.68, 1.0, smoothstep(0.0, 0.18, uv.y));
                col = mix(col, d3Col, smoothstep(d3, d3 - 0.006, uv.y));
            }

            //  Warm blazing atmospheric heat wash across the mid-band
            col += vec3(1.0, 0.72, 0.34) * heatBand * 0.12 * heatIntensity;

            gl_FragColor = vec4(col, 1.0);
        }
        `;

        this.scrollDist = 0.0;
        this.heatIntensity = 1.0;
        this.turbo = false;

        this.add.shader({
            name: 'DesertHeatMirage',
            fragmentSource: frag,
            initialUniforms: {
                resolution: [ 800, 600 ],
                scrollDist: 0.0,
                heatIntensity: 1.0
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('scrollDist', this.scrollDist);
                setUniform('heatIntensity', this.heatIntensity);
            }
        }, 400, 300, 800, 600);

        //  Ambient wind-blown desert dust motes streaming across the dunes
        const windDust = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white' ],
            x: 820,
            y: { min: 260, max: 550 },
            lifespan: { min: 1400, max: 2400 },
            speedX: { min: -460, max: -240 },
            speedY: { min: -25, max: 18 },
            scale: { start: 0.12, end: 0.02 },
            alpha: { start: 0.28, end: 0.0 },
            tint: 0xf5c878,
            frequency: 55,
            quantity: 1
        }).setDepth(6);

        windDust.fastForward(1600);

        //  Tire dust puff rooster-tail kicked up behind car-yellow
        this.dustPuffs = this.add.particles(0, 0, 'flares', {
            frame: [ 'white', 'yellow' ],
            lifespan: { min: 520, max: 980 },
            speedX: { min: -220, max: -95 },
            speedY: { min: -95, max: -18 },
            scale: { start: 0.22, end: 0.78 },
            alpha: { start: 0.58, end: 0.0 },
            tint: [ 0xe8b26a, 0xd48e48, 0xf2ca88 ],
            emitting: false
        }).setDepth(8);

        //  Turbo exhaust flame sparks
        this.turboSparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'red' ],
            lifespan: { min: 140, max: 280 },
            speedX: { min: -360, max: -190 },
            speedY: { min: -35, max: 35 },
            scale: { start: 0.34, end: 0.0 },
            alpha: { start: 0.95, end: 0.0 },
            blendMode: Phaser.BlendModes.ADD,
            emitting: false
        }).setDepth(9);

        //  Ground contact shadow beneath the racing car
        this.carShadow = this.add.ellipse(300, 460, 108, 22, 0x3a1405, 0.45)
            .setDepth(9);

        //  Racing yellow car (sprite faces RIGHT at 132x64)
        this.car = this.add.image(300, 440, 'car')
            .setScale(0.92)
            .setDepth(10);

        this.carTargetX = 310;
        this.manualUntil = 0;
        this.pointerDown = false;

        this.input.on('pointermove', (pointer) =>
        {
            this.carTargetX = Phaser.Math.Clamp(pointer.x, 150, 620);
            this.manualUntil = this.time.now + 3500;
        });

        this.input.on('pointerdown', (pointer) =>
        {
            this.pointerDown = true;
            this.carTargetX = Phaser.Math.Clamp(pointer.x, 150, 620);
            this.manualUntil = this.time.now + 3500;
        });

        this.input.on('pointerup', () =>
        {
            this.pointerDown = false;
        });

        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys('A,D');
        this.spaceKey = this.input.keyboard.addKey('SPACE');

        //  Title and bottom control hint
        this.add.text(400, 24, 'Desert Heat Mirage Dunes', {
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: '22px',
            fontStyle: 'bold',
            color: '#fff6d6',
            stroke: '#421606',
            strokeThickness: 5
        }).setOrigin(0.5).setDepth(20);

        this.add.text(400, 572, 'Move mouse or A/D to steer  |  Hold Click or SPACE for turbo boost', {
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: '13px',
            color: '#ffe3b0',
            stroke: '#361104',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);
    }

    getForegroundDune (screenX)
    {
        const u = screenX / 800;
        const phase = u * 3.4 + this.scrollDist;
        const fgY = 0.235 + 0.044 * Math.sin(phase) + 0.017 * Math.sin(phase * 2.1 + 1.2);
        const dfgDu = 3.4 * (0.044 * Math.cos(phase) + 0.0357 * Math.cos(phase * 2.1 + 1.2));

        //  Convert shader UV Y (0=bottom, 1=top) to Phaser screen Y (0=top, 600=bottom)
        const screenY = (1.0 - fgY) * 600;
        const slope = -0.75 * dfgDu;

        return { y: screenY, angle: Math.atan(slope) };
    }

    update (time, delta)
    {
        const dt = Math.min(delta / 1000, 0.05);
        const t = time / 1000;

        this.turbo = this.pointerDown || this.spaceKey.isDown;

        //  Keyboard horizontal steering
        const steer = (this.cursors.right.isDown || this.wasd.D.isDown ? 1 : 0)
            - (this.cursors.left.isDown || this.wasd.A.isDown ? 1 : 0);

        if (steer !== 0)
        {
            this.carTargetX = Phaser.Math.Clamp(this.carTargetX + steer * 280 * dt, 150, 620);
            this.manualUntil = time + 3500;
        }
        else if (time > this.manualUntil)
        {
            this.carTargetX = 330 + Math.sin(t * 0.72) * 125;
        }

        //  Scroll desert faster during turbo boost and amplify heat-haze mirage
        const speedFactor = this.turbo ? 3.85 : 2.15;
        this.scrollDist += speedFactor * dt;

        const targetHeat = this.turbo ? 1.65 : 1.0;
        this.heatIntensity = Phaser.Math.Linear(this.heatIntensity, targetHeat, dt * 4.5);

        //  Move car horizontally and lock smoothly onto the foreground dune crest
        const turboSurgeX = this.turbo ? 45 : 0;
        this.car.x = Phaser.Math.Linear(this.car.x, Phaser.Math.Clamp(this.carTargetX + turboSurgeX, 140, 640), dt * 4.5);

        const dune = this.getForegroundDune(this.car.x);
        const suspensionBounce = Math.sin(t * (this.turbo ? 28.0 : 18.0)) * (this.turbo ? 2.4 : 1.3);

        this.car.y = dune.y - 14 + suspensionBounce;
        this.car.setRotation(dune.angle);

        this.carShadow.x = this.car.x - 2;
        this.carShadow.y = dune.y + 8;
        this.carShadow.setRotation(dune.angle);

        //  Kick up sand dust puffs from the rear tires
        const rearX = this.car.x - Math.cos(dune.angle) * 52;
        const rearY = this.car.y - Math.sin(dune.angle) * 52 + 12;

        this.dustPuffs.emitParticleAt(rearX, rearY, this.turbo ? 3 : 2);

        if (this.turbo)
        {
            const exhaustX = this.car.x - Math.cos(dune.angle) * 58;
            const exhaustY = this.car.y - Math.sin(dune.angle) * 58 + 4;
            this.turboSparks.emitParticleAt(exhaustX, exhaustY, 2);
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    parent: 'phaser-example',
    width: 800,
    height: 600,
    backgroundColor: '#3a1406',
    scene: Example
};

const game = new Phaser.Game(config);
