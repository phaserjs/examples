//  Iridescent pastel sky ribbons and sunlit fluffy cloud shader behind a
//  swooping V-formation of shmup-ship and xenon2_ship aircraft.
//  GLSL sky ribbons use an Inigo Quilez cosine rainbow palette and 2D fBM clouds.

const fragmentShader = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform float time;
uniform vec2 resolution;
uniform vec2 sunPos;
uniform float ribbonShift;
uniform float boost;

varying vec2 outTexCoord;

vec3 cosinePalette (float t, vec3 a, vec3 b, vec3 c, vec3 d)
{
    return a + b * cos(6.28318 * (c * t + d));
}

float hash21 (vec2 p)
{
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.53);
    return fract(p.x * p.y);
}

float valueNoise (vec2 p)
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
    mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);

    for (int i = 0; i < 5; i++)
    {
        sum += amp * valueNoise(p);
        p = rot * p * 2.02 + vec2(9.2, 5.7);
        amp *= 0.5;
    }

    return sum;
}

void main ()
{
    vec2 uv = outTexCoord;
    float aspect = resolution.x / resolution.y;
    vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);
    vec2 sunP = vec2((sunPos.x - 0.5) * aspect, sunPos.y - 0.5);

    //  Sunlit pastel azure-to-peach sky backdrop
    vec3 skyZenith = vec3(0.28, 0.58, 0.94);
    vec3 skyMid = vec3(0.56, 0.80, 0.98);
    vec3 skyHorizon = vec3(1.00, 0.84, 0.86);
    vec3 col = mix(skyHorizon, skyMid, smoothstep(0.02, 0.54, uv.y));
    col = mix(col, skyZenith, smoothstep(0.46, 1.0, uv.y));

    //  Warm glowing sun and prismatic halo
    float sunDist = length(p - sunP);
    float sunCore = smoothstep(0.11, 0.06, sunDist);
    float sunHalo = exp(-sunDist * 2.6) * 0.52 + exp(-sunDist * 7.5) * 0.45;
    col += vec3(1.00, 0.94, 0.78) * sunHalo * 0.68;
    col = mix(col, vec3(1.00, 0.99, 0.92), sunCore * 0.90);

    //  Iridescent pastel sky ribbons sweeping smoothly across the sky
    float ribbonAccum = 0.0;
    vec3 ribbonLight = vec3(0.0);

    for (int i = 0; i < 5; i++)
    {
        float fi = float(i);
        float baseY = 0.18 + fi * 0.16;
        float wave = sin(uv.x * (3.2 + fi * 0.55) - time * (0.65 + fi * 0.12) + fi * 1.35) * 0.085;
        wave += cos(uv.x * 5.8 + time * 0.42 + fi * 2.1) * 0.032;
        float diag = (uv.x - 0.5) * 0.22;
        float d = abs(uv.y - (baseY + wave + diag));

        float band = smoothstep(0.11, 0.008, d);
        float core = smoothstep(0.032, 0.002, d);

        float hueT = uv.x * 0.65 + fi * 0.19 - time * 0.14 + ribbonShift;
        vec3 pastel = cosinePalette(
            hueT,
            vec3(0.76, 0.74, 0.82),
            vec3(0.24, 0.24, 0.22),
            vec3(1.0, 1.0, 1.0),
            vec3(0.00, 0.33, 0.67)
        );

        ribbonLight += pastel * (band * 0.36 + core * 0.45);
        ribbonAccum += band * 0.24;
    }

    col = mix(col, col * 0.72 + ribbonLight, clamp(ribbonAccum + boost * 0.18, 0.0, 0.88));

    //  Distant high wispy sunlit clouds
    vec2 farCloudUv = vec2(uv.x * 3.1 - time * 0.06, uv.y * 2.4 + 1.4);
    float farN = fbm(farCloudUv);
    float farMask = smoothstep(0.48, 0.78, farN) * smoothstep(0.18, 0.76, uv.y);
    vec3 farCloudCol = mix(vec3(0.86, 0.88, 0.98), vec3(1.00, 0.97, 0.94), smoothstep(0.45, 0.82, farN));
    col = mix(col, farCloudCol, farMask * 0.55);

    //  Midground sunlit fluffy cumulus clouds with soft lavender undersides
    vec2 midCloudUv = vec2(uv.x * 3.6 - time * 0.13, uv.y * 3.0 - 0.4);
    float midN = fbm(midCloudUv);
    float midNLight = fbm(midCloudUv + normalize(sunPos - uv + vec2(0.001, 0.001)) * 0.16);
    float midBand = smoothstep(0.76, 0.22, uv.y) * smoothstep(0.0, 0.18, uv.y);
    float midMask = smoothstep(0.42, 0.72, midN + (0.28 - uv.y) * 0.45) * midBand;
    float midShade = clamp((midN - midNLight) * 2.6 + 0.58, 0.0, 1.0);
    vec3 midCloudCol = mix(vec3(0.75, 0.78, 0.95), vec3(1.00, 0.98, 0.95), midShade);
    midCloudCol += vec3(1.00, 0.88, 0.78) * pow(midShade, 3.0) * 0.22;
    col = mix(col, midCloudCol, midMask * 0.82);

    //  Fluffy foreground cloud bank along the bottom horizon
    vec2 lowCloudUv = vec2(uv.x * 4.4 - time * 0.22, uv.y * 3.8 + 4.2);
    float lowN = fbm(lowCloudUv);
    float lowMask = smoothstep(0.34, 0.64, lowN + (0.22 - uv.y) * 1.45);
    float lowRim = smoothstep(0.32, 0.68, lowN);
    vec3 lowCloudCol = mix(vec3(0.82, 0.80, 0.96), vec3(1.00, 0.99, 0.97), lowRim);
    col = mix(col, lowCloudCol, lowMask * 0.92);

    gl_FragColor = vec4(col, 1.0);
}
`;

class Example extends Phaser.Scene
{
    constructor ()
    {
        super();
    }

    preload ()
    {
        this.load.image('shmup', 'assets/sprites/shmup-ship.png');
        this.load.image('xenon', 'assets/sprites/xenon2_ship.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.sunPos = new Phaser.Math.Vector2(0.78, 0.80);
        this.sunTarget = new Phaser.Math.Vector2(0.78, 0.80);
        this.ribbonShift = 0;
        this.boost = 0;

        this.manualControl = false;
        this.lastPointerMoveTime = 0;
        this.pointerTarget = new Phaser.Math.Vector2(420, 290);

        //  Full-screen iridescent pastel prism sky & sunlit clouds shader
        this.skyShader = this.add.shader({
            name: 'RainbowPrismSky',
            fragmentSource: fragmentShader,
            initialUniforms: {
                resolution: [ 800, 600 ],
                sunPos: [ 0.78, 0.80 ],
                ribbonShift: 0.0,
                boost: 0.0
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('sunPos', [ this.sunPos.x, this.sunPos.y ]);
                setUniform('ribbonShift', this.ribbonShift);
                setUniform('boost', this.boost);
            }
        }, 400, 300, 800, 600);

        //  V-formation of 5 aircraft mixing xenon2_ship and shmup-ship
        const formationDefs = [
            { key: 'xenon', scale: 2.15, back: 0, side: 0, color: 'yellow', lag: 7.2 },
            { key: 'shmup', scale: 2.25, back: 56, side: -54, color: 'red', lag: 5.4 },
            { key: 'shmup', scale: 2.25, back: 56, side: 54, color: 'blue', lag: 5.4 },
            { key: 'xenon', scale: 1.95, back: 112, side: -106, color: 'green', lag: 4.1 },
            { key: 'xenon', scale: 1.95, back: 112, side: 106, color: 'white', lag: 4.1 }
        ];

        this.ships = [];

        for (let i = 0; i < formationDefs.length; i++)
        {
            const def = formationDefs[i];
            const startX = 400 - def.back;
            const startY = 270 + def.side;

            //  Prismatic contrail emitter behind each aircraft
            const trail = this.add.particles(startX, startY, 'flares', {
                frame: def.color,
                lifespan: { min: 420, max: 760 },
                scale: { start: 0.24, end: 0 },
                alpha: { start: 0.72, end: 0 },
                speed: { min: 10, max: 35 },
                frequency: 26,
                blendMode: 'ADD'
            }).setDepth(3);

            //  Soft shadow silhouette offset slightly below each craft
            const shadow = this.add.image(startX, startY + 18, def.key)
                .setScale(def.scale * 0.92)
                .setTint(0x283566)
                .setAlpha(0.24)
                .setDepth(4);

            const sprite = this.add.image(startX, startY, def.key)
                .setScale(def.scale)
                .setDepth(5);

            this.ships.push({
                sprite,
                shadow,
                trail,
                back: def.back,
                side: def.side,
                lag: def.lag,
                x: startX,
                y: startY,
                heading: 0
            });
        }

        //  Celebratory prism sparkle burst emitter
        this.boostEmitter = this.add.particles(0, 0, 'flares', {
            frame: [ 'red', 'yellow', 'green', 'blue', 'white' ],
            speed: { min: 55, max: 210 },
            angle: { min: 0, max: 360 },
            scale: { start: 0.34, end: 0 },
            alpha: { start: 0.92, end: 0 },
            lifespan: { min: 520, max: 980 },
            blendMode: 'ADD',
            emitting: false
        }).setDepth(6);

        //  Mouse guides the V-formation smoothly and shifts sun prism angle
        this.input.on('pointermove', (pointer) =>
        {
            this.manualControl = true;
            this.lastPointerMoveTime = this.time.now;
            this.pointerTarget.set(
                Phaser.Math.Clamp(pointer.x, 70, 730),
                Phaser.Math.Clamp(pointer.y, 78, 510)
            );
            this.sunTarget.set(
                Phaser.Math.Clamp(0.25 + (pointer.x / 800) * 0.58, 0.20, 0.85),
                Phaser.Math.Clamp(0.90 - (pointer.y / 600) * 0.24, 0.64, 0.90)
            );
        });

        this.input.on('pointerdown', () => this.triggerPrismBoost());

        this.spaceKey = this.input.keyboard.addKey('SPACE');
        this.spaceKey.on('down', () => this.triggerPrismBoost());

        this.resetKey = this.input.keyboard.addKey('R');
        this.resetKey.on('down', () =>
        {
            this.manualControl = false;
        });

        //  Clean HUD framing
        this.add.text(400, 24, 'Rainbow Prism Sky Chase', {
            fontFamily: 'Georgia, serif',
            fontSize: '22px',
            color: '#ffffff',
            stroke: '#362c6e',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(10);

        this.add.text(400, 572, 'Move mouse: guide V-formation  |  Click / Space: prism boost  |  R: auto-swoop', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#342862',
            backgroundColor: 'rgba(255, 255, 255, 0.55)',
            padding: { x: 10, y: 4 }
        }).setOrigin(0.5).setDepth(10);
    }

    triggerPrismBoost ()
    {
        this.boost = 1.0;
        this.ribbonShift += 0.22;

        for (let i = 0; i < this.ships.length; i++)
        {
            const ship = this.ships[i];
            this.boostEmitter.explode(10, ship.x, ship.y);
        }
    }

    update (time, delta)
    {
        const dt = Math.min(delta / 1000, 0.05);
        const t = time / 1000;

        this.boost = Math.max(0, this.boost - dt * 1.35);
        this.ribbonShift += dt * (0.04 + this.boost * 0.35);

        //  Return smoothly to auto-swoop if pointer has been idle
        if (this.manualControl && time - this.lastPointerMoveTime > 4500)
        {
            this.manualControl = false;
        }

        //  Smooth sun position update
        this.sunPos.x = Phaser.Math.Linear(this.sunPos.x, this.sunTarget.x, 1 - Math.exp(-3.0 * dt));
        this.sunPos.y = Phaser.Math.Linear(this.sunPos.y, this.sunTarget.y, 1 - Math.exp(-3.0 * dt));

        //  Compute leader target (graceful figure-8 swoop or mouse target)
        let leadTargetX;
        let leadTargetY;

        if (this.manualControl)
        {
            leadTargetX = this.pointerTarget.x;
            leadTargetY = this.pointerTarget.y;
        }
        else
        {
            leadTargetX = 400 + Math.sin(t * 0.72) * 265;
            leadTargetY = 278 + Math.sin(t * 1.44) * 125;
        }

        const leader = this.ships[0];
        const prevLeadX = leader.x;
        const prevLeadY = leader.y;

        leader.x = Phaser.Math.Linear(leader.x, leadTargetX, 1 - Math.exp(-leader.lag * dt));
        leader.y = Phaser.Math.Linear(leader.y, leadTargetY, 1 - Math.exp(-leader.lag * dt));

        const leadDx = leader.x - prevLeadX;
        const leadDy = leader.y - prevLeadY;

        if (Math.hypot(leadDx, leadDy) > 0.35)
        {
            const targetAngle = Math.atan2(leadDy, leadDx);
            leader.heading = Phaser.Math.Angle.RotateTo(leader.heading, targetAngle, 5.5 * dt);
        }

        const cosH = Math.cos(leader.heading);
        const sinH = Math.sin(leader.heading);

        //  Update all ships in the V-formation; both sprite sheets face UP (+PI/2 offset)
        for (let i = 0; i < this.ships.length; i++)
        {
            const ship = this.ships[i];

            if (i > 0)
            {
                const spread = 1 + this.boost * 0.22;
                const wx = leader.x - cosH * ship.back * spread - sinH * ship.side * spread;
                const wy = leader.y - sinH * ship.back * spread + cosH * ship.side * spread;

                const prevX = ship.x;
                const prevY = ship.y;

                ship.x = Phaser.Math.Linear(ship.x, wx, 1 - Math.exp(-ship.lag * dt));
                ship.y = Phaser.Math.Linear(ship.y, wy, 1 - Math.exp(-ship.lag * dt));

                const dx = ship.x - prevX;
                const dy = ship.y - prevY;

                if (Math.hypot(dx, dy) > 0.25)
                {
                    const desired = Math.atan2(dy, dx);
                    ship.heading = Phaser.Math.Angle.RotateTo(ship.heading, desired, 6.2 * dt);
                }
                else
                {
                    ship.heading = Phaser.Math.Angle.RotateTo(ship.heading, leader.heading, 4.0 * dt);
                }
            }

            const rot = ship.heading + Math.PI * 0.5;
            ship.sprite.setPosition(ship.x, ship.y).setRotation(rot);
            ship.shadow.setPosition(ship.x - 6, ship.y + 18).setRotation(rot);

            //  Emit contrail flares right behind the engine nozzle
            const tailX = ship.x - Math.cos(ship.heading) * 24;
            const tailY = ship.y - Math.sin(ship.heading) * 24;
            ship.trail.setPosition(tailX, tailY);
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
