const frag = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform float time;
uniform vec2 resolution;
uniform vec2 torchUv;
uniform float flareBoost;

varying vec2 outTexCoord;

float hash21 (vec2 p)
{
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 19.19);
    return fract(p.x * p.y);
}

//  2D value noise and FBM stone texture adapted from Inigo Quilez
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
        p = p * 2.08 + vec2(11.3, 27.1);
        a *= 0.5;
    }
    return v;
}

//  Procedural ancient dungeon ashlar stone wall with mortar joints
vec3 stoneWall (vec2 uv, float aspect)
{
    vec2 p = vec2(uv.x * aspect, uv.y) * vec2(5.0, 7.0);
    float row = floor(p.y);
    p.x += mod(row, 2.0) * 0.5;

    vec2 cell = floor(p);
    vec2 local = fract(p);

    float mortarX = smoothstep(0.04, 0.09, local.x) * smoothstep(0.04, 0.09, 1.0 - local.x);
    float mortarY = smoothstep(0.05, 0.11, local.y) * smoothstep(0.05, 0.11, 1.0 - local.y);
    float brick = mortarX * mortarY;

    float blockTone = 0.78 + 0.36 * hash21(cell);
    float grit = fbm(vec2(uv.x * aspect, uv.y) * 18.0 + cell * 2.3);
    float bevel = smoothstep(0.0, 0.25, local.y) * (1.0 - smoothstep(0.80, 1.0, local.y) * 0.35);

    vec3 mortarCol = vec3(0.05, 0.045, 0.055);
    vec3 stoneBase = vec3(0.24, 0.21, 0.20) * blockTone * (0.68 + 0.55 * grit) * (0.75 + 0.25 * bevel);
    return mix(mortarCol, stoneBase, brick);
}

//  Slow drifting ash & dust motes illuminated by torch beams
float ashLayer (vec2 uv, float scale, float speed, float seed)
{
    vec2 p = uv * scale;
    p.y -= time * speed;
    p.x += sin(uv.y * 4.5 + time * 0.65 + seed) * 0.45;

    vec2 id = floor(p);
    vec2 f = fract(p) - 0.5;
    float rnd = hash21(id + seed);
    if (rnd < 0.78)
    {
        return 0.0;
    }

    vec2 offset = vec2(hash21(id + seed + 9.1) - 0.5, hash21(id + seed + 23.7) - 0.5) * 0.52;
    float d = length(f - offset);
    float pulse = 0.55 + 0.45 * sin(time * 4.5 + rnd * 35.0);
    return smoothstep(0.11, 0.015, d) * pulse;
}

