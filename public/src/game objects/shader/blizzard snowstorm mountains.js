//  Wind-driven multi-layer swirling snowstorm over icy mountain peaks shader
//  behind a ww2plane fighting crosswinds with icy flare trails.
//  GLSL terrain ridges and snow gusts use 2D value noise and fBM.

const fragmentShader = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform float time;
uniform vec2 resolution;
uniform float windAngle;
uniform float windStrength;
uniform float boostGlow;

varying vec2 outTexCoord;

float hash21 (vec2 p)
{
    p = fract(p * vec2(234.34, 435.345));
    p += dot(p, p + 34.23);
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

    for (int i = 0; i < 4; i++)
    {
        sum += amp * valueNoise(p);
        p = p * 2.07 + vec2(17.1, 9.4);
        amp *= 0.5;
    }

    return sum;
}

float ridgeNoise (float x)
{
    float n1 = 1.0 - abs(valueNoise(vec2(x, 1.3)) * 2.0 - 1.0);
    float n2 = 1.0 - abs(valueNoise(vec2(x * 2.15 + 4.7, 3.1)) * 2.0 - 1.0);
    float n3 = 1.0 - abs(valueNoise(vec2(x * 4.4 + 9.2, 5.7)) * 2.0 - 1.0);
    return n1 * 0.58 + n2 * 0.28 + n3 * 0.14;
}

float snowLayer (vec2 p, float scale, float speed, float angle, float seed)
{
    float cs = cos(angle);
    float sn = sin(angle);
    mat2 rot = mat2(cs, -sn, sn, cs);

    vec2 sp = rot * p;
    sp.x += time * speed;
    sp.y += sin(sp.x * 1.4 + time * 1.8 + seed) * 0.14;

    vec2 grid = sp * scale;
    vec2 id = floor(grid);
    vec2 gv = fract(grid) - 0.5;

    float rnd = hash21(id + seed);
    vec2 offset = vec2(hash21(id * 1.7 + seed) - 0.5, hash21(id * 2.9 + seed + 3.1) - 0.5) * 0.58;
    vec2 d = gv - offset;

    //  Elongate snowflakes slightly into wind-blown streaks
    d.x *= 0.55;
    float radius = mix(0.08, 0.21, rnd);
    float flake = smoothstep(radius, radius * 0.15, length(d));
    return flake * step(0.45, rnd);
}

