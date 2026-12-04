const blackHoleFrag = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform float time;
uniform vec2 resolution;
uniform float spinPhase;
uniform float spinSpeed;

varying vec2 outTexCoord;

//  Deterministic 2D hash
float hash21 (vec2 p)
{
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.53);
    return fract(p.x * p.y);
}

//  Smooth 2D value noise
float noise2d (vec2 p)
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

//  4-octave FBM for turbulent swirling plasma
float fbm (vec2 p)
{
    float v = 0.0;
    float a = 0.5;
    mat2 m = mat2(0.80, -0.60, 0.60, 0.80);

    for (int i = 0; i < 4; i++)
    {
        v += a * noise2d(p);
        p = m * p * 2.05 + vec2(13.4, 27.9);
        a *= 0.5;
    }

    return v;
}

//  Lensed background star layer
float starLayer (vec2 uv, float scale, float seed)
{
    vec2 p = uv * scale;
    vec2 id = floor(p);
    vec2 gv = fract(p) - 0.5;

    float n = hash21(id + seed);

    if (n < 0.74)
    {
        return 0.0;
    }

    vec2 offs = vec2(fract(n * 39.7) - 0.5, fract(n * 183.1) - 0.5) * 0.72;
    float d = length(gv - offs);
    float twinkle = 0.70 + 0.30 * sin(time * (2.2 + fract(n * 19.0) * 3.5) + n * 62.8318);
    float mask = 1.0 - smoothstep(0.16, 0.45, d);

    return (0.013 / (d + 0.012)) * mask * twinkle;
}