void main ()
{
    vec2 uv = outTexCoord;
    float aspect = resolution.x / resolution.y;
    vec3 stone = stoneWall(uv, aspect);

    //  Organic multi-frequency flame flicker
    float flickL = 0.90 + 0.08 * sin(time * 9.5) + 0.05 * sin(time * 19.3 + 1.1);
    float flickR = 0.90 + 0.08 * sin(time * 8.7 + 2.4) + 0.05 * sin(time * 21.1 + 0.4);
    float flickM = 0.92 + 0.07 * sin(time * 11.2 + 0.8) + 0.04 * cos(time * 17.6);

    //  Two mounted skullcandle torches flanking the crypt title + roaming cursor torch
    vec2 leftTorch = vec2(0.21, 0.41);
    vec2 rightTorch = vec2(0.79, 0.41);

    float dL = length((uv - leftTorch) * vec2(aspect, 1.0));
    float dR = length((uv - rightTorch) * vec2(aspect, 1.0));
    float dM = length((uv - torchUv) * vec2(aspect, 1.0));

    float boost = 1.0 + flareBoost * 0.75;
    float lightL = exp(-dL * 2.55) * flickL * 1.18 * boost;
    float lightR = exp(-dR * 2.55) * flickR * 1.18 * boost;
    float lightM = exp(-dM * 2.85) * flickM * 1.10 * boost;

    //  Warm amber-orange radial torchlight color blending
    vec3 warmCore = vec3(1.0, 0.72, 0.30);
    vec3 warmEdge = vec3(0.92, 0.30, 0.06);
    float totalLight = lightL + lightR + lightM;

    vec3 lightColor = mix(warmEdge, warmCore, clamp(totalLight * 0.55, 0.0, 1.0));
    vec3 ambientCrypt = vec3(0.035, 0.032, 0.055);
    vec3 col = stone * (ambientCrypt + lightColor * totalLight * 1.65);

    //  Soft incandescent halo right around each candle flame
    col += vec3(1.0, 0.56, 0.16) * (exp(-dL * 9.0) * flickL + exp(-dR * 9.0) * flickR) * (0.48 + flareBoost * 0.35);
    col += vec3(1.0, 0.64, 0.24) * exp(-dM * 10.5) * flickM * (0.34 + flareBoost * 0.30);

    //  Floating glowing ash and dust motes catching the warm torchlight
    float a1 = ashLayer(uv * vec2(aspect, 1.0), 11.0, 0.34, 4.7);
    float a2 = ashLayer(uv * vec2(aspect, 1.0), 18.0, 0.52, 21.3);
    float ash = (a1 * 0.85 + a2 * 0.55) * clamp(totalLight * 1.35 + 0.15, 0.0, 1.5);
    col += vec3(1.0, 0.74, 0.36) * ash;

    //  Oppressive dark crypt radial vignette
    float vig = 1.0 - smoothstep(0.28, 1.02, length(uv - vec2(0.5, 0.48)) * 1.36);
    col *= (0.28 + 0.72 * vig);

    gl_FragColor = vec4(col, 1.0);
}
`;

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('skullcandle', 'assets/sprites/skullcandle.png');
        this.load.image('skull', 'assets/sprites/skull.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.autoDemo = true;
        this.torchUv = [ 0.5, 0.62 ];
        this.targetTorchUv = [ 0.5, 0.62 ];
        this.flareBoost = 0;
        this.selectedIndex = 0;
        this.menuLabels = [ 'ENTER THE CRYPT', 'LOAD EXPEDITION', 'BESTIARY' ];

        //  Full-screen dark stone masonry & flickering radial torchlight shader
        this.shader = this.add.shader({
            name: 'TitleDungeonTorchlight',
            fragmentSource: frag,
            initialUniforms: {
                resolution: [ 800, 600 ],
                torchUv: [ 0.5, 0.62 ],
                flareBoost: 0
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('torchUv', this.torchUv);
                setUniform('flareBoost', this.flareBoost);
            }
        }, 400, 300, 800, 600);

        //  Carved stone pedestals under the flanking skullcandles
        const stoneDeco = this.add.graphics();
        stoneDeco.fillStyle(0x1b1514, 0.92);
        stoneDeco.lineStyle(2, 0x5c4230, 0.75);
        stoneDeco.fillRect(118, 444, 100, 44);
        stoneDeco.strokeRect(118, 444, 100, 44);
        stoneDeco.fillRect(582, 444, 100, 44);
        stoneDeco.strokeRect(582, 444, 100, 44);

        //  Flanking skullcandle sprites synced with the left/right shader torchlights
        this.leftSkull = this.add.image(168, 392, 'skullcandle').setScale(1.32);
        this.rightSkull = this.add.image(632, 392, 'skullcandle').setScale(1.32).setFlipX(true);

        //  Flickering candle flames and rising sparks atop both skullcandles
        this.leftFlame = this.add.particles(168, 340, 'flares', {
            frame: [ 'yellow', 'red', 'white' ],
            lifespan: { min: 240, max: 480 },
            speedX: { min: -14, max: 14 },
            speedY: { min: -64, max: -28 },
            scale: { start: 0.28, end: 0 },
            alpha: { start: 0.95, end: 0 },
            blendMode: 'ADD',
            frequency: 36
        });

        this.rightFlame = this.add.particles(632, 340, 'flares', {
            frame: [ 'yellow', 'red', 'white' ],
            lifespan: { min: 240, max: 480 },
            speedX: { min: -14, max: 14 },
            speedY: { min: -64, max: -28 },
            scale: { start: 0.28, end: 0 },
            alpha: { start: 0.95, end: 0 },
            blendMode: 'ADD',
            frequency: 36
        });

        this.stokeBurst = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'red', 'white' ],
            lifespan: { min: 320, max: 680 },
            speed: { min: 55, max: 195 },
            scale: { start: 0.26, end: 0 },
            alpha: { start: 1, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Carved gothic 'CRYPT KEEPER' dungeon crawler title
        this.logoContainer = this.add.container(400, 178);

        const titleShadow = this.add.text(4, 6, 'CRYPT KEEPER', {
            fontFamily: 'Georgia, "Times New Roman", serif',
            fontSize: '72px',
            fontStyle: 'bold',
            color: '#110705',
            stroke: '#2c1108',
            strokeThickness: 9
        }).setOrigin(0.5);

        const titleWarmGlow = this.add.text(0, 0, 'CRYPT KEEPER', {
            fontFamily: 'Georgia, "Times New Roman", serif',
            fontSize: '72px',
            fontStyle: 'bold',
            color: '#ff8a2b',
            stroke: '#ff6a14',
            strokeThickness: 12
        }).setOrigin(0.5).setAlpha(0.32);

        const titleMain = this.add.text(0, 0, 'CRYPT KEEPER', {
            fontFamily: 'Georgia, "Times New Roman", serif',
            fontSize: '72px',
            fontStyle: 'bold',
            color: '#f2dec0',
            stroke: '#33170d',
            strokeThickness: 5
        }).setOrigin(0.5);

        const divider = this.add.graphics();
        divider.lineStyle(2, 0xc78946, 0.72);
        divider.lineBetween(-215, 48, -28, 48);
        divider.lineBetween(28, 48, 215, 48);

        const crestSkull = this.add.image(0, 48, 'skull').setScale(1.65).setTint(0xf2d3a8);

        const subtitle = this.add.text(0, 78, 'DESCENT INTO THE CATACOMBS', {
            fontFamily: 'Georgia, "Times New Roman", serif',
            fontSize: '15px',
            fontStyle: 'bold',
            color: '#d9a976',
            stroke: '#160906',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.logoContainer.add([ titleShadow, titleWarmGlow, titleMain, divider, crestSkull, subtitle ]);
        this.titleWarmGlow = titleWarmGlow;

        //  Dungeon crawler menu options
        this.menuItems = [];
        for (let i = 0; i < this.menuLabels.length; i++)
        {
            const item = this.add.text(400, 324 + i * 36, this.menuLabels[i], {
                fontFamily: 'Georgia, "Times New Roman", serif',
                fontSize: '22px',
                fontStyle: 'bold',
                color: '#baa08a',
                stroke: '#120705',
                strokeThickness: 5
            }).setOrigin(0.5);
            this.menuItems.push(item);
        }

        this.menuMarker = this.add.image(272, 324, 'skull').setScale(1.35).setTint(0xffcf70);

        this.promptText = this.add.text(400, 474, 'CLICK OR PRESS SPACE TO FLARE TORCHES', {
            fontFamily: 'Georgia, "Times New Roman", serif',
            fontSize: '17px',
            fontStyle: 'bold',
            color: '#ffcf80',
            stroke: '#180905',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.refreshMenu();

        //  Concise top title and bottom controls hint
        this.add.text(400, 24, 'Dungeon Torchlight Title Screen', {
            fontFamily: 'monospace',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#f7e6ce',
            stroke: '#180a06',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.add.text(400, 572, 'Move Pointer: Sweep Handheld Torch  |  Click / Space: Flare Torches  |  Up/Down: Menu', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#e5c9a8',
            stroke: '#120705',
            strokeThickness: 3
        }).setOrigin(0.5);

        //  Interactive pointer and keyboard input
        this.input.on('pointermove', (pointer) =>
        {
            this.autoDemo = false;
            this.targetTorchUv[0] = Phaser.Math.Clamp(pointer.x / 800, 0.05, 0.95);
            this.targetTorchUv[1] = Phaser.Math.Clamp(1 - (pointer.y / 600), 0.05, 0.95);
        });

        this.input.on('pointerdown', (pointer) =>
        {
            this.autoDemo = false;
            this.flareTorches(pointer.x, pointer.y);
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
        this.spaceKey.on('down', () => this.flareTorches(400, 324));
        this.enterKey.on('down', () => this.flareTorches(400, 324));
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
            this.menuItems[i].setColor(active ? '#ffe19e' : '#a88d77');
            this.menuItems[i].setScale(active ? 1.07 : 1.0);
        }

        this.menuMarker.setY(324 + this.selectedIndex * 36);
    }

    flareTorches (x, y)
    {
        this.flareBoost = 1.0;
        this.stokeBurst.explode(16, 168, 340);
        this.stokeBurst.explode(16, 632, 340);
        this.stokeBurst.explode(14, x, y);
    }

    update (time, delta)
    {
        const dt = Math.min(delta / 1000, 0.05);
        const sec = time * 0.001;

        this.flareBoost = Math.max(0, this.flareBoost - dt * 0.95);

        //  Auto-demo sweeps a warm handheld torch across the carved dungeon title
        if (this.autoDemo)
        {
            this.targetTorchUv[0] = 0.5 + Math.sin(sec * 0.68) * 0.27;
            this.targetTorchUv[1] = 0.64 + Math.cos(sec * 0.92) * 0.14;
        }

        this.torchUv[0] = Phaser.Math.Linear(this.torchUv[0], this.targetTorchUv[0], Math.min(1, dt * 6));
        this.torchUv[1] = Phaser.Math.Linear(this.torchUv[1], this.targetTorchUv[1], Math.min(1, dt * 6));

        //  Sync subtle torchlight flicker onto the title glow and prompt
        const flicker = 0.24 + 0.10 * Math.sin(sec * 9.2) + 0.06 * Math.cos(sec * 16.4);
        this.titleWarmGlow.setAlpha(flicker + this.flareBoost * 0.28);
        this.menuMarker.x = 272 + Math.sin(sec * 4.2) * 3;
        this.promptText.setAlpha(0.58 + 0.42 * Math.sin(sec * 3.6));
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#0e0706',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
