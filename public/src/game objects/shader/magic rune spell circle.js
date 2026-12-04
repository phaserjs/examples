class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.schools = [
            { name: 'Arcane Azure', index: 0.0, orbTint: 0x62d4ff, flare: 'blue' },
            { name: 'Solar Sanctum', index: 1.0, orbTint: 0xffd666, flare: 'yellow' },
            { name: 'Crimson Ritual', index: 2.0, orbTint: 0xff5a7a, flare: 'red' }
        ];
        this.schoolIndex = 0;
        this.charge = 0.85;
        this.castCooldown = 0.55;
        this.targetOrbOffsetX = 0.0;
        this.targetOrbOffsetY = 0.0;
        this.orbOffsetX = 0.0;
        this.orbOffsetY = 0.0;
        this.runeShader = null;
        this.knight = null;
        this.orb = null;
        this.orbHalo = null;
        this.ambientSparks = null;
        this.castBurst = null;
        this.schoolText = null;
    }

    preload ()
    {
        this.load.image('bg', 'assets/skies/cavern1.png');
        this.load.image('orbBlue', 'assets/sprites/orb-blue.png');
        this.load.atlas('knight', 'assets/animations/knight.png', 'assets/animations/knight.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Mystic stone sanctum backdrop tinted deep arcane indigo
        this.add.image(400, 300, 'bg').setDisplaySize(800, 600).setTint(0x231d47);

        //  Soft stone floor shadow and ambient arcane light pool under the circle
        const floor = this.add.graphics();
        floor.fillStyle(0x09071a, 0.72);
        floor.fillEllipse(400, 404, 650, 270);
        floor.fillStyle(0x26489e, 0.18);
        floor.fillEllipse(400, 400, 560, 220);

        //  Rotating concentric arcane geometry & glowing rune rings shader (WebGL1 / GLSL ES 1.00)
        //  2D equilateral triangle & segment SDFs inspired by Inigo Quilez (https://iquilezles.org/articles/distfunctions2d/)
        const frag = `
        #ifdef GL_FRAGMENT_PRECISION_HIGH
        precision highp float;
        #else
        precision mediump float;
        #endif

        uniform float time;
        uniform vec2 resolution;
        uniform float uCharge;
        uniform float uSchool;

        varying vec2 outTexCoord;

        mat2 rot2d (float a)
        {
            float c = cos(a);
            float s = sin(a);
            return mat2(c, -s, s, c);
        }

        float sdEquilateralTriangle (vec2 p, float r)
        {
            float k = 1.7320508;
            p.x = abs(p.x) - r;
            p.y = p.y + r / k;
            if (p.x + k * p.y > 0.0)
            {
                p = vec2(p.x - k * p.y, -k * p.x - p.y) * 0.5;
            }
            p.x -= clamp(p.x, -2.0 * r, 0.0);
            return -length(p) * sign(p.y);
        }

        float sdSegment (vec2 p, vec2 a, vec2 b)
        {
            vec2 pa = p - a;
            vec2 ba = b - a;
            float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
            return length(pa - ba * h);
        }

        //  Procedural geometric arcane glyph inside a local cell [-0.5..0.5]
        float arcaneGlyph (vec2 q, float id)
        {
            float d = 10.0;
            float mode = mod(id, 4.0);

            //  Vertical rune stem
            d = min(d, sdSegment(q, vec2(0.0, -0.34), vec2(0.0, 0.34)));

            if (mode < 1.0)
            {
                d = min(d, sdSegment(q, vec2(-0.22, 0.14), vec2(0.22, 0.14)));
                d = min(d, sdSegment(q, vec2(0.0, 0.34), vec2(0.22, -0.10)));
            }
            else if (mode < 2.0)
            {
                d = min(d, sdSegment(q, vec2(-0.22, 0.24), vec2(0.22, -0.24)));
                d = min(d, sdSegment(q, vec2(-0.22, -0.24), vec2(0.0, 0.0)));
            }
            else if (mode < 3.0)
            {
                d = min(d, sdSegment(q, vec2(-0.22, 0.0), vec2(0.0, 0.30)));
                d = min(d, sdSegment(q, vec2(0.0, 0.30), vec2(0.22, 0.0)));
                d = min(d, sdSegment(q, vec2(-0.18, -0.20), vec2(0.18, -0.20)));
            }
            else
            {
                d = min(d, sdSegment(q, vec2(-0.20, 0.28), vec2(0.20, 0.28)));
                d = min(d, sdSegment(q, vec2(-0.20, -0.28), vec2(0.20, -0.28)));
                d = min(d, sdSegment(q, vec2(0.0, 0.02), vec2(0.22, 0.28)));
            }

            return smoothstep(0.075, 0.015, d);
        }

        void main ()
        {
            //  Circular normalized polar coordinates foreshortened by the elliptical quad
            vec2 p = (outTexCoord - 0.5) * 2.0;
            float r = length(p);

            //  Smooth radial cutoff so zero rectangular quad borders appear
            float edgeFade = smoothstep(0.99, 0.88, r);
            if (edgeFade <= 0.001)
            {
                gl_FragColor = vec4(0.0);
                return;
            }

            float tau = 6.2831853;
            float spinBoost = 1.0 + uCharge * 0.45;

            //  1. Outer double containment rings
            float outerRing1 = smoothstep(0.022, 0.003, abs(r - 0.90));
            float outerRing2 = smoothstep(0.016, 0.003, abs(r - 0.74));
            float outerGlow = exp(-abs(r - 0.90) * 18.0) * 0.45 + exp(-abs(r - 0.74) * 22.0) * 0.35;

            //  2. Rotating band of 18 geometric arcane runes between r=0.74 and r=0.90
            vec2 pRunes = rot2d(time * 0.34 * spinBoost) * p;
            float runeAngle = atan(pRunes.y, pRunes.x) + 3.1415926;
            float segCount = 18.0;
            float segIndex = floor(runeAngle / tau * segCount);
            float localAngle = (fract(runeAngle / tau * segCount) - 0.5) * 1.25;
            float localRadial = (r - 0.82) / 0.15;
            float runeMask = step(0.755, r) * step(r, 0.885);
            float runes = arcaneGlyph(vec2(localAngle, localRadial), segIndex) * runeMask;

            //  3. Counter-rotating hexagram (two interlocked equilateral triangles)
            vec2 pStar = rot2d(-time * 0.48 * spinBoost) * p;
            float tri1 = abs(sdEquilateralTriangle(pStar, 0.54));
            float tri2 = abs(sdEquilateralTriangle(vec2(pStar.x, -pStar.y), 0.54));
            float hexagram = smoothstep(0.022, 0.004, tri1) + smoothstep(0.022, 0.004, tri2);
            float hexGlow = exp(-min(tri1, tri2) * 26.0) * 0.45;

            //  4. Mid celestial ring + 6 orbiting arcane node sigils
            float midRing = smoothstep(0.018, 0.003, abs(r - 0.56));
            vec2 pNodes = rot2d(time * 0.65 * spinBoost) * p;
            float nodeAngle = atan(pNodes.y, pNodes.x) + 3.1415926;
            float nodeSector = floor(nodeAngle / tau * 6.0 + 0.5) * (tau / 6.0);
            vec2 nodeCenter = vec2(cos(nodeSector), sin(nodeSector)) * 0.65;
            float nodeDist = length(pNodes - nodeCenter);
            float nodeRing = smoothstep(0.018, 0.004, abs(nodeDist - 0.065));
            float nodeCore = exp(-nodeDist * 28.0) * 0.9;

            //  5. Inner counter-rotating octagon & pulsing summoning core
            vec2 pInner = rot2d(-time * 0.92 * spinBoost) * p;
            float innerAngle = atan(pInner.y, pInner.x);
            float octWave = abs(cos(innerAngle * 4.0)) * 0.045;
            float innerRing = smoothstep(0.018, 0.003, abs(r - (0.31 + octWave)));
            float corePulse = exp(-r * 4.2) * (0.45 + 0.55 * uCharge);

            //  Outward harmonic shockwave ring when spell surges
            float waveR = fract(time * 0.72);
            float surgeWave = exp(-pow((r - waveR * 0.92) * 18.0, 2.0)) * (0.25 + 0.75 * uCharge);

            //  Arcane school color palettes
            vec3 primaryCol;
            vec3 accentCol;
            vec3 coreCol;

            if (uSchool < 0.5)
            {
                primaryCol = vec3(0.16, 0.68, 1.00);
                accentCol = vec3(0.46, 0.90, 1.00);
                coreCol = vec3(0.88, 0.98, 1.00);
            }
            else if (uSchool < 1.5)
            {
                primaryCol = vec3(1.00, 0.64, 0.14);
                accentCol = vec3(1.00, 0.88, 0.42);
                coreCol = vec3(1.00, 0.98, 0.84);
            }
            else
            {
                primaryCol = vec3(0.95, 0.14, 0.34);
                accentCol = vec3(1.00, 0.44, 0.64);
                coreCol = vec3(1.00, 0.86, 0.92);
            }

            float lineIntensity = outerRing1 * 1.1 + outerRing2 * 0.85 + runes * 1.25
                                + hexagram * 0.95 + midRing * 0.85 + nodeRing * 1.0 + innerRing * 0.95;

            float glowIntensity = outerGlow + hexGlow + nodeCore + corePulse + surgeWave * 0.65;
            float boost = 0.88 + 0.68 * uCharge;

            vec3 col = primaryCol * glowIntensity * boost;
            col += accentCol * lineIntensity * (0.85 + 0.45 * uCharge);
            col += coreCol * clamp(runes * 0.55 + hexagram * 0.35 + nodeCore * 0.6 + corePulse * 0.55, 0.0, 1.2);

            float alpha = clamp((lineIntensity * 0.92 + glowIntensity * 0.68) * edgeFade, 0.0, 1.0);
            gl_FragColor = vec4(col * alpha * edgeFade, alpha);
        }
        `;

        //  Perspective-foreshortened elliptical magic circle spinning beneath the knight
        this.runeShader = this.add.shader({
            name: 'MagicRuneSpellCircleShader',
            fragmentSource: frag,
            initialUniforms: {
                resolution: [ 640, 320 ],
                uCharge: 0.85,
                uSchool: 0.0
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('uCharge', this.charge);
                setUniform('uSchool', this.schools[this.schoolIndex].index);
            }
        }, 400, 400, 640, 320).setBlendMode(Phaser.BlendModes.ADD).setDepth(2);

        //  Create knight idle and spell-casting animations safely
        if (!this.anims.exists('rune-knight-idle'))
        {
            this.anims.create({
                key: 'rune-knight-idle',
                frames: this.anims.generateFrameNames('knight', {
                    prefix: 'idle/frame',
                    start: 0,
                    end: 5,
                    zeroPad: 4
                }),
                frameRate: 8,
                repeat: -1
            });
        }

        if (!this.anims.exists('rune-knight-cast'))
        {
            this.anims.create({
                key: 'rune-knight-cast',
                frames: this.anims.generateFrameNames('knight', {
                    prefix: 'attack_A/frame',
                    start: 0,
                    end: 13,
                    zeroPad: 4
                }),
                frameRate: 15,
                repeat: 0
            });
        }

        //  Animated knight standing directly atop the spinning magic rune circle
        this.knight = this.add.sprite(346, 396, 'knight', 'idle/frame0000')
            .setOrigin(0.5, 0.88)
            .setScale(3.6)
            .setDepth(6);
        this.knight.play('rune-knight-cast');
        this.knight.on('animationcomplete-rune-knight-cast', () =>
        {
            this.knight.play('rune-knight-idle', true);
        });

        //  Floating glowing orb-blue hovering beside the knight as the spell focus
        this.orbHalo = this.add.image(458, 256, 'flares', 'blue')
            .setScale(1.25)
            .setAlpha(0.75)
            .setBlendMode(Phaser.BlendModes.ADD)
            .setDepth(7);

        this.orb = this.add.image(458, 256, 'orbBlue')
            .setScale(2.15)
            .setDepth(8);

        //  Rising arcane sparks lifting off the magic circle perimeter
        this.ambientSparks = this.add.particles(400, 402, 'flares', {
            frame: [ 'blue', 'white' ],
            x: { min: -255, max: 255 },
            y: { min: -75, max: 75 },
            speedY: { min: -125, max: -42 },
            speedX: { min: -18, max: 18 },
            scale: { start: 0.20, end: 0.0 },
            alpha: { start: 0.85, end: 0.0 },
            lifespan: { min: 1100, max: 2200 },
            frequency: 48,
            blendMode: 'ADD',
            advance: 1500
        }).setDepth(9);

        //  Explosive spell-cast spark burst from the floating orb and circle
        this.castBurst = this.add.particles(0, 0, 'flares', {
            frame: [ 'white', 'blue' ],
            speed: { min: 70, max: 230 },
            scale: { start: 0.28, end: 0.0 },
            alpha: { start: 0.95, end: 0.0 },
            lifespan: { min: 550, max: 1150 },
            blendMode: 'ADD',
            emitting: false
        }).setDepth(10);

        //  Fire an initial spell sparkle burst so frame 1 / 800ms feels full of magic
        this.castBurst.explode(18, 458, 256);

        //  Click or SPACE casts an immediate arcane spell surge
        this.input.on('pointerdown', () => this.castSpell());

        const spaceKey = this.input.keyboard.addKey('SPACE');
        spaceKey.on('down', () => this.castSpell());

        //  E switches arcane spell school
        const schoolKey = this.input.keyboard.addKey('E');
        schoolKey.on('down', () => this.cycleSchool());

        //  Pointer subtly guides the floating orb around the casting knight
        this.input.on('pointermove', (pointer) =>
        {
            this.targetOrbOffsetX = Phaser.Math.Clamp((pointer.x - 458) * 0.22, -75, 75);
            this.targetOrbOffsetY = Phaser.Math.Clamp((pointer.y - 256) * 0.22, -55, 55);
        });

        //  Top title, arcane school badge, and bottom controls hint
        this.add.text(400, 24, 'Magic Rune Spell Circle', {
            fontFamily: 'Arial, sans-serif',
            fontSize: '22px',
            fontStyle: 'bold',
            color: '#d8f0ff',
            stroke: '#09071e',
            strokeThickness: 5
        }).setOrigin(0.5).setDepth(20);

        this.schoolText = this.add.text(400, 52, 'School: ' + this.schools[0].name, {
            fontFamily: 'monospace',
            fontSize: '14px',
            color: '#8ee0ff',
            stroke: '#09071e',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);

        this.add.text(400, 572, 'Click / SPACE: Cast Spell Surge  |  E: Switch Arcane School  |  Move Pointer: Guide Orb', {
            fontFamily: 'Arial, sans-serif',
            fontSize: '13px',
            color: '#bfe8ff',
            stroke: '#09071e',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);
    }

    castSpell ()
    {
        this.charge = 1.0;
        this.castCooldown = 2.8;
        this.knight.play('rune-knight-cast');

        const school = this.schools[this.schoolIndex];
        this.castBurst.setParticleTint(school.orbTint);
        this.castBurst.explode(24, this.orb.x, this.orb.y);
        this.castBurst.explode(14, 400, 400);
    }

    cycleSchool ()
    {
        this.schoolIndex = (this.schoolIndex + 1) % this.schools.length;
        const school = this.schools[this.schoolIndex];

        this.schoolText.setText('School: ' + school.name);
        this.orbHalo.setFrame(school.flare);
        this.orb.setTint(school.orbTint);
        this.ambientSparks.setParticleTint(school.orbTint);
        this.castSpell();
    }

    update (time, delta)
    {
        const dt = delta * 0.001;
        const t = time * 0.001;

        //  Periodically auto-cast so the knight & rune circle stay lively out of the box
        this.castCooldown -= dt;
        if (this.castCooldown <= 0.0)
        {
            this.castSpell();
        }

        //  Smoothly relax surge charge toward a steady humming baseline
        this.charge = Phaser.Math.Linear(this.charge, 0.28 + 0.12 * Math.sin(t * 2.5), Math.min(1.0, dt * 1.9));

        //  Smooth figure-8 levitation + pointer guidance for the floating arcane orb
        this.orbOffsetX = Phaser.Math.Linear(this.orbOffsetX, this.targetOrbOffsetX, Math.min(1.0, dt * 5.0));
        this.orbOffsetY = Phaser.Math.Linear(this.orbOffsetY, this.targetOrbOffsetY, Math.min(1.0, dt * 5.0));

        const orbX = 458 + Math.sin(t * 1.7) * 14.0 + this.orbOffsetX;
        const orbY = 256 + Math.cos(t * 2.4) * 12.0 + this.orbOffsetY;

        this.orb.setPosition(orbX, orbY);
        this.orb.setScale(2.05 + this.charge * 0.32 + Math.sin(t * 5.0) * 0.06);

        this.orbHalo.setPosition(orbX, orbY);
        this.orbHalo.setScale(1.05 + this.charge * 0.72 + Math.sin(t * 4.2) * 0.12);
        this.orbHalo.setAlpha(0.55 + this.charge * 0.42);
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#09071a',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
