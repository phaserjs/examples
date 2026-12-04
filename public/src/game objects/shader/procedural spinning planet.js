//  Ray-sphere projected spinning alien planet shader with 3D FBM continents,
//  swirling cloud layer, day/night terminator lighting, night-side city lights,
//  and Rayleigh blue atmosphere rim glow.
//  3D FBM & spherical noise inspired by classic procedural noise techniques (Ken Perlin / Inigo Quilez).
const planetFrag = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform float time;
uniform vec2 resolution;
uniform float spinAngle;
uniform vec2 sunAngles;
uniform float biomeMode;

varying vec2 outTexCoord;

//  Deterministic 3D hash for seamless spherical noise
float hash31 (vec3 p)
{
    p = fract(p * vec3(443.8975, 397.2973, 491.1871));
    p += dot(p, p.yxz + 19.19);
    return fract((p.x + p.y) * p.z);
}

//  Smooth 3D value noise (seam-free on rotating spheres)
float noise3d (vec3 p)
{
    vec3 i = floor(p);
    vec3 f = fract(p);
    vec3 u = f * f * (3.0 - 2.0 * f);

    float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
    float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
    float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
    float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
    float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
    float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
    float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
    float n111 = hash31(i + vec3(1.0, 1.0, 1.0));

    float nx00 = mix(n000, n100, u.x);
    float nx10 = mix(n010, n110, u.x);
    float nx01 = mix(n001, n101, u.x);
    float nx11 = mix(n011, n111, u.x);

    float nxy0 = mix(nx00, nx10, u.y);
    float nxy1 = mix(nx01, nx11, u.y);

    return mix(nxy0, nxy1, u.z);
}

//  5-octave 3D FBM for alien continents and ridge relief
float fbm3d (vec3 p)
{
    float v = 0.0;
    float a = 0.5;

    for (int i = 0; i < 5; i++)
    {
        v += a * noise3d(p);
        p = p * 2.04 + vec3(11.3, 7.1, 17.9);
        a *= 0.5;
    }

    return v;
}

//  3-octave 3D FBM for lighter cloud wisps
float cloudFbm (vec3 p)
{
    float v = 0.0;
    float a = 0.55;

    for (int i = 0; i < 3; i++)
    {
        v += a * noise3d(p);
        p = p * 2.15 + vec3(5.7, 13.2, 9.4);
        a *= 0.48;
    }

    return v;
}

//  Rotate a 3D vector around Y axis
vec3 rotY (vec3 v, float a)
{
    float c = cos(a);
    float s = sin(a);
    return vec3(v.x * c + v.z * s, v.y, -v.x * s + v.z * c);
}

//  Rotate a 3D vector around Z axis (axial tilt)
vec3 rotZ (vec3 v, float a)
{
    float c = cos(a);
    float s = sin(a);
    return vec3(v.x * c - v.y * s, v.x * s + v.y * c, v.z);
}