void main ()
{
    vec2 uv = outTexCoord;
    float aspect = resolution.x / resolution.y;
    vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);

    //  Arctic twilight sky with pale glacial glow near horizon
    vec3 skyZenith = vec3(0.05, 0.10, 0.20);
    vec3 skyMid = vec3(0.14, 0.28, 0.44);
    vec3 skyHorizon = vec3(0.42, 0.66, 0.78);
    vec3 col = mix(skyHorizon, skyMid, smoothstep(0.18, 0.65, uv.y));
    col = mix(col, skyZenith, smoothstep(0.55, 1.0, uv.y));

    //  Soft storm clouds sweeping across the upper sky
    float skyCloud = fbm(vec2(uv.x * 3.5 + time * 0.22 * windStrength, uv.y * 4.2));
    col = mix(col, vec3(0.62, 0.78, 0.90), smoothstep(0.42, 0.85, skyCloud) * smoothstep(0.25, 0.95, uv.y) * 0.34);

    //  Far glacial mountain range
    float farX = uv.x * 3.8 + time * 0.08 * windStrength;
    float farHeight = 0.26 + ridgeNoise(farX) * 0.36;
    float farSlope = ridgeNoise(farX + 0.04) - ridgeNoise(farX - 0.04);
    float farMask = smoothstep(farHeight + 0.008, farHeight - 0.006, uv.y);
    vec3 farRock = mix(vec3(0.19, 0.32, 0.48), vec3(0.52, 0.70, 0.84), smoothstep(-0.04, 0.06, farSlope));
    float farSnowCap = smoothstep(farHeight - 0.14, farHeight - 0.015, uv.y);
    vec3 farCol = mix(farRock, vec3(0.84, 0.94, 1.0), farSnowCap * 0.82);
    col = mix(col, farCol, farMask);

    //  Distant snow haze between ranges
    float midVeil = fbm(vec2(uv.x * 4.5 + time * 0.45 * windStrength, uv.y * 3.0 - time * 0.12));
    col = mix(col, vec3(0.66, 0.82, 0.93), midVeil * smoothstep(0.65, 0.05, uv.y) * 0.30);

    //  Mid icy alpine peaks with sunlit snow ridges
    float midX = uv.x * 4.8 + time * 0.19 * windStrength + 11.4;
    float midHeight = 0.16 + ridgeNoise(midX) * 0.33;
    float midSlope = ridgeNoise(midX + 0.035) - ridgeNoise(midX - 0.035);
    float midMask = smoothstep(midHeight + 0.006, midHeight - 0.005, uv.y);
    vec3 midRock = mix(vec3(0.08, 0.16, 0.29), vec3(0.32, 0.50, 0.68), smoothstep(-0.05, 0.05, midSlope));
    float midSnow = smoothstep(midHeight - 0.11, midHeight - 0.012, uv.y) * (0.55 + 0.45 * smoothstep(-0.02, 0.05, midSlope));
    vec3 midCol = mix(midRock, vec3(0.88, 0.96, 1.0), clamp(midSnow, 0.0, 1.0));
    col = mix(col, midCol, midMask);

    //  Foreground craggy snow ridge
    float nearX = uv.x * 6.2 + time * 0.36 * windStrength + 27.9;
    float nearHeight = 0.06 + ridgeNoise(nearX) * 0.21;
    float nearMask = smoothstep(nearHeight + 0.005, nearHeight - 0.005, uv.y);
    vec3 nearCol = mix(vec3(0.05, 0.10, 0.19), vec3(0.70, 0.86, 0.97), smoothstep(nearHeight - 0.07, nearHeight - 0.008, uv.y));
    col = mix(col, nearCol, nearMask);

    //  Swirling wind-driven snow veil sheets
    float cs = cos(windAngle);
    float sn = sin(windAngle);
    vec2 windUv = mat2(cs, -sn, sn, cs) * p;
    float gust1 = fbm(vec2(windUv.x * 3.8 + time * 1.15 * windStrength, windUv.y * 5.2 + sin(windUv.x * 2.5 + time) * 0.35));
    float gust2 = fbm(vec2(windUv.x * 6.4 + time * 1.85 * windStrength, windUv.y * 7.5 - cos(windUv.x * 3.0 - time) * 0.25));
    float snowFog = smoothstep(0.45, 0.88, gust1 * 0.58 + gust2 * 0.42);
    col = mix(col, vec3(0.86, 0.95, 1.0), snowFog * (0.34 + boostGlow * 0.12));

    //  Multi-layer swirling snowflakes flying along windAngle
    float s1 = snowLayer(p, 14.0, 0.95 * windStrength, windAngle, 1.3);
    float s2 = snowLayer(p, 9.5, 1.45 * windStrength, windAngle + 0.08, 7.9);
    float s3 = snowLayer(p, 6.0, 2.05 * windStrength, windAngle - 0.06, 15.4);
    float snow = s1 * 0.45 + s2 * 0.72 + s3 * 0.95;
    col += vec3(0.88, 0.96, 1.0) * snow * 0.72;

    //  Subtle cold frame vignette
    float vig = smoothstep(1.22, 0.30, length(p * vec2(0.85, 1.05)));
    col *= 0.80 + 0.20 * vig;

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
        this.load.image('plane', 'assets/sprites/ww2plane.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.windAngleTarget = -0.26;
        this.windAngle = -0.26;
        this.windStrengthTarget = 1.25;
        this.windStrength = 1.25;
        this.boostGlow = 0;

        this.trailVx = -240 * this.windStrength * Math.cos(this.windAngle);
        this.trailVy = 240 * this.windStrength * Math.sin(this.windAngle);

        this.autoPilot = true;
        this.planeTargetY = 255;

        //  Full-screen swirling blizzard and icy mountain peaks shader
        this.blizzardShader = this.add.shader({
            name: 'BlizzardMountainStorm',
            fragmentSource: fragmentShader,
            initialUniforms: {
                resolution: [ 800, 600 ],
                windAngle: -0.26,
                windStrength: 1.25,
                boostGlow: 0.0
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('windAngle', this.windAngle);
                setUniform('windStrength', this.windStrength);
                setUniform('boostGlow', this.boostGlow);
            }
        }, 400, 300, 800, 600);

        //  Icy wingtip and engine flare trails behind the plane
        this.wingTrailTop = this.add.particles(324, 224, 'flares', {
            frame: [ 'blue', 'white' ],
            lifespan: { min: 450, max: 850 },
            scale: { start: 0.22, end: 0 },
            alpha: { start: 0.65, end: 0 },
            speedX: { onEmit: () => this.trailVx + Phaser.Math.Between(-35, 35) },
            speedY: { onEmit: () => this.trailVy + Phaser.Math.Between(-20, 20) },
            frequency: 24,
            blendMode: 'ADD'
        }).setDepth(3);

        this.wingTrailBottom = this.add.particles(324, 296, 'flares', {
            frame: [ 'blue', 'white' ],
            lifespan: { min: 450, max: 850 },
            scale: { start: 0.22, end: 0 },
            alpha: { start: 0.65, end: 0 },
            speedX: { onEmit: () => this.trailVx + Phaser.Math.Between(-35, 35) },
            speedY: { onEmit: () => this.trailVy + Phaser.Math.Between(-20, 20) },
            frequency: 24,
            blendMode: 'ADD'
        }).setDepth(3);

        this.boostEmitter = this.add.particles(0, 0, 'flares', {
            frame: [ 'white', 'blue' ],
            lifespan: { min: 350, max: 700 },
            scale: { start: 0.36, end: 0 },
            alpha: { start: 0.9, end: 0 },
            speed: { min: 140, max: 320 },
            angle: { min: 155, max: 205 },
            blendMode: 'ADD',
            emitting: false
        }).setDepth(4);

        //  ww2plane faces UP natively; rotate +PI/2 so it flies rightward into the storm
        this.plane = this.add.sprite(340, 260, 'plane')
            .setScale(1.48)
            .setRotation(Math.PI * 0.5)
            .setDepth(5);

        //  Foreground wind-swept snow flurries crossing in front of the aircraft
        this.frontSnow = this.add.particles(830, 300, 'flares', {
            frame: 'white',
            emitZone: {
                type: 'random',
                source: new Phaser.Geom.Rectangle(0, -340, 40, 680)
            },
            lifespan: 2400,
            scale: { min: 0.05, max: 0.14 },
            alpha: { start: 0.72, end: 0.1 },
            speedX: { onEmit: () => this.trailVx * 1.45 + Phaser.Math.Between(-90, 40) },
            speedY: { onEmit: () => this.trailVy * 1.45 + Phaser.Math.Between(-45, 75) },
            frequency: 42,
            blendMode: 'ADD'
        }).setDepth(6);

        //  Pre-warm particles so trails and snow look rich on frame 1
        this.wingTrailTop.fastForward(600);
        this.wingTrailBottom.fastForward(600);
        this.frontSnow.fastForward(1600);

        //  Keyboard controls
        this.cursors = this.input.keyboard.createCursorKeys();
        this.keys = this.input.keyboard.addKeys('W,S,R');
        this.spaceKey = this.input.keyboard.addKey('SPACE');

        this.spaceKey.on('down', () => this.triggerBoost());
        this.keys.R.on('down', () =>
        {
            this.autoPilot = true;
        });

        //  Mouse position controls blizzard wind angle and gale intensity
        this.input.on('pointermove', (pointer) =>
        {
            const nx = Phaser.Math.Clamp((pointer.x - 400) / 400, -1, 1);
            const ny = Phaser.Math.Clamp((pointer.y - 300) / 300, -1, 1);
            this.windAngleTarget = Phaser.Math.Clamp(-ny * 0.75 - nx * 0.18, -0.85, 0.85);
            this.windStrengthTarget = Phaser.Math.Clamp(1.25 + (1 - pointer.x / 800) * 0.95, 0.65, 2.25);
        });

        this.input.on('pointerdown', () => this.triggerBoost());

        //  Clean HUD framing + compact live wind readout
        this.add.text(400, 24, 'Blizzard Snowstorm Mountains', {
            fontFamily: 'Georgia, serif',
            fontSize: '22px',
            color: '#eef9ff',
            stroke: '#0a192e',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(10);

        this.windText = this.add.text(778, 24, 'WIND 42 KT', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#bfe8ff',
            stroke: '#081629',
            strokeThickness: 3
        }).setOrigin(1, 0.5).setDepth(10);

        this.add.text(400, 572, 'Move mouse: change wind angle & force  |  Click / Space: icy boost  |  W/S or Arrows: altitude', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#cde9fa',
            stroke: '#071324',
            strokeThickness: 3
        }).setOrigin(0.5).setDepth(10);
    }

    triggerBoost ()
    {
        this.boostGlow = 1.0;
        this.boostEmitter.explode(20, this.plane.x - 32, this.plane.y);
    }

    update (time, delta)
    {
        const dt = Math.min(delta / 1000, 0.05);
        const t = time / 1000;

        //  Smooth wind angle and intensity response
        const gustWave = Math.sin(t * 1.4) * 0.09 + Math.cos(t * 2.7) * 0.05;
        this.windAngle = Phaser.Math.Linear(this.windAngle, this.windAngleTarget + gustWave, 1 - Math.exp(-4.5 * dt));
        this.windStrength = Phaser.Math.Linear(this.windStrength, this.windStrengthTarget + this.boostGlow * 0.55, 1 - Math.exp(-4.0 * dt));
        this.boostGlow = Math.max(0, this.boostGlow - dt * 1.5);

        //  Altitude control (auto-pilot turbulence vs manual W/S or Up/Down)
        const up = this.cursors.up.isDown || this.keys.W.isDown;
        const down = this.cursors.down.isDown || this.keys.S.isDown;

        if (up || down)
        {
            this.autoPilot = false;
        }

        if (this.autoPilot)
        {
            this.planeTargetY = 245 + Math.sin(t * 1.15) * 72 + Math.cos(t * 2.35) * 24;
        }
        else
        {
            if (up)
            {
                this.planeTargetY = Math.max(96, this.planeTargetY - 230 * dt);
            }
            else if (down)
            {
                this.planeTargetY = Math.min(430, this.planeTargetY + 230 * dt);
            }
        }

        //  Apply crosswind buffeting and pitch reaction to the aircraft
        const prevY = this.plane.y;
        const turbulenceY = Math.sin(t * 7.5) * 4.5 * this.windStrength;
        const turbulenceX = Math.cos(t * 3.1) * 18 + this.boostGlow * 38;
        const targetX = 330 - (this.windStrength - 1.2) * 42 + turbulenceX;

        this.plane.x = Phaser.Math.Linear(this.plane.x, targetX, 1 - Math.exp(-3.2 * dt));
        this.plane.y = Phaser.Math.Linear(this.plane.y, this.planeTargetY + turbulenceY, 1 - Math.exp(-4.8 * dt));

        const climbVel = (this.plane.y - prevY) / Math.max(dt, 0.001);
        const pitch = Phaser.Math.Clamp(climbVel * 0.0016 + this.windAngle * 0.16, -0.34, 0.34);
        this.plane.setRotation(Math.PI * 0.5 + pitch);

        //  Align icy flare contrails with wingtips and current wind vector
        const cosP = Math.cos(pitch);
        const sinP = Math.sin(pitch);
        const topWingX = this.plane.x - 16 * cosP + 36 * sinP;
        const topWingY = this.plane.y - 16 * sinP - 36 * cosP;
        const botWingX = this.plane.x - 16 * cosP - 36 * sinP;
        const botWingY = this.plane.y - 16 * sinP + 36 * cosP;

        this.trailVx = -240 * this.windStrength * Math.cos(this.windAngle);
        this.trailVy = 240 * this.windStrength * Math.sin(this.windAngle);

        this.wingTrailTop.setPosition(topWingX, topWingY);
        this.wingTrailBottom.setPosition(botWingX, botWingY);

        //  Update live wind readout
        const knots = Math.round(this.windStrength * 34);
        const deg = Math.round(Phaser.Math.RadToDeg(this.windAngle));
        this.windText.setText(`WIND ${knots} KT  ${deg >= 0 ? '+' : ''}${deg}°`);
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
