class Example extends Phaser.Scene
{
    constructor ()
    {
        super();
    }

    preload ()
    {
        this.load.image('plane', 'assets/sprites/ww2plane.png');
        this.load.image('buoy-red', 'assets/sprites/orb-red.png');
        this.load.image('buoy-green', 'assets/sprites/orb-green.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Warm sunset ocean horizon shader with backlit FBM clouds, perspective rolling
        //  ocean waves, Fresnel sky reflections, and shimmering golden specular sun glints.
        const frag = `
        #ifdef GL_FRAGMENT_PRECISION_HIGH
        precision highp float;
        #else
        precision mediump float;
        #endif

        uniform float time;
        uniform vec2 resolution;
        uniform float sunX;
        uniform float swell;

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

        float fbm (vec2 p)
        {
            float v = 0.0;
            float amp = 0.5;
            mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);

            for (int i = 0; i < 4; i++)
            {
                v += amp * valueNoise(p);
                p = rot * p * 2.04;
                amp *= 0.5;
            }

            return v;
        }

        float waveHeight (vec2 wp, float t, float sw)
        {
            float amp = 1.0 + sw * 0.85;
            float h = 0.0;
            h += sin(wp.x * 1.45 + wp.y * 1.90 + t * 1.95) * 0.28 * amp;
            h += sin(wp.x * -2.15 + wp.y * 2.65 + t * 2.40) * 0.20 * amp;
            h += cos(wp.x * 3.80 + wp.y * 4.10 - t * 2.95) * 0.11 * amp;
            h += sin(wp.x * 6.50 - wp.y * 6.20 + t * 3.80) * 0.055 * amp;
            h += (valueNoise(wp * 2.6 + vec2(0.0, t * 1.2)) - 0.5) * 0.16 * amp;
            return h;
        }

        vec3 sunsetSky (vec2 uv, float aspect, float sx, float t)
        {
            float horizonY = 0.48;
            float skyT = clamp((uv.y - horizonY) / (1.0 - horizonY), 0.0, 1.0);

            vec3 goldHorizon = vec3(1.0, 0.62, 0.26);
            vec3 coralMid = vec3(0.88, 0.31, 0.30);
            vec3 duskPlum = vec3(0.28, 0.14, 0.36);
            vec3 nightTop = vec3(0.07, 0.09, 0.24);

            vec3 sky = mix(goldHorizon, coralMid, smoothstep(0.0, 0.32, skyT));
            sky = mix(sky, duskPlum, smoothstep(0.26, 0.68, skyT));
            sky = mix(sky, nightTop, smoothstep(0.62, 1.0, skyT));

            //  Setting sun disc and atmospheric Mie glow
            vec2 p = vec2(uv.x * aspect, uv.y);
            vec2 sunPos = vec2(sx * aspect, horizonY + 0.115);
            float sunDist = length(p - sunPos);

            float sunHalo = exp(-sunDist * 3.2) * 0.72 + exp(-sunDist * 9.0) * 0.65;
            float sunDisc = smoothstep(0.082, 0.068, sunDist);

            sky += vec3(1.0, 0.56, 0.18) * sunHalo;
            sky = mix(sky, vec3(1.0, 0.96, 0.82), sunDisc);

            //  Wispy backlit sunset clouds
            vec2 cloudUv = vec2(uv.x * 3.8 - t * 0.035, (uv.y - horizonY) * 6.2);
            float c1 = fbm(cloudUv + vec2(0.0, 1.2));
            float c2 = fbm(cloudUv * 2.1 + vec2(t * 0.02, 0.4));
            float cloud = smoothstep(0.46, 0.78, c1 * 0.68 + c2 * 0.42) * smoothstep(0.03, 0.25, skyT) * smoothstep(0.95, 0.45, skyT);

            vec3 cloudDark = vec3(0.32, 0.15, 0.28);
            vec3 cloudLit = vec3(1.0, 0.74, 0.38);
            float rimLight = exp(-sunDist * 2.2);
            vec3 cloudCol = mix(cloudDark, cloudLit, clamp(0.35 + rimLight * 0.85, 0.0, 1.0));
            sky = mix(sky, cloudCol, cloud * 0.78);

            return sky;
        }

        void main ()
        {
            vec2 uv = outTexCoord;
            float aspect = resolution.x / resolution.y;
            float horizonY = 0.48;

            if (uv.y >= horizonY)
            {
                vec3 sky = sunsetSky(uv, aspect, sunX, time);
                gl_FragColor = vec4(sky, 1.0);
                return;
            }

            //  Perspective ocean plane below the horizon
            float dist = horizonY - uv.y;
            float z = 1.0 / (dist + 0.032);
            vec2 wp = vec2((uv.x - 0.5) * aspect * z * 0.78, z * 0.92 + time * 1.45);

            //  Finite-difference surface normal for layered specular glints
            float eps = 0.075;
            float hC = waveHeight(wp, time, swell);
            float hX = waveHeight(wp + vec2(eps, 0.0), time, swell);
            float hZ = waveHeight(wp + vec2(0.0, eps), time, swell);

            float waveScale = mix(0.28, 0.62, smoothstep(0.0, 0.45, dist));
            vec3 normal = normalize(vec3((hC - hX) * waveScale / eps, 1.0, (hC - hZ) * waveScale / eps));

            //  View and sun directions
            vec3 viewDir = normalize(vec3((uv.x - 0.5) * aspect * 0.85, 0.22 + dist * 1.15, -1.0));
            vec3 refl = reflect(-viewDir, normal);

            //  Reflected sunset sky color
            vec2 reflUv = vec2(clamp(uv.x + normal.x * 0.14, 0.0, 1.0), clamp(horizonY + abs(refl.y) * 0.42 + 0.02, horizonY, 1.0));
            vec3 reflCol = sunsetSky(reflUv, aspect, sunX, time);

            //  Deep twilight ocean water body with Fresnel sky blending
            float fresnel = pow(clamp(1.0 - max(dot(viewDir, normal), 0.0), 0.0, 1.0), 3.2);
            fresnel = clamp(0.18 + fresnel * 0.75, 0.0, 0.94);

            vec3 deepSea = mix(vec3(0.02, 0.14, 0.26), vec3(0.05, 0.22, 0.34), smoothstep(0.45, 0.02, dist));
            vec3 waterCol = mix(deepSea, reflCol, fresnel);

            //  Shimmering golden specular sun-path glints across wave facets
            vec3 sunDir = normalize(vec3((sunX - uv.x) * aspect * 1.6, 0.28, 1.0));
            vec3 halfVec = normalize(sunDir + viewDir);
            float specTight = pow(max(dot(normal, halfVec), 0.0), 72.0);
            float specBroad = pow(max(dot(normal, halfVec), 0.0), 14.0);

            float sunDx = (uv.x - sunX) * (2.6 + dist * 5.2);
            float sunColumn = exp(-(sunDx * sunDx));
            waterCol += vec3(1.0, 0.86, 0.48) * specTight * (1.2 + sunColumn * 1.4);
            waterCol += vec3(1.0, 0.58, 0.22) * specBroad * sunColumn * 0.72;

            //  Subtle warm crest highlight on steep foreground swells
            float crest = smoothstep(0.32, 0.65, hC) * smoothstep(0.03, 0.35, dist);
            waterCol += vec3(0.95, 0.68, 0.42) * crest * 0.18;

            //  Golden atmospheric haze melting the distant waves into the horizon
            float horizonHaze = exp(-dist * 17.5);
            vec3 hazeCol = vec3(1.0, 0.64, 0.30);
            waterCol = mix(waterCol, hazeCol, horizonHaze * 0.82);

            gl_FragColor = vec4(waterCol, 1.0);
        }
        `;

        this.sunX = 0.52;
        this.sunTargetX = 0.52;
        this.swell = 0.25;
        this.baseSwell = 0.25;

        this.add.shader({
            name: 'OceanHorizonWaves',
            fragmentSource: frag,
            initialUniforms: {
                resolution: [ 800, 600 ],
                sunX: 0.52,
                swell: 0.25
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('sunX', this.sunX);
                setUniform('swell', this.swell);
            }
        }, 400, 300, 800, 600);

        //  Sea-spray sparkle burst emitter for click swells
        this.sprayBurst = this.add.particles(0, 0, 'flares', {
            frame: [ 'white', 'yellow' ],
            lifespan: { min: 450, max: 950 },
            speedY: { min: -160, max: -45 },
            speedX: { min: -95, max: 95 },
            gravityY: 260,
            scale: { start: 0.32, end: 0.0 },
            alpha: { start: 0.85, end: 0.0 },
            blendMode: Phaser.BlendModes.ADD,
            emitting: false
        }).setDepth(14);

        //  Warm sunlit contrail behind the gliding plane
        this.contrail = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white' ],
            lifespan: { min: 420, max: 820 },
            speed: { min: 4, max: 18 },
            scale: { start: 0.16, end: 0.0 },
            alpha: { start: 0.42, end: 0.0 },
            blendMode: Phaser.BlendModes.ADD,
            emitting: false
        }).setDepth(7);