void main ()
{
    //  Normalized quad space (-1.0 to 1.0)
    vec2 p = (outTexCoord - 0.5) * 2.0;
    float r = length(p);
    float radius = 0.62;

    //  Sun light vector controlled by auto-orbit or mouse pointer
    float az = sunAngles.x;
    float el = sunAngles.y;
    vec3 lightDir = normalize(vec3(cos(az) * cos(el), sin(el), sin(az) * cos(el)));

    //  Select alien planet palette by biomeMode
    vec3 deepOcean = vec3(0.02, 0.11, 0.30);
    vec3 shallowOcean = vec3(0.05, 0.42, 0.62);
    vec3 coastCol = vec3(0.74, 0.66, 0.44);
    vec3 lowlandCol = vec3(0.11, 0.48, 0.28);
    vec3 highlandCol = vec3(0.46, 0.36, 0.28);
    vec3 peakCol = vec3(0.92, 0.96, 1.0);
    vec3 atmoRimCol = vec3(0.24, 0.66, 1.0);
    vec3 cityCol = vec3(1.0, 0.78, 0.36);

    if (biomeMode > 0.5 && biomeMode < 1.5)
    {
        //  Crimson canyon world with glowing amber seas
        deepOcean = vec3(0.16, 0.04, 0.09);
        shallowOcean = vec3(0.55, 0.16, 0.12);
        coastCol = vec3(0.86, 0.54, 0.28);
        lowlandCol = vec3(0.68, 0.24, 0.14);
        highlandCol = vec3(0.36, 0.14, 0.18);
        peakCol = vec3(0.98, 0.85, 0.68);
        atmoRimCol = vec3(0.35, 0.68, 1.0);
        cityCol = vec3(0.42, 0.92, 1.0);
    }
    else if (biomeMode >= 1.5 && biomeMode < 2.5)
    {
        //  Bioluminescent violet jungle world
        deepOcean = vec3(0.05, 0.04, 0.24);
        shallowOcean = vec3(0.08, 0.48, 0.68);
        coastCol = vec3(0.24, 0.82, 0.78);
        lowlandCol = vec3(0.36, 0.18, 0.66);
        highlandCol = vec3(0.68, 0.24, 0.72);
        peakCol = vec3(0.94, 0.88, 1.0);
        atmoRimCol = vec3(0.28, 0.74, 1.0);
        cityCol = vec3(0.30, 1.0, 0.86);
    }
    else if (biomeMode >= 2.5)
    {
        //  Glacial ocean moon with turquoise ice shelves
        deepOcean = vec3(0.02, 0.12, 0.26);
        shallowOcean = vec3(0.10, 0.58, 0.74);
        coastCol = vec3(0.62, 0.90, 0.96);
        lowlandCol = vec3(0.46, 0.76, 0.88);
        highlandCol = vec3(0.78, 0.90, 0.98);
        peakCol = vec3(0.98, 0.99, 1.0);
        atmoRimCol = vec3(0.30, 0.78, 1.0);
        cityCol = vec3(1.0, 0.82, 0.42);
    }

    //  Outer Rayleigh blue atmosphere rim halo extending beyond the sphere
    vec3 rimDir = normalize(vec3(p / max(r, 0.001), 0.18));
    float sunSide = clamp(dot(rimDir, lightDir) * 0.65 + 0.50, 0.14, 1.0);
    float distOut = max(0.0, r - radius);
    float outerHalo = exp(-distOut * 14.0) * smoothstep(0.98, 0.68, r) * sunSide;
    float tightRim = exp(-distOut * 42.0) * sunSide;

    vec3 haloRgb = atmoRimCol * (outerHalo * 0.72 + tightRim * 0.85) + vec3(0.65, 0.90, 1.0) * tightRim * 0.45;
    float haloAlpha = clamp(outerHalo * 0.65 + tightRim * 0.60, 0.0, 1.0);

    //  Anti-aliased ray-sphere hit mask
    float sphereMask = smoothstep(radius + 0.006, radius - 0.006, r);

    if (sphereMask <= 0.001)
    {
        //  Premultiplied alpha output for seamless additive-like atmospheric halo
        gl_FragColor = vec4(haloRgb, haloAlpha);
        return;
    }

    //  Exact 3D sphere surface normal
    vec2 sp2 = p / radius;
    float z = sqrt(max(0.0, 1.0 - dot(sp2, sp2)));
    vec3 N = normalize(vec3(sp2.x, sp2.y, z));
    vec3 V = vec3(0.0, 0.0, 1.0);

    //  Apply axial tilt and planetary spin to sample 3D surface coordinates
    vec3 tilted = rotZ(N, 0.22);
    vec3 surfPos = rotY(tilted, spinAngle);

    //  Domain-warped 3D FBM for organic alien continents
    vec3 warp = vec3(
        noise3d(surfPos * 2.2 + vec3(2.4, 1.7, 3.1)),
        noise3d(surfPos * 2.2 + vec3(7.3, 4.9, 1.2)),
        noise3d(surfPos * 2.2 + vec3(3.8, 8.6, 5.4))
    );
    float elev = fbm3d(surfPos * 2.45 + (warp - 0.5) * 0.65);
    float detail = fbm3d(surfPos * 6.8);

    //  Estimate subtle surface gradient for rocky terrain relief near the terminator
    float eps = 0.015;
    float elevX = fbm3d((surfPos + vec3(eps, 0.0, 0.0)) * 2.45 + (warp - 0.5) * 0.65);
    float elevY = fbm3d((surfPos + vec3(0.0, eps, 0.0)) * 2.45 + (warp - 0.5) * 0.65);

    float seaLevel = 0.50;
    float isLand = smoothstep(seaLevel - 0.015, seaLevel + 0.015, elev);

    //  Ocean bathymetry color
    float depthFrac = clamp((elev - 0.25) / (seaLevel - 0.25), 0.0, 1.0);
    vec3 oceanCol = mix(deepOcean, shallowOcean, depthFrac * depthFrac);

    //  Continental elevation biomes
    float landH = clamp((elev - seaLevel) / 0.34, 0.0, 1.0);
    vec3 landCol = mix(coastCol, lowlandCol, smoothstep(0.0, 0.16, landH));
    landCol = mix(landCol, highlandCol, smoothstep(0.32, 0.68, landH));
    landCol = mix(landCol, peakCol, smoothstep(0.72, 0.94, landH));
    landCol *= 0.85 + 0.30 * detail;

    //  Polar ice caps modulated by latitude and noise
    float polar = smoothstep(0.72, 0.90, abs(tilted.y) + (detail - 0.5) * 0.18);
    vec3 surfaceCol = mix(oceanCol, landCol, isLand);
    surfaceCol = mix(surfaceCol, vec3(0.92, 0.97, 1.0), polar);

    //  Swirling independent cloud layer (rotates slightly faster than surface)
    vec3 cloudPos = rotY(tilted, spinAngle * 1.32 + time * 0.05);
    vec3 swirl = vec3(
        cloudFbm(cloudPos * 2.4 + vec3(0.0, time * 0.06, 1.5)),
        cloudFbm(cloudPos * 2.4 + vec3(4.2, -time * 0.05, 3.7)),
        cloudFbm(cloudPos * 2.4 + vec3(8.1, 2.3, -time * 0.04))
    );
    float cloudRaw = cloudFbm(cloudPos * 3.1 + (swirl - 0.5) * 1.15);
    float cloudMask = smoothstep(0.50, 0.76, cloudRaw);

    //  Cloud shadow cast onto terrain below
    vec3 shadowPos = rotY(tilted + lightDir * 0.03, spinAngle * 1.32 + time * 0.05);
    float cloudShadow = smoothstep(0.50, 0.76, cloudFbm(shadowPos * 3.1 + (swirl - 0.5) * 1.15));
    surfaceCol *= 1.0 - cloudShadow * 0.38;

    //  Perturb normal slightly on land for crisp mountain relief
    vec3 bumpN = normalize(N + vec3((elev - elevX) * 2.4, (elev - elevY) * 2.4, 0.0) * isLand * (1.0 - polar));
    float ndotl = dot(bumpN, lightDir);
    float smoothNdotL = dot(N, lightDir);

    //  Day/night diffuse lighting with crisp twilight terminator scatter
    float diffuse = smoothstep(-0.08, 0.88, ndotl);
    float twilight = exp(-abs(smoothNdotL + 0.02) * 11.0) * 0.48;
    vec3 twilightCol = vec3(1.0, 0.42, 0.18) * twilight;

    //  Ocean specular sun glint (masked off by continents, polar ice, and clouds)
    vec3 halfVec = normalize(lightDir + V);
    float spec = pow(max(0.0, dot(N, halfVec)), 36.0);
    float waterSpecMask = (1.0 - isLand) * (1.0 - polar) * (1.0 - cloudMask * 0.85) * smoothstep(0.0, 0.25, smoothNdotL);
    vec3 specCol = vec3(0.95, 0.96, 1.0) * spec * waterSpecMask * 0.95;

    //  Lit planet surface + subtle space ambient on night side
    vec3 litSurface = surfaceCol * (0.04 + 0.98 * diffuse) + twilightCol * (0.45 + 0.55 * (1.0 - isLand)) + specCol;

    //  Night-side glowing alien settlements clustered on mid-latitude land
    float nightMask = smoothstep(0.08, -0.22, smoothNdotL);
    float cityNoise = noise3d(surfPos * 26.0) * noise3d(surfPos * 11.0 + vec3(4.5, 2.1, 7.3));
    float cityClusters = smoothstep(0.54, 0.74, cityNoise) * isLand * (1.0 - polar) * (1.0 - cloudMask * 0.65);
    litSurface += cityCol * cityClusters * nightMask * 1.45;

    //  Composite swirling clouds over surface with day/twilight shading
    float cloudDiffuse = smoothstep(-0.12, 0.85, smoothNdotL);
    vec3 cloudColor = mix(vec3(0.06, 0.09, 0.16), vec3(0.98, 0.99, 1.0), cloudDiffuse) + vec3(1.0, 0.52, 0.26) * twilight * 0.65;
    vec3 planetCol = mix(litSurface, cloudColor, cloudMask * 0.84);

    //  Inner Fresnel Rayleigh blue atmosphere rim glow on sunlit limb
    float fresnel = pow(1.0 - max(0.0, dot(N, V)), 3.2);
    float limbSun = smoothstep(-0.28, 0.55, smoothNdotL);
    planetCol += atmoRimCol * fresnel * (0.28 + 1.15 * limbSun);
    planetCol += vec3(0.65, 0.90, 1.0) * pow(1.0 - max(0.0, dot(N, V)), 6.0) * limbSun * 0.70;

    //  Blend opaque planet interior with outer blue halo using premultiplied alpha
    vec3 finalRgb = planetCol * sphereMask + haloRgb * (1.0 - sphereMask);
    float finalAlpha = clamp(sphereMask + haloAlpha * (1.0 - sphereMask), 0.0, 1.0);

    gl_FragColor = vec4(finalRgb, finalAlpha);
}
`;

class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.biomes = [
            { mode: 0.0, label: 'EXO-TERRA' },
            { mode: 1.0, label: 'CRIMSON CANYON' },
            { mode: 2.0, label: 'BIOLUME VIOLET' },
            { mode: 3.0, label: 'GLACIAL OCEAN' }
        ];
        this.biomeIndex = 0;
        this.spinAngle = 0.4;
        this.spinSpeed = 0.28;
        this.sunAzimuth = 0.62;
        this.sunElevation = 0.28;
        this.pointerActive = false;
        this.orbiters = [];
    }

    preload ()
    {
        this.load.image('spaceBg', 'assets/skies/deep-space.jpg');
        this.load.image('ufo', 'assets/sprites/ufo.png');
        this.load.image('xenon', 'assets/sprites/xenon2_ship.png');
        this.load.image('thrust', 'assets/sprites/thrust_ship.png');
        this.load.image('shmup', 'assets/sprites/shmup-ship.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Deep space starfield backdrop slowly drifting behind the planet
        this.spaceBackdrop = this.add.tileSprite(400, 300, 800, 600, 'spaceBg')
            .setDepth(0);

        //  Subtle translucent orbital path rings drawn behind the planet
        const orbitGfx = this.add.graphics().setDepth(2);
        const orbitSpecs = [
            { key: 'ufo', rx: 222, ry: 84, tilt: -0.24, angle: 0.55, speed: 0.82, scale: 0.86, flare: 'blue', upOffset: 0 },
            { key: 'xenon', rx: 266, ry: 112, tilt: 0.18, angle: 2.45, speed: -0.62, scale: 0.72, flare: 'yellow', upOffset: Math.PI * 0.5 },
            { key: 'thrust', rx: 304, ry: 132, tilt: -0.34, angle: 4.35, speed: 0.54, scale: 1.15, flare: 'white', upOffset: Math.PI * 0.5 },
            { key: 'shmup', rx: 336, ry: 96, tilt: 0.30, angle: 1.35, speed: -0.44, scale: 0.58, flare: 'blue', upOffset: Math.PI * 0.5 }
        ];

        for (let i = 0; i < orbitSpecs.length; i++)
        {
            const spec = orbitSpecs[i];

            //  Draw dashed-feeling faint orbital ellipse ring
            orbitGfx.lineStyle(1, 0x56aaff, 0.18);
            orbitGfx.beginPath();

            for (let s = 0; s <= 72; s++)
            {
                const a = (s / 72) * Math.PI * 2;
                const pt = this.computeOrbitPoint(a, spec.rx, spec.ry, spec.tilt);

                if (s === 0)
                {
                    orbitGfx.moveTo(pt.x, pt.y);
                }
                else
                {
                    orbitGfx.lineTo(pt.x, pt.y);
                }
            }

            orbitGfx.strokePath();

            //  Create orbiting satellite / ship sprite with its own thruster flare trail
            const sprite = this.add.image(400, 300, spec.key)
                .setScale(spec.scale)
                .setDepth(15);

            const trail = this.add.particles(0, 0, 'flares', {
                frame: [ spec.flare, 'white' ],
                follow: sprite,
                speed: { min: 6, max: 24 },
                scale: { start: 0.16, end: 0 },
                alpha: { start: 0.75, end: 0 },
                lifespan: 340,
                frequency: 28,
                blendMode: 'ADD'
            }).setDepth(14);

            this.orbiters.push({
                sprite: sprite,
                trail: trail,
                rx: spec.rx,
                ry: spec.ry,
                tilt: spec.tilt,
                angle: spec.angle,
                speed: spec.speed,
                baseScale: spec.scale,
                upOffset: spec.upOffset,
                isUfo: spec.key === 'ufo'
            });
        }

        //  Centered ray-sphere alien planet shader at depth 10 so ships orbit behind (5) and in front (15)
        this.planetShader = this.add.shader({
            name: 'ProceduralSpinningPlanetShader',
            fragmentSource: planetFrag,
            initialUniforms: {
                time: 0.0,
                resolution: [ 540, 540 ],
                spinAngle: 0.4,
                sunAngles: [ 0.62, 0.28 ],
                biomeMode: 0.0
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('spinAngle', this.spinAngle);
                setUniform('sunAngles', [ this.sunAzimuth, this.sunElevation ]);
                setUniform('biomeMode', this.biomes[this.biomeIndex].mode);
            }
        }, 400, 300, 540, 540).setDepth(10);

        //  Flare burst when switching biomes
        this.biomeBurst = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'white', 'yellow' ],
            speed: { min: 70, max: 180 },
            scale: { start: 0.28, end: 0 },
            alpha: { start: 0.9, end: 0 },
            lifespan: 460,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(22);

        //  Pointer controls sun direction dynamically
        this.input.on('pointermove', (pointer) =>
        {
            this.pointerActive = true;
            const nx = Phaser.Math.Clamp((pointer.x - 400) / 360, -1, 1);
            const ny = Phaser.Math.Clamp((300 - pointer.y) / 260, -1, 1);
            this.targetSunAzimuth = nx * 1.45 + 0.15;
            this.targetSunElevation = ny * 0.95;
        });

        this.input.on('pointerdown', () =>
        {
            this.cycleBiome();
        });

        //  Keyboard controls
        this.spaceKey = this.input.keyboard.addKey('SPACE');
        this.spaceKey.on('down', () => this.cycleBiome());

        this.resetKey = this.input.keyboard.addKey('R');
        this.resetKey.on('down', () =>
        {
            this.pointerActive = false;
            this.spinSpeed = 0.28;
            this.biomeIndex = 0;
            this.biomeText.setText('BIOME: ' + this.biomes[0].label);
        });

        this.keys = this.input.keyboard.addKeys('W,S,UP,DOWN');

        //  HUD
        this.add.text(400, 24, 'PROCEDURAL SPINNING PLANET', {
            fontFamily: 'monospace',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#dff4ff',
            stroke: '#061224',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(30);

        this.biomeText = this.add.text(782, 24, 'BIOME: EXO-TERRA', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#7cd4ff',
            stroke: '#061224',
            strokeThickness: 3
        }).setOrigin(1, 0.5).setDepth(30);

        this.add.text(400, 572, 'Move pointer to aim sun • Click / SPACE cycle biome • W/S spin speed', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#c4e3ff',
            stroke: '#061224',
            strokeThickness: 3
        }).setOrigin(0.5).setDepth(30);
    }

    cycleBiome ()
    {
        this.biomeIndex = (this.biomeIndex + 1) % this.biomes.length;
        this.biomeText.setText('BIOME: ' + this.biomes[this.biomeIndex].label);

        for (let i = 0; i < 18; i++)
        {
            const a = (i / 18) * Math.PI * 2;
            this.biomeBurst.emitParticleAt(400 + Math.cos(a) * 168, 300 + Math.sin(a) * 168, 1);
        }
    }

    computeOrbitPoint (angle, rx, ry, tilt)
    {
        const lx = Math.cos(angle) * rx;
        const ly = Math.sin(angle) * ry;
        const c = Math.cos(tilt);
        const s = Math.sin(tilt);

        return {
            x: 400 + lx * c - ly * s,
            y: 300 + lx * s + ly * c,
            depthFactor: Math.sin(angle)
        };
    }

    update (time, delta)
    {
        const dt = Math.min(delta / 1000, 0.05);
        const t = time * 0.001;

        //  Adjust planetary rotation speed via W/S or UP/DOWN
        if (this.keys.W.isDown || this.keys.UP.isDown)
        {
            this.spinSpeed = Phaser.Math.Clamp(this.spinSpeed + dt * 0.85, -1.6, 1.6);
        }
        else if (this.keys.S.isDown || this.keys.DOWN.isDown)
        {
            this.spinSpeed = Phaser.Math.Clamp(this.spinSpeed - dt * 0.85, -1.6, 1.6);
        }

        this.spinAngle += this.spinSpeed * dt;
        this.spaceBackdrop.tilePositionX += dt * 4.5;

        //  Gentle auto-orbiting sun when pointer has not taken over
        if (this.pointerActive)
        {
            this.sunAzimuth = Phaser.Math.Linear(this.sunAzimuth, this.targetSunAzimuth, Math.min(1, dt * 6));
            this.sunElevation = Phaser.Math.Linear(this.sunElevation, this.targetSunElevation, Math.min(1, dt * 6));
        }
        else
        {
            this.sunAzimuth = 0.58 + Math.sin(t * 0.24) * 0.52;
            this.sunElevation = 0.24 + Math.cos(t * 0.19) * 0.18;
        }

        //  Update orbiting satellites and ships with true front/back occlusion around the planet
        for (let i = 0; i < this.orbiters.length; i++)
        {
            const orb = this.orbiters[i];
            const prevPt = this.computeOrbitPoint(orb.angle, orb.rx, orb.ry, orb.tilt);

            orb.angle += orb.speed * dt;
            const nextPt = this.computeOrbitPoint(orb.angle, orb.rx, orb.ry, orb.tilt);

            const depthScale = 0.76 + (nextPt.depthFactor + 1) * 0.22;
            const inFront = nextPt.depthFactor >= 0;

            orb.sprite.setPosition(nextPt.x, nextPt.y);
            orb.sprite.setScale(orb.baseScale * depthScale);
            orb.sprite.setDepth(inFront ? 15 + i : 5 + i);
            orb.trail.setDepth(inFront ? 14 + i : 4 + i);

            if (orb.isUfo)
            {
                orb.sprite.setRotation(Math.sin(t * 2.4 + i) * 0.18);
            }
            else
            {
                const vx = nextPt.x - prevPt.x;
                const vy = nextPt.y - prevPt.y;
                orb.sprite.setRotation(Math.atan2(vy, vx) + orb.upOffset);
            }

            //  Subtle terminator shadow tint when orbiting behind the planet's night limb
            if (!inFront)
            {
                orb.sprite.setTint(0x9ab4d8);
            }
            else
            {
                orb.sprite.clearTint();
            }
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
