//  Animated cellular Voronoi basalt plates with pulsing molten magma cracks.
//  Uses the classic Worley cellular noise (Steven Worley, 1996) and exact
//  two-pass distance-to-Voronoi-border algorithm by Inigo Quilez (IQ, 2013).
const voronoiLavaFrag = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform float time;
uniform vec2 resolution;
uniform vec2 heatPos;
uniform vec2 surgePos;
uniform float surgeAge;
uniform float surgePower;
uniform float intensity;

varying vec2 outTexCoord;

//  Deterministic 2D -> 2D hash for Voronoi cell jitter points
vec2 hash22 (vec2 p)
{
    vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.xx + p3.yz) * p3.zy);
}

//  Deterministic 2D -> 1D hash for basalt micro-grain and convection noise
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

//  4-octave FBM for volcanic stone grain and jagged fissure warping
float fbm (vec2 p)
{
    float v = 0.0;
    float a = 0.5;
    mat2 m = mat2(0.80, -0.60, 0.60, 0.80);

    for (int i = 0; i < 4; i++)
    {
        v += a * noise2d(p);
        p = m * p * 2.04 + vec2(12.7, 23.4);
        a *= 0.5;
    }

    return v;
}

//  Classic Worley / Inigo Quilez two-pass Voronoi distance-to-border
//  Returns vec3(borderDistance, cellCenterDist, cellSeed)
vec3 voronoiBorder (vec2 x, float driftTime)
{
    vec2 n = floor(x);
    vec2 f = fract(x);

    vec2 mg = vec2(0.0, 0.0);
    vec2 mr = vec2(0.0, 0.0);
    float md = 8.0;
    float cellId = 0.0;

    //  Pass 1: find closest animated cellular site
    for (int j = -1; j <= 1; j++)
    {
        for (int i = -1; i <= 1; i++)
        {
            vec2 g = vec2(float(i), float(j));
            vec2 o = hash22(n + g);
            vec2 anim = 0.5 + 0.40 * sin(driftTime * 0.55 + 6.2831 * o);
            vec2 r = g + anim - f;
            float d = dot(r, r);

            if (d < md)
            {
                md = d;
                mr = r;
                mg = g;
                cellId = o.x;
            }
        }
    }

    //  Pass 2: compute exact Euclidean distance to nearest Voronoi cell border
    float edgeDist = 8.0;

    for (int j = -1; j <= 1; j++)
    {
        for (int i = -1; i <= 1; i++)
        {
            vec2 g = mg + vec2(float(i), float(j));
            vec2 o = hash22(n + g);
            vec2 anim = 0.5 + 0.40 * sin(driftTime * 0.55 + 6.2831 * o);
            vec2 r = g + anim - f;
            vec2 diff = r - mr;

            if (dot(diff, diff) > 0.0001)
            {
                float d = dot(0.5 * (mr + r), normalize(diff));
                edgeDist = min(edgeDist, d);
            }
        }
    }

    return vec3(edgeDist, sqrt(md), cellId);
}