void main ()
{
    float aspect = resolution.x / resolution.y;
    vec2 p = (outTexCoord - 0.5) * vec2(aspect, 1.0);
    float r = length(p);
    float angle = atan(p.y, p.x);

    //  Schwarzschild event horizon radius
    float rEh = 0.145;

    //  Gravitational lensing warp of background space and stars around the Einstein ring
    float lensPull = 0.024 / (r * r + 0.016);
    vec2 lensedUv = p * (1.0 - lensPull);

    //  Deep violet-obsidian cosmic backdrop
    vec3 col = mix(vec3(0.045, 0.018, 0.095), vec3(0.008, 0.006, 0.024), clamp(r * 1.15, 0.0, 1.0));

    //  Gravitationally bent background stars
    float stars1 = starLayer(lensedUv, 15.0, 7.3);
    float stars2 = starLayer(lensedUv + vec2(0.17, -0.23), 24.0, 31.9);
    col += vec3(0.95, 0.90, 1.0) * stars1 * 0.85;
    col += vec3(1.0, 0.86, 0.65) * stars2 * 0.65;

    //  Tilted 3D elliptical accretion disk coordinates
    float tilt = -0.24;
    float cs = cos(tilt);
    float sn = sin(tilt);
    vec2 rotP = vec2(p.x * cs - p.y * sn, p.x * sn + p.y * cs);
    vec2 diskP = vec2(rotP.x, rotP.y * 2.45);
    float diskR = length(diskP);
    float diskAngle = atan(diskP.y, diskP.x);

    //  Logarithmic spiral plasma turbulence in the accretion disk
    float spiral = diskAngle + spinPhase * 1.55 + 2.6 / (diskR + 0.11);
    vec2 spiralUv = vec2(cos(spiral), sin(spiral)) * (diskR * 4.5) + vec2(diskR * 5.0 - spinPhase * 0.7, 0.0);
    float diskNoise = fbm(spiralUv);
    float fineSwirl = 0.5 + 0.5 * sin(spiral * 4.0 + diskNoise * 5.5);

    //  Radial envelope for the equatorial accretion disk
    float diskInner = smoothstep(rEh * 0.95, rEh * 1.45, diskR);
    float diskOuter = 1.0 - smoothstep(0.24, 0.64, diskR);
    float diskMask = diskInner * diskOuter;

    //  Relativistic Doppler beaming (brighter on the approaching side)
    float doppler = 0.78 + 0.42 * cos(diskAngle + 0.55);

    //  Golden-amber inner plasma transitioning into electric violet outer dust
    vec3 goldCol = vec3(1.0, 0.76, 0.28);
    vec3 hotCoreCol = vec3(1.0, 0.96, 0.82);
    vec3 violetCol = vec3(0.58, 0.20, 0.92);

    float heat = 1.0 - smoothstep(0.15, 0.50, diskR);
    vec3 diskCol = mix(violetCol, goldCol, clamp(heat * 1.25 + fineSwirl * 0.28, 0.0, 1.0));
    diskCol = mix(diskCol, hotCoreCol, smoothstep(0.55, 0.95, heat * diskNoise * 1.6));

    float energyBoost = 0.85 + 0.22 * clamp(spinSpeed, 0.4, 3.6);
    col += diskCol * diskMask * (0.45 + 0.95 * diskNoise * fineSwirl) * doppler * energyBoost * 1.35;

    //  Gravitationally lensed Einstein ring arching above and below the shadow
    float haloSpiral = angle + spinPhase * 1.15 + 1.8 / (r + 0.10);
    float haloNoise = fbm(vec2(cos(haloSpiral), sin(haloSpiral)) * (r * 6.0) + vec2(0.0, spinPhase * 0.4));
    float einsteinBand = exp(-abs(r - rEh * 1.22) * 20.0);
    float outerVioletGlow = exp(-max(0.0, r - rEh) * 5.8);

    vec3 haloCol = mix(violetCol, goldCol, 0.45 + 0.45 * haloNoise);
    col += haloCol * einsteinBand * (0.55 + 0.75 * haloNoise) * energyBoost;
    col += vec3(0.42, 0.14, 0.74) * outerVioletGlow * (0.35 + 0.45 * haloNoise);

    //  Razor-bright incandescent photon ring right outside the event horizon
    float photonRing = exp(-abs(r - rEh * 1.03) * 56.0);
    col += vec3(1.0, 0.88, 0.56) * photonRing * (1.25 + 0.25 * sin(angle * 3.0 + spinPhase * 2.5));

    //  Pitch-black event horizon shadow (front equatorial arc passes gently in front of bottom rim)
    float horizonMask = smoothstep(rEh * 0.94, rEh * 1.04, r);
    float frontArc = diskMask * smoothstep(-0.02, 0.06, -rotP.y) * 0.55;
    col = col * horizonMask + diskCol * frontArc * diskNoise * energyBoost;

    //  Soft cinematic vignette
    float vig = 1.0 - smoothstep(0.52, 1.25, r);
    col *= 0.75 + 0.25 * vig;

    gl_FragColor = vec4(col, 1.0);
}
`;

class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.spinPresets = [
            { speed: 1.0, label: '1.0x NORMAL' },
            { speed: 2.0, label: '2.0x FAST' },
            { speed: 3.4, label: '3.4x OVERDRIVE' },
            { speed: 0.45, label: '0.45x SLOW-MO' }
        ];
        this.spinIndex = 0;
        this.spinSpeed = 1.0;
        this.spinPhase = 0;
        this.orbitBodies = [];
        this.shipOrbitAngle = 0.65;
    }

    preload ()
    {
        this.load.image('planet1', 'assets/sprites/planet1.png');
        this.load.image('planet2', 'assets/sprites/planet2.png');
        this.load.image('planet3', 'assets/sprites/planet3.png');
        this.load.image('ship', 'assets/sprites/thrust_ship.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Full-screen swirling golden-violet black hole & gravitational lensing shader
        this.blackHoleShader = this.add.shader({
            name: 'BlackHoleGravityShader',
            fragmentSource: blackHoleFrag,
            initialUniforms: {
                time: 0,
                resolution: [ 800, 600 ],
                spinPhase: 0.0,
                spinSpeed: 1.0
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('spinPhase', this.spinPhase);
                setUniform('spinSpeed', this.spinSpeed);
            }
        }, 400, 300, 800, 600);

        //  Three planets orbiting the event horizon on tilted Keplerian ellipses
        const planetSpecs = [
            { key: 'planet3', rx: 168, ry: 82, tilt: -0.24, angle: 2.35, speed: 0.92, baseScale: 0.13 },
            { key: 'planet1', rx: 248, ry: 122, tilt: -0.20, angle: 0.45, speed: 0.56, baseScale: 0.18 },
            { key: 'planet2', rx: 325, ry: 162, tilt: -0.26, angle: 4.20, speed: 0.36, baseScale: 0.22 }
        ];

        for (let i = 0; i < planetSpecs.length; i++)
        {
            const spec = planetSpecs[i];
            const sprite = this.add.image(400, 300, spec.key)
                .setScale(spec.baseScale)
                .setDepth(10);

            this.orbitBodies.push({
                sprite: sprite,
                rx: spec.rx,
                ry: spec.ry,
                tilt: spec.tilt,
                angle: spec.angle,
                speed: spec.speed,
                baseScale: spec.baseScale
            });
        }

        //  thrust_ship skimming an energetic orbit around the accretion disk
        this.ship = this.add.image(400, 300, 'ship')
            .setScale(1.45)
            .setDepth(14);

        //  Luminous golden-blue engine thruster trail behind thrust_ship
        this.shipTrail = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white', 'blue' ],
            follow: this.ship,
            speed: { min: 10, max: 45 },
            scale: { start: 0.22, end: 0 },
            alpha: { start: 0.9, end: 0 },
            lifespan: 360,
            frequency: 22,
            blendMode: 'ADD'
        }).setDepth(13);

        //  Shockwave flare emitter triggered when shifting black hole spin speed
        this.shiftBurst = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white', 'red' ],
            speed: { min: 90, max: 240 },
            scale: { start: 0.30, end: 0 },
            alpha: { start: 0.95, end: 0 },
            lifespan: 480,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(16);

        //  Click shifts accretion spin speed through presets
        this.input.on('pointerdown', () =>
        {
            this.spinIndex = (this.spinIndex + 1) % this.spinPresets.length;
            const preset = this.spinPresets[this.spinIndex];
            this.spinText.setText('SPIN: ' + preset.label);

            //  Emit a golden-violet ring of sparks around the photon ring
            for (let i = 0; i < 16; i++)
            {
                const a = (i / 16) * Math.PI * 2;
                this.shiftBurst.emitParticleAt(400 + Math.cos(a) * 90, 300 + Math.sin(a) * 90, 1);
            }
        });

        //  HUD
        this.add.text(400, 24, 'COSMIC BLACK HOLE GRAVITY', {
            fontFamily: 'monospace',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#fff1d0',
            stroke: '#160824',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(30);

        this.spinText = this.add.text(782, 24, 'SPIN: 1.0x NORMAL', {
            fontFamily: 'monospace',
            fontSize: '14px',
            color: '#ffd27a',
            stroke: '#160824',
            strokeThickness: 3
        }).setOrigin(1, 0.5).setDepth(30);

        this.add.text(400, 572, 'Click anywhere to shift accretion disk & orbital spin speed', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#e6d2ff',
            stroke: '#160824',
            strokeThickness: 3
        }).setOrigin(0.5).setDepth(30);
    }

    computeTiltedOrbit (angle, rx, ry, tilt)
    {
        const lx = Math.cos(angle) * rx;
        const ly = Math.sin(angle) * ry;
        const cs = Math.cos(tilt);
        const sn = Math.sin(tilt);

        return {
            x: 400 + lx * cs - ly * sn,
            y: 300 + lx * sn + ly * cs,
            depthFactor: Math.sin(angle)
        };
    }

    update (time, delta)
    {
        const dt = Math.min(delta / 1000, 0.05);
        const targetSpin = this.spinPresets[this.spinIndex].speed;

        //  Smoothly ramp spin speed and accumulate phase without visual jumps
        this.spinSpeed = Phaser.Math.Linear(this.spinSpeed, targetSpin, Math.min(1, dt * 4.5));
        this.spinPhase += dt * this.spinSpeed;

        //  Update orbiting planets with perspective scale and front/back depth sorting
        for (let i = 0; i < this.orbitBodies.length; i++)
        {
            const body = this.orbitBodies[i];
            body.angle += body.speed * this.spinSpeed * dt;

            const pos = this.computeTiltedOrbit(body.angle, body.rx, body.ry, body.tilt);
            const depthScale = 0.82 + (pos.depthFactor + 1) * 0.18;

            body.sprite.setPosition(pos.x, pos.y);
            body.sprite.setScale(body.baseScale * depthScale);
            body.sprite.setDepth(pos.depthFactor >= 0 ? 12 + i : 6 + i);
            body.sprite.rotation += 0.25 * this.spinSpeed * dt;

            //  Subtly dim planets when orbiting behind the accretion glare
            if (pos.depthFactor < -0.15)
            {
                body.sprite.setTint(0xbba8dd);
            }
            else
            {
                body.sprite.clearTint();
            }
        }

        //  Update thrust_ship orbiting close to the accretion disk, oriented along velocity tangent
        const shipRx = 205;
        const shipRy = 104;
        const shipTilt = -0.22;
        const prevPos = this.computeTiltedOrbit(this.shipOrbitAngle, shipRx, shipRy, shipTilt);

        this.shipOrbitAngle += 1.25 * this.spinSpeed * dt;
        const nextPos = this.computeTiltedOrbit(this.shipOrbitAngle, shipRx, shipRy, shipTilt);

        const vx = nextPos.x - prevPos.x;
        const vy = nextPos.y - prevPos.y;
        const shipDepthScale = 0.85 + (nextPos.depthFactor + 1) * 0.16;

        this.ship.setPosition(nextPos.x, nextPos.y);
        this.ship.setScale(1.45 * shipDepthScale);
        this.ship.setDepth(nextPos.depthFactor >= 0 ? 15 : 9);
        this.ship.setRotation(Math.atan2(vy, vx) + Math.PI * 0.5);
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#06030d',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
