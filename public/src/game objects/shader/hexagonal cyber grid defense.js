const hexGridFrag = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform float time;
uniform vec2 resolution;
uniform vec2 rippleOrigin0;
uniform float rippleTime0;
uniform vec2 rippleOrigin1;
uniform float rippleTime1;
uniform vec2 rippleOrigin2;
uniform float rippleTime2;
uniform vec2 rippleOrigin3;
uniform float rippleTime3;

varying vec2 outTexCoord;

//  Deterministic 2D hash
float hash21 (vec2 p)
{
    p = fract(p * vec2(234.34, 435.345));
    p += dot(p, p + 34.23);
    return fract(p.x * p.y);
}

//  Hexagonal distance and tiling adapted from Martijn Steinrucken (The Art of Code) / Inigo Quilez
float hexDist (vec2 p)
{
    p = abs(p);
    float c = dot(p, normalize(vec2(1.0, 1.7320508)));
    return max(c, p.x);
}

vec4 hexCoords (vec2 uv)
{
    vec2 r = vec2(1.0, 1.7320508);
    vec2 h = r * 0.5;
    vec2 a = mod(uv, r) - h;
    vec2 b = mod(uv - h, r) - h;
    vec2 gv = dot(a, a) < dot(b, b) ? a : b;
    vec2 id = uv - gv;

    return vec4(gv.x, gv.y, id.x, id.y);
}

//  Evaluate a travelling circular energy ripple from a UV origin
float evalRipple (vec2 pos, vec2 originUv, float age, float aspect)
{
    if (age < 0.0 || age > 4.6)
    {
        return 0.0;
    }

    vec2 orig = (originUv - 0.5) * vec2(aspect, 1.0);
    float d = length(pos - orig);
    float waveRadius = age * 0.56;

    float front = exp(-pow((d - waveRadius) * 15.0, 2.0));
    float echo = exp(-pow((d - waveRadius + 0.085) * 18.0, 2.0)) * 0.48;
    float fadeIn = smoothstep(0.0, 0.06, age);
    float fadeOut = 1.0 - smoothstep(1.8, 4.5, age);

    return (front + echo) * fadeIn * fadeOut;
}

