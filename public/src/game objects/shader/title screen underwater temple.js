const frag = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform float time;
uniform vec2 resolution;
uniform vec2 pointerUv;
uniform vec2 rippleUv;
uniform float rippleAge;

varying vec2 outTexCoord;

//  Classic iterative sine interference water caustics adapted from public GLSL shaders (Dave Hoskins / Joltz0r)
float waterCaustic (vec2 uv, float t)
{
    vec2 p = mod(uv * 6.2831853, 6.2831853) - 250.0;
    vec2 i = p;
    float c = 1.0;
    float inten = 0.005;

    for (int n = 0; n < 5; n++)
    {
        float fn = float(n + 1);
        float nt = t * (1.0 - (3.5 / fn));
        i = p + vec2(cos(nt - i.x) + sin(nt + i.y), sin(nt - i.y) + cos(nt + i.x));
        c += 1.0 / length(vec2(p.x / (sin(i.x + nt) / inten), p.y / (cos(i.y + nt) / inten)));
    }

    c /= 5.0;
    c = 1.17 - pow(c, 1.4);
    return clamp(pow(abs(c), 8.0), 0.0, 1.0);
}

//  Procedural sunken temple pillars & ruins silhouette in the deep distance
float templeMask (vec2 uv)
{
    float floorH = 0.14 + 0.025 * sin(uv.x * 11.0 + 0.5) + 0.015 * cos(uv.x * 23.0);
    float mask = step(uv.y, floorH);

    //  Left and right ruined marble columns
    float col1 = step(abs(uv.x - 0.14), 0.032) * step(uv.y, 0.56);
    float col2 = step(abs(uv.x - 0.24), 0.024) * step(uv.y, 0.44);
    float col3 = step(abs(uv.x - 0.76), 0.024) * step(uv.y, 0.48);
    float col4 = step(abs(uv.x - 0.86), 0.032) * step(uv.y, 0.58);

    //  Broken temple lintels atop outer columns
    float lintelL = step(abs(uv.x - 0.19), 0.095) * step(0.54, uv.y) * step(uv.y, 0.585);
    float lintelR = step(abs(uv.x - 0.81), 0.095) * step(0.56, uv.y) * step(uv.y, 0.605);

    //  Sunken central altar steps
    float steps1 = step(abs(uv.x - 0.5), 0.24) * step(uv.y, 0.19);
    float steps2 = step(abs(uv.x - 0.5), 0.16) * step(uv.y, 0.23);

    return clamp(mask + col1 + col2 + col3 + col4 + lintelL + lintelR + steps1 + steps2, 0.0, 1.0);
}