        //  Bobbing maritime channel buoys placed across perspective ocean depths
        this.buoys = [];
        const buoySpecs = [
            { x: 135, y: 342, scale: 0.48, key: 'buoy-red', phase: 0.4 },
            { x: 665, y: 348, scale: 0.50, key: 'buoy-green', phase: 2.1 },
            { x: 265, y: 388, scale: 0.68, key: 'buoy-green', phase: 1.3 },
            { x: 550, y: 405, scale: 0.74, key: 'buoy-red', phase: 3.6 },
            { x: 175, y: 468, scale: 0.96, key: 'buoy-red', phase: 4.8 },
            { x: 635, y: 486, scale: 1.04, key: 'buoy-green', phase: 5.5 }
        ];

        for (const spec of buoySpecs)
        {
            const ripple = this.add.ellipse(spec.x, spec.y + 8 * spec.scale, 46 * spec.scale, 11 * spec.scale, 0xffd79c, 0.26)
                .setDepth(spec.y * 0.01);

            const container = this.add.container(spec.x, spec.y).setDepth(spec.y * 0.01 + 0.5);

            //  Buoy base hull & beacon tower drawn cleanly inside container
            const hull = this.add.graphics();
            const isRed = spec.key === 'buoy-red';
            hull.fillStyle(isRed ? 0xc9352b : 0x1d8a5e, 1);
            hull.fillRoundedRect(-14, -4, 28, 12, 4);
            hull.fillStyle(0xf2e4cc, 1);
            hull.fillRect(-10, -2, 20, 4);
            hull.lineStyle(2.5, 0x262028, 1);
            hull.lineBetween(-7, -4, -3, -22);
            hull.lineBetween(7, -4, 3, -22);
            hull.lineBetween(-5, -13, 5, -13);

            const beacon = this.add.image(0, -24, spec.key).setScale(0.62);
            const glow = this.add.image(0, -24, 'flares', isRed ? 'red' : 'green')
                .setScale(0.42)
                .setAlpha(0.75)
                .setBlendMode(Phaser.BlendModes.ADD);

            container.add([ hull, beacon, glow ]);
            container.setScale(spec.scale);

            this.buoys.push({
                container: container,
                ripple: ripple,
                glow: glow,
                baseX: spec.x,
                baseY: spec.y,
                scale: spec.scale,
                phase: spec.phase
            });
        }

