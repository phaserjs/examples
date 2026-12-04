//  Domain-warped organic wood-grain & marble procedural shader rendered live to
//  a reusable WebGL texture via shader.setRenderToTexture('procWood').
//  Domain warping technique (fbm(p + fbm(p + ...))) inspired by Inigo Quilez (IQ).
const woodGrainFrag = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform float time;
uniform vec2 resolution;
uniform vec2 warpCenter;
uniform float ringDensity;
uniform float warpStrength;
uniform float materialMode;

varying vec2 outTexCoord;

//  Deterministic 2D hash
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

//  4-octave rotated FBM for organic grain and mineral veining
float fbm (vec2 p)
{
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);

    for (int i = 0; i < 4; i++)
    {
        v += a * noise2d(p);
        p = rot * p * 2.02 + vec2(11.7, 19.3);
        a *= 0.5;
    }

    return v;
}

void main ()
{
    vec2 uv = outTexCoord;
    vec2 centered = (uv - warpCenter) * vec2(1.0, 1.25);

    //  Slow living drift so the live render-to-texture updates continuously on all sprites
    float drift = time * 0.16;

    //  Two-stage IQ domain warp for natural knots, burl curls, and marble veins
    vec2 q = vec2(
        fbm(centered * 2.8 + vec2(0.0, drift)),
        fbm(centered * 2.8 + vec2(5.2, 1.3 - drift * 0.7))
    );

    vec2 r = vec2(
        fbm(centered * 3.4 + 2.2 * q * warpStrength + vec2(1.7, 9.2 + drift * 0.5)),
        fbm(centered * 3.4 + 2.2 * q * warpStrength + vec2(8.3, 2.8 - drift * 0.4))
    );

    //  Anisotropic concentric wood rings distorted by domain warp
    vec2 grainCoord = centered * vec2(1.65, 0.85) + (r - 0.5) * 0.72 * warpStrength;
    float radial = length(grainCoord) * ringDensity;
    float ringWave = radial + (q.x - 0.5) * 2.2 + (r.y - 0.5) * 1.4;
    float rings = fract(ringWave);

    //  Sharpen latewood / earlywood transition for realistic annual growth rings
    float growthRing = smoothstep(0.0, 0.22, rings) * (1.0 - smoothstep(0.62, 0.98, rings));
    float darkBarkLine = 1.0 - smoothstep(0.0, 0.16, min(rings, 1.0 - rings));

    //  Fine longitudinal wood fibers & pores
    float fineFibers = noise2d(vec2(uv.x * 90.0 + r.x * 12.0, uv.y * 16.0 + q.y * 4.0));
    float satinSheen = 0.88 + 0.12 * sin(uv.x * 3.14159 + uv.y * 2.0 + r.x * 2.5);

    vec3 col = vec3(0.0, 0.0, 0.0);

    if (materialMode < 0.5)
    {
        //  0: Golden Oak wood grain
        vec3 earlyWood = vec3(0.84, 0.62, 0.34);
        vec3 lateWood = vec3(0.56, 0.32, 0.14);
        vec3 deepGrain = vec3(0.26, 0.12, 0.04);

        col = mix(lateWood, earlyWood, growthRing);
        col = mix(col, deepGrain, darkBarkLine * 0.65);
        col *= 0.88 + 0.22 * fineFibers;
        col *= satinSheen;
    }
    else if (materialMode < 1.5)
    {
        //  1: Redwood Burl with rich mahogany swirls
        float burlRing = 0.5 + 0.5 * sin(ringWave * 6.2831 + fbm(centered * 6.0 + r * 3.0) * 5.0);
        vec3 lightCedar = vec3(0.76, 0.34, 0.18);
        vec3 richMahogany = vec3(0.42, 0.11, 0.07);
        vec3 darkKnot = vec3(0.16, 0.04, 0.03);

        col = mix(richMahogany, lightCedar, smoothstep(0.18, 0.84, burlRing));
        col = mix(col, darkKnot, smoothstep(0.58, 0.92, r.x * (1.0 - burlRing * 0.5)));
        col *= 0.90 + 0.20 * fineFibers;
        col *= satinSheen;
    }
    else if (materialMode < 2.5)
    {
        //  2: Carrara Marble with sinuous slate & gold mineral veins
        float veinField = abs(sin((centered.x * 2.2 + centered.y * 1.4) * ringDensity * 0.42 + (q.x * 2.8 + r.y * 3.4) * warpStrength));
        float mainVein = pow(1.0 - veinField, 5.0);
        float fineVein = pow(1.0 - abs(sin((centered.y * 3.6 - centered.x * 1.8) * 2.0 + r.x * 6.5)), 9.0);

        vec3 ivory = vec3(0.94, 0.93, 0.90);
        vec3 pearlGray = vec3(0.76, 0.78, 0.82);
        vec3 slateVein = vec3(0.28, 0.32, 0.40);
        vec3 goldFleck = vec3(0.86, 0.68, 0.32);

        col = mix(pearlGray, ivory, smoothstep(0.20, 0.78, q.y * 0.7 + r.x * 0.3));
        col = mix(col, slateVein, clamp(mainVein * 0.85, 0.0, 1.0));
        col = mix(col, goldFleck, clamp(fineVein * 0.70, 0.0, 1.0));
        col *= 0.94 + 0.08 * satinSheen;
    }
    else
    {
        //  3: Banded Emerald Malachite mineral rings
        float band = 0.5 + 0.5 * sin(ringWave * 6.2831 * 0.95);
        float bandSharp = smoothstep(0.12, 0.88, band);
        float deepRibbon = 1.0 - smoothstep(0.0, 0.18, abs(band - 0.5));

        vec3 brightJade = vec3(0.18, 0.82, 0.56);
        vec3 emerald = vec3(0.05, 0.46, 0.32);
        vec3 forestDark = vec3(0.02, 0.16, 0.14);

        col = mix(emerald, brightJade, bandSharp);
        col = mix(col, forestDark, deepRibbon * 0.78 + darkBarkLine * 0.35);
        col += vec3(0.10, 0.24, 0.18) * pow(satinSheen, 4.0) * 0.45;
    }

    //  Subtle warm studio vignette on the texture face for crisp depth on crates
    vec2 edge = min(uv, 1.0 - uv);
    float bevelEdge = smoothstep(0.0, 0.045, min(edge.x, edge.y));
    col *= 0.78 + 0.22 * bevelEdge;

    gl_FragColor = vec4(col, 1.0);
}
`;

class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.materials = [
            { mode: 0.0, label: 'GOLDEN OAK' },
            { mode: 1.0, label: 'REDWOOD BURL' },
            { mode: 2.0, label: 'CARRARA MARBLE' },
            { mode: 3.0, label: 'EMERALD MALACHITE' }
        ];
        this.materialIndex = 0;
        this.ringDensity = 6.4;
        this.warpStrength = 1.15;
        this.warpCenter = { x: 0.46, y: 0.52 };
        this.spinSpeed = 0.55;
        this.pointerActive = false;
        this.orbitCrates = [];
        this.cornerSpinners = [];
    }

    preload ()
    {
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  1. Create the offscreen procedural wood/marble shader and render it to texture 'procWood'
        //  Because it sits on the display list, Phaser automatically updates 'procWood' every frame.
        this.woodShader = this.add.shader({
            name: 'ProceduralWoodGrainShader',
            fragmentSource: woodGrainFrag,
            initialUniforms: {
                time: 0.0,
                resolution: [ 256, 256 ],
                warpCenter: [ 0.46, 0.52 ],
                ringDensity: 6.4,
                warpStrength: 1.15,
                materialMode: 0.0
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('warpCenter', [ this.warpCenter.x, this.warpCenter.y ]);
                setUniform('ringDensity', this.ringDensity);
                setUniform('warpStrength', this.warpStrength);
                setUniform('materialMode', this.materials[this.materialIndex].mode);
            }
        }, 0, 0, 256, 256);

        this.woodShader.setRenderToTexture('procWood');

        //  2. Warm dark walnut workshop backdrop with subtle radial spotlight
        const bg = this.add.graphics().setDepth(0);
        bg.fillGradientStyle(0x201611, 0x201611, 0x100a08, 0x100a08, 1);
        bg.fillRect(0, 0, 800, 600);

        bg.fillStyle(0x52341c, 0.22);
        bg.fillCircle(400, 300, 250);
        bg.fillStyle(0x88562b, 0.10);
        bg.fillCircle(400, 300, 155);

        //  Subtle workshop orbital guide ring
        bg.lineStyle(1, 0xc9965c, 0.16);
        bg.strokeEllipse(400, 300, 420, 260);

        //  3. Center hero crafted wooden crate textured live by 'procWood'
        this.heroShadow = this.add.ellipse(400, 412, 168, 34, 0x050201, 0.48).setDepth(4);
        this.heroCrate = this.createTexturedCrate(400, 298, 156, true).setDepth(12);

        //  4. Four orbiting spinning crates all sharing the single live 'procWood' texture
        for (let i = 0; i < 4; i++)
        {
            const angle = (i / 4) * Math.PI * 2 + 0.4;
            const crate = this.createTexturedCrate(400, 300, 74, false).setDepth(10);

            this.orbitCrates.push({
                container: crate,
                angle: angle,
                selfSpin: (i % 2 === 0 ? 1 : -1) * (0.95 + i * 0.18),
                orbitSpeed: 0.48
            });
        }

        //  5. Top-left live RTT texture monitor showing the raw 'procWood' output directly
        const previewFrame = this.add.graphics().setDepth(8);
        previewFrame.fillStyle(0x0c0705, 0.82);
        previewFrame.fillRoundedRect(24, 90, 108, 126, 8);
        previewFrame.lineStyle(2, 0xc79558, 0.72);
        previewFrame.strokeRoundedRect(24, 90, 108, 126, 8);

        this.add.image(78, 146, 'procWood')
            .setDisplaySize(86, 86)
            .setDepth(9);

        this.add.text(78, 204, 'RTT: procWood', {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#f3d2a4'
        }).setOrigin(0.5).setDepth(10);

        //  6. Corner showcase rotating sprites also textured live by 'procWood'
        const topRightTile = this.add.image(722, 148, 'procWood')
            .setDisplaySize(76, 76)
            .setDepth(9);
        const topRightBorder = this.add.rectangle(722, 148, 82, 82)
            .setStrokeStyle(2, 0xd8a86a, 0.85)
            .setDepth(10);

        const bottomLeftTile = this.add.image(78, 448, 'procWood')
            .setDisplaySize(72, 72)
            .setDepth(9);
        const bottomLeftBorder = this.add.rectangle(78, 448, 78, 78)
            .setStrokeStyle(2, 0xd8a86a, 0.85)
            .setDepth(10);

        const bottomRightCrate = this.createTexturedCrate(722, 448, 74, false).setDepth(10);

        this.cornerSpinners.push(
            { obj: topRightTile, companion: topRightBorder, speed: 0.75 },
            { obj: bottomLeftTile, companion: bottomLeftBorder, speed: -0.88 },
            { obj: bottomRightCrate, companion: null, speed: 0.62 }
        );

        //  Sparkle burst when cycling materials
        this.switchBurst = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white' ],
            speed: { min: 65, max: 185 },
            scale: { start: 0.24, end: 0 },
            alpha: { start: 0.9, end: 0 },
            lifespan: 450,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(22);

        //  Pointer shifts wood knot focal point and domain-warp turbulence in real time
        this.input.on('pointermove', (pointer) =>
        {
            this.pointerActive = true;
            this.targetWarpX = Phaser.Math.Clamp(pointer.x / 800, 0.12, 0.88);
            this.targetWarpY = Phaser.Math.Clamp(1 - pointer.y / 600, 0.12, 0.88);
        });

        this.input.on('pointerdown', () =>
        {
            this.cycleMaterial();
        });

        //  Keyboard controls
        this.spaceKey = this.input.keyboard.addKey('SPACE');
        this.spaceKey.on('down', () => this.cycleMaterial());

        this.resetKey = this.input.keyboard.addKey('R');
        this.resetKey.on('down', () =>
        {
            this.materialIndex = 0;
            this.ringDensity = 6.4;
            this.warpStrength = 1.15;
            this.spinSpeed = 0.55;
            this.pointerActive = false;
            this.materialText.setText('STYLE: ' + this.materials[0].label);
        });

        this.keys = this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT');

        //  HUD
        this.add.text(400, 24, 'PROCEDURAL WOODEN RINGS GRAIN', {
            fontFamily: 'monospace',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#ffebd0',
            stroke: '#160b06',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(30);

        this.materialText = this.add.text(782, 24, 'STYLE: GOLDEN OAK', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#f2be78',
            stroke: '#160b06',
            strokeThickness: 3
        }).setOrigin(1, 0.5).setDepth(30);

        this.add.text(400, 572, 'Move pointer to warp grain • Click / SPACE cycle material • W/S ring density', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#e8c8a2',
            stroke: '#160b06',
            strokeThickness: 3
        }).setOrigin(0.5).setDepth(30);
    }

    createTexturedCrate (x, y, size, isHero)
    {
        const container = this.add.container(x, y);
        const half = size * 0.5;
        const border = Math.max(8, Math.round(size * 0.11));

        //  Base wooden slab using the live procedural 'procWood' render-to-texture
        const slab = this.add.image(0, 0, 'procWood')
            .setDisplaySize(size, size);

        //  Crafted plank framing, diagonal brace, bevel shadows, and brass/iron rivets
        const trim = this.add.graphics();

        //  Subtle horizontal plank seam lines
        trim.lineStyle(1.5, 0x1c0d05, 0.45);
        trim.lineBetween(-half + border, -half * 0.32, half - border, -half * 0.32);
        trim.lineBetween(-half + border, half * 0.32, half - border, half * 0.32);

        //  Diagonal brace strip tinted softly over the wood grain
        trim.lineStyle(isHero ? 14 : 8, 0x2a1408, 0.36);
        trim.lineBetween(-half + border, half - border, half - border, -half + border);
        trim.lineStyle(isHero ? 10 : 5, 0xe8b878, 0.22);
        trim.lineBetween(-half + border, half - border, half - border, -half + border);

        //  Outer perimeter frame bevel
        trim.lineStyle(border, 0x2b1509, 0.52);
        trim.strokeRect(-half + border * 0.5, -half + border * 0.5, size - border, size - border);

        trim.lineStyle(2, 0xf2c98e, 0.62);
        trim.strokeRect(-half + 1, -half + 1, size - 2, size - 2);

        trim.lineStyle(2, 0x120804, 0.72);
        trim.strokeRect(-half + border, -half + border, size - border * 2, size - border * 2);

        //  Corner metal rivets
        const inset = half - border * 0.55;
        const rivetR = isHero ? 4 : 2.5;
        const corners = [
            [ -inset, -inset ],
            [ inset, -inset ],
            [ -inset, inset ],
            [ inset, inset ]
        ];

        for (let i = 0; i < corners.length; i++)
        {
            const cx = corners[i][0];
            const cy = corners[i][1];
            trim.fillStyle(0x1b1410, 0.9);
            trim.fillCircle(cx + 1, cy + 1, rivetR);
            trim.fillStyle(0xe5c387, 0.95);
            trim.fillCircle(cx, cy, rivetR);
        }

        container.add([ slab, trim ]);

        return container;
    }

    cycleMaterial ()
    {
        this.materialIndex = (this.materialIndex + 1) % this.materials.length;
        this.materialText.setText('STYLE: ' + this.materials[this.materialIndex].label);
        this.switchBurst.explode(18, 400, 298);
    }

    update (time, delta)
    {
        const dt = Math.min(delta / 1000, 0.05);
        const t = time * 0.001;

        //  Adjust ring density (W/S or UP/DOWN) and rotation speed (A/D or LEFT/RIGHT)
        if (this.keys.W.isDown || this.keys.UP.isDown)
        {
            this.ringDensity = Phaser.Math.Clamp(this.ringDensity + dt * 4.5, 2.5, 14.0);
        }
        else if (this.keys.S.isDown || this.keys.DOWN.isDown)
        {
            this.ringDensity = Phaser.Math.Clamp(this.ringDensity - dt * 4.5, 2.5, 14.0);
        }

        if (this.keys.D.isDown || this.keys.RIGHT.isDown)
        {
            this.spinSpeed = Phaser.Math.Clamp(this.spinSpeed + dt * 1.1, -2.0, 2.0);
        }
        else if (this.keys.A.isDown || this.keys.LEFT.isDown)
        {
            this.spinSpeed = Phaser.Math.Clamp(this.spinSpeed - dt * 1.1, -2.0, 2.0);
        }

        //  Smoothly shift domain-warp knot center via pointer or gentle auto-demo sway
        if (this.pointerActive)
        {
            this.warpCenter.x = Phaser.Math.Linear(this.warpCenter.x, this.targetWarpX, Math.min(1, dt * 6));
            this.warpCenter.y = Phaser.Math.Linear(this.warpCenter.y, this.targetWarpY, Math.min(1, dt * 6));
            this.warpStrength = 0.95 + Math.hypot(this.warpCenter.x - 0.5, this.warpCenter.y - 0.5) * 1.1;
        }
        else
        {
            this.warpCenter.x = 0.5 + Math.cos(t * 0.65) * 0.16;
            this.warpCenter.y = 0.5 + Math.sin(t * 0.50) * 0.14;
            this.warpStrength = 1.12 + Math.sin(t * 0.9) * 0.22;
        }

        //  Rotate center hero crate with gentle hover bob
        this.heroCrate.rotation += dt * 0.42 * this.spinSpeed;
        this.heroCrate.y = 298 + Math.sin(t * 2.1) * 7;
        const heroPulse = 1.0 + Math.sin(t * 2.1) * 0.03;
        this.heroCrate.setScale(heroPulse);
        this.heroShadow.setScale(1.0 - Math.sin(t * 2.1) * 0.08);

        //  Update orbiting rotating crates
        for (let i = 0; i < this.orbitCrates.length; i++)
        {
            const item = this.orbitCrates[i];
            item.angle += item.orbitSpeed * this.spinSpeed * dt;

            const x = 400 + Math.cos(item.angle) * 206;
            const y = 298 + Math.sin(item.angle) * 124;
            const depthNorm = Math.sin(item.angle);

            item.container.setPosition(x, y);
            item.container.rotation += item.selfSpin * dt;
            item.container.setScale(0.86 + (depthNorm + 1) * 0.12);
            item.container.setDepth(depthNorm >= 0 ? 15 + i : 6 + i);
        }

        //  Rotate corner showcase sprites sharing 'procWood'
        for (let i = 0; i < this.cornerSpinners.length; i++)
        {
            const sp = this.cornerSpinners[i];
            sp.obj.rotation += sp.speed * dt;

            if (sp.companion)
            {
                sp.companion.rotation = sp.obj.rotation;
            }
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#160e0a',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
