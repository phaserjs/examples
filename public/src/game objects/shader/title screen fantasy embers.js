const frag = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform float time;
uniform vec2 resolution;
uniform vec2 pointerUv;
uniform float stokeBoost;

varying vec2 outTexCoord;

float hash21 (vec2 p)
{
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 19.19);
    return fract(p.x * p.y);
}

//  Smooth 2D value noise and FBM technique adapted from Inigo Quilez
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
    float value = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 5; i++)
    {
        value += amp * noise(p);
        p = p * 2.05 + vec2(17.1, 31.7);
        amp *= 0.5;
    }
    return value;
}

//  Procedural drifting glowing ember layer
float emberLayer (vec2 uv, float scale, float speed, float seed)
{
    vec2 p = uv * scale;
    p.y -= time * speed;
    p.x += sin(uv.y * 5.0 + time * 0.9 + seed) * 0.65;

    vec2 id = floor(p);
    vec2 f = fract(p) - 0.5;
    float rnd = hash21(id + seed);

    if (rnd < 0.72)
    {
        return 0.0;
    }

    vec2 offset = vec2(hash21(id + seed + 13.7) - 0.5, hash21(id + seed + 41.3) - 0.5) * 0.55;
    float d = length(f - offset);
    float flicker = 0.55 + 0.45 * sin(time * 6.0 + rnd * 40.0);
    float spark = smoothstep(0.14, 0.015, d) * flicker;
    float halo = exp(-d * 14.0) * 0.45 * flicker;
    return spark + halo;
}

