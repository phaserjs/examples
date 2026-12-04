const frag = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform float time;
uniform vec2 resolution;
uniform vec2 scanTarget;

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

vec3 renderSkyline (vec2 suv, float t)
{
    //  Cyberpunk night sky gradient with neon horizon smog
    vec3 skyTop = vec3(0.02, 0.03, 0.11);
    vec3 skyMid = vec3(0.11, 0.04, 0.24);
    vec3 skyLow = vec3(0.32, 0.07, 0.36);

    float skyT = clamp(suv.y, 0.0, 1.0);
    vec3 col = mix(skyLow, skyMid, smoothstep(0.0, 0.42, skyT));
    col = mix(col, skyTop, smoothstep(0.36, 1.0, skyT));

    //  Subtle neon cyan haze cloud band
    float haze = exp(-abs(suv.y - 0.18) * 6.5) * (0.65 + 0.35 * sin(suv.x * 7.0 + t * 0.3));
    col += vec3(0.05, 0.35, 0.55) * haze * 0.45;

    //  Three parallax skyscraper silhouette layers with glowing lit windows
    for (int layer = 0; layer < 3; layer++)
    {
        float fl = float(layer);
        float cols = 13.0 + fl * 7.0;
        float drift = t * (0.012 + fl * 0.014);
        float bx = suv.x * cols + drift + fl * 17.3;
        float id = floor(bx);
        float localX = fract(bx);

        float rndH = hash11(id * 1.7 + fl * 31.7);
        float maxH = 0.24 + (2.0 - fl) * 0.19;
        float bHeight = 0.12 + rndH * maxH;

        //  Leave narrow alley gaps between buildings
        float alley = step(0.06, localX) * step(localX, 0.94);

        if (suv.y < bHeight && alley > 0.5)
        {
            //  Building facade base color gets darker in foreground
            vec3 facade = mix(vec3(0.06, 0.04, 0.15), vec3(0.02, 0.02, 0.07), fl * 0.5);

            //  Neon edge trim along roofs and corners
            float roofRim = smoothstep(0.012, 0.0, bHeight - suv.y);
            vec3 trimCol = (hash11(id + 9.1) > 0.5) ? vec3(0.05, 0.95, 1.0) : vec3(1.0, 0.14, 0.72);
            facade += trimCol * roofRim * (0.35 + fl * 0.25);

            //  Lit skyscraper window grid
            vec2 winGrid = vec2(localX * (4.0 + floor(hash11(id + 3.0) * 3.0)), suv.y * (26.0 + fl * 10.0));
            vec2 winId = floor(winGrid);
            vec2 winUv = fract(winGrid);

            float winFrame = step(0.22, winUv.x) * step(winUv.x, 0.78) * step(0.26, winUv.y) * step(winUv.y, 0.74);
            float winSeed = hash21(winId + vec2(id * 13.0, fl * 29.0));
            float flicker = step(0.08, sin(t * (1.2 + winSeed * 4.0) + winSeed * 35.0) + 1.65);

            if (winSeed > 0.44 && winFrame > 0.5 && suv.y < bHeight - 0.018)
            {
                vec3 winCol = vec3(1.0, 0.82, 0.36);
                if (winSeed > 0.76)
                {
                    winCol = vec3(0.14, 0.95, 1.0);
                }
                else if (winSeed > 0.64)
                {
                    winCol = vec3(1.0, 0.24, 0.74);
                }
                facade += winCol * (0.65 + 0.35 * fl) * flicker;
            }

            //  Vertical neon billboard strip on select foreground towers
            if (fl > 0.5 && hash11(id * 5.3 + 2.0) > 0.68)
            {
                float signStrip = smoothstep(0.06, 0.01, abs(localX - 0.84)) * step(0.08, suv.y) * step(suv.y, bHeight * 0.78);
                vec3 signCol = (hash11(id * 2.1) > 0.5) ? vec3(1.0, 0.15, 0.68) : vec3(0.08, 0.95, 1.0);
                float pulse = 0.75 + 0.25 * sin(t * 5.0 + id);
                facade += signCol * signStrip * pulse * 1.15;
            }

            col = facade;
        }
        else if (alley > 0.5 && abs(localX - 0.5) < 0.05 && suv.y > bHeight && suv.y < bHeight + 0.032 && hash11(id + 14.0) > 0.55)
        {
            //  Blinking red rooftop aviation beacon
            float blink = smoothstep(0.0, 0.4, sin(t * 4.0 + id * 3.1));
            float dotGlow = exp(-length(vec2((localX - 0.5) * 18.0, (suv.y - (bHeight + 0.016)) * 55.0)) * 2.6);
            col += vec3(1.0, 0.15, 0.22) * dotGlow * blink * 1.4;
        }
    }

    return col;
}