void main ()
{
    float aspect = resolution.x / resolution.y;
    vec2 p = (outTexCoord - 0.5) * vec2(aspect, 1.0);

    //  Honeycomb hexagon grid tiling
    float gridScale = 9.2;
    vec4 hc = hexCoords(p * gridScale);
    vec2 gv = hc.xy;
    vec2 hexId = hc.zw;
    vec2 cellCenter = hexId / gridScale;

    float distToEdge = 0.5 - hexDist(gv);
    float cellRand = hash21(hexId);

    //  Subtle ambient cell pulse + sweeping radar wave
    float cellPulse = 0.5 + 0.5 * sin(time * (1.4 + cellRand * 2.4) + cellRand * 6.28318);
    float ambientSweep = 0.5 + 0.5 * sin(cellCenter.x * 4.5 - cellCenter.y * 2.8 - time * 1.9);

    //  Combine 4 travelling energy ripples (both snapped per-hex and continuous shockwave)
    float cellWave = 0.0;
    cellWave += evalRipple(cellCenter, rippleOrigin0, rippleTime0, aspect);
    cellWave += evalRipple(cellCenter, rippleOrigin1, rippleTime1, aspect);
    cellWave += evalRipple(cellCenter, rippleOrigin2, rippleTime2, aspect);
    cellWave += evalRipple(cellCenter, rippleOrigin3, rippleTime3, aspect);

    float smoothWave = 0.0;
    smoothWave += evalRipple(p, rippleOrigin0, rippleTime0, aspect);
    smoothWave += evalRipple(p, rippleOrigin1, rippleTime1, aspect);
    smoothWave += evalRipple(p, rippleOrigin2, rippleTime2, aspect);
    smoothWave += evalRipple(p, rippleOrigin3, rippleTime3, aspect);

    //  Honeycomb borders and inner circuit detail
    float outerBorder = 1.0 - smoothstep(0.014, 0.058, distToEdge);
    float innerTrace = exp(-abs(distToEdge - 0.13) * 42.0);
    float coreNode = 1.0 - smoothstep(0.0, 0.08, length(gv));

    //  Dark cyber-slate cell base
    vec3 col = vec3(0.015, 0.042, 0.075);
    col += vec3(0.015, 0.095, 0.155) * cellPulse * (0.45 + 0.55 * ambientSweep);

    //  Glowing honeycomb borders + inner tech traces
    vec3 baseCyan = vec3(0.04, 0.78, 0.96);
    vec3 brightCyan = vec3(0.52, 0.98, 1.0);
    vec3 accentViolet = vec3(0.28, 0.42, 1.0);

    col += mix(accentViolet, baseCyan, 0.55 + 0.45 * ambientSweep) * outerBorder * (0.42 + 0.35 * cellPulse);
    col += baseCyan * innerTrace * (0.14 + 0.25 * cellPulse);
    col += baseCyan * coreNode * 0.14 * cellPulse;

    //  Intense cyan energy ripples illuminating hex tiles and crisp shockwave arcs
    float clampedCellWave = clamp(cellWave, 0.0, 1.8);
    col += vec3(0.06, 0.52, 0.72) * clampedCellWave * 0.55;
    col += brightCyan * outerBorder * clampedCellWave * 1.45;
    col += brightCyan * innerTrace * clampedCellWave * 0.85;
    col += vec3(0.72, 0.98, 1.0) * smoothWave * (0.28 + 0.72 * outerBorder);

    //  Subtle radial vignette
    float vig = 1.0 - smoothstep(0.48, 1.18, length(p));
    col *= 0.68 + 0.32 * vig;

    gl_FragColor = vec4(col, 1.0);
}
`;

class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.ripples = [];
        this.nextRippleSlot = 0;
        this.autoRippleTimer = 1.6;
        this.interceptors = [];
        this.ufos = [];
    }

    preload ()
    {
        this.load.image('phaser-ship', 'assets/sprites/phaser-ship.png');
        this.load.image('ufo', 'assets/sprites/ufo.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Initialize 4 ripple slots; pre-seed 2 active ripples so waves are visible immediately
        this.ripples = [
            { u: 0.50, v: 0.50, age: 0.28, screenX: 400, screenY: 300 },
            { u: 0.26, v: 0.64, age: 0.85, screenX: 208, screenY: 216 },
            { u: 0.76, v: 0.38, age: -1.0, screenX: 608, screenY: 372 },
            { u: 0.50, v: 0.50, age: -1.0, screenX: 400, screenY: 300 }
        ];
        this.nextRippleSlot = 2;

        //  Full-screen pulsing hexagonal cyber grid shader with 4 ripple origin uniforms
        this.gridShader = this.add.shader({
            name: 'HexCyberGridShader',
            fragmentSource: hexGridFrag,
            initialUniforms: {
                time: 0,
                resolution: [ 800, 600 ],
                rippleOrigin0: [ 0.5, 0.5 ],
                rippleTime0: 0.28,
                rippleOrigin1: [ 0.26, 0.64 ],
                rippleTime1: 0.85,
                rippleOrigin2: [ 0.5, 0.5 ],
                rippleTime2: -1.0,
                rippleOrigin3: [ 0.5, 0.5 ],
                rippleTime3: -1.0
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);

                for (let i = 0; i < 4; i++)
                {
                    const r = this.ripples[i];
                    setUniform('rippleOrigin' + i, [ r.u, r.v ]);
                    setUniform('rippleTime' + i, r.age);
                }
            }
        }, 400, 300, 800, 600);

        //  Cyan energy spark burst on click / ripple spawn
        this.rippleBurst = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'white' ],
            speed: { min: 55, max: 175 },
            scale: { start: 0.26, end: 0 },
            alpha: { start: 0.95, end: 0 },
            lifespan: 360,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(18);

        //  3 phaser-ship defense interceptors patrolling Lissajous sectors
        const shipConfigs = [
            { cx: 400, cy: 300, ax: 270, ay: 165, fx: 0.62, fy: 0.94, phase: 0.2 },
            { cx: 400, cy: 300, ax: 245, ay: 185, fx: 0.78, fy: 0.52, phase: 2.4 },
            { cx: 400, cy: 300, ax: 295, ay: 145, fx: 0.54, fy: 1.08, phase: 4.5 }
        ];

        for (let i = 0; i < shipConfigs.length; i++)
        {
            const cfg = shipConfigs[i];
            const glow = this.add.image(cfg.cx, cfg.cy, 'flares', 'blue')
                .setBlendMode(Phaser.BlendModes.ADD)
                .setScale(0.32)
                .setAlpha(0.65)
                .setDepth(9);

            const sprite = this.add.image(cfg.cx, cfg.cy, 'phaser-ship')
                .setScale(2.3)
                .setDepth(12);

            this.interceptors.push({
                sprite: sprite,
                glow: glow,
                cfg: cfg,
                pulse: 0
            });
        }

        //  4 ufo scout drones patrolling perimeter rings above the cyber grid
        const ufoConfigs = [
            { cx: 215, cy: 195, rx: 115, ry: 68, speed: 0.85, phase: 0.0 },
            { cx: 585, cy: 195, rx: 115, ry: 68, speed: -0.78, phase: 1.7 },
            { cx: 235, cy: 425, rx: 125, ry: 65, speed: -0.72, phase: 3.1 },
            { cx: 565, cy: 425, rx: 125, ry: 65, speed: 0.82, phase: 4.8 }
        ];

        for (let i = 0; i < ufoConfigs.length; i++)
        {
            const cfg = ufoConfigs[i];
            const scanner = this.add.image(cfg.cx, cfg.cy, 'flares', 'green')
                .setBlendMode(Phaser.BlendModes.ADD)
                .setScale(0.30)
                .setAlpha(0.55)
                .setDepth(8);

            const sprite = this.add.image(cfg.cx, cfg.cy, 'ufo')
                .setScale(1.75)
                .setDepth(11);

            this.ufos.push({
                sprite: sprite,
                scanner: scanner,
                cfg: cfg,
                pulse: 0
            });
        }

        //  Clicking anywhere spawns a new cyan energy ripple at the exact pointer UV
        this.input.on('pointerdown', (pointer) =>
        {
            this.spawnRipple(pointer.x, pointer.y);
            this.autoRippleTimer = 3.2;
        });

        //  HUD
        this.add.text(400, 24, 'HEXAGONAL CYBER GRID DEFENSE', {
            fontFamily: 'monospace',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#d8fbff',
            stroke: '#04141f',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(30);

        this.add.text(400, 572, 'Click anywhere on the grid to spawn a new cyan energy ripple', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#9eefff',
            stroke: '#04141f',
            strokeThickness: 3
        }).setOrigin(0.5).setDepth(30);
    }

    spawnRipple (screenX, screenY)
    {
        //  Convert Phaser top-left screen Y into WebGL bottom-left outTexCoord V
        const u = Phaser.Math.Clamp(screenX / 800, 0, 1);
        const v = Phaser.Math.Clamp(1 - screenY / 600, 0, 1);

        const slot = this.ripples[this.nextRippleSlot];
        slot.u = u;
        slot.v = v;
        slot.age = 0.0;
        slot.screenX = screenX;
        slot.screenY = screenY;

        this.nextRippleSlot = (this.nextRippleSlot + 1) % this.ripples.length;
        this.rippleBurst.explode(14, screenX, screenY);
    }

    checkRippleHit (x, y)
    {
        for (let i = 0; i < this.ripples.length; i++)
        {
            const r = this.ripples[i];

            if (r.age < 0 || r.age > 4.2)
            {
                continue;
            }

            //  Match shader wave radius (age * 0.56 in height-normalized units -> * 600 px)
            const waveRadiusPx = r.age * 0.56 * 600;
            const dist = Phaser.Math.Distance.Between(x, y, r.screenX, r.screenY);

            if (Math.abs(dist - waveRadiusPx) < 18)
            {
                return true;
            }
        }

        return false;
    }

    update (time, delta)
    {
        const dt = Math.min(delta / 1000, 0.05);
        const t = time / 1000;

        //  Advance active shader ripple ages
        for (let i = 0; i < this.ripples.length; i++)
        {
            if (this.ripples[i].age >= 0)
            {
                this.ripples[i].age += dt;
            }
        }

        //  Periodic defense beacon pulse if idle so the grid stays lively
        this.autoRippleTimer -= dt;

        if (this.autoRippleTimer <= 0)
        {
            this.autoRippleTimer = 2.4;
            const patrolDrone = this.ufos[Math.floor(t) % this.ufos.length];
            this.spawnRipple(patrolDrone.sprite.x, patrolDrone.sprite.y);
        }

        //  Update patrolling phaser-ship interceptors
        for (let i = 0; i < this.interceptors.length; i++)
        {
            const unit = this.interceptors[i];
            const c = unit.cfg;

            const x = c.cx + Math.sin(t * c.fx + c.phase) * c.ax;
            const y = c.cy + Math.cos(t * c.fy + c.phase) * c.ay;
            const vx = Math.cos(t * c.fx + c.phase) * c.ax * c.fx;
            const vy = -Math.sin(t * c.fy + c.phase) * c.ay * c.fy;

            if (this.checkRippleHit(x, y))
            {
                unit.pulse = 1.0;
            }

            unit.pulse = Math.max(0, unit.pulse - dt * 2.4);

            unit.sprite.setPosition(x, y);
            unit.sprite.setRotation(Math.atan2(vy, vx));
            unit.sprite.setScale(2.3 + unit.pulse * 0.35);

            unit.glow.setPosition(x, y);
            unit.glow.setScale(0.30 + unit.pulse * 0.28);
            unit.glow.setAlpha(0.55 + unit.pulse * 0.45);
        }

        //  Update patrolling ufo scout drones
        for (let i = 0; i < this.ufos.length; i++)
        {
            const drone = this.ufos[i];
            const c = drone.cfg;
            const a = t * c.speed + c.phase;

            const x = c.cx + Math.cos(a) * c.rx;
            const y = c.cy + Math.sin(a) * c.ry;

            if (this.checkRippleHit(x, y))
            {
                drone.pulse = 1.0;
            }

            drone.pulse = Math.max(0, drone.pulse - dt * 2.2);

            drone.sprite.setPosition(x, y);
            drone.sprite.setRotation(Math.sin(t * 3.0 + i) * 0.14);
            drone.sprite.setScale(1.75 + drone.pulse * 0.28);

            drone.scanner.setPosition(x, y);
            drone.scanner.setScale(0.28 + Math.sin(t * 4.5 + i) * 0.06 + drone.pulse * 0.30);
            drone.scanner.setAlpha(0.45 + drone.pulse * 0.50);
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#020810',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
