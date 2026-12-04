const frag = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform float time;
uniform vec2 resolution;
uniform float steerOffset;
uniform float roadTravel;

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
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
}

float mountainNoise (float x)
{
    float i = floor(x);
    float f = fract(x);
    float u = f * f * (3.0 - 2.0 * f);
    return mix(hash11(i), hash11(i + 1.0), u);
}

float mountainHeight (float x, float freq, float amp)
{
    float h = 0.0;
    h += mountainNoise(x * freq) * 0.55;
    h += mountainNoise(x * freq * 2.13 + 7.4) * 0.30;
    h += mountainNoise(x * freq * 4.37 + 19.2) * 0.15;
    return h * amp;
}

void main ()
{
    vec2 uv = outTexCoord;
    float aspect = resolution.x / resolution.y;
    float horizon = 0.46;

    //  Deep synthwave sunset sky gradient
    float skyT = clamp((uv.y - horizon) / (1.0 - horizon), 0.0, 1.0);
    vec3 skyTop = vec3(0.05, 0.02, 0.18);
    vec3 skyMid = vec3(0.32, 0.04, 0.38);
    vec3 skyLow = vec3(0.96, 0.24, 0.48);
    vec3 col = mix(skyLow, skyMid, smoothstep(0.0, 0.45, skyT));
    col = mix(col, skyTop, smoothstep(0.38, 1.0, skyT));

    //  Twinkling retro starfield in the upper sky
    if (uv.y > horizon)
    {
        vec2 starGrid = floor(uv * vec2(160.0, 95.0));
        float starSeed = hash21(starGrid);
        if (starSeed > 0.984)
        {
            vec2 starCell = fract(uv * vec2(160.0, 95.0)) - 0.5;
            float starDist = length(starCell);
            float twinkle = 0.55 + 0.45 * sin(time * (2.5 + starSeed * 6.0) + starSeed * 40.0);
            float starGlow = smoothstep(0.35, 0.05, starDist) * twinkle * smoothstep(0.20, 0.65, skyT);
            col += vec3(0.85, 0.92, 1.0) * starGlow;
        }
    }

    //  Giant glowing striped outrun sun
    vec2 sunCenter = vec2(0.5 - steerOffset * 0.05, 0.64);
    vec2 sunDelta = (uv - sunCenter) * vec2(aspect, 1.0);
    float sunDist = length(sunDelta);
    float sunRadius = 0.22;

    //  Soft sun bloom halo
    float sunHalo = exp(-sunDist * 5.2) * 0.65 + exp(-sunDist * 14.0) * 0.35;
    col += vec3(1.0, 0.22, 0.55) * sunHalo * smoothstep(horizon - 0.05, horizon + 0.08, uv.y);

    if (sunDist < sunRadius && uv.y > horizon)
    {
        float sunGrad = clamp((uv.y - (sunCenter.y - sunRadius)) / (sunRadius * 2.0), 0.0, 1.0);
        vec3 sunColor = mix(vec3(1.0, 0.12, 0.52), vec3(1.0, 0.92, 0.26), sunGrad);

        //  Classic animated horizontal outrun cutout stripes on the lower half
        float stripeZone = smoothstep(0.58, 0.18, sunGrad);
        float stripePhase = fract((uv.y - horizon) * 34.0 - time * 0.65);
        float cutWidth = 0.08 + stripeZone * 0.42;
        float stripeMask = smoothstep(cutWidth - 0.03, cutWidth + 0.03, stripePhase);
        float edgeMask = smoothstep(sunRadius, sunRadius - 0.006, sunDist);

        col = mix(col, sunColor, edgeMask * mix(1.0, stripeMask, stripeZone));
    }

    //  Layered mountain silhouettes with neon magenta/cyan rim lighting
    if (uv.y >= horizon - 0.005)
    {
        float mx = (uv.x - 0.5) * 3.8 + steerOffset * 0.35;
        float valley = smoothstep(0.18, 0.95, abs(uv.x - 0.5) * 2.0);
        float farRidge = horizon + mountainHeight(mx + 3.2, 1.6, 0.17) * (0.35 + 0.65 * valley);
        float nearRidge = horizon + mountainHeight(mx * 1.45 - 8.1, 2.2, 0.12) * (0.28 + 0.72 * valley);

        if (uv.y < farRidge)
        {
            float rimFar = smoothstep(0.012, 0.0, farRidge - uv.y);
            col = vec3(0.10, 0.03, 0.22) + vec3(0.95, 0.18, 0.78) * rimFar * 0.85;
        }

        if (uv.y < nearRidge)
        {
            float rimNear = smoothstep(0.010, 0.0, nearRidge - uv.y);
            col = vec3(0.05, 0.01, 0.13) + vec3(0.12, 0.92, 1.0) * rimNear * 0.75;
        }
    }

    //  Scrolling perspective neon highway and synthwave grid
    if (uv.y < horizon)
    {
        float depth = max(horizon - uv.y, 0.0025);
        float z = 0.36 / depth;
        float x = (uv.x - 0.5) * aspect * z * 1.15 - steerOffset * 1.65;

        //  Dark glossy cyber ground base
        float fog = exp(-z * 0.10);
        vec3 groundCol = mix(vec3(0.04, 0.01, 0.11), vec3(0.10, 0.02, 0.22), fog);

        //  Scrolling grid coordinates
        float gz = z + roadTravel;
        float gx = x;

        float lineX = abs(fract(gx * 0.85 + 0.5) - 0.5) / max(0.015, 0.06 * z * 0.16);
        float lineZ = abs(fract(gz * 0.85 + 0.5) - 0.5) / max(0.015, 0.06 * z * 0.16);

        float gridX = exp(-lineX * 2.2);
        float gridZ = exp(-lineZ * 2.2);
        float grid = max(gridX, gridZ);

        //  Highway road corridor in the middle (|x| < 1.85)
        float roadMask = smoothstep(1.95, 1.78, abs(x));
        float shoulderEdge = exp(-abs(abs(x) - 1.85) * 14.0);
        float centerDash = exp(-abs(x) * 20.0) * step(0.42, fract(gz * 0.55));
        float laneGlow = exp(-abs(abs(x) - 0.62) * 24.0) * 0.45;

        vec3 gridColor = vec3(0.95, 0.12, 0.85) * grid * (1.0 - roadMask * 0.72);
        vec3 roadSurface = mix(vec3(0.03, 0.02, 0.09), vec3(0.12, 0.03, 0.20), fog);
        groundCol = mix(groundCol, roadSurface, roadMask);

        //  Subtle sun reflection streaking down the road center
        float sunRefl = exp(-abs(uv.x - sunCenter.x) * 9.0) * (0.28 + 0.14 * sin(gz * 4.5)) * (1.0 - fog * 0.45);
        groundCol += vec3(1.0, 0.25, 0.60) * sunRefl * roadMask;

        //  Add magenta grid + cyan highway edges + glowing dashes
        groundCol += gridColor * fog * 1.15;
        groundCol += vec3(0.08, 0.96, 1.0) * (shoulderEdge * 1.35 + laneGlow) * fog;
        groundCol += vec3(1.0, 0.88, 0.25) * centerDash * fog * 0.95;

        //  Distance atmospheric horizon mist
        vec3 horizonMist = vec3(0.96, 0.22, 0.68);
        col = mix(horizonMist, groundCol, smoothstep(0.0, 0.075, horizon - uv.y));
    }

    //  Bright neon horizon seam
    float horizonLine = exp(-abs(uv.y - horizon) * 95.0);
    col += vec3(1.0, 0.52, 0.90) * horizonLine * 0.85;

    //  Subtle CRT scanlines
    float scanline = 0.95 + 0.05 * sin(uv.y * resolution.y * 1.5);
    col *= scanline;

    gl_FragColor = vec4(col, 1.0);
}
`;

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('car', 'assets/sprites/car-red.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.steerOffset = 0;
        this.roadTravel = 0;
        this.carX = 400;
        this.carTargetX = 400;
        this.carVelX = 0;
        this.autoDemo = true;
        this.boostActive = false;

        //  Full-screen synthwave outrun highway shader
        this.shader = this.add.shader({
            name: 'SynthwaveSunsetHighway',
            fragmentSource: frag,
            initialUniforms: {
                resolution: [ 800, 600 ],
                steerOffset: 0,
                roadTravel: 0
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('steerOffset', this.steerOffset);
                setUniform('roadTravel', this.roadTravel);
            }
        }, 400, 300, 800, 600);

        //  Perspective neon roadside & lane pylons
        this.pylonGraphics = this.add.graphics();
        this.pylons = [];
        for (let i = 0; i < 14; i++)
        {
            this.pylons.push({
                z: 0.6 + i * 0.72,
                lane: i % 3 === 0 ? ((i % 2 === 0) ? -0.95 : 0.95) : 0,
                sideOnly: i % 3 !== 0,
                hue: i % 2 === 0 ? 0x00f5ff : 0xff2bd6
            });
        }

        //  Red outrun sports car with dual glowing tail-lights and exhaust sparks
        this.carShadow = this.add.ellipse(400, 520, 74, 24, 0x050012, 0.65);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'red', 'yellow', 'blue' ],
            lifespan: { min: 220, max: 480 },
            speedY: { min: 90, max: 210 },
            speedX: { min: -45, max: 45 },
            scale: { start: 0.22, end: 0 },
            alpha: { start: 0.85, end: 0 },
            blendMode: 'ADD',
            frequency: 28
        });

        this.car = this.add.image(400, 482, 'car').setScale(0.76);

        this.tailLeft = this.add.image(382, 528, 'flares', 'red').setScale(0.32).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.85);
        this.tailRight = this.add.image(418, 528, 'flares', 'red').setScale(0.32).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.85);

        //  Keyboard & mouse controls
        this.keys = this.input.keyboard.addKeys('LEFT,RIGHT,UP,A,D,W,SPACE');

        this.input.on('pointermove', (pointer) =>
        {
            this.autoDemo = false;
            this.carTargetX = Phaser.Math.Clamp(pointer.x, 190, 610);
        });

        this.input.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.boostActive = true;
        });

        this.input.on('pointerup', () =>
        {
            this.boostActive = false;
        });

        //  HUD title and controls
        this.add.text(400, 24, 'Synthwave Sunset Highway', {
            fontFamily: 'monospace',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#fff4ff',
            stroke: '#240038',
            strokeThickness: 5
        }).setOrigin(0.5);

        this.add.text(400, 572, 'Move Mouse or Left / Right (A / D) to steer  •  Click / Space for turbo boost', {
            fontFamily: 'monospace',
            fontSize: '14px',
            color: '#9cf6ff',
            stroke: '#160028',
            strokeThickness: 4
        }).setOrigin(0.5);
    }

    update (time, delta)
    {
        const dt = Math.min(delta / 1000, 0.05);
        const leftDown = this.keys.LEFT.isDown || this.keys.A.isDown;
        const rightDown = this.keys.RIGHT.isDown || this.keys.D.isDown;
        const turbo = this.boostActive || this.keys.SPACE.isDown || this.keys.UP.isDown || this.keys.W.isDown;

        if (leftDown || rightDown)
        {
            this.autoDemo = false;
        }

        //  Advance perspective highway travel
        const roadSpeed = turbo ? 10.5 : 6.2;
        this.roadTravel += dt * roadSpeed;

        //  Auto-demo smoothly swerves around upcoming lane pylons
        if (this.autoDemo)
        {
            let desiredLane = Math.sin(time * 0.0014) * 0.85;
            for (let i = 0; i < this.pylons.length; i++)
            {
                const p = this.pylons[i];
                if (!p.sideOnly && p.z > 0.45 && p.z < 3.4)
                {
                    desiredLane = p.lane > 0 ? -0.95 : 0.95;
                    break;
                }
            }
            this.carTargetX = 400 + desiredLane * 145;
        }
        else if (leftDown || rightDown)
        {
            const moveDir = (rightDown ? 1 : 0) - (leftDown ? 1 : 0);
            this.carTargetX = Phaser.Math.Clamp(this.carTargetX + moveDir * 420 * dt, 190, 610);
        }

        //  Smooth spring steering & chassis roll
        const prevX = this.carX;
        this.carX = Phaser.Math.Linear(this.carX, this.carTargetX, Math.min(1, dt * 8.5));
        this.carVelX = (this.carX - prevX) / Math.max(dt, 0.001);

        //  Shift road perspective subtly with car lane position
        const normalizedX = (this.carX - 400) / 210;
        this.steerOffset = Phaser.Math.Linear(this.steerOffset, normalizedX * 0.72, Math.min(1, dt * 6));

        const bob = Math.sin(time * 0.018) * 1.8;
        this.car.setPosition(this.carX, 482 + bob);
        this.car.setRotation(Phaser.Math.Clamp(this.carVelX * 0.00048, -0.22, 0.22));
        this.carShadow.setPosition(this.carX, 524);

        const tailPulse = turbo ? 0.48 : 0.30 + Math.sin(time * 0.02) * 0.04;
        const rot = this.car.rotation;
        const cosR = Math.cos(rot);
        const sinR = Math.sin(rot);
        this.tailLeft.setPosition(this.car.x - 16 * cosR - 46 * sinR, this.car.y - 16 * sinR + 46 * cosR).setScale(tailPulse);
        this.tailRight.setPosition(this.car.x + 16 * cosR - 46 * sinR, this.car.y + 16 * sinR + 46 * cosR).setScale(tailPulse);

        this.sparks.setPosition(this.car.x, this.car.y + 46);
        this.sparks.frequency = turbo ? 12 : 34;

        //  Update and draw neon perspective pylons
        this.drawPylons(dt, roadSpeed);
    }

    drawPylons (dt, roadSpeed)
    {
        const g = this.pylonGraphics;
        g.clear();

        const horizonY = 600 * (1 - 0.46);

        for (let i = 0; i < this.pylons.length; i++)
        {
            const p = this.pylons[i];
            p.z -= dt * roadSpeed * 0.55;

            if (p.z < 0.36)
            {
                p.z += 10.08;
                if (!p.sideOnly)
                {
                    p.lane = (Math.random() < 0.5) ? -0.95 : 0.95;
                }
            }
        }

        //  Sort back-to-front so closer pylons draw over distant ones
        this.pylons.sort((a, b) => b.z - a.z);

        for (let i = 0; i < this.pylons.length; i++)
        {
            const p = this.pylons[i];
            const invZ = 1 / p.z;
            const y = horizonY + 0.36 * 600 * invZ;

            if (y < horizonY + 4 || y > 610)
            {
                continue;
            }

            const alpha = Phaser.Math.Clamp((y - horizonY) / 90, 0, 1);
            const postH = 54 * invZ;
            const postW = Math.max(2, 7 * invZ);

            //  Left and right glowing roadside neon gates
            const leftX = 400 + (-2.05 + this.steerOffset * 1.65) * 320 * invZ;
            const rightX = 400 + (2.05 + this.steerOffset * 1.65) * 320 * invZ;

            this.drawSinglePylon(g, leftX, y, postW, postH, p.hue, alpha);
            this.drawSinglePylon(g, rightX, y, postW, postH, p.hue, alpha);

            //  Occasional bright magenta-amber lane pylon to swerve past
            if (!p.sideOnly)
            {
                const laneX = 400 + (p.lane + this.steerOffset * 1.65) * 320 * invZ;
                this.drawSinglePylon(g, laneX, y, postW * 1.25, postH * 0.78, 0xffd23f, alpha);
            }
        }
    }

    drawSinglePylon (g, x, baseY, w, h, color, alpha)
    {
        if (x < -40 || x > 840)
        {
            return;
        }

        //  Outer neon halo
        g.fillStyle(color, alpha * 0.25);
        g.fillRoundedRect(x - w * 1.6, baseY - h - w, w * 3.2, h + w * 1.2, w);

        //  Core glowing pylon pillar
        g.fillStyle(color, alpha * 0.9);
        g.fillRect(x - w * 0.5, baseY - h, w, h);

        //  Bright white core highlight
        g.fillStyle(0xffffff, alpha * 0.85);
        g.fillRect(x - w * 0.2, baseY - h + 2, Math.max(1, w * 0.4), Math.max(2, h - 4));
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#0c031c',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