        //  Water shadow cast beneath the gliding plane
        this.planeShadow = this.add.image(260, 395, 'plane')
            .setScale(0.95, 0.35)
            .setTint(0x160c18)
            .setAlpha(0.28)
            .setDepth(3);

        //  Gliding WWII plane cruising above the sunset horizon
        this.plane = this.add.image(260, 175, 'plane')
            .setScale(1.12)
            .setTint(0xffe0c4)
            .setDepth(11);

        this.planeVx = 120;
        this.planeVy = 0;
        this.manualUntil = 0;
        this.swoopTimer = 0;
        this.targetX = 400;
        this.targetY = 175;

        this.input.on('pointermove', (pointer) =>
        {
            this.targetX = Phaser.Math.Clamp(pointer.x, 70, 730);
            this.targetY = Phaser.Math.Clamp(pointer.y, 70, 310);
            this.sunTargetX = Phaser.Math.Clamp(0.25 + (pointer.x / 800) * 0.5, 0.22, 0.78);
            this.manualUntil = this.time.now + 3800;
        });

        this.input.on('pointerdown', (pointer) =>
        {
            this.swell = Math.min(1.35, this.swell + 0.75);
            const splashY = Math.max(pointer.y, 330);
            this.sprayBurst.explode(20, pointer.x, splashY);
        });

        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys('W,S');
        this.spaceKey = this.input.keyboard.addKey('SPACE');
        this.spaceKey.on('down', () =>
        {
            this.swoopTimer = 1.6;
        });

        //  Title and bottom control hint
        this.add.text(400, 24, 'Ocean Horizon Waves', {
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: '22px',
            fontStyle: 'bold',
            color: '#fff2d8',
            stroke: '#2b1024',
            strokeThickness: 5
        }).setOrigin(0.5).setDepth(20);

        this.add.text(400, 572, 'Move mouse to glide plane  |  Click for ocean swell  |  SPACE for low flyby', {
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: '13px',
            color: '#ffe2bd',
            stroke: '#1e0b1a',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);
    }