void main ()
{
    vec2 uv = outTexCoord;
    float aspect = resolution.x / resolution.y;

    //  Gentle underwater refractive wave distortion
    vec2 refracted = uv;
    refracted.x += sin(uv.y * 12.0 + time * 1.4) * 0.005;
    refracted.y += cos(uv.x * 10.0 - time * 1.1) * 0.004;

    //  Ocean depth color gradient from sunlit turquoise surface to abyssal indigo
    vec3 abyssCol = vec3(0.015, 0.07, 0.16);
    vec3 midOcean = vec3(0.04, 0.28, 0.46);
    vec3 sunlitTop = vec3(0.18, 0.72, 0.82);

    vec3 col = mix(abyssCol, midOcean, smoothstep(0.05, 0.58, refracted.y));
    col = mix(col, sunlitTop, smoothstep(0.55, 1.0, refracted.y));

    //  Diagonal volumetric sunbeams swaying from the rippled ocean surface
    float rayTilt = (pointerUv.x - 0.5) * 0.45;
    float rayCoord = (uv.x - 0.5) * aspect + (1.0 - uv.y) * (0.42 + rayTilt);
    float rays = 0.0;
    rays += pow(0.5 + 0.5 * sin(rayCoord * 7.5 + time * 0.65), 4.0) * 0.42;
    rays += pow(0.5 + 0.5 * sin(rayCoord * 13.0 - time * 0.48 + 1.4), 5.0) * 0.30;
    rays += pow(0.5 + 0.5 * sin(rayCoord * 4.2 + time * 0.35 + 2.7), 3.0) * 0.28;
    float rayFade = smoothstep(0.08, 0.96, uv.y) * (1.0 - smoothstep(0.45, 0.95, abs(uv.x - 0.5) * 1.5));
    col += vec3(0.42, 0.92, 0.98) * rays * rayFade * 0.62;

    //  Shimmering underwater caustics network
    float caust1 = waterCaustic(refracted * vec2(aspect, 1.0) * 0.85, time * 0.52);
    float caust2 = waterCaustic(refracted * vec2(aspect, 1.0) * 1.35 + vec2(0.37, 0.21), time * 0.38);
    float caust = caust1 * 0.75 + caust2 * 0.45;
    float caustMask = smoothstep(0.08, 0.92, uv.y);
    col += vec3(0.40, 0.95, 1.0) * caust * (0.24 + 0.42 * caustMask);

    //  Submerged ancient temple ruins silhouetted in deep water haze
    float temple = templeMask(refracted);
    if (temple > 0.5)
    {
        vec3 ruinCol = mix(vec3(0.012, 0.05, 0.11), vec3(0.05, 0.20, 0.30), uv.y * 0.9);
        //  Dappled caustics catching the sunken marble edges
        ruinCol += vec3(0.18, 0.64, 0.74) * caust * 0.38;
        col = mix(col, ruinCol, 0.82);
    }

    //  Interactive expanding underwater shock-ripple when clicking
    if (rippleAge < 2.2)
    {
        float rd = length((uv - rippleUv) * vec2(aspect, 1.0));
        float waveRadius = rippleAge * 0.45;
        float ring = exp(-abs(rd - waveRadius) * 26.0) * (1.0 - rippleAge / 2.2);
        col += vec3(0.55, 0.98, 1.0) * ring * 0.65;
    }

    //  Sunlit surface shimmer crest at the very top
    float surfaceGlow = exp(-(1.0 - uv.y) * 14.0) * (0.75 + 0.25 * sin(uv.x * 22.0 + time * 2.5));
    col += vec3(0.65, 0.98, 1.0) * surfaceGlow * 0.55;

    //  Deep oceanic vignette
    float vig = 1.0 - smoothstep(0.40, 1.08, length(uv - vec2(0.5, 0.52)) * 1.28);
    col *= (0.58 + 0.42 * vig);

    gl_FragColor = vec4(col, 1.0);
}
`;

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.spritesheet('fish', 'assets/sprites/fish-136x80.png', { frameWidth: 136, frameHeight: 80 });
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.autoDemo = true;
        this.pointerUv = [ 0.5, 0.75 ];
        this.targetPointerUv = [ 0.5, 0.75 ];
        this.rippleUv = [ 0.5, 0.5 ];
        this.rippleAge = 3.0;

        //  Full-screen sunlit underwater caustics & volumetric rays shader
        this.shader = this.add.shader({
            name: 'TitleUnderwaterTemple',
            fragmentSource: frag,
            initialUniforms: {
                resolution: [ 800, 600 ],
                pointerUv: [ 0.5, 0.75 ],
                rippleUv: [ 0.5, 0.5 ],
                rippleAge: 3.0
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('pointerUv', this.pointerUv);
                setUniform('rippleUv', this.rippleUv);
                setUniform('rippleAge', this.rippleAge);
            }
        }, 400, 300, 800, 600);

        //  Ambient rising underwater bubble streams
        this.bubbles = this.add.particles(400, 605, 'flares', {
            frame: [ 'white', 'blue' ],
            x: { min: -360, max: 360 },
            lifespan: { min: 2800, max: 5200 },
            speedX: { min: -14, max: 14 },
            speedY: { min: -92, max: -42 },
            scale: { start: 0.14, end: 0.04 },
            alpha: { start: 0.52, end: 0 },
            blendMode: 'ADD',
            frequency: 95
        });

        this.rippleBubbles = this.add.particles(0, 0, 'flares', {
            frame: [ 'white', 'blue' ],
            lifespan: { min: 700, max: 1500 },
            speedX: { min: -65, max: 65 },
            speedY: { min: -135, max: -40 },
            scale: { start: 0.22, end: 0.03 },
            alpha: { start: 0.78, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Swimming fish-136x80 silhouettes across 3 depth layers (all 3 frames face RIGHT)
        this.school = [];
        const fishDefs = [
            { x: 110, y: 122, vx: 42, scale: 0.42, frame: 0, tint: 0x0b354d, alpha: 0.55, amp: 10, phase: 0.3 },
            { x: 650, y: 158, vx: -48, scale: 0.46, frame: 1, tint: 0x0a3047, alpha: 0.58, amp: 12, phase: 1.8 },
            { x: 280, y: 318, vx: 58, scale: 0.56, frame: 2, tint: 0x0c425e, alpha: 0.70, amp: 14, phase: 3.1 },
            { x: 560, y: 356, vx: -64, scale: 0.62, frame: 0, tint: 0x093a54, alpha: 0.74, amp: 13, phase: 4.5 },
            { x: 165, y: 420, vx: 72, scale: 0.70, frame: 1, tint: 0x06293d, alpha: 0.82, amp: 15, phase: 0.9 },
            { x: 690, y: 468, vx: -78, scale: 0.76, frame: 2, tint: 0x052233, alpha: 0.86, amp: 14, phase: 2.4 },
            { x: 420, y: 505, vx: 54, scale: 0.52, frame: 0, tint: 0x093b52, alpha: 0.68, amp: 11, phase: 5.2 },
            { x: 75, y: 266, vx: 38, scale: 0.38, frame: 2, tint: 0x0e4461, alpha: 0.50, amp: 9, phase: 3.9 }
        ];

        for (let i = 0; i < fishDefs.length; i++)
        {
            const f = fishDefs[i];
            const sprite = this.add.image(f.x, f.y, 'fish', f.frame)
                .setScale(f.scale)
                .setTint(f.tint)
                .setTintMode(Phaser.TintModes.FILL)
                .setAlpha(f.alpha)
                .setFlipX(f.vx < 0);

            this.school.push({
                sprite,
                baseY: f.y,
                vx: f.vx,
                boost: 1,
                amp: f.amp,
                phase: f.phase
            });
        }

        //  Bobbing 'ABYSSAL DEPTHS' ocean adventure logo
        this.logoContainer = this.add.container(400, 210);

        const titleShadow = this.add.text(3, 6, 'ABYSSAL DEPTHS', {
            fontFamily: 'Georgia, "Times New Roman", serif',
            fontSize: '66px',
            fontStyle: 'bold',
            color: '#031526',
            stroke: '#062c44',
            strokeThickness: 9
        }).setOrigin(0.5);

        const titleGlow = this.add.text(0, 0, 'ABYSSAL DEPTHS', {
            fontFamily: 'Georgia, "Times New Roman", serif',
            fontSize: '66px',
            fontStyle: 'bold',
            color: '#4ef8ff',
            stroke: '#26d4e6',
            strokeThickness: 12
        }).setOrigin(0.5).setAlpha(0.32);

        const titleMain = this.add.text(0, 0, 'ABYSSAL DEPTHS', {
            fontFamily: 'Georgia, "Times New Roman", serif',
            fontSize: '66px',
            fontStyle: 'bold',
            color: '#dffeff',
            stroke: '#0a3a54',
            strokeThickness: 5
        }).setOrigin(0.5);

        const ornament = this.add.graphics();
        ornament.lineStyle(2, 0x73f4ff, 0.72);
        ornament.lineBetween(-210, 44, 210, 44);
        ornament.fillStyle(0x9ffaff, 0.85);
        ornament.fillCircle(0, 44, 5);

        const subtitle = this.add.text(0, 68, 'TEMPLE OF THE SUNKEN TIDE', {
            fontFamily: 'Georgia, "Times New Roman", serif',
            fontSize: '16px',
            fontStyle: 'bold',
            color: '#9cf4ff',
            stroke: '#052236',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.logoContainer.add([ titleShadow, titleGlow, titleMain, ornament, subtitle ]);
        this.titleGlow = titleGlow;

        //  Pulsing ocean adventure start prompt
        this.promptText = this.add.text(400, 438, 'CLICK TO DIVE  /  PRESS SPACE', {
            fontFamily: 'Georgia, "Times New Roman", serif',
            fontSize: '22px',
            fontStyle: 'bold',
            color: '#c9fcff',
            stroke: '#042236',
            strokeThickness: 5
        }).setOrigin(0.5);

        //  Concise top title and bottom controls hint
        this.add.text(400, 24, 'Underwater Temple Title Screen', {
            fontFamily: 'monospace',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#e8feff',
            stroke: '#052236',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.add.text(400, 572, 'Move Pointer: Sway Sunbeams  |  Click / Space: Trigger Caustic Ripple & Bubble Burst', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#bceeff',
            stroke: '#041c2c',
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
            this.triggerDiveRipple(pointer.x, pointer.y);
        });

        this.spaceKey = this.input.keyboard.addKey('SPACE');
        this.spaceKey.on('down', () =>
        {
            this.autoDemo = false;
            this.triggerDiveRipple(400, 320);
        });
    }

    triggerDiveRipple (x, y)
    {
        this.rippleUv[0] = x / 800;
        this.rippleUv[1] = 1 - (y / 600);
        this.rippleAge = 0.0;
        this.rippleBubbles.explode(20, x, y);

        //  Playfully startle nearby fish silhouettes so they dart faster
        for (let i = 0; i < this.school.length; i++)
        {
            const f = this.school[i];
            const dist = Phaser.Math.Distance.Between(x, y, f.sprite.x, f.sprite.y);
            if (dist < 260)
            {
                f.boost = 2.6;
            }
        }
    }

    update (time, delta)
    {
        const dt = Math.min(delta / 1000, 0.05);
        const sec = time * 0.001;

        this.rippleAge = Math.min(this.rippleAge + dt, 3.0);

        if (this.autoDemo)
        {
            this.targetPointerUv[0] = 0.5 + Math.sin(sec * 0.55) * 0.30;
            this.targetPointerUv[1] = 0.78;
        }

        this.pointerUv[0] = Phaser.Math.Linear(this.pointerUv[0], this.targetPointerUv[0], Math.min(1, dt * 3.5));
        this.pointerUv[1] = Phaser.Math.Linear(this.pointerUv[1], this.targetPointerUv[1], Math.min(1, dt * 3.5));

        //  Swim fish silhouettes smoothly across the underwater temple
        for (let i = 0; i < this.school.length; i++)
        {
            const f = this.school[i];
            f.boost = Phaser.Math.Linear(f.boost, 1.0, Math.min(1, dt * 2.2));
            f.sprite.x += f.vx * f.boost * dt;
            f.sprite.y = f.baseY + Math.sin(sec * 1.9 + f.phase) * f.amp;
            f.sprite.setRotation(Math.cos(sec * 1.9 + f.phase) * 0.06 * (f.vx >= 0 ? 1 : -1));

            if (f.vx > 0 && f.sprite.x > 890)
            {
                f.sprite.x = -90;
            }
            else if (f.vx < 0 && f.sprite.x < -90)
            {
                f.sprite.x = 890;
            }
        }

        //  Buoyant underwater bobbing on the title logo and prompt
        this.logoContainer.y = 210 + Math.sin(sec * 1.65) * 9;
        this.logoContainer.setRotation(Math.sin(sec * 0.95) * 0.015);
        this.titleGlow.setAlpha(0.24 + 0.16 * Math.sin(sec * 2.8));
        this.promptText.setAlpha(0.58 + 0.42 * Math.sin(sec * 3.4));
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#031526',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
