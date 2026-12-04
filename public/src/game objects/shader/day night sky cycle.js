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
        //  Continuous dawn -> noon -> sunset -> starry night sky dome shader with
        //  moving sun & crescent moon discs, twilight horizon scattering, drifting clouds,
        //  and layered alpine mountain silhouettes with water reflection.
        const frag = `
        #ifdef GL_FRAGMENT_PRECISION_HIGH
        precision highp float;
        #else
        precision mediump float;
        #endif

        uniform float time;
        uniform vec2 resolution;
        uniform float dayTime;

        varying vec2 outTexCoord;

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

            float a = hash21(i + vec2(0.0, 0.0));
            float b = hash21(i + vec2(1.0, 0.0));
            float c = hash21(i + vec2(0.0, 1.0));
            float d = hash21(i + vec2(1.0, 1.0));

            return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
        }

        //  Rotated-octave FBM (adapted from Inigo Quilez's FBM pattern)
        float fbm (vec2 p)
        {
            float v = 0.0;
            float amp = 0.5;
            mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);

            for (int i = 0; i < 4; i++)
            {
                v += amp * valueNoise(p);
                p = rot * p * 2.03 + vec2(7.1, 3.4);
                amp *= 0.5;
            }

            return v;
        }

        float starField (vec2 p, float scale, float t)
        {
            vec2 gv = fract(p * scale) - 0.5;
            vec2 id = floor(p * scale);
            float n = hash21(id);

            if (n < 0.94)
            {
                return 0.0;
            }

            vec2 offset = vec2(fract(n * 29.3) - 0.5, fract(n * 67.7) - 0.5) * 0.62;
            float d = length(gv - offset);
            float twinkle = 0.58 + 0.42 * sin(t * (2.2 + fract(n * 13.7) * 3.2) + n * 62.8);
            return smoothstep(0.11, 0.015, d) * twinkle;
        }

        vec3 renderSky (vec2 uv, float aspect, float cycle, float t, vec2 sunPos, vec2 moonPos, float sunElev)
        {
            vec2 p = vec2(uv.x * aspect, uv.y);

            //  Smooth phase weights for night, dawn, noon, and sunset
            float dayFactor = smoothstep(-0.12, 0.34, sunElev);
            float nightFactor = 1.0 - smoothstep(-0.22, 0.16, sunElev);
            float twilightBand = exp(-pow((sunElev - 0.04) * 4.4, 2.0));

            //  Distinguish rose-peach dawn (cycle < 0.5) from fiery crimson-gold sunset (cycle >= 0.5)
            float isSunset = smoothstep(0.42, 0.58, cycle);

            vec3 nightZenith = vec3(0.015, 0.025, 0.085);
            vec3 nightHorizon = vec3(0.04, 0.08, 0.19);

            vec3 dayZenith = vec3(0.10, 0.42, 0.86);
            vec3 dayHorizon = vec3(0.56, 0.82, 0.98);

            vec3 dawnHorizon = vec3(1.00, 0.54, 0.42);
            vec3 sunsetHorizon = vec3(1.00, 0.36, 0.14);
            vec3 twilightHorizon = mix(dawnHorizon, sunsetHorizon, isSunset);
            vec3 twilightZenith = mix(vec3(0.16, 0.20, 0.46), vec3(0.14, 0.09, 0.30), isSunset);

            vec3 zenith = mix(nightZenith, dayZenith, dayFactor);
            zenith = mix(zenith, twilightZenith, twilightBand * 0.72);

            vec3 horizon = mix(nightHorizon, dayHorizon, dayFactor);
            horizon = mix(horizon, twilightHorizon, twilightBand * 0.92);

            float skyGrad = pow(clamp((uv.y - 0.14) / 0.86, 0.0, 1.0), 0.62);
            vec3 col = mix(horizon, zenith, skyGrad);

            //  Directional Rayleigh / Mie twilight scattering bloom near the sun azimuth
            vec2 sunP = vec2(sunPos.x * aspect, sunPos.y);
            float sunDist = length(p - sunP);
            float horizonScatter = exp(-abs(uv.y - 0.22) * 5.2) * exp(-abs(uv.x - sunPos.x) * 2.1);
            vec3 scatterCol = mix(vec3(1.0, 0.72, 0.42), vec3(1.0, 0.44, 0.18), twilightBand);
            col += scatterCol * horizonScatter * (0.35 * dayFactor + 0.75 * twilightBand);

            //  Twinkling stars & subtle milky way dust band during night & deep twilight
            if (nightFactor > 0.01)
            {
                float s1 = starField(p, 42.0, t);
                float s2 = starField(p + vec2(3.7, 1.9), 78.0, t * 1.3) * 0.65;
                float starFade = smoothstep(0.18, 0.52, uv.y) * nightFactor;
                col += vec3(0.86, 0.93, 1.0) * (s1 + s2) * starFade;

                float band = exp(-pow((uv.y - (0.34 + uv.x * 0.38)) * 5.2, 2.0));
                float dust = fbm(p * 3.8 + vec2(1.5, 0.0));
                col += vec3(0.10, 0.14, 0.26) * band * dust * nightFactor * 0.65;
            }

            //  Sun disc & radiant corona
            float sunVis = smoothstep(-0.10, 0.04, sunElev);
            float sunDisc = smoothstep(0.056, 0.045, sunDist);
            float sunHalo = exp(-sunDist * 6.5) * 0.55 + exp(-sunDist * 2.2) * 0.28;
            vec3 sunCoreCol = mix(vec3(1.0, 0.62, 0.28), vec3(1.0, 0.98, 0.88), smoothstep(0.02, 0.35, sunElev));
            vec3 sunHaloCol = mix(vec3(1.0, 0.42, 0.14), vec3(1.0, 0.86, 0.58), smoothstep(0.02, 0.35, sunElev));
            col += sunHaloCol * sunHalo * sunVis;
            col = mix(col, sunCoreCol, sunDisc * sunVis);

            //  Crescent moon disc & silver lunar glow
            vec2 moonP = vec2(moonPos.x * aspect, moonPos.y);
            float moonDist = length(p - moonP);
            float moonElev = moonPos.y - 0.20;
            float moonVis = smoothstep(-0.08, 0.06, moonElev) * (0.25 + 0.75 * nightFactor);
            float moonDisc = smoothstep(0.042, 0.035, moonDist);
            float crescentCut = smoothstep(0.039, 0.032, length(p - (moonP + vec2(0.017, 0.008))));
            float crescent = clamp(moonDisc - crescentCut * 0.86, 0.0, 1.0);
            float moonGlow = exp(-moonDist * 8.5) * 0.36;
            col += vec3(0.62, 0.78, 1.0) * moonGlow * moonVis;
            col = mix(col, vec3(0.95, 0.97, 1.0), crescent * moonVis);

            //  Drifting soft cloud ribbons lit warmly by the sun or softly by moonlight
            vec2 cloudUv = vec2(p.x * 1.65 + t * 0.032, uv.y * 4.4);
            float cNoise = fbm(cloudUv + vec2(fbm(cloudUv * 1.7) * 0.45, 0.0));
            float cloudBand = smoothstep(0.28, 0.48, uv.y) * smoothstep(0.96, 0.58, uv.y);
            float cloudMask = smoothstep(0.46, 0.74, cNoise) * cloudBand * 0.72;

            vec3 cloudDay = vec3(0.98, 0.98, 1.00);
            vec3 cloudTwilight = mix(vec3(1.00, 0.62, 0.44), vec3(0.96, 0.38, 0.28), isSunset);
            vec3 cloudNight = vec3(0.14, 0.20, 0.34);

            vec3 cloudCol = mix(cloudNight, cloudDay, dayFactor);
            cloudCol = mix(cloudCol, cloudTwilight, twilightBand * 0.88);
            cloudCol += scatterCol * exp(-sunDist * 2.8) * 0.35 * sunVis;

            col = mix(col, cloudCol, cloudMask);
            return col;
        }

        void main ()
        {
            vec2 uv = outTexCoord;
            float aspect = resolution.x / resolution.y;
            float cycle = fract(dayTime);

            //  Sun orbits from East (left) at dawn (0.25) -> Zenith at noon (0.5) -> West (right) at sunset (0.75)
            float sunAngle = (cycle - 0.25) * 6.2831853;
            vec2 sunPos = vec2(0.5 - cos(sunAngle) * 0.44, 0.21 + sin(sunAngle) * 0.56);
            vec2 moonPos = vec2(0.5 + cos(sunAngle) * 0.44, 0.21 - sin(sunAngle) * 0.56);
            float sunElev = sin(sunAngle);

            float dayFactor = smoothstep(-0.12, 0.34, sunElev);
            float twilightBand = exp(-pow((sunElev - 0.04) * 4.4, 2.0));

            vec3 col = renderSky(uv, aspect, cycle, time, sunPos, moonPos, sunElev);

            //  Water horizon line at uv.y = 0.14 with shimmering sky & sun/moon reflection
            float waterLine = 0.14;

            if (uv.y < waterLine)
            {
                float depth = waterLine - uv.y;
                float rippleX = sin(uv.y * 165.0 - time * 3.4 + uv.x * 14.0) * 0.008 * (0.4 + depth * 6.0);
                vec2 reflUv = vec2(clamp(uv.x + rippleX, 0.0, 1.0), waterLine + depth * 1.75);
                vec3 reflCol = renderSky(reflUv, aspect, cycle, time, sunPos, moonPos, sunElev);
                col = reflCol * 0.68 + vec3(0.02, 0.05, 0.10) * 0.32;

                //  Glittering solar or lunar reflection path across the alpine lake
                float celestialX = sunElev > -0.05 ? sunPos.x : moonPos.x;
                float glitterPath = exp(-abs(uv.x - celestialX) * 14.0);
                float sparkle = smoothstep(0.58, 0.92, sin(uv.x * 80.0 + sin(uv.y * 190.0 - time * 5.0) * 3.0));
                vec3 specCol = sunElev > -0.05 ? vec3(1.0, 0.78, 0.42) : vec3(0.75, 0.88, 1.0);
                col += specCol * glitterPath * (0.28 + 0.55 * sparkle);
            }

            //  Three layered alpine mountain silhouettes
            float farRidge = 0.25
                + 0.085 * sin(uv.x * 5.4 + 0.6)
                + 0.042 * sin(uv.x * 11.8 - 1.2)
                + 0.020 * abs(sin(uv.x * 21.0 + 0.3));

            float midRidge = 0.21
                + 0.068 * sin(uv.x * 7.2 + 2.3)
                + 0.032 * sin(uv.x * 16.5 + 0.5)
                + 0.014 * abs(sin(uv.x * 32.0 - 0.8));

            float nearRidge = 0.165
                + 0.048 * sin(uv.x * 4.8 + 4.1)
                + 0.024 * abs(sin(uv.x * 18.0 + 1.4))
                + 0.009 * sin(uv.x * 58.0);

            vec3 farCol = mix(vec3(0.05, 0.07, 0.16), vec3(0.28, 0.44, 0.64), dayFactor);
            farCol = mix(farCol, vec3(0.32, 0.18, 0.30), twilightBand * 0.75);

            vec3 midCol = mix(vec3(0.03, 0.04, 0.10), vec3(0.14, 0.24, 0.38), dayFactor);
            midCol = mix(midCol, vec3(0.18, 0.09, 0.18), twilightBand * 0.75);

            vec3 nearCol = mix(vec3(0.015, 0.02, 0.05), vec3(0.06, 0.10, 0.14), dayFactor);
            nearCol = mix(nearCol, vec3(0.07, 0.035, 0.06), twilightBand * 0.65);

            float aboveWater = step(waterLine, uv.y);
            float farMask = smoothstep(farRidge + 0.004, farRidge - 0.003, uv.y) * aboveWater;
            float midMask = smoothstep(midRidge + 0.003, midRidge - 0.002, uv.y) * aboveWater;
            float nearMask = smoothstep(nearRidge + 0.003, nearRidge - 0.002, uv.y) * aboveWater;

            col = mix(col, farCol, farMask);
            col = mix(col, midCol, midMask);
            col = mix(col, nearCol, nearMask);

            //  Subtle horizon mist softening the lake shore edge
            float shoreMist = exp(-abs(uv.y - waterLine) * 44.0) * 0.22;
            col += mix(vec3(0.12, 0.18, 0.32), vec3(1.0, 0.72, 0.50), dayFactor * 0.5 + twilightBand * 0.7) * shoreMist;

            gl_FragColor = vec4(col, 1.0);
        }
        `;

        //  Start in dramatic golden-hour sunset (0.71) so the initial frame immediately
        //  showcases twilight horizon scattering, glowing sun disc, and crisp silhouettes
        this.dayTime = 0.71;
        this.targetDayTime = null;
        this.cyclePaused = false;
        this.cycleSpeed = 0.028;

        this.skyShader = this.add.shader({
            name: 'DayNightSkyCycle',
            fragmentSource: frag,
            initialUniforms: {
                resolution: [ 800, 600 ],
                dayTime: 0.71
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('dayTime', this.dayTime);
            }
        }, 400, 300, 800, 600);

        //  Atmospheric contrail emitter trailing behind the lead WW2 plane
        this.contrail = this.add.particles(0, 0, 'flares', {
            frame: 'white',
            lifespan: { min: 650, max: 1150 },
            speed: { min: 4, max: 16 },
            scale: { start: 0.16, end: 0.0 },
            alpha: { start: 0.42, end: 0.0 },
            blendMode: Phaser.BlendModes.ADD,
            emitting: false
        }).setDepth(6);

        //  Silhouetted flying WW2 plane squadron patrolling across the sky dome
        this.leadPlane = this.add.image(290, 210, 'plane')
            .setScale(1.15)
            .setTint(0x16121c)
            .setDepth(8);

        this.wingmanA = this.add.image(230, 245, 'plane')
            .setScale(0.72)
            .setTint(0x1c1724)
            .setAlpha(0.92)
            .setDepth(7);

        this.wingmanB = this.add.image(235, 178, 'plane')
            .setScale(0.68)
            .setTint(0x1c1724)
            .setAlpha(0.88)
            .setDepth(7);

        this.planeTargetX = 430;
        this.planeTargetY = 200;
        this.manualUntil = 0;
        this.contrailTimer = 0;

        //  Major phase checkpoints for click / spacebar time-of-day jumps
        this.phaseStops = [ 0.25, 0.50, 0.72, 0.98 ];

        this.input.on('pointermove', (pointer) =>
        {
            this.planeTargetX = Phaser.Math.Clamp(pointer.x, 75, 725);
            this.planeTargetY = Phaser.Math.Clamp(pointer.y, 75, 385);
            this.manualUntil = this.time.now + 3500;
        });

        this.input.on('pointerdown', () =>
        {
            this.jumpToNextPhase();
        });

        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys('W,A,S,D');

        this.spaceKey = this.input.keyboard.addKey('SPACE');
        this.spaceKey.on('down', () =>
        {
            this.jumpToNextPhase();
        });

        this.pauseKey = this.input.keyboard.addKey('P');
        this.pauseKey.on('down', () =>
        {
            this.cyclePaused = !this.cyclePaused;
            this.updateClockReadout();
        });

        this.key1 = this.input.keyboard.addKey('ONE');
        this.key2 = this.input.keyboard.addKey('TWO');
        this.key3 = this.input.keyboard.addKey('THREE');
        this.key4 = this.input.keyboard.addKey('FOUR');

        this.key1.on('down', () => this.jumpToPhase(0.25));
        this.key2.on('down', () => this.jumpToPhase(0.50));
        this.key3.on('down', () => this.jumpToPhase(0.72));
        this.key4.on('down', () => this.jumpToPhase(0.98));

        //  HUD title, live phase/clock badge, and bottom control hint
        this.add.text(400, 24, 'Day Night Sky Cycle', {
            fontFamily: 'Arial',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#fff8ec',
            stroke: '#101424',
            strokeThickness: 5
        }).setOrigin(0.5).setDepth(20);

        this.clockText = this.add.text(776, 24, 'SUNSET  17:02', {
            fontFamily: 'monospace',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#ffe2a8',
            backgroundColor: '#0c1020bb',
            padding: { x: 10, y: 5 }
        }).setOrigin(1, 0.5).setDepth(20);

        this.add.text(400, 572, 'Click / Space: Jump Time of Day   |   1-4: Dawn/Noon/Sunset/Night   |   Move: Steer Plane   |   P: Pause', {
            fontFamily: 'Arial',
            fontSize: '12px',
            color: '#f2f6ff',
            backgroundColor: '#0c1020bb',
            padding: { x: 10, y: 5 }
        }).setOrigin(0.5).setDepth(20);

        this.updateClockReadout();
    }

    jumpToNextPhase ()
    {
        const current = this.dayTime % 1;
        let nextStop = this.phaseStops[0];

        for (let i = 0; i < this.phaseStops.length; i++)
        {
            if (this.phaseStops[i] > current + 0.06)
            {
                nextStop = this.phaseStops[i];
                break;
            }
        }

        this.jumpToPhase(nextStop);
    }

    jumpToPhase (targetFraction)
    {
        const current = this.dayTime % 1;
        let delta = targetFraction - current;

        if (delta <= 0.01)
        {
            delta += 1.0;
        }

        this.targetDayTime = this.dayTime + delta;
    }

    updateClockReadout ()
    {
        const frac = ((this.dayTime % 1) + 1) % 1;
        const totalMinutes = Math.floor(frac * 24 * 60);
        const hours = Math.floor(totalMinutes / 60);
        const mins = totalMinutes % 60;
        const hh = hours < 10 ? '0' + hours : '' + hours;
        const mm = mins < 10 ? '0' + mins : '' + mins;

        let phase = 'NIGHT';

        if (frac >= 0.20 && frac < 0.34)
        {
            phase = 'DAWN';
        }
        else if (frac >= 0.34 && frac < 0.64)
        {
            phase = 'NOON';
        }
        else if (frac >= 0.64 && frac < 0.80)
        {
            phase = 'SUNSET';
        }

        const suffix = this.cyclePaused ? ' [PAUSED]' : '';
        this.clockText.setText(phase + '  ' + hh + ':' + mm + suffix);
    }

    update (time, delta)
    {
        const dt = Math.min(delta / 1000, 0.05);
        const t = time * 0.001;

        //  Smoothly sweep to jumped time-of-day target, or progress continuously
        if (this.targetDayTime !== null)
        {
            const remaining = this.targetDayTime - this.dayTime;

            if (remaining < 0.003)
            {
                this.dayTime = this.targetDayTime;
                this.targetDayTime = null;
            }
            else
            {
                this.dayTime += remaining * (1 - Math.exp(-7.5 * dt));
            }
        }
        else if (!this.cyclePaused)
        {
            this.dayTime += dt * this.cycleSpeed;
        }

        this.updateClockReadout();

        //  Tint the silhouetted WW2 planes subtly to harmonize with current sky lighting
        const frac = ((this.dayTime % 1) + 1) % 1;
        const sunElev = Math.sin((frac - 0.25) * Math.PI * 2);
        const dayMix = Phaser.Math.Clamp((sunElev + 0.15) / 0.65, 0, 1);

        const r = Math.round(Phaser.Math.Linear(14, 38, dayMix));
        const g = Math.round(Phaser.Math.Linear(16, 46, dayMix));
        const b = Math.round(Phaser.Math.Linear(28, 62, dayMix));
        const silhouetteTint = Phaser.Display.Color.GetColor(r, g, b);

        this.leadPlane.setTint(silhouetteTint);
        this.wingmanA.setTint(silhouetteTint);
        this.wingmanB.setTint(silhouetteTint);

        //  Keyboard or automatic figure-8 sky patrol for the lead WW2 plane
        const steerSpeed = 290;
        let kbX = 0;
        let kbY = 0;

        if (this.cursors.left.isDown || this.wasd.A.isDown)
        {
            kbX -= 1;
        }
        else if (this.cursors.right.isDown || this.wasd.D.isDown)
        {
            kbX += 1;
        }

        if (this.cursors.up.isDown || this.wasd.W.isDown)
        {
            kbY -= 1;
        }
        else if (this.cursors.down.isDown || this.wasd.S.isDown)
        {
            kbY += 1;
        }

        if (kbX !== 0 || kbY !== 0)
        {
            this.planeTargetX = Phaser.Math.Clamp(this.leadPlane.x + kbX * steerSpeed * dt * 2.2, 75, 725);
            this.planeTargetY = Phaser.Math.Clamp(this.leadPlane.y + kbY * steerSpeed * dt * 2.2, 75, 385);
            this.manualUntil = this.time.now + 3500;
        }
        else if (this.time.now > this.manualUntil)
        {
            //  Sweeping horizontal patrol arcing across the upper sky dome
            this.planeTargetX = 400 + Math.sin(t * 0.58) * 285;
            this.planeTargetY = 205 + Math.sin(t * 1.16 + 0.4) * 68;
        }

        const prevX = this.leadPlane.x;
        const prevY = this.leadPlane.y;

        this.leadPlane.x = Phaser.Math.Linear(this.leadPlane.x, this.planeTargetX, 1 - Math.exp(-4.4 * dt));
        this.leadPlane.y = Phaser.Math.Linear(this.leadPlane.y, this.planeTargetY, 1 - Math.exp(-4.4 * dt));

        const vx = this.leadPlane.x - prevX;
        const vy = this.leadPlane.y - prevY;

        if (vx * vx + vy * vy > 0.02)
        {
            //  ww2plane.png faces UP (-PI/2), so offset velocity heading by +PI/2
            const targetRot = Math.atan2(vy, vx) + Math.PI * 0.5;
            this.leadPlane.setRotation(Phaser.Math.Angle.RotateTo(this.leadPlane.rotation, targetRot, 7.5 * dt));
        }

        //  Wingmen fly in loose V-formation behind the lead plane
        const heading = this.leadPlane.rotation - Math.PI * 0.5;
        const backX = -Math.cos(heading);
        const backY = -Math.sin(heading);
        const sideX = -backY;
        const sideY = backX;

        const targetAx = this.leadPlane.x + backX * 56 + sideX * 42;
        const targetAy = this.leadPlane.y + backY * 56 + sideY * 42;
        const targetBx = this.leadPlane.x + backX * 64 - sideX * 44;
        const targetBy = this.leadPlane.y + backY * 64 - sideY * 44;

        this.wingmanA.x = Phaser.Math.Linear(this.wingmanA.x, targetAx, 1 - Math.exp(-3.6 * dt));
        this.wingmanA.y = Phaser.Math.Linear(this.wingmanA.y, targetAy, 1 - Math.exp(-3.6 * dt));
        this.wingmanA.setRotation(Phaser.Math.Angle.RotateTo(this.wingmanA.rotation, this.leadPlane.rotation, 6.0 * dt));

        this.wingmanB.x = Phaser.Math.Linear(this.wingmanB.x, targetBx, 1 - Math.exp(-3.2 * dt));
        this.wingmanB.y = Phaser.Math.Linear(this.wingmanB.y, targetBy, 1 - Math.exp(-3.2 * dt));
        this.wingmanB.setRotation(Phaser.Math.Angle.RotateTo(this.wingmanB.rotation, this.leadPlane.rotation, 5.5 * dt));

        //  Emit subtle sunlit or moonlit contrails behind the lead plane
        this.contrailTimer += delta;

        if (this.contrailTimer >= 45)
        {
            this.contrailTimer = 0;
            const tailX = this.leadPlane.x + backX * 22;
            const tailY = this.leadPlane.y + backY * 22;
            this.contrail.emitParticleAt(tailX, tailY, 1);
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
