const frag = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform float time;
uniform vec2 resolution;
uniform float spinAngle;
uniform float pulse;
uniform vec2 pulseCenter;

varying vec2 outTexCoord;

void main ()
{
    vec2 uv = outTexCoord;
    float aspect = resolution.x / resolution.y;
    vec2 p = (uv - 0.5) * vec2(aspect, 1.0);

    float r = length(p);
    float angle = atan(p.y, p.x + 0.0001) + spinAngle;

    //  Spinning candy-stripe retro arcade sunburst rays (16 rays)
    float rays = sin(angle * 16.0);
    float stripeMask = smoothstep(-0.08, 0.08, rays);

    //  Cheerful retro candy palette transitioning warmly from center to rim
    vec3 warmGold = mix(vec3(1.0, 0.94, 0.42), vec3(1.0, 0.62, 0.14), clamp(r * 1.25, 0.0, 1.0));
    vec3 candyPink = mix(vec3(1.0, 0.34, 0.68), vec3(0.76, 0.12, 0.54), clamp(r * 1.2, 0.0, 1.0));

    //  Alternate every fourth ray with a bright electric arcade cyan accent
    float cyanAccent = smoothstep(0.45, 0.72, sin(angle * 4.0 + 0.4)) * (1.0 - stripeMask);
    vec3 stripeB = mix(candyPink, vec3(0.14, 0.80, 0.98), cyanAccent * 0.55);

    vec3 col = mix(stripeB, warmGold, stripeMask);

    //  Subtle animated concentric retro arcade halftone rings
    float ringWave = 0.5 + 0.5 * sin(r * 34.0 - time * 3.8);
    col += vec3(0.14, 0.10, 0.05) * smoothstep(0.65, 0.95, ringWave) * (0.25 + 0.25 * stripeMask);

    //  Bright starburst core glow in the center
    float core = exp(-r * 5.2);
    col = mix(col, vec3(1.0, 0.99, 0.88), core * 0.82);

    //  Expanding celebratory shockwave ripple on click
    vec2 dp = (uv - pulseCenter) * vec2(aspect, 1.0);
    float pr = length(dp);
    float ringPos = (1.0 - pulse) * 0.95;
    float shock = exp(-abs(pr - ringPos) * 26.0) * pulse;
    col += vec3(1.0, 0.96, 0.72) * shock * 0.85;

    //  Gentle warm vignette framing the arcade showcase
    float vig = 1.0 - smoothstep(0.55, 1.25, r);
    col *= (0.72 + 0.28 * vig);

    gl_FragColor = vec4(col, 1.0);
}
`;

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.atlas('match3', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.spinAngle = 0;
        this.spinDir = 1;
        this.spinSpeed = 0.85;
        this.pulse = 0;
        this.pulseCenter = [ 0.5, 0.5 ];

        //  Spinning candy-stripe retro arcade sunburst backdrop
        this.shader = this.add.shader({
            name: 'StarburstArcadeBackdrop',
            fragmentSource: frag,
            initialUniforms: {
                resolution: [ 800, 600 ],
                spinAngle: 0,
                pulse: 0,
                pulseCenter: [ 0.5, 0.5 ]
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('spinAngle', this.spinAngle);
                setUniform('pulse', this.pulse);
                setUniform('pulseCenter', this.pulseCenter);
            }
        }, 400, 300, 800, 600);

        //  Continuous ambient sparkles + click burst emitter
        this.ambientSparkles = this.add.particles(400, 300, 'flares', {
            frame: [ 'yellow', 'white', 'blue', 'red' ],
            x: { min: -360, max: 360 },
            y: { min: -240, max: 240 },
            lifespan: { min: 650, max: 1300 },
            speed: { min: 15, max: 65 },
            scale: { start: 0.26, end: 0 },
            alpha: { start: 0.9, end: 0 },
            blendMode: 'ADD',
            frequency: 65
        });

        this.burstEmitter = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white', 'red', 'blue', 'green' ],
            lifespan: { min: 350, max: 750 },
            speed: { min: 90, max: 320 },
            scale: { start: 0.42, end: 0 },
            alpha: { start: 1, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Populate bouncing Match3_Icon gems and fruits across the arcade stage
        const frames = [];
        for (let idx = 9; idx <= 25; idx++)
        {
            const suffix = (idx < 10) ? '0' + idx : '' + idx;
            frames.push('Match3_Icon_' + suffix);
        }

        this.gems = [];
        for (let i = 0; i < 16; i++)
        {
            const angle = (i / 16) * Math.PI * 2;
            const radius = 120 + (i % 3) * 85;
            const x = Phaser.Math.Clamp(400 + Math.cos(angle) * radius, 80, 720);
            const y = Phaser.Math.Clamp(300 + Math.sin(angle) * radius * 0.72, 90, 500);
            const baseScale = 0.22 + (i % 4) * 0.022;

            const sprite = this.add.image(x, y, 'match3', frames[i % frames.length]).setScale(baseScale);

            this.gems.push({
                sprite: sprite,
                vx: Math.cos(angle + 0.8) * (135 + (i % 4) * 38),
                vy: Math.sin(angle + 0.8) * (120 + (i % 3) * 42) - 90,
                rotSpeed: ((i % 2 === 0) ? 1 : -1) * (1.2 + (i % 4) * 0.45),
                baseScale: baseScale,
                squash: 0
            });
        }

        //  Click or Space reverses spin direction and bursts gems outward
        this.input.on('pointerdown', (pointer) =>
        {
            this.triggerBurst(pointer.x, pointer.y);
        });

        this.spaceKey = this.input.keyboard.addKey('SPACE');
        this.spaceKey.on('down', () =>
        {
            this.triggerBurst(400, 300);
        });

        //  HUD title and controls
        this.add.text(400, 24, 'Starburst Arcade Backdrop', {
            fontFamily: 'monospace',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#fffef2',
            stroke: '#5a0d38',
            strokeThickness: 6
        }).setOrigin(0.5);

        this.add.text(400, 572, 'Click anywhere or press Space to reverse starburst spin and burst gems', {
            fontFamily: 'monospace',
            fontSize: '14px',
            color: '#fff9c4',
            stroke: '#4e0a30',
            strokeThickness: 5
        }).setOrigin(0.5);
    }

    triggerBurst (cx, cy)
    {
        this.spinDir *= -1;
        this.spinSpeed = 3.2;
        this.pulse = 1.0;
        this.pulseCenter[0] = cx / 800;
        this.pulseCenter[1] = 1 - (cy / 600);

        this.burstEmitter.explode(28, cx, cy);

        for (let i = 0; i < this.gems.length; i++)
        {
            const gem = this.gems[i];
            const dx = gem.sprite.x - cx;
            const dy = gem.sprite.y - cy;
            const dist = Math.max(24, Math.sqrt(dx * dx + dy * dy));
            const impulse = Phaser.Math.Clamp(440 - dist * 0.45, 160, 420);

            gem.vx += (dx / dist) * impulse;
            gem.vy += (dy / dist) * impulse - 140;
            gem.rotSpeed = -gem.rotSpeed * 1.45;
            gem.rotSpeed = Phaser.Math.Clamp(gem.rotSpeed, -7, 7);
            gem.squash = 1.0;
        }
    }

    update (time, delta)
    {
        const dt = Math.min(delta / 1000, 0.05);

        //  Smoothly ease sunburst spin speed back to cheerful cruising speed
        this.spinSpeed = Phaser.Math.Linear(this.spinSpeed, 0.85, Math.min(1, dt * 2.8));
        this.spinAngle += this.spinDir * this.spinSpeed * dt;
        this.pulse = Math.max(0, this.pulse - dt * 1.55);

        //  Bounce Match3 gems/fruits around the arcade frame with playful squash & stretch
        for (let i = 0; i < this.gems.length; i++)
        {
            const gem = this.gems[i];
            const s = gem.sprite;

            gem.vy += 420 * dt;
            s.x += gem.vx * dt;
            s.y += gem.vy * dt;
            s.rotation += gem.rotSpeed * dt;

            //  Keep speeds lively without exploding
            gem.vx = Phaser.Math.Clamp(gem.vx * (1 - 0.08 * dt), -420, 420);
            gem.vy = Phaser.Math.Clamp(gem.vy, -460, 460);

            //  Elastic edge bounces inside the HUD-safe arena
            if (s.x < 46)
            {
                s.x = 46;
                gem.vx = Math.abs(gem.vx) * 0.94 + 40;
                gem.squash = 0.85;
            }
            else if (s.x > 754)
            {
                s.x = 754;
                gem.vx = -Math.abs(gem.vx) * 0.94 - 40;
                gem.squash = 0.85;
            }

            if (s.y < 70)
            {
                s.y = 70;
                gem.vy = Math.abs(gem.vy) * 0.9;
                gem.squash = 0.85;
            }
            else if (s.y > 522)
            {
                s.y = 522;
                gem.vy = -Math.max(240, Math.abs(gem.vy) * 0.92);
                gem.squash = 1.0;
                this.burstEmitter.explode(3, s.x, 530);
            }

            //  Decay bounce squash/pop scale animation
            gem.squash = Math.max(0, gem.squash - dt * 4.5);
            const pop = 1 + Math.sin(gem.squash * Math.PI) * 0.28;
            s.setScale(gem.baseScale * pop, gem.baseScale / (0.85 + 0.15 * pop));
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#ff4f8b',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