    update (time, delta)
    {
        const dt = Math.min(delta / 1000, 0.05);
        const t = time / 1000;

        //  Adjust baseline chop with W/S or Up/Down
        if (this.cursors.up.isDown || this.wasd.W.isDown)
        {
            this.baseSwell = Phaser.Math.Clamp(this.baseSwell + dt * 0.65, 0.05, 1.0);
        }
        else if (this.cursors.down.isDown || this.wasd.S.isDown)
        {
            this.baseSwell = Phaser.Math.Clamp(this.baseSwell - dt * 0.65, 0.05, 1.0);
        }

        this.swell = Phaser.Math.Linear(this.swell, this.baseSwell, dt * 1.4);

        //  Glide auto-demo or track mouse
        if (time > this.manualUntil)
        {
            this.targetX = 400 + Math.sin(t * 0.62) * 265;
            this.targetY = 175 + Math.sin(t * 1.24) * 58;
            this.sunTargetX = 0.5 + Math.sin(t * 0.22) * 0.14;
        }

        //  Low flyby swoop triggered by SPACE
        let swoopOffset = 0;
        if (this.swoopTimer > 0)
        {
            this.swoopTimer = Math.max(0, this.swoopTimer - dt);
            swoopOffset = Math.sin((this.swoopTimer / 1.6) * Math.PI) * 115;
        }

        this.sunX = Phaser.Math.Linear(this.sunX, this.sunTargetX, dt * 2.2);

        const prevX = this.plane.x;
        const prevY = this.plane.y;

        this.plane.x = Phaser.Math.Linear(this.plane.x, this.targetX, dt * 2.8);
        this.plane.y = Phaser.Math.Linear(this.plane.y, Phaser.Math.Clamp(this.targetY + swoopOffset, 68, 300), dt * 3.4);

        const vx = (this.plane.x - prevX) / Math.max(dt, 0.001);
        const vy = (this.plane.y - prevY) / Math.max(dt, 0.001);

        if (Math.hypot(vx, vy) > 4)
        {
            this.planeVx = Phaser.Math.Linear(this.planeVx, vx, dt * 6.0);
            this.planeVy = Phaser.Math.Linear(this.planeVy, vy, dt * 6.0);
        }

        const heading = Math.atan2(this.planeVy, this.planeVx);
        this.plane.setRotation(heading + Math.PI * 0.5);

        //  Sync water reflection shadow directly below plane on the ocean surface
        const altitude = Math.max(0, 315 - this.plane.y);
        this.planeShadow.x = this.plane.x;
        this.planeShadow.y = 335 + (1.0 - altitude / 260) * 110;
        this.planeShadow.setRotation(heading + Math.PI * 0.5);
        this.planeShadow.setAlpha(Phaser.Math.Clamp(0.32 - altitude * 0.0009, 0.08, 0.34));

        //  Wingtip contrails
        if (Math.random() < 0.6)
        {
            const backX = this.plane.x - Math.cos(heading) * 20;
            const backY = this.plane.y - Math.sin(heading) * 20;
            const perpX = -Math.sin(heading) * 25;
            const perpY = Math.cos(heading) * 25;
            this.contrail.emitParticleAt(backX + perpX, backY + perpY, 1);
            this.contrail.emitParticleAt(backX - perpX, backY - perpY, 1);
        }

        //  Animate bobbing buoys along the wave swells
        for (const b of this.buoys)
        {
            const waveAmp = (6.5 + this.swell * 11.0) * b.scale;
            const bob = Math.sin(t * 2.4 + b.phase) * waveAmp;
            const rock = Math.cos(t * 2.4 + b.phase) * (0.14 + this.swell * 0.16);
            const driftX = Math.sin(t * 1.15 + b.phase) * 5.0 * b.scale;

            b.container.x = b.baseX + driftX;
            b.container.y = b.baseY + bob;
            b.container.setRotation(rock);

            b.ripple.x = b.container.x;
            b.ripple.y = b.baseY + 8 * b.scale + bob * 0.45;
            const ripplePulse = 1.0 + Math.sin(t * 2.4 + b.phase + 0.8) * 0.18;
            b.ripple.setScale(ripplePulse, 1.0);

            //  Blinking maritime navigation beacon light
            const blink = 0.35 + 0.65 * Math.pow(Math.max(0, Math.sin(t * 3.1 + b.phase * 1.7)), 3.0);
            b.glow.setAlpha(blink);
            b.glow.setScale(0.32 + blink * 0.24);
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    parent: 'phaser-example',
    width: 800,
    height: 600,
    backgroundColor: '#1a0c24',
    scene: Example
};

const game = new Phaser.Game(config);
