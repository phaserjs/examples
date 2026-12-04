const frag = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform float time;
uniform vec2 resolution;
uniform vec2 vanishUv;
uniform float warpBoost;

varying vec2 outTexCoord;

float hash21 (vec2 p)
{
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.5);
    return fract(p.x * p.y);
}

//  2D value noise and FBM nebula technique adapted from Inigo Quilez
float noise (vec2 p)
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
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++)
    {
        v += a * noise(p);
        p = p * 2.04 + vec2(9.2, 13.7);
        a *= 0.5;
    }
    return v;
}

void main ()
{
    vec2 uv = outTexCoord;
    float aspect = resolution.x / resolution.y;
    vec2 p = (uv - vanishUv) * vec2(aspect, 1.0);

    float radius = max(length(p), 0.001);
    float angle = atan(p.y, p.x);

    //  Deep sapphire & glowing cyan procedural nebula backdrop
    vec2 nebUv = p * 2.2 + vec2(time * 0.04, -time * 0.03);
    float n1 = fbm(nebUv + fbm(nebUv * 1.4));
    float n2 = fbm(nebUv * 1.9 - vec2(time * 0.06, time * 0.04));

    vec3 deepSpace = vec3(0.015, 0.035, 0.11);
    vec3 cobalt = vec3(0.05, 0.18, 0.48);
    vec3 cyanNeb = vec3(0.08, 0.68, 0.92);
    vec3 indigoNeb = vec3(0.24, 0.12, 0.56);

    vec3 col = mix(deepSpace, cobalt, smoothstep(0.22, 0.85, n1));
    col += cyanNeb * pow(clamp(n2, 0.0, 1.0), 2.4) * (0.48 + warpBoost * 0.35);
    col += indigoNeb * pow(clamp(n1 * n2, 0.0, 1.0), 1.8) * 0.55;

    //  Multi-layer radial warp-speed starfield streaking outward from vanishUv
    float speed = 1.45 + warpBoost * 2.85;
    vec3 starAccum = vec3(0.0);

    for (int i = 0; i < 5; i++)
    {
        float fi = float(i);
        float sectors = 42.0 + fi * 18.0;
        float spoke = (angle + 3.14159265) / 6.2831853 * sectors;
        float spokeId = floor(spoke);
        float spokeLocal = fract(spoke) - 0.5;

        float rnd = hash21(vec2(spokeId, fi * 19.3 + 7.1));
        float zCoord = 1.2 / (radius + 0.045) + time * speed * (0.65 + rnd * 0.85) + rnd * 12.0;
        float cellId = floor(zCoord);
        float cellLocal = fract(zCoord);

        float starSeed = hash21(vec2(spokeId + cellId * 13.0, fi * 7.7));
        if (starSeed > 0.64)
        {
            float streakLen = mix(0.22, 0.72, warpBoost);
            float radialMask = smoothstep(0.0, 0.08, cellLocal) * smoothstep(streakLen, 0.08, cellLocal);
            float angularWidth = mix(0.14, 0.06, warpBoost) / (radius * 1.4 + 0.35);
            float spokeMask = smoothstep(angularWidth, 0.0, abs(spokeLocal));
            float centerFade = smoothstep(0.02, 0.24, radius);

            vec3 starCol = mix(vec3(0.55, 0.90, 1.0), vec3(1.0, 0.98, 1.0), fract(starSeed * 17.3));
            starAccum += starCol * radialMask * spokeMask * centerFade * (0.55 + warpBoost * 0.65);
        }
    }

    col += starAccum;

    //  Luminous warp core singularity glow and subtle HUD rings
    float coreGlow = exp(-radius * (5.2 - warpBoost * 1.4));
    col += vec3(0.18, 0.82, 1.0) * coreGlow * (0.55 + warpBoost * 0.65);

    float ring1 = smoothstep(0.005, 0.0, abs(radius - 0.28)) * 0.22;
    float ring2 = smoothstep(0.004, 0.0, abs(radius - 0.44)) * (0.14 + 0.08 * sin(angle * 12.0 + time * 2.0));
    col += vec3(0.25, 0.92, 1.0) * (ring1 + ring2);

    //  Clean dark sci-fi vignette around canvas edges
    float vig = 1.0 - smoothstep(0.42, 1.08, length(uv - 0.5) * 1.32);
    col *= (0.56 + 0.44 * vig);

    gl_FragColor = vec4(col, 1.0);
}
`;

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('shmupShip', 'assets/sprites/shmup-ship.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.autoDemo = true;
        this.vanishUv = [ 0.5, 0.5 ];
        this.targetVanishUv = [ 0.5, 0.5 ];
        this.warpBoost = 0.15;
        this.isWarping = false;
        this.orbitAngle = 0;

        //  Full-screen deep blue warp starfield & nebula shader
        this.shader = this.add.shader({
            name: 'TitleSciFiWarp',
            fragmentSource: frag,
            initialUniforms: {
                resolution: [ 800, 600 ],
                vanishUv: [ 0.5, 0.5 ],
                warpBoost: 0.15
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('vanishUv', this.vanishUv);
                setUniform('warpBoost', this.warpBoost);
            }
        }, 400, 300, 800, 600);

        //  Warp burst particles for click / spacebar surge
        this.warpSparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'white' ],
            lifespan: { min: 300, max: 620 },
            speed: { min: 110, max: 320 },
            scale: { start: 0.30, end: 0 },
            alpha: { start: 0.95, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Orbiting shmup-ship escort squadron (shmup-ship faces UP)
        this.escorts = [];
        const escortCount = 4;
        for (let i = 0; i < escortCount; i++)
        {
            const ship = this.add.image(400, 300, 'shmupShip').setScale(1.85);
            const trail = this.add.particles(0, 0, 'flares', {
                frame: [ 'blue', 'white' ],
                lifespan: { min: 140, max: 280 },
                speed: { min: 10, max: 40 },
                scale: { start: 0.18, end: 0 },
                alpha: { start: 0.85, end: 0 },
                blendMode: 'ADD',
                frequency: 26
            });

            this.escorts.push({
                ship,
                trail,
                phase: (i / escortCount) * Math.PI * 2,
                rx: 255 + (i % 2) * 38,
                ry: 132 + (i % 2) * 24
            });
        }

        //  Sleek tactical sci-fi HUD brackets framing the title
        this.hudBrackets = this.add.graphics();
        this.hudBrackets.lineStyle(2, 0x3ef2ff, 0.65);
        this.hudBrackets.strokeRect(142, 166, 516, 128);
        this.hudBrackets.lineStyle(4, 0x8efaff, 0.95);
        this.hudBrackets.lineBetween(138, 166, 178, 166);
        this.hudBrackets.lineBetween(142, 162, 142, 198);
        this.hudBrackets.lineBetween(622, 166, 662, 166);
        this.hudBrackets.lineBetween(658, 162, 658, 198);
        this.hudBrackets.lineBetween(138, 294, 178, 294);
        this.hudBrackets.lineBetween(142, 262, 142, 298);
        this.hudBrackets.lineBetween(622, 294, 662, 294);
        this.hudBrackets.lineBetween(658, 262, 658, 298);

        //  Glowing cyan 'STAR VANGUARD' sci-fi logo
        this.logoContainer = this.add.container(400, 224);

        const glowBack = this.add.text(0, 0, 'STAR VANGUARD', {
            fontFamily: '"Trebuchet MS", "Arial Black", sans-serif',
            fontSize: '64px',
            fontStyle: 'bold',
            color: '#00d9ff',
            stroke: '#00a6ff',
            strokeThickness: 14
        }).setOrigin(0.5).setAlpha(0.42);

        const titleMain = this.add.text(0, 0, 'STAR VANGUARD', {
            fontFamily: '"Trebuchet MS", "Arial Black", sans-serif',
            fontSize: '64px',
            fontStyle: 'bold',
            color: '#e5fbff',
            stroke: '#052748',
            strokeThickness: 6
        }).setOrigin(0.5);

        const subtitle = this.add.text(0, 46, 'FLEET COMMAND  //  SECTOR 09 HYPERLANE', {
            fontFamily: 'monospace',
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#7ef3ff',
            stroke: '#04172e',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.logoContainer.add([ glowBack, titleMain, subtitle ]);
        this.glowBack = glowBack;

        //  Pulsing 'CLICK TO WARP' sci-fi call-to-action
        this.promptText = this.add.text(400, 466, 'CLICK TO WARP  /  HOLD SPACE', {
            fontFamily: 'monospace',
            fontSize: '21px',
            fontStyle: 'bold',
            color: '#7bf9ff',
            stroke: '#041a34',
            strokeThickness: 5
        }).setOrigin(0.5);

        this.warpReadout = this.add.text(400, 498, 'WARP FACTOR 1.4  //  ESCORT SQUADRON NOMINAL', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#9ecbff',
            stroke: '#041024',
            strokeThickness: 3
        }).setOrigin(0.5);

        //  Concise top title and bottom controls hint
        this.add.text(400, 24, 'Sci-Fi Warp Title Screen', {
            fontFamily: 'monospace',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#e8faff',
            stroke: '#04152c',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.add.text(400, 572, 'Move Pointer: Steer Warp Focal Point  |  Hold Click / Space: Engage Hyper-Warp', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#bfeaff',
            stroke: '#041226',
            strokeThickness: 3
        }).setOrigin(0.5);

        //  Interactive pointer and keyboard input
        this.spaceKey = this.input.keyboard.addKey('SPACE');

        this.input.on('pointermove', (pointer) =>
        {
            this.autoDemo = false;
            this.targetVanishUv[0] = Phaser.Math.Clamp(0.5 + (pointer.x - 400) / 1400, 0.25, 0.75);
            this.targetVanishUv[1] = Phaser.Math.Clamp(0.5 + (300 - pointer.y) / 1200, 0.25, 0.75);
        });

        this.input.on('pointerdown', (pointer) =>
        {
            this.autoDemo = false;
            this.isWarping = true;
            this.warpSparks.explode(22, pointer.x, pointer.y);
        });

        this.input.on('pointerup', () =>
        {
            this.isWarping = false;
        });

        this.spaceKey.on('down', () =>
        {
            this.autoDemo = false;
            this.warpSparks.explode(26, 400, 300);
        });
    }

    update (time, delta)
    {
        const dt = Math.min(delta / 1000, 0.05);
        const sec = time * 0.001;

        if (this.autoDemo)
        {
            this.targetVanishUv[0] = 0.5 + Math.sin(sec * 0.65) * 0.14;
            this.targetVanishUv[1] = 0.5 + Math.cos(sec * 0.5) * 0.10;
        }

        const warpEngaged = this.isWarping || this.spaceKey.isDown || (this.autoDemo && Math.sin(sec * 0.6) > 0.75);
        const targetWarp = warpEngaged ? 1.0 : 0.15;

        this.vanishUv[0] = Phaser.Math.Linear(this.vanishUv[0], this.targetVanishUv[0], Math.min(1, dt * 5));
        this.vanishUv[1] = Phaser.Math.Linear(this.vanishUv[1], this.targetVanishUv[1], Math.min(1, dt * 5));
        this.warpBoost = Phaser.Math.Linear(this.warpBoost, targetWarp, Math.min(1, dt * 4.5));

        //  Orbit shmup-ship escorts smoothly around the warp focal center
        this.orbitAngle += dt * (0.95 + this.warpBoost * 1.45);
        const cx = this.vanishUv[0] * 800;
        const cy = (1 - this.vanishUv[1]) * 600;

        for (let i = 0; i < this.escorts.length; i++)
        {
            const e = this.escorts[i];
            const theta = this.orbitAngle + e.phase;
            const tight = 1 - this.warpBoost * 0.14;
            const rx = e.rx * tight;
            const ry = e.ry * tight;

            const x = cx + Math.cos(theta) * rx;
            const y = cy + Math.sin(theta) * ry;
            const vx = -Math.sin(theta) * rx;
            const vy = Math.cos(theta) * ry;
            const heading = Math.atan2(vy, vx);

            e.ship.setPosition(x, y);
            //  shmup-ship faces UP (-PI/2), so add +PI/2 to align nose with velocity vector
            e.ship.setRotation(heading + Math.PI * 0.5);

            const backX = x - Math.cos(heading) * 18;
            const backY = y - Math.sin(heading) * 18;
            e.trail.setPosition(backX, backY);
        }

        //  Pulse logo glow and sci-fi warp prompt
        this.glowBack.setAlpha(0.32 + 0.24 * Math.sin(sec * 3.8) + this.warpBoost * 0.25);
        this.promptText.setAlpha(0.55 + 0.45 * Math.sin(sec * 5.2));
        this.promptText.setText(warpEngaged ? 'HYPER-WARP ENGAGED!' : 'CLICK TO WARP  /  HOLD SPACE');

        const warpFactor = (1.2 + this.warpBoost * 7.8).toFixed(1);
        this.warpReadout.setText('WARP FACTOR ' + warpFactor + '  //  ESCORT SQUADRON LOCKED');
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#03081a',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