void main ()
{
    float aspect = resolution.x / resolution.y;
    vec2 uv = outTexCoord;
    vec2 p = vec2(uv.x * aspect, uv.y);

    //  Subtle tectonic crack warp so basalt fractures look volcanic and jagged
    vec2 warp = vec2(
        fbm(p * 3.8 + vec2(1.4, time * 0.04)),
        fbm(p * 3.8 + vec2(6.2, -time * 0.03))
    );
    vec2 tileUv = p * 5.2 + (warp - 0.5) * 0.34;

    //  Evaluate animated Voronoi basalt crust
    vec3 vor = voronoiBorder(tileUv, time * (0.65 + intensity * 0.35));
    float borderDist = vor.x;
    float centerDist = vor.y;
    float cellSeed = vor.z;

    //  Interactive pointer heat zone & seismic lava surge ring
    vec2 heatVec = (uv - heatPos) * vec2(aspect, 1.0);
    float heatGlow = exp(-dot(heatVec, heatVec) * 14.0);

    vec2 surgeVec = (uv - surgePos) * vec2(aspect, 1.0);
    float surgeDist = length(surgeVec);
    float surgeRing = exp(-abs(surgeDist - surgeAge * 0.85) * 18.0) * surgePower;
    float surgeCore = exp(-surgeDist * 5.0) * surgePower * 0.85;

    //  Global pulsing magma convection current beneath the plates
    float magmaFlow = fbm(p * 7.5 + vec2(time * 0.25, -time * 0.32));
    float heartBeat = 0.78 + 0.22 * sin(time * 2.4 + cellSeed * 6.2831 + magmaFlow * 4.5);
    float localHeat = clamp(0.62 * intensity + heatGlow * 0.90 + (surgeRing + surgeCore) * 1.15, 0.35, 2.2);

    //  Widened fissure envelope modulated by volcanic heat
    float crackWidth = 0.055 + 0.025 * localHeat + 0.015 * magmaFlow;
    float magmaMask = 1.0 - smoothstep(0.015, crackWidth, borderDist);
    float innerWhite = 1.0 - smoothstep(0.0, crackWidth * 0.42, borderDist);
    float emberSpill = exp(-borderDist * (10.5 - min(localHeat * 2.5, 4.5)));

    //  Dark jagged basalt rock plate shading
    float rockGrain = fbm(p * 22.0 + cellSeed * 17.0);
    float microPits = noise2d(p * 55.0 + cellSeed * 31.0);
    float plateHeight = smoothstep(0.03, 0.20, borderDist);
    float plateShade = 0.75 + 0.25 * (1.0 - centerDist * 0.55) + (cellSeed - 0.5) * 0.14;

    vec3 basaltDark = vec3(0.055, 0.052, 0.062);
    vec3 basaltMid = vec3(0.145, 0.132, 0.148);
    vec3 basaltCol = mix(basaltDark, basaltMid, rockGrain * 0.75 + microPits * 0.25) * plateShade * (0.45 + 0.55 * plateHeight);

    //  Scorched beveled edge catching orange underglow from the magma fissures
    float bevel = smoothstep(0.03, 0.14, borderDist) * (1.0 - smoothstep(0.14, 0.28, borderDist));
    basaltCol += vec3(0.45, 0.12, 0.03) * bevel * (0.65 + 0.55 * localHeat);

    //  Molten magma temperature ramp: crimson -> fiery orange -> incandescent white-gold
    vec3 crimson = vec3(0.62, 0.05, 0.01);
    vec3 moltenOrange = vec3(1.0, 0.34, 0.03);
    vec3 hotYellow = vec3(1.0, 0.88, 0.34);
    vec3 whiteCore = vec3(1.0, 0.98, 0.84);

    float temp = clamp((magmaFlow * 0.65 + 0.35) * heartBeat * localHeat, 0.0, 1.6);
    vec3 magmaCol = mix(crimson, moltenOrange, smoothstep(0.15, 0.65, temp));
    magmaCol = mix(magmaCol, hotYellow, smoothstep(0.55, 1.05, temp + innerWhite * 0.55));
    magmaCol = mix(magmaCol, whiteCore, clamp(innerWhite * (0.55 + 0.45 * temp), 0.0, 1.0));

    //  Combine cooled basalt crust, radiant magma veins, and ambient ember bloom
    vec3 col = mix(basaltCol, magmaCol, magmaMask);
    col += vec3(0.95, 0.24, 0.03) * emberSpill * 0.42 * heartBeat * localHeat * (1.0 - magmaMask * 0.5);

    //  Extra volcanic glow along expanding seismic surge wavefront
    col += vec3(1.0, 0.58, 0.14) * surgeRing * (0.20 + 0.85 * emberSpill);

    //  Subtle edge vignette so foreground golems and HUD pop cleanly
    vec2 vc = uv - 0.5;
    float vig = 1.0 - smoothstep(0.38, 0.82, length(vc));
    col *= 0.72 + 0.28 * vig;

    gl_FragColor = vec4(col, 1.0);
}
`;

class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.modes = [
            { intensity: 0.72, label: 'SIMMERING' },
            { intensity: 1.08, label: 'ACTIVE' },
            { intensity: 1.52, label: 'ERUPTION' }
        ];
        this.modeIndex = 1;
        this.heatPos = { x: 0.5, y: 0.5 };
        this.surgePos = { x: 0.5, y: 0.5 };
        this.surgeAge = 2.0;
        this.surgePower = 0.0;
        this.pointerMoved = false;
        this.golems = [];
        this.wisps = [];
    }

    preload ()
    {
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.image('fireOrb', 'assets/sprites/orb-red.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Full-screen animated Voronoi cracked lava tiles shader
        this.lavaShader = this.add.shader({
            name: 'VoronoiCrackedLavaShader',
            fragmentSource: voronoiLavaFrag,
            initialUniforms: {
                time: 0.0,
                resolution: [ 800, 600 ],
                heatPos: [ 0.5, 0.5 ],
                surgePos: [ 0.5, 0.5 ],
                surgeAge: 2.0,
                surgePower: 0.0,
                intensity: 1.08
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('heatPos', [ this.heatPos.x, this.heatPos.y ]);
                setUniform('surgePos', [ this.surgePos.x, this.surgePos.y ]);
                setUniform('surgeAge', this.surgeAge);
                setUniform('surgePower', this.surgePower);
                setUniform('intensity', this.modes[this.modeIndex].intensity);
            }
        }, 400, 300, 800, 600).setDepth(0);

        //  Ambient rising volcanic ember sparks across the basalt floor
        this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'red', 'white' ],
            x: { min: 40, max: 760 },
            y: { min: 110, max: 540 },
            speedY: { min: -75, max: -25 },
            speedX: { min: -18, max: 18 },
            scale: { start: 0.16, end: 0 },
            alpha: { start: 0.85, end: 0 },
            lifespan: 1400,
            frequency: 75,
            blendMode: 'ADD'
        }).setDepth(5);

        //  Seismic landing & eruption spark burst emitter
        this.lavaBurst = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'red', 'white' ],
            speed: { min: 65, max: 210 },
            angle: { min: 0, max: 360 },
            scale: { start: 0.28, end: 0 },
            alpha: { start: 0.95, end: 0 },
            lifespan: 520,
            gravityY: 160,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(18);

        //  Four hopping magmagolem sprites bounding across the Voronoi basalt plates
        const golemStarts = [
            { x: 180, y: 240, scale: 0.38, phase: 0.0 },
            { x: 615, y: 225, scale: 0.40, phase: 0.35 },
            { x: 270, y: 425, scale: 0.43, phase: 0.65 },
            { x: 545, y: 415, scale: 0.41, phase: 0.18 }
        ];

        for (let i = 0; i < golemStarts.length; i++)
        {
            const start = golemStarts[i];
            const shadow = this.add.ellipse(start.x, start.y + 38, 72, 24, 0x050202, 0.55)
                .setDepth(8);

            const sprite = this.add.image(start.x, start.y, 'monsters', 'magmagolem')
                .setScale(start.scale)
                .setOrigin(0.5, 0.78)
                .setDepth(12);

            const golem = {
                sprite: sprite,
                shadow: shadow,
                baseScale: start.scale,
                startX: start.x,
                startY: start.y,
                targetX: start.x,
                targetY: start.y,
                hopProgress: start.phase,
                hopDuration: 0.85 + i * 0.12,
                hopHeight: 62 + i * 8,
                restTimer: 0.15 + i * 0.22,
                hopping: false
            };

            this.pickNextHop(golem);
            this.golems.push(golem);
        }

        //  Five fiery ember wisp sprites orbiting and bobbing above the molten cracks
        for (let i = 0; i < 5; i++)
        {
            const orb = this.add.image(400, 300, 'fireOrb')
                .setScale(1.15)
                .setTint(0xffbb44)
                .setBlendMode(Phaser.BlendModes.ADD)
                .setDepth(16);

            const trail = this.add.particles(0, 0, 'flares', {
                frame: [ 'red', 'yellow' ],
                follow: orb,
                speed: { min: 6, max: 22 },
                scale: { start: 0.15, end: 0 },
                alpha: { start: 0.75, end: 0 },
                lifespan: 300,
                frequency: 36,
                blendMode: 'ADD'
            }).setDepth(15);

            this.wisps.push({
                sprite: orb,
                trail: trail,
                cx: 170 + i * 115,
                cy: 165 + (i % 2) * 235,
                rx: 75 + (i % 3) * 26,
                ry: 46 + (i % 2) * 22,
                angle: i * 1.35,
                speed: (i % 2 === 0 ? 1 : -1) * (1.25 + i * 0.16)
            });
        }

        //  Pointer superheats cracks beneath cursor
        this.input.on('pointermove', (pointer) =>
        {
            this.pointerMoved = true;
            this.heatPos.x = Phaser.Math.Clamp(pointer.x / 800, 0, 1);
            this.heatPos.y = Phaser.Math.Clamp(1 - pointer.y / 600, 0, 1);
        });

        //  Clicking triggers a volcanic seismic surge and makes nearby golems leap
        this.input.on('pointerdown', (pointer) =>
        {
            this.triggerLavaSurge(pointer.x, pointer.y, 1.0);
            this.lavaBurst.explode(22, pointer.x, pointer.y);

            for (let i = 0; i < this.golems.length; i++)
            {
                const g = this.golems[i];
                const dist = Phaser.Math.Distance.Between(pointer.x, pointer.y, g.sprite.x, g.sprite.y);

                if (dist < 260)
                {
                    this.pickNextHop(g, true);
                }
            }
        });

        //  Keyboard controls
        this.spaceKey = this.input.keyboard.addKey('SPACE');
        this.spaceKey.on('down', () =>
        {
            this.modeIndex = (this.modeIndex + 1) % this.modes.length;
            this.modeText.setText('HEAT: ' + this.modes[this.modeIndex].label);
            this.triggerLavaSurge(400, 300, 0.95);
        });

        this.resetKey = this.input.keyboard.addKey('R');
        this.resetKey.on('down', () =>
        {
            this.modeIndex = 1;
            this.pointerMoved = false;
            this.modeText.setText('HEAT: ' + this.modes[this.modeIndex].label);
        });

        //  HUD
        this.add.text(400, 24, 'VORONOI CRACKED LAVA TILES', {
            fontFamily: 'monospace',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#ffe8c2',
            stroke: '#1e0602',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(30);

        this.modeText = this.add.text(782, 24, 'HEAT: ACTIVE', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#ffae52',
            stroke: '#1e0602',
            strokeThickness: 3
        }).setOrigin(1, 0.5).setDepth(30);

        this.add.text(400, 572, 'Move pointer to superheat cracks • Click for lava surge • SPACE heat mode', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#ffd2a4',
            stroke: '#1e0602',
            strokeThickness: 3
        }).setOrigin(0.5).setDepth(30);
    }

    triggerLavaSurge (screenX, screenY, power)
    {
        this.surgePos.x = Phaser.Math.Clamp(screenX / 800, 0, 1);
        this.surgePos.y = Phaser.Math.Clamp(1 - screenY / 600, 0, 1);
        this.surgeAge = 0.0;
        this.surgePower = power;
    }

    pickNextHop (golem, energetic)
    {
        const minX = 110;
        const maxX = 690;
        const minY = 155;
        const maxY = 485;

        golem.startX = golem.sprite.x;
        golem.startY = golem.shadow.y - 38;

        const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
        const dist = energetic ? Phaser.Math.FloatBetween(110, 185) : Phaser.Math.FloatBetween(75, 145);

        golem.targetX = Phaser.Math.Clamp(golem.startX + Math.cos(angle) * dist, minX, maxX);
        golem.targetY = Phaser.Math.Clamp(golem.startY + Math.sin(angle) * dist, minY, maxY);
        golem.hopProgress = 0;
        golem.hopDuration = energetic ? 0.62 : Phaser.Math.FloatBetween(0.74, 0.96);
        golem.hopHeight = energetic ? 96 : Phaser.Math.FloatBetween(54, 80);
        golem.hopping = true;

        golem.sprite.setFlipX(golem.targetX < golem.startX);
    }

    update (time, delta)
    {
        const dt = Math.min(delta / 1000, 0.05);
        const t = time * 0.001;

        //  Gentle wandering hotspot before the user moves the pointer
        if (!this.pointerMoved)
        {
            this.heatPos.x = 0.5 + Math.cos(t * 0.65) * 0.24;
            this.heatPos.y = 0.5 + Math.sin(t * 0.85) * 0.20;
        }

        //  Decay seismic surge shockwave
        this.surgeAge += dt;
        this.surgePower = Math.max(0, this.surgePower - dt * 0.72);

        //  Animate hopping magmagolems with parabolic arcs and squash/stretch landings
        for (let i = 0; i < this.golems.length; i++)
        {
            const g = this.golems[i];

            if (g.hopping)
            {
                g.hopProgress += dt / g.hopDuration;

                if (g.hopProgress >= 1)
                {
                    g.hopProgress = 1;
                    g.hopping = false;
                    g.restTimer = Phaser.Math.FloatBetween(0.28, 0.68);

                    const landX = g.targetX;
                    const landY = g.targetY;

                    g.sprite.setPosition(landX, landY);
                    g.shadow.setPosition(landX, landY + 38).setScale(1.0);
                    g.sprite.setScale(g.baseScale * 1.18, g.baseScale * 0.82);

                    //  Trigger sparks and a subtle molten crack ripple on impact
                    this.lavaBurst.explode(10, landX, landY + 24);

                    if (this.surgePower < 0.35)
                    {
                        this.triggerLavaSurge(landX, landY + 24, 0.55);
                    }
                }
                else
                {
                    const u = g.hopProgress;
                    const x = Phaser.Math.Linear(g.startX, g.targetX, u);
                    const groundY = Phaser.Math.Linear(g.startY, g.targetY, u);
                    const arc = Math.sin(u * Math.PI);
                    const jumpOffset = arc * g.hopHeight;

                    g.sprite.setPosition(x, groundY - jumpOffset);
                    g.shadow.setPosition(x, groundY + 38);
                    g.shadow.setScale(1.0 - arc * 0.42);

                    //  Stretch vertically on ascent/descent, settle at apex
                    const stretch = 1.0 + Math.abs(Math.cos(u * Math.PI)) * 0.12 - arc * 0.04;
                    g.sprite.setScale(g.baseScale / stretch, g.baseScale * stretch);
                    g.sprite.setDepth(10 + Math.floor(groundY * 0.01));
                }
            }
            else
            {
                //  Recover from landing squash while resting on basalt plate
                const sx = Phaser.Math.Linear(g.sprite.scaleX, g.baseScale, Math.min(1, dt * 10));
                const sy = Phaser.Math.Linear(g.sprite.scaleY, g.baseScale, Math.min(1, dt * 10));
                g.sprite.setScale(sx, sy);

                g.restTimer -= dt;

                if (g.restTimer <= 0)
                {
                    this.pickNextHop(g, false);
                }
            }
        }

        //  Update darting fiery wisps
        for (let i = 0; i < this.wisps.length; i++)
        {
            const w = this.wisps[i];
            w.angle += w.speed * dt;
            const wx = w.cx + Math.cos(w.angle) * w.rx;
            const wy = w.cy + Math.sin(w.angle * 1.3) * w.ry;

            w.sprite.setPosition(wx, wy);
            w.sprite.setScale(1.0 + Math.sin(t * 6.0 + i) * 0.22);
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#120402',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