void main ()
{
    vec2 uv = outTexCoord;
    float aspect = resolution.x / resolution.y;
    vec2 p = (uv - 0.5) * vec2(aspect, 1.0);

    //  Domain-warped smouldering dark crimson mist
    vec2 wind = vec2(sin(time * 0.25) * 0.25 + (pointerUv.x - 0.5) * 0.4, -time * 0.16);
    float warp = fbm(p * 2.6 + wind);
    float mist = fbm(p * 3.2 + vec2(warp * 1.4, -time * 0.22));
    float smoke = fbm(p * 5.5 - vec2(time * 0.12, time * 0.34));

    //  Molten underworld glow rising from the bottom abyss
    float bottomHeat = exp(-uv.y * (2.6 - stokeBoost * 0.65));
    float emberMist = pow(clamp(mist * 0.72 + smoke * 0.38, 0.0, 1.0), 1.35);

    vec3 obsidian = vec3(0.03, 0.015, 0.025);
    vec3 crimson = vec3(0.56, 0.07, 0.09);
    vec3 molten = vec3(1.0, 0.42, 0.10);

    vec3 col = mix(obsidian, crimson, emberMist * (0.58 + bottomHeat * 0.95));
    col += molten * pow(bottomHeat, 1.6) * (0.45 + emberMist * 0.85) * (1.0 + stokeBoost * 0.85);

    //  Subtle dark backlit halo behind the hero silhouette
    float heroGlow = exp(-length((uv - vec2(0.5, 0.26)) * vec2(1.15, 1.5)) * 4.2);
    col += vec3(0.95, 0.26, 0.08) * heroGlow * (0.48 + stokeBoost * 0.55);

    //  Warm interactive pyre glow near pointer
    float ptrDist = length((uv - pointerUv) * vec2(aspect, 1.0));
    col += vec3(0.95, 0.36, 0.12) * exp(-ptrDist * 5.2) * (0.28 + stokeBoost * 0.45);

    //  Three parallax layers of rising procedural embers
    float e1 = emberLayer(uv * vec2(aspect, 1.0), 9.0, 0.65 + stokeBoost * 0.4, 3.1);
    float e2 = emberLayer(uv * vec2(aspect, 1.0), 15.0, 0.95 + stokeBoost * 0.6, 17.4);
    float e3 = emberLayer(uv * vec2(aspect, 1.0), 23.0, 1.35 + stokeBoost * 0.8, 39.2);

    float embers = e1 * 1.1 + e2 * 0.85 + e3 * 0.55;
    vec3 emberCol = mix(vec3(1.0, 0.28, 0.05), vec3(1.0, 0.86, 0.35), clamp(embers, 0.0, 1.0));
    col += emberCol * embers * (0.95 + stokeBoost * 0.65);

    //  Gothic dark vignette framing the RPG title
    float vig = 1.0 - smoothstep(0.32, 1.02, length(uv - vec2(0.5, 0.48)) * 1.32);
    col *= (0.44 + 0.56 * vig);

    gl_FragColor = vec4(col, 1.0);
}
`;

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.atlas('knight', 'assets/animations/knight.png', 'assets/animations/knight.json');
        this.load.image('skullcandle', 'assets/sprites/skullcandle.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.autoDemo = true;
        this.pointerUv = [ 0.5, 0.35 ];
        this.targetPointerUv = [ 0.5, 0.35 ];
        this.stokeBoost = 0;
        this.selectedIndex = 0;
        this.menuLabels = [ 'NEW JOURNEY', 'CONTINUE', 'CODEX OF ASH' ];

        //  Full-screen smouldering crimson mist & rising embers shader
        this.shader = this.add.shader({
            name: 'TitleFantasyEmbers',
            fragmentSource: frag,
            initialUniforms: {
                resolution: [ 800, 600 ],
                pointerUv: [ 0.5, 0.35 ],
                stokeBoost: 0
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('pointerUv', this.pointerUv);
                setUniform('stokeBoost', this.stokeBoost);
            }
        }, 400, 300, 800, 600);

        //  Create knight animations safely
        if (!this.anims.exists('ashen-knight-idle'))
        {
            this.anims.create({
                key: 'ashen-knight-idle',
                frames: this.anims.generateFrameNames('knight', { prefix: 'idle/frame', start: 0, end: 5, zeroPad: 4 }),
                frameRate: 7,
                repeat: -1
            });
        }

        if (!this.anims.exists('ashen-knight-attack'))
        {
            this.anims.create({
                key: 'ashen-knight-attack',
                frames: this.anims.generateFrameNames('knight', { prefix: 'attack_A/frame', start: 0, end: 13, zeroPad: 4 }),
                frameRate: 14,
                repeat: 0
            });
        }

        //  Flanking gothic skull-candles with flickering warm flame particles
        this.leftCandle = this.add.image(155, 456, 'skullcandle').setScale(1.18).setTint(0xd8b294);
        this.rightCandle = this.add.image(645, 456, 'skullcandle').setScale(1.18).setFlipX(true).setTint(0xd8b294);

        this.leftFlame = this.add.particles(156, 404, 'flares', {
            frame: [ 'yellow', 'red' ],
            lifespan: { min: 260, max: 520 },
            speedX: { min: -12, max: 12 },
            speedY: { min: -55, max: -25 },
            scale: { start: 0.24, end: 0 },
            alpha: { start: 0.9, end: 0 },
            blendMode: 'ADD',
            frequency: 42
        });

        this.rightFlame = this.add.particles(644, 404, 'flares', {
            frame: [ 'yellow', 'red' ],
            lifespan: { min: 260, max: 520 },
            speedX: { min: -12, max: 12 },
            speedY: { min: -55, max: -25 },
            scale: { start: 0.24, end: 0 },
            alpha: { start: 0.9, end: 0 },
            blendMode: 'ADD',
            frequency: 42
        });

        //  Foreground drifting ember sparks for parallax depth
        this.sparks = this.add.particles(400, 595, 'flares', {
            frame: [ 'yellow', 'red' ],
            x: { min: -380, max: 380 },
            lifespan: { min: 2200, max: 4200 },
            speedX: { min: -24, max: 32 },
            speedY: { min: -95, max: -38 },
            scale: { start: 0.16, end: 0 },
            alpha: { start: 0.85, end: 0 },
            blendMode: 'ADD',
            frequency: 75
        });

        this.burstSparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'red', 'white' ],
            lifespan: { min: 350, max: 760 },
            speed: { min: 65, max: 210 },
            scale: { start: 0.26, end: 0 },
            alpha: { start: 1, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Backlit dark-fantasy knight silhouette standing over the glowing embers
        this.knight = this.add.sprite(400, 446, 'knight', 'idle/frame0000')
            .setScale(2.5)
            .setTint(0x281014);
        this.knight.play('ashen-knight-idle');

        this.knight.on('animationcomplete-ashen-knight-attack', () =>
        {
            this.knight.play('ashen-knight-idle');
        });

        //  Gothic golden decorative ornament behind the title
        const ornament = this.add.graphics();
        ornament.lineStyle(2, 0xd8a84a, 0.72);
        ornament.lineBetween(155, 226, 645, 226);
        ornament.lineStyle(1, 0x9c4c26, 0.7);
        ornament.lineBetween(220, 234, 580, 234);
        ornament.fillStyle(0xf5cf72, 0.9);
        ornament.fillPoints([
            { x: 400, y: 218 },
            { x: 408, y: 226 },
            { x: 400, y: 234 },
            { x: 392, y: 226 }
        ], true);

        //  Golden serif 'ASHEN CROWN' RPG title
        this.logoContainer = this.add.container(400, 162);

        const titleShadow = this.add.text(3, 5, 'ASHEN CROWN', {
            fontFamily: 'Georgia, "Times New Roman", serif',
            fontSize: '70px',
            fontStyle: 'bold',
            color: '#190507',
            stroke: '#5a120a',
            strokeThickness: 8
        }).setOrigin(0.5);

        const titleGlow = this.add.text(0, 0, 'ASHEN CROWN', {
            fontFamily: 'Georgia, "Times New Roman", serif',
            fontSize: '70px',
            fontStyle: 'bold',
            color: '#ff9436',
            stroke: '#ff661a',
            strokeThickness: 10
        }).setOrigin(0.5).setAlpha(0.32);

        const titleMain = this.add.text(0, 0, 'ASHEN CROWN', {
            fontFamily: 'Georgia, "Times New Roman", serif',
            fontSize: '70px',
            fontStyle: 'bold',
            color: '#f7d882',
            stroke: '#3c150c',
            strokeThickness: 5
        }).setOrigin(0.5);

        const subtitle = this.add.text(0, 86, 'REIGN OF THE CINDER THRONE', {
            fontFamily: 'Georgia, "Times New Roman", serif',
            fontSize: '15px',
            color: '#d8a678',
            stroke: '#180506',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.logoContainer.add([ titleShadow, titleGlow, titleMain, subtitle ]);
        this.titleGlow = titleGlow;

        //  Dark-fantasy RPG menu options
        this.menuItems = [];
        for (let i = 0; i < this.menuLabels.length; i++)
        {
            const item = this.add.text(400, 290 + i * 31, this.menuLabels[i], {
                fontFamily: 'Georgia, "Times New Roman", serif',
                fontSize: '21px',
                color: '#bfa38c',
                stroke: '#160506',
                strokeThickness: 5
            }).setOrigin(0.5);
            this.menuItems.push(item);
        }

        this.menuMarker = this.add.text(286, 290, '✦', {
            fontFamily: 'Georgia, serif',
            fontSize: '20px',
            color: '#ffd978',
            stroke: '#240808',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.refreshMenu();

        //  Concise top title and bottom controls hint
        this.add.text(400, 24, 'Dark Fantasy Embers Title Screen', {
            fontFamily: 'monospace',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#f7e5cc',
            stroke: '#1b0608',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.add.text(400, 572, 'Move Pointer: Stir Crimson Mist  |  Click / Space: Stoke Embers & Salute  |  Up/Down: Menu', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#e8c4a4',
            stroke: '#140406',
            strokeThickness: 3
        }).setOrigin(0.5);

        //  Interactive pointer and keyboard input
        this.input.on('pointermove', (pointer) =>
        {
            this.autoDemo = false;
            this.targetPointerUv[0] = Phaser.Math.Clamp(pointer.x / 800, 0.05, 0.95);
            this.targetPointerUv[1] = Phaser.Math.Clamp(1 - (pointer.y / 600), 0.05, 0.95);
        });

        this.input.on('pointerdown', (pointer) =>
        {
            this.autoDemo = false;
            this.stokePyre(pointer.x, pointer.y);
        });

        this.upKey = this.input.keyboard.addKey('UP');
        this.downKey = this.input.keyboard.addKey('DOWN');
        this.wKey = this.input.keyboard.addKey('W');
        this.sKey = this.input.keyboard.addKey('S');
        this.spaceKey = this.input.keyboard.addKey('SPACE');
        this.enterKey = this.input.keyboard.addKey('ENTER');

        this.upKey.on('down', () => this.moveSelection(-1));
        this.wKey.on('down', () => this.moveSelection(-1));
        this.downKey.on('down', () => this.moveSelection(1));
        this.sKey.on('down', () => this.moveSelection(1));
        this.spaceKey.on('down', () => this.stokePyre(400, 440));
        this.enterKey.on('down', () => this.stokePyre(400, 440));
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
            this.menuItems[i].setColor(active ? '#ffe28f' : '#b79780');
            this.menuItems[i].setScale(active ? 1.07 : 1.0);
        }

        this.menuMarker.setY(290 + this.selectedIndex * 31);
    }

    stokePyre (x, y)
    {
        this.stokeBoost = 1.0;
        this.burstSparks.explode(24, x, y);
        this.burstSparks.explode(14, 156, 404);
        this.burstSparks.explode(14, 644, 404);
        this.knight.play('ashen-knight-attack', true);
    }

    update (time, delta)
    {
        const dt = Math.min(delta / 1000, 0.05);
        const sec = time * 0.001;

        this.stokeBoost = Math.max(0, this.stokeBoost - dt * 0.85);

        if (this.autoDemo)
        {
            this.targetPointerUv[0] = 0.5 + Math.sin(sec * 0.52) * 0.28;
            this.targetPointerUv[1] = 0.34 + Math.cos(sec * 0.7) * 0.14;
        }

        this.pointerUv[0] = Phaser.Math.Linear(this.pointerUv[0], this.targetPointerUv[0], Math.min(1, dt * 4));
        this.pointerUv[1] = Phaser.Math.Linear(this.pointerUv[1], this.targetPointerUv[1], Math.min(1, dt * 4));

        //  Gentle fiery shimmer on the golden title and menu marker
        this.titleGlow.setAlpha(0.26 + 0.16 * Math.sin(sec * 3.1) + this.stokeBoost * 0.25);
        this.logoContainer.y = 162 + Math.sin(sec * 1.4) * 3;
        this.menuMarker.x = 286 + Math.sin(sec * 4.5) * 4;
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#120507',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
