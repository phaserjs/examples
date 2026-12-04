const frag = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform float time;
uniform vec2 resolution;
uniform float steer;
uniform float turbo;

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
    p = fract(p * vec2(234.34, 435.345));
    p += dot(p, p + 34.23);
    return fract(p.x * p.y);
}

//  Procedural layered mountain silhouette along the synthwave horizon
float mountainHeight (float x)
{
    float h = 0.0;
    h += sin(x * 3.2 + 0.6) * 0.042;
    h += abs(sin(x * 6.8 - 1.1)) * 0.036;
    h += sin(x * 13.5 + 2.4) * 0.014;
    return max(h, 0.0) + 0.012;
}

void main ()
{
    vec2 uv = outTexCoord;
    float aspect = resolution.x / resolution.y;
    float horizon = 0.44;
    vec3 col = vec3(0.0);

    if (uv.y >= horizon)
    {
        //  80s outrun sunset sky gradient
        float skyT = clamp((uv.y - horizon) / (1.0 - horizon), 0.0, 1.0);
        vec3 deepSky = vec3(0.05, 0.02, 0.16);
        vec3 midSky = vec3(0.28, 0.04, 0.36);
        vec3 lowSky = vec3(0.95, 0.20, 0.48);

        col = mix(lowSky, midSky, smoothstep(0.0, 0.42, skyT));
        col = mix(col, deepSky, smoothstep(0.32, 0.95, skyT));

        //  Subtle twinkling stars in upper midnight sky
        vec2 starUv = uv * vec2(44.0, 28.0);
        vec2 starId = floor(starUv);
        vec2 starLocal = fract(starUv) - 0.5;
        float rnd = hash21(starId);
        if (rnd > 0.93)
        {
            float twinkle = 0.55 + 0.45 * sin(time * 4.0 + rnd * 50.0);
            float star = smoothstep(0.15, 0.01, length(starLocal)) * twinkle * smoothstep(0.25, 0.65, skyT);
            col += vec3(0.85, 0.95, 1.0) * star;
        }

        //  Glowing retro sliced synthwave sun
        vec2 sunCenter = vec2(0.5 - steer * 0.045, horizon + 0.20);
        vec2 sp = (uv - sunCenter) * vec2(aspect, 1.0);
        float sunDist = length(sp);
        float sunRadius = 0.21;

        //  Atmospheric solar bloom behind the disk
        float sunHalo = exp(-sunDist * 4.4) * (0.72 + turbo * 0.35);
        col += vec3(1.0, 0.28, 0.58) * sunHalo;

        if (sunDist < sunRadius)
        {
            float sunGrad = clamp((sp.y + sunRadius) / (2.0 * sunRadius), 0.0, 1.0);
            vec3 sunCol = mix(vec3(1.0, 0.14, 0.48), vec3(1.0, 0.92, 0.30), smoothstep(0.10, 0.92, sunGrad));

            //  Horizontal Venetian-blind cutouts on the lower half of the sun
            float sliceMask = 1.0;
            if (sunGrad < 0.58)
            {
                float band = fract(sunGrad * 14.0 - time * 0.22);
                float gap = mix(0.46, 0.06, sunGrad / 0.58);
                sliceMask = smoothstep(gap - 0.03, gap + 0.03, band);
            }

            float edge = smoothstep(sunRadius, sunRadius - 0.008, sunDist);
            col = mix(col, sunCol, edge * sliceMask);
        }

        //  Distant dark-violet mountain ridge with neon magenta rim highlight
        float mx = uv.x + steer * 0.08;
        float ridge = horizon + mountainHeight(mx * 2.2) * (0.55 + 0.45 * abs(uv.x - 0.5) * 2.0);
        if (uv.y < ridge)
        {
            float depthFade = clamp((ridge - uv.y) / 0.08, 0.0, 1.0);
            col = mix(vec3(0.18, 0.04, 0.28), vec3(0.05, 0.02, 0.11), depthFade);
            float rim = smoothstep(0.006, 0.0, abs(uv.y - ridge));
            col += vec3(1.0, 0.22, 0.78) * rim * 0.85;
        }
    }
    else
    {
        //  Perspective neon outrun highway and wireframe grid
        float depth = max(horizon - uv.y, 0.006);
        float z = 0.28 / depth;
        float x = (uv.x - 0.5) * aspect * z + steer * 1.15;
        float scrollZ = z + time * (2.6 + turbo * 3.8);

        //  Base twilight asphalt & synth terrain
        vec3 floorCol = mix(vec3(0.06, 0.01, 0.14), vec3(0.16, 0.03, 0.26), exp(-depth * 7.0));
        col = floorCol;

        //  Glowing neon perspective grid on the outer landscape
        float gridX = abs(fract(x * 0.95) - 0.5);
        float gridZ = abs(fract(scrollZ * 0.65) - 0.5);
        float lineWidthX = 0.028 + 0.016 * (1.0 / max(z, 0.5));
        float lineWidthZ = 0.036;
        float gx = smoothstep(lineWidthX, 0.0, gridX);
        float gz = smoothstep(lineWidthZ, 0.0, gridZ);
        float grid = max(gx, gz);

        float roadHalf = 1.05;
        float inRoad = smoothstep(roadHalf + 0.08, roadHalf - 0.04, abs(x));

        //  Outer landscape grid in vibrant magenta & cyan
        vec3 gridCol = mix(vec3(1.0, 0.12, 0.78), vec3(0.08, 0.90, 1.0), 0.35 + 0.35 * sin(scrollZ * 0.2));
        col += gridCol * grid * (1.0 - inRoad * 0.82) * 0.95;

        //  Dark highway surface with glowing cyan curbs and pulsing center dashes
        vec3 asphalt = vec3(0.04, 0.02, 0.10);
        col = mix(col, asphalt, inRoad * 0.82);

        float curb = smoothstep(0.075, 0.012, abs(abs(x) - roadHalf));
        col += vec3(0.10, 0.95, 1.0) * curb * (1.2 + turbo * 0.5);

        float centerLine = smoothstep(0.045, 0.01, abs(x)) * step(0.42, fract(scrollZ * 0.45));
        col += vec3(1.0, 0.82, 0.25) * centerLine * 1.15;

        //  Distant horizon fog fade
        float fog = exp(-depth * 18.0);
        col = mix(col, vec3(1.0, 0.28, 0.66), fog * 0.85);
    }

    //  Blazing neon horizon line glow
    float horizonGlow = exp(-abs(uv.y - horizon) * 65.0);
    col += vec3(1.0, 0.48, 0.88) * horizonGlow * (0.95 + turbo * 0.4);

    //  Retro CRT scanlines and corner vignette
    float scan = 0.91 + 0.09 * sin(uv.y * resolution.y * 1.6);
    float vig = 1.0 - smoothstep(0.45, 1.08, length(uv - 0.5) * 1.28);
    col *= scan * (0.65 + 0.35 * vig);

    gl_FragColor = vec4(col, 1.0);
}
`;

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('carRed', 'assets/sprites/car-red.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.autoDemo = true;
        this.steer = 0;
        this.targetSteer = 0;
        this.turbo = 0;
        this.isBoosting = false;

        //  Full-screen 80s synthwave sunset + perspective grid shader
        this.shader = this.add.shader({
            name: 'TitleSynthwaveRetro',
            fragmentSource: frag,
            initialUniforms: {
                resolution: [ 800, 600 ],
                steer: 0,
                turbo: 0
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('steer', this.steer);
                setUniform('turbo', this.turbo);
            }
        }, 400, 300, 800, 600);

        //  Twin neon exhaust streams trailing behind car-red
        this.exhaustLeft = this.add.particles(0, 0, 'flares', {
            frame: [ 'red', 'yellow', 'white' ],
            lifespan: { min: 150, max: 300 },
            speedX: { min: -16, max: 16 },
            speedY: { min: 120, max: 210 },
            scale: { start: 0.24, end: 0 },
            alpha: { start: 0.9, end: 0 },
            blendMode: 'ADD',
            frequency: 24
        });

        this.exhaustRight = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'red', 'white' ],
            lifespan: { min: 150, max: 300 },
            speedX: { min: -16, max: 16 },
            speedY: { min: 120, max: 210 },
            scale: { start: 0.24, end: 0 },
            alpha: { start: 0.9, end: 0 },
            blendMode: 'ADD',
            frequency: 24
        });

        this.boostSparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'yellow', 'red' ],
            lifespan: { min: 260, max: 520 },
            speed: { min: 80, max: 240 },
            scale: { start: 0.30, end: 0 },
            alpha: { start: 0.95, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Cruising red sports car on the neon highway (car-red faces UP)
        this.carShadow = this.add.ellipse(400, 502, 74, 24, 0x050112, 0.65);
        this.car = this.add.image(400, 482, 'carRed').setScale(0.92);

        //  Chrome-styled 'NEON OVERDRIVE' title emblem
        this.logoContainer = this.add.container(400, 152);

        const chromeBack = this.add.text(4, 5, 'NEON OVERDRIVE', {
            fontFamily: 'Impact, "Arial Black", sans-serif',
            fontSize: '68px',
            fontStyle: 'italic',
            color: '#ff1fa8',
            stroke: '#25023c',
            strokeThickness: 10
        }).setOrigin(0.5);

        const chromeRim = this.add.text(-2, -2, 'NEON OVERDRIVE', {
            fontFamily: 'Impact, "Arial Black", sans-serif',
            fontSize: '68px',
            fontStyle: 'italic',
            color: '#63f8ff',
            stroke: '#00d9ff',
            strokeThickness: 6
        }).setOrigin(0.5).setAlpha(0.75);

        const chromeCore = this.add.text(0, 0, 'NEON OVERDRIVE', {
            fontFamily: 'Impact, "Arial Black", sans-serif',
            fontSize: '68px',
            fontStyle: 'italic',
            color: '#f5fbff',
            stroke: '#30105a',
            strokeThickness: 4
        }).setOrigin(0.5);

        const accentLine = this.add.graphics();
        accentLine.lineStyle(3, 0x26f7ff, 0.85);
        accentLine.lineBetween(-250, 44, 250, 44);
        accentLine.lineStyle(2, 0xff2ec7, 0.85);
        accentLine.lineBetween(-210, 50, 210, 50);

        const subLogo = this.add.text(0, 70, 'NIGHTRUN 1986  //  OUTRUN CIRCUIT', {
            fontFamily: 'monospace',
            fontSize: '15px',
            fontStyle: 'bold',
            color: '#ff9cf0',
            stroke: '#16032a',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.logoContainer.add([ chromeBack, chromeRim, chromeCore, accentLine, subLogo ]);

        //  Pulsing arcade start / overdrive prompt positioned cleanly above the car
        this.promptText = this.add.text(400, 366, 'HOLD CLICK OR SPACE FOR OVERDRIVE', {
            fontFamily: 'monospace',
            fontSize: '19px',
            fontStyle: 'bold',
            color: '#73faff',
            stroke: '#1b0436',
            strokeThickness: 5
        }).setOrigin(0.5);

        //  Concise top title and bottom controls hint
        this.add.text(400, 24, 'Synthwave Retro Title Screen', {
            fontFamily: 'monospace',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#180430',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.add.text(400, 572, 'Move Pointer or A/D / Arrows: Steer Highway  |  Hold Click / Space: Turbo Overdrive', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#ffd6f8',
            stroke: '#110224',
            strokeThickness: 3
        }).setOrigin(0.5);

        //  Interactive pointer and keyboard input
        this.keys = this.input.keyboard.addKeys('LEFT,RIGHT,A,D,SPACE');

        this.input.on('pointermove', (pointer) =>
        {
            this.autoDemo = false;
            this.targetSteer = Phaser.Math.Clamp((pointer.x - 400) / 260, -1.15, 1.15);
        });

        this.input.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.isBoosting = true;
            this.boostSparks.explode(18, this.car.x, this.car.y + 44);
        });

        this.input.on('pointerup', () =>
        {
            this.isBoosting = false;
        });

        this.keys.SPACE.on('down', () =>
        {
            this.autoDemo = false;
            this.boostSparks.explode(18, this.car.x, this.car.y + 44);
        });
    }

    update (time, delta)
    {
        const dt = Math.min(delta / 1000, 0.05);
        const sec = time * 0.001;

        const keySteer = ((this.keys.RIGHT.isDown || this.keys.D.isDown) ? 1 : 0) - ((this.keys.LEFT.isDown || this.keys.A.isDown) ? 1 : 0);
        if (keySteer !== 0)
        {
            this.autoDemo = false;
            this.targetSteer = Phaser.Math.Clamp(this.targetSteer + keySteer * dt * 2.4, -1.15, 1.15);
        }

        //  Auto-demo cruises gently across the synthwave highway lanes
        if (this.autoDemo)
        {
            this.targetSteer = Math.sin(sec * 0.85) * 0.72;
        }

        const boostActive = this.isBoosting || this.keys.SPACE.isDown || (this.autoDemo && Math.sin(sec * 0.55) > 0.78);
        const targetTurbo = boostActive ? 1.0 : 0.0;

        this.steer = Phaser.Math.Linear(this.steer, this.targetSteer, Math.min(1, dt * 6));
        this.turbo = Phaser.Math.Linear(this.turbo, targetTurbo, Math.min(1, dt * 5));

        //  Position car-red with subtle road vibration and banking
        const carX = 400 + this.steer * 145;
        const carY = 480 + Math.sin(sec * (14 + this.turbo * 16)) * 1.8 - this.turbo * 10;
        const deltaSteer = this.targetSteer - this.steer;

        this.car.setPosition(carX, carY);
        this.car.setRotation(Phaser.Math.Clamp(deltaSteer * 0.24, -0.22, 0.22));
        this.carShadow.setPosition(carX, carY + 24);

        this.exhaustLeft.setPosition(carX - 15, carY + 56);
        this.exhaustRight.setPosition(carX + 15, carY + 56);

        //  Title hover and pulsing prompt
        this.logoContainer.y = 152 + Math.sin(sec * 1.9) * 4;
        this.promptText.setAlpha(0.55 + 0.45 * Math.sin(sec * 4.8));
        this.promptText.setText(boostActive ? 'OVERDRIVE ENGAGED!' : 'HOLD CLICK OR SPACE FOR OVERDRIVE');
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#0e0324',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