float rainStreak (vec2 uv, float t, float scaleX, float scaleY, float speed)
{
    vec2 ruv = vec2(uv.x * scaleX + uv.y * 5.5, uv.y * scaleY + t * speed);
    vec2 cell = floor(ruv);
    vec2 f = fract(ruv);
    float rnd = hash21(cell);
    if (rnd < 0.80)
    {
        return 0.0;
    }
    float xDist = abs(f.x - 0.5 - (rnd - 0.85) * 2.0);
    float streak = smoothstep(0.08, 0.01, xDist) * smoothstep(0.0, 0.25, f.y) * smoothstep(1.0, 0.45, f.y);
    return streak;
}

void main ()
{
    vec2 uv = outTexCoord;
    float streetY = 0.27;
    vec3 col = vec3(0.0);

    if (uv.y >= streetY)
    {
        vec2 skyUv = vec2(uv.x, (uv.y - streetY) / (1.0 - streetY));
        col = renderSkyline(skyUv, time);
    }
    else
    {
        //  Wet rain-slicked neon street reflection
        float depth = (streetY - uv.y) / streetY;
        float ripple = sin(depth * 52.0 - time * 6.5) * 0.008 * (0.4 + depth) +
                       sin(uv.x * 38.0 + depth * 28.0 + time * 3.2) * 0.004;

        vec2 reflUv = vec2(uv.x + ripple, depth * 0.85);
        vec3 reflCol = renderSkyline(reflUv, time);

        //  Dark glossy asphalt tint + bright neon streaks
        vec3 asphalt = vec3(0.02, 0.02, 0.06);
        col = mix(reflCol * 0.82, asphalt, 0.30 + depth * 0.22);

        //  Horizontal wet curb neon reflection sheen
        float curbGlow = exp(-depth * 18.0);
        col += vec3(0.18, 0.82, 1.0) * curbGlow * 0.35;

        //  Subtle rain puddle rings
        vec2 pGrid = vec2(uv.x * 16.0, depth * 8.0);
        vec2 pId = floor(pGrid);
        vec2 pF = fract(pGrid) - 0.5;
        float pSeed = hash21(pId);
        float pPhase = fract(time * 0.85 + pSeed * 7.0);
        float pDist = length(pF * vec2(1.0, 2.2));
        float pRing = smoothstep(0.05, 0.0, abs(pDist - pPhase * 0.45)) * (1.0 - pPhase);
        col += vec3(0.35, 0.85, 1.0) * pRing * 0.28;
    }

    //  Subtle glow pool on skyline / street near interactive searchlight target
    vec2 targetDelta = (uv - scanTarget) * vec2(resolution.x / resolution.y, 1.0);
    float spotGlow = exp(-length(targetDelta) * 5.8);
    col += vec3(0.22, 0.92, 1.0) * spotGlow * 0.36;

    //  Two layers of diagonal cyberpunk rain streaks
    float rain1 = rainStreak(uv, time, 46.0, 6.0, 2.8);
    float rain2 = rainStreak(uv + vec2(0.37, 0.19), time, 78.0, 10.0, 4.1);
    col += vec3(0.45, 0.82, 1.0) * (rain1 * 0.38 + rain2 * 0.22);

    gl_FragColor = vec4(col, 1.0);
}
`;

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('ufo', 'assets/sprites/ufo.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.autoDemo = true;
        this.scanPoint = new Phaser.Math.Vector2(400, 415);
        this.scanTargetUv = [ 0.5, 0.31 ];
        this.pulseRings = [];

        //  Procedural cyberpunk skyline + rain + wet street reflection shader
        this.shader = this.add.shader({
            name: 'NeonCitySkylinePatrol',
            fragmentSource: frag,
            initialUniforms: {
                resolution: [ 800, 600 ],
                scanTarget: [ 0.5, 0.31 ]
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('scanTarget', this.scanTargetUv);
            }
        }, 400, 300, 800, 600);

        //  Volumetric scanning searchlight beams drawn in ADD blend mode
        this.beamGraphics = this.add.graphics().setBlendMode(Phaser.BlendModes.ADD);

        //  Hovering patrol UFO cruisers at distinct patrol altitudes
        this.cruisers = [];
        const cruiserConfigs = [
            { x: 220, y: 155, scale: 2.0, speed: 0.9, ampX: 115, ampY: 22, phase: 0.0, beamColor: 0x22e8ff, flare: 'blue' },
            { x: 560, y: 195, scale: 2.4, speed: 0.72, ampX: 145, ampY: 28, phase: 2.1, beamColor: 0xff36b8, flare: 'red' },
            { x: 400, y: 120, scale: 1.5, speed: 1.15, ampX: 190, ampY: 16, phase: 4.2, beamColor: 0x4dff9b, flare: 'green' }
        ];

        for (let i = 0; i < cruiserConfigs.length; i++)
        {
            const cfg = cruiserConfigs[i];
            const glow = this.add.image(cfg.x, cfg.y + 8, 'flares', cfg.flare)
                .setScale(cfg.scale * 0.34)
                .setBlendMode(Phaser.BlendModes.ADD)
                .setAlpha(0.75);

            const sprite = this.add.image(cfg.x, cfg.y, 'ufo').setScale(cfg.scale);

            this.cruisers.push({
                sprite: sprite,
                glow: glow,
                baseX: cfg.x,
                baseY: cfg.y,
                speed: cfg.speed,
                ampX: cfg.ampX,
                ampY: cfg.ampY,
                phase: cfg.phase,
                beamColor: cfg.beamColor
            });
        }

        //  Scanner spark bursts when clicking to lock searchlights
        this.scanBurst = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'white', 'green' ],
            lifespan: { min: 260, max: 520 },
            speed: { min: 55, max: 185 },
            scale: { start: 0.32, end: 0 },
            alpha: { start: 0.9, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.input.on('pointermove', (pointer) =>
        {
            this.autoDemo = false;
            this.scanPoint.set(
                Phaser.Math.Clamp(pointer.x, 40, 760),
                Phaser.Math.Clamp(pointer.y, 170, 540)
            );
        });

        this.input.on('pointerdown', (pointer) =>
        {
            this.autoDemo = false;
            this.scanPoint.set(
                Phaser.Math.Clamp(pointer.x, 40, 760),
                Phaser.Math.Clamp(pointer.y, 170, 540)
            );
            this.scanBurst.explode(16, this.scanPoint.x, this.scanPoint.y);
            this.pulseRings.push({ x: this.scanPoint.x, y: this.scanPoint.y, radius: 10, alpha: 0.95 });
        });

        //  HUD title and controls
        this.add.text(400, 24, 'Neon City Skyline Patrol', {
            fontFamily: 'monospace',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#e8fcff',
            stroke: '#070a24',
            strokeThickness: 5
        }).setOrigin(0.5);

        this.add.text(400, 572, 'Move Pointer to sweep cruiser searchlights  •  Click to emit scanner pulse', {
            fontFamily: 'monospace',
            fontSize: '14px',
            color: '#9eefff',
            stroke: '#070a24',
            strokeThickness: 4
        }).setOrigin(0.5);
    }

    update (time, delta)
    {
        const dt = Math.min(delta / 1000, 0.05);
        const t = time * 0.001;

        if (this.autoDemo)
        {
            this.scanPoint.x = 400 + Math.sin(t * 0.95) * 260;
            this.scanPoint.y = 425 + Math.cos(t * 1.4) * 55;
        }

        this.scanTargetUv[0] = this.scanPoint.x / 800;
        this.scanTargetUv[1] = 1 - (this.scanPoint.y / 600);

        const g = this.beamGraphics;
        g.clear();

        //  Animate patrolling UFO cruisers and their sweeping volumetric searchlights
        for (let i = 0; i < this.cruisers.length; i++)
        {
            const c = this.cruisers[i];
            const x = Phaser.Math.Clamp(c.baseX + Math.sin(t * c.speed + c.phase) * c.ampX, 75, 725);
            const y = c.baseY + Math.cos(t * c.speed * 1.8 + c.phase) * c.ampY;
            const bank = Math.cos(t * c.speed + c.phase) * 0.14;

            c.sprite.setPosition(x, y).setRotation(bank);
            c.glow.setPosition(x, y + 10).setAlpha(0.6 + 0.25 * Math.sin(t * 7 + c.phase));

            //  Target each beam near the scan point with gentle individual sweep offset
            const sweepOffset = (i - 1) * 70 + Math.sin(t * (1.3 + i * 0.4) + c.phase) * 45;
            const tx = Phaser.Math.Clamp(this.scanPoint.x + sweepOffset, 30, 770);
            const ty = Math.max(y + 120, this.scanPoint.y + (i - 1) * 18);

            const originX = x;
            const originY = y + 12;
            const spread = 46 + i * 10;

            //  Outer soft volumetric beam cone
            g.fillStyle(c.beamColor, 0.12);
            g.beginPath();
            g.moveTo(originX - 6, originY);
            g.lineTo(originX + 6, originY);
            g.lineTo(tx + spread, ty);
            g.lineTo(tx - spread, ty);
            g.closePath();
            g.fillPath();

            //  Inner brighter core beam
            g.fillStyle(c.beamColor, 0.18);
            g.beginPath();
            g.moveTo(originX - 2, originY);
            g.lineTo(originX + 2, originY);
            g.lineTo(tx + spread * 0.42, ty);
            g.lineTo(tx - spread * 0.42, ty);
            g.closePath();
            g.fillPath();

            //  Illuminated ground/building spot ellipse
            g.fillStyle(c.beamColor, 0.22);
            g.fillEllipse(tx, ty, spread * 1.9, spread * 0.48);
        }

        //  Draw expanding scanner pulse rings
        for (let i = this.pulseRings.length - 1; i >= 0; i--)
        {
            const ring = this.pulseRings[i];
            ring.radius += dt * 260;
            ring.alpha -= dt * 1.45;

            if (ring.alpha <= 0)
            {
                this.pulseRings.splice(i, 1);
                continue;
            }

            g.lineStyle(3, 0x3bf7ff, ring.alpha);
            g.strokeEllipse(ring.x, ring.y, ring.radius * 2, ring.radius * 0.72);
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#040614',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
