const frag = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform float time;
uniform vec2 resolution;
uniform vec2 pointerUv;
uniform float paletteShift;
uniform float launchFlash;
uniform float speedBoost;

varying vec2 outTexCoord;

//  Cosine palette technique adapted from Inigo Quilez
vec3 palette (float t)
{
    vec3 a = vec3(0.48, 0.24, 0.54);
    vec3 b = vec3(0.50, 0.44, 0.46);
    vec3 c = vec3(1.0, 1.0, 1.0);
    vec3 d = vec3(0.02, 0.34, 0.68) + vec3(paletteShift * 0.27, paletteShift * 0.19, paletteShift * 0.33);
    return a + b * cos(6.28318 * (c * t + d));
}

float hash21 (vec2 p)
{
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
}

void main ()
{
    vec2 uv = outTexCoord;
    float aspect = resolution.x / resolution.y;
    vec2 p = (uv - 0.5) * vec2(aspect, 1.0) * 3.6;

    float t = time * (1.0 + speedBoost * 0.65);

    //  Subtle swirl warp centered around the interactive pointer
    vec2 focus = (pointerUv - 0.5) * vec2(aspect, 1.0) * 3.6;
    vec2 dp = p - focus;
    float distFocus = length(dp);
    float swirl = 0.55 * exp(-distFocus * 0.72);
    float cs = cos(swirl);
    float sn = sin(swirl);
    p = focus + vec2(dp.x * cs - dp.y * sn, dp.x * sn + dp.y * cs);

    //  Classic 16-bit demoscene multi-sine interference plasma
    float v1 = sin(p.x * 2.15 + t * 1.45);
    float v2 = sin(p.y * 2.35 - t * 1.15);
    float v3 = sin((p.x + p.y) * 1.65 + t * 0.92);

    vec2 c1 = p + vec2(sin(t * 0.68) * 1.7, cos(t * 0.54) * 1.25);
    vec2 c2 = p - vec2(cos(t * 0.61) * 1.55, sin(t * 0.79) * 1.35);
    float v4 = sin(length(c1) * 3.4 - t * 2.35);
    float v5 = sin(length(c2) * 2.95 + t * 1.9);

    float wave = (v1 + v2 + v3 + v4 + v5) * 0.2;
    vec3 col = palette(wave * 0.72 + t * 0.085);

    //  Electric neon contour ribbons across plasma peaks
    float ribbon = smoothstep(0.90, 0.99, abs(sin(wave * 8.5 - t * 0.9)));
    col += vec3(0.32, 0.72, 1.0) * ribbon * 0.42;

    //  Radial energy ring when launching or moving pointer
    float ring = sin(distFocus * 18.0 - t * 7.5) * exp(-distFocus * 1.65);
    col += vec3(0.25, 0.90, 1.0) * max(ring, 0.0) * (0.28 + launchFlash * 0.65);

    //  Twinkling 16-bit starfield layer in the plasma backdrop
    vec2 starGrid = uv * vec2(36.0, 26.0) + vec2(0.0, t * 0.45);
    vec2 starId = floor(starGrid);
    vec2 starUv = fract(starGrid) - 0.5;
    float rnd = hash21(starId);
    if (rnd > 0.91)
    {
        float twinkle = 0.55 + 0.45 * sin(t * 5.2 + rnd * 62.83);
        float starGlow = smoothstep(0.16, 0.01, length(starUv)) * twinkle;
        col += vec3(0.95, 0.98, 1.0) * starGlow * 0.85;
    }

    //  Center contrast cradle so the arcade title pops cleanly
    float centerDist = length((uv - vec2(0.5, 0.55)) * vec2(1.0, 1.35));
    float vignette = 1.0 - smoothstep(0.38, 1.02, length(uv - 0.5) * 1.32);
    col *= (0.46 + 0.42 * vignette);
    col *= (0.78 + 0.22 * smoothstep(0.15, 0.65, centerDist));

    //  Launch shockwave flash
    col += vec3(0.75, 0.92, 1.0) * launchFlash * (0.45 + 0.55 * exp(-distFocus * 1.2));

    //  Crisp retro arcade CRT scanlines
    float scan = 0.93 + 0.07 * sin(uv.y * resolution.y * 1.5);
    col *= scan;

    gl_FragColor = vec4(col, 1.0);
}
`;

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('xenonShip', 'assets/sprites/xenon2_ship.png');
        this.load.image('ufo', 'assets/sprites/ufo.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.autoDemo = true;
        this.pointerUv = [ 0.5, 0.5 ];
        this.targetPointerUv = [ 0.5, 0.5 ];
        this.paletteShift = 0;
        this.launchFlash = 0;
        this.speedBoost = 0;
        this.selectedIndex = 0;
        this.menuLabels = [ '1 PLAYER START', '2 PLAYER CO-OP', 'HIGH SCORES' ];

        //  Full-screen swirling 16-bit plasma shader backdrop
        this.shader = this.add.shader({
            name: 'TitleArcadePlasma',
            fragmentSource: frag,
            initialUniforms: {
                resolution: [ 800, 600 ],
                pointerUv: [ 0.5, 0.5 ],
                paletteShift: 0,
                launchFlash: 0,
                speedBoost: 0
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('pointerUv', this.pointerUv);
                setUniform('paletteShift', this.paletteShift);
                setUniform('launchFlash', this.launchFlash);
                setUniform('speedBoost', this.speedBoost);
            }
        }, 400, 300, 800, 600);

        //  Particle bursts for ship thrusters and launch energy sparks
        this.thruster = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'white', 'yellow' ],
            lifespan: { min: 180, max: 320 },
            speedX: { min: -28, max: 28 },
            speedY: { min: 75, max: 145 },
            scale: { start: 0.24, end: 0 },
            alpha: { start: 0.9, end: 0 },
            blendMode: 'ADD',
            frequency: 24
        });

        this.launchSparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'blue', 'red', 'white' ],
            lifespan: { min: 320, max: 650 },
            speed: { min: 90, max: 290 },
            scale: { start: 0.34, end: 0 },
            alpha: { start: 1, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Patrolling enemy UFO squadron sweeping across the arcade sky
        this.ufos = [];
        const ufoConfigs = [
            { x: 130, y: 122, speed: 92, amp: 24, freq: 2.2, phase: 0.0, scale: 1.85 },
            { x: 670, y: 144, speed: -104, amp: 28, freq: 2.5, phase: 1.7, scale: 1.7 },
            { x: 260, y: 318, speed: 118, amp: 22, freq: 2.8, phase: 3.1, scale: 1.65 },
            { x: 560, y: 342, speed: -88, amp: 26, freq: 2.0, phase: 4.4, scale: 1.9 },
            { x: 420, y: 102, speed: 78, amp: 18, freq: 3.1, phase: 2.3, scale: 1.55 }
        ];

        for (let i = 0; i < ufoConfigs.length; i++)
        {
            const cfg = ufoConfigs[i];
            const sprite = this.add.image(cfg.x, cfg.y, 'ufo').setScale(cfg.scale);
            this.ufos.push({
                sprite,
                baseY: cfg.y,
                speed: cfg.speed,
                amp: cfg.amp,
                freq: cfg.freq,
                phase: cfg.phase
            });
        }

        //  Hero xenon2_ship starfighter and wingman escorts (xenon2_ship faces UP)
        this.heroShip = this.add.image(400, 492, 'xenonShip').setScale(2.15);
        this.wingLeft = this.add.image(255, 514, 'xenonShip').setScale(1.45).setAlpha(0.92);
        this.wingRight = this.add.image(545, 514, 'xenonShip').setScale(1.45).setAlpha(0.92);
        this.heroTarget = new Phaser.Math.Vector2(400, 488);

        //  Decorative retro arcade bezel accent lines
        const deco = this.add.graphics();
        deco.lineStyle(2, 0x3ef5ff, 0.55);
        deco.lineBetween(110, 272, 690, 272);
        deco.lineStyle(1, 0xff52d9, 0.65);
        deco.lineBetween(155, 278, 645, 278);

        //  Bold stylized 'HYPER NOVA' layered arcade logo
        this.logoContainer = this.add.container(400, 200);

        const titleShadow = this.add.text(5, 6, 'HYPER NOVA', {
            fontFamily: 'Impact, "Arial Black", sans-serif',
            fontSize: '78px',
            color: '#2e004f',
            stroke: '#ff1ea6',
            strokeThickness: 8
        }).setOrigin(0.5);

        const titleGlow = this.add.text(0, 0, 'HYPER NOVA', {
            fontFamily: 'Impact, "Arial Black", sans-serif',
            fontSize: '78px',
            color: '#00f6ff',
            stroke: '#00c8ff',
            strokeThickness: 12
        }).setOrigin(0.5).setAlpha(0.45);

        this.titleMain = this.add.text(0, 0, 'HYPER NOVA', {
            fontFamily: 'Impact, "Arial Black", sans-serif',
            fontSize: '78px',
            color: '#fff48f',
            stroke: '#16093a',
            strokeThickness: 6
        }).setOrigin(0.5);

        const subtitle = this.add.text(0, 56, '16-BIT COSMIC ARCADE EDITION', {
            fontFamily: 'monospace',
            fontSize: '16px',
            fontStyle: 'bold',
            color: '#7bf7ff',
            stroke: '#100428',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.logoContainer.add([ titleShadow, titleGlow, this.titleMain, subtitle ]);

        //  Arcade menu selector
        this.menuItems = [];
        for (let i = 0; i < this.menuLabels.length; i++)
        {
            const item = this.add.text(400, 314 + i * 32, this.menuLabels[i], {
                fontFamily: 'monospace',
                fontSize: '20px',
                fontStyle: 'bold',
                color: '#d8e4ff',
                stroke: '#09031c',
                strokeThickness: 5
            }).setOrigin(0.5);
            this.menuItems.push(item);
        }

        this.menuCursor = this.add.text(276, 314, '▶', {
            fontFamily: 'monospace',
            fontSize: '20px',
            color: '#ffef6b',
            stroke: '#14052c',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Pulsing 'PRESS START / CLICK TO LAUNCH' arcade prompt
        this.promptText = this.add.text(400, 424, 'PRESS START / CLICK TO LAUNCH', {
            fontFamily: 'monospace',
            fontSize: '21px',
            fontStyle: 'bold',
            color: '#fff275',
            stroke: '#2c064a',
            strokeThickness: 5
        }).setOrigin(0.5);

        this.statusText = this.add.text(400, 452, '', {
            fontFamily: 'monospace',
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#73ffcf',
            stroke: '#0b031d',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.refreshMenu();

        //  Concise top title and bottom controls hint
        this.add.text(400, 24, 'Arcade Plasma Title Screen', {
            fontFamily: 'monospace',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#14042e',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.add.text(400, 572, 'Move Pointer: Steer Ship & Plasma  |  Click / Space: Launch  |  Up/Down: Menu  |  P: Palette', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#d8e6ff',
            stroke: '#0a031c',
            strokeThickness: 3
        }).setOrigin(0.5);

        //  Interactive pointer and keyboard controls
        this.input.on('pointermove', (pointer) =>
        {
            this.autoDemo = false;
            this.targetPointerUv[0] = Phaser.Math.Clamp(pointer.x / 800, 0.05, 0.95);
            this.targetPointerUv[1] = Phaser.Math.Clamp(1 - (pointer.y / 600), 0.05, 0.95);
            this.heroTarget.set(
                Phaser.Math.Clamp(pointer.x, 86, 714),
                Phaser.Math.Clamp(pointer.y, 445, 534)
            );
        });

        this.input.on('pointerdown', (pointer) =>
        {
            this.autoDemo = false;
            this.triggerLaunch(pointer.x, pointer.y);
        });

        this.upKey = this.input.keyboard.addKey('UP');
        this.downKey = this.input.keyboard.addKey('DOWN');
        this.wKey = this.input.keyboard.addKey('W');
        this.sKey = this.input.keyboard.addKey('S');
        this.spaceKey = this.input.keyboard.addKey('SPACE');
        this.enterKey = this.input.keyboard.addKey('ENTER');
        this.paletteKey = this.input.keyboard.addKey('P');

        this.upKey.on('down', () => this.moveSelection(-1));
        this.wKey.on('down', () => this.moveSelection(-1));
        this.downKey.on('down', () => this.moveSelection(1));
        this.sKey.on('down', () => this.moveSelection(1));
        this.spaceKey.on('down', () => this.triggerLaunch(this.heroShip.x, this.heroShip.y));
        this.enterKey.on('down', () => this.triggerLaunch(this.heroShip.x, this.heroShip.y));
        this.paletteKey.on('down', () =>
        {
            this.paletteShift = (this.paletteShift + 1) % 5;
        });
    }

    moveSelection (delta)
    {
        this.selectedIndex = (this.selectedIndex + delta + this.menuLabels.length) % this.menuLabels.length;
        this.refreshMenu();
    }

    refreshMenu ()
    {
        for (let i = 0; i < this.menuItems.length; i++)
        {
            const active = i === this.selectedIndex;
            this.menuItems[i].setColor(active ? '#fff57d' : '#a9c0ec');
            this.menuItems[i].setScale(active ? 1.08 : 1.0);
        }

        this.menuCursor.setY(314 + this.selectedIndex * 32);
    }

    triggerLaunch (x, y)
    {
        this.launchFlash = 1.0;
        this.speedBoost = 1.5;
        this.launchSparks.explode(26, this.heroShip.x, this.heroShip.y - 12);
        this.launchSparks.explode(14, x, y);
        this.statusText.setText('ENGAGING: ' + this.menuLabels[this.selectedIndex] + '!');
        this.tweens.killTweensOf(this.logoContainer);
        this.logoContainer.setScale(1.09);
        this.tweens.add({
            targets: this.logoContainer,
            scale: 1.0,
            duration: 420,
            ease: 'Back.easeOut'
        });
    }

    update (time, delta)
    {
        const dt = Math.min(delta / 1000, 0.05);
        const sec = time * 0.001;

        this.launchFlash = Math.max(0, this.launchFlash - dt * 1.9);
        this.speedBoost = Math.max(0, this.speedBoost - dt * 0.9);

        //  Auto-demo orbits the plasma focal point and flies the starfighter squadron
        if (this.autoDemo)
        {
            this.targetPointerUv[0] = 0.5 + Math.sin(sec * 0.72) * 0.28;
            this.targetPointerUv[1] = 0.52 + Math.cos(sec * 0.54) * 0.20;
            this.heroTarget.set(
                400 + Math.sin(sec * 1.25) * 185,
                492 + Math.cos(sec * 2.1) * 20
            );
        }

        this.pointerUv[0] = Phaser.Math.Linear(this.pointerUv[0], this.targetPointerUv[0], Math.min(1, dt * 6));
        this.pointerUv[1] = Phaser.Math.Linear(this.pointerUv[1], this.targetPointerUv[1], Math.min(1, dt * 6));

        const prevX = this.heroShip.x;
        this.heroShip.x = Phaser.Math.Linear(this.heroShip.x, this.heroTarget.x, Math.min(1, dt * 8));
        this.heroShip.y = Phaser.Math.Linear(this.heroShip.y, this.heroTarget.y, Math.min(1, dt * 8));

        const vx = (this.heroShip.x - prevX) / Math.max(dt, 0.001);
        const bank = Phaser.Math.Clamp(vx * 0.0009, -0.32, 0.32);
        this.heroShip.setRotation(bank);

        //  Escort wingmen follow smoothly behind the lead ship
        this.wingLeft.x = Phaser.Math.Linear(this.wingLeft.x, this.heroShip.x - 110, Math.min(1, dt * 5));
        this.wingLeft.y = Phaser.Math.Linear(this.wingLeft.y, this.heroShip.y + 24 + Math.sin(sec * 3.2) * 6, Math.min(1, dt * 5));
        this.wingLeft.setRotation(bank * 0.85);

        this.wingRight.x = Phaser.Math.Linear(this.wingRight.x, this.heroShip.x + 110, Math.min(1, dt * 5));
        this.wingRight.y = Phaser.Math.Linear(this.wingRight.y, this.heroShip.y + 24 + Math.cos(sec * 3.2) * 6, Math.min(1, dt * 5));
        this.wingRight.setRotation(bank * 0.85);

        this.thruster.setPosition(this.heroShip.x, this.heroShip.y + 24);

        //  Sweep UFO saucers horizontally with arcade sine-wave bobbing
        for (let i = 0; i < this.ufos.length; i++)
        {
            const u = this.ufos[i];
            u.sprite.x += u.speed * (1 + this.speedBoost * 0.7) * dt;
            u.sprite.y = u.baseY + Math.sin(sec * u.freq + u.phase) * u.amp;
            u.sprite.setRotation(Math.sin(sec * 3.4 + u.phase) * 0.14);

            if (u.speed > 0 && u.sprite.x > 845)
            {
                u.sprite.x = -45;
            }
            else if (u.speed < 0 && u.sprite.x < -45)
            {
                u.sprite.x = 845;
            }
        }

        //  Floating logo bob and pulsing arcade press-start prompt
        this.logoContainer.y = 198 + Math.sin(sec * 2.1) * 6;
        const pulse = 0.55 + 0.45 * Math.sin(sec * 5.4);
        this.promptText.setAlpha(pulse);
        this.menuCursor.x = 276 + Math.sin(sec * 7.0) * 5;
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#120426',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
