class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.finishes = [
            { name: 'Liquid Mercury', index: 0.0, rimTint: 0x8ad8ff },
            { name: 'Cyber Prismatic', index: 1.0, rimTint: 0xb68cff },
            { name: 'Rose Titanium', index: 2.0, rimTint: 0xffb2c8 }
        ];
        this.finishIndex = 0;
        this.pointerX = 0.2;
        this.pointerY = 0.15;
        this.targetPointerX = 0.2;
        this.targetPointerY = 0.15;
        this.autoOrbit = true;
        this.ripplePulse = 0.35;
        this.logoMask = null;
        this.logoShadow = null;
        this.logoRim = null;
        this.chromeShader = null;
        this.sparkEmitter = null;
        this.finishText = null;
    }

    preload ()
    {
        this.load.image('phaserLogo', 'assets/sprites/phaser-large.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.drawSleekGridBackdrop();

        //  Soft metallic drop shadow and thin specular rim behind the masked logo
        this.logoShadow = this.add.image(400, 314, 'phaserLogo')
            .setScale(1.13)
            .setTint(0x02050c)
            .setAlpha(0.76);

        this.logoRim = this.add.image(400, 302, 'phaserLogo')
            .setScale(1.135)
            .setTint(0x8ad8ff)
            .setAlpha(0.24)
            .setBlendMode(Phaser.BlendModes.ADD);

        //  Hidden phaser-large mask image aligned with the liquid chrome shader
        this.logoMask = this.add.image(400, 302, 'phaserLogo')
            .setScale(1.12)
            .setVisible(false);

        //  Flowing liquid-mercury chrome environment-reflection shader (WebGL1 / GLSL ES 1.00)
        //  Iridescent cosine palette inspired by Inigo Quilez (https://iquilezles.org/articles/palettes/)
        const frag = `
        #ifdef GL_FRAGMENT_PRECISION_HIGH
        precision highp float;
        #else
        precision mediump float;
        #endif

        uniform float time;
        uniform vec2 resolution;
        uniform vec2 uPointer;
        uniform float uPulse;
        uniform float uFinish;

        varying vec2 outTexCoord;

        //  Smooth multi-layered liquid mercury height field
        float mercuryHeight (vec2 p, float t)
        {
            float h = 0.0;

            h += sin(p.x * 5.2 + t * 1.45 + cos(p.y * 4.4 - t * 1.1)) * 0.28;
            h += cos(p.y * 6.8 - t * 1.25 + sin(p.x * 3.7 + t * 0.95)) * 0.22;
            h += sin((p.x * 1.4 - p.y * 1.7) * 5.8 + t * 2.1) * 0.14;

            //  Interactive ripple radiating from pointer / shockwave pulse
            vec2 delta = p - uPointer * vec2(1.4, 0.55);
            float d = length(delta);
            h += sin(d * 18.0 - t * 5.8) * exp(-d * 2.2) * (0.16 + uPulse * 0.34);

            return h;
        }

        //  Procedural studio chrome environment reflection map
        vec3 sampleChromeEnv (vec3 refDir, float finish, float t)
        {
            float y = refDir.y;
            float x = refDir.x;

            //  Crisp metallic horizon divide: deep studio floor vs bright sky softboxes
            float horizon = smoothstep(-0.08, 0.10, y);

            vec3 floorDark = vec3(0.05, 0.07, 0.12);
            vec3 floorReflect = vec3(0.18, 0.28, 0.44);
            vec3 skyBase = vec3(0.32, 0.46, 0.66);
            vec3 skyZenith = vec3(0.92, 0.96, 1.00);

            vec3 lower = mix(floorDark, floorReflect, smoothstep(-0.75, -0.04, y));
            vec3 upper = mix(skyBase, skyZenith, smoothstep(0.04, 0.72, y));
            vec3 env = mix(lower, upper, horizon);

            //  Razor-sharp studio overhead light strips for unmistakable chrome sheen
            float strip1 = exp(-pow((y - 0.36 + sin(x * 2.2 + t * 0.7) * 0.08) * 14.0, 2.0));
            float strip2 = exp(-pow((y + 0.26 - cos(x * 2.8 - t * 0.6) * 0.06) * 18.0, 2.0));
            float horizonLine = exp(-pow(y * 22.0, 2.0));

            env += vec3(1.0, 1.0, 1.0) * strip1 * 0.95;
            env += vec3(0.55, 0.82, 1.0) * strip2 * 0.58;
            env += vec3(0.95, 0.98, 1.0) * horizonLine * 0.65;

            if (finish > 0.5 && finish < 1.5)
            {
                //  Cyber Prismatic chrome oil-slick iridescence
                vec3 prism = 0.55 + 0.45 * cos(6.28318 * (y * 1.1 + x * 0.45 + t * 0.14 + vec3(0.0, 0.33, 0.67)));
                env = mix(env, env * 0.55 + prism * 0.85, 0.58);
                env += vec3(1.0, 0.98, 1.0) * strip1 * 0.55;
            }
            else if (finish >= 1.5)
            {
                //  Warm Rose Titanium metallic grading
                vec3 roseTint = vec3(1.08, 0.78, 0.84);
                env = env * roseTint + vec3(0.18, 0.06, 0.10) * (1.0 - horizon);
                env += vec3(1.0, 0.90, 0.92) * strip1 * 0.65;
            }

            return env;
        }

        void main ()
        {
            vec2 uv = outTexCoord;
            vec2 aspectP = (uv - 0.5) * vec2(3.6, 1.0);

            //  Estimate liquid mercury surface normal via finite differences
            float eps = 0.025;
            float hC = mercuryHeight(aspectP, time);
            float hX = mercuryHeight(aspectP + vec2(eps, 0.0), time);
            float hY = mercuryHeight(aspectP + vec2(0.0, eps), time);

            vec3 normal = normalize(vec3((hC - hX) * 5.2, (hC - hY) * 5.2, 1.0));
            vec3 viewDir = normalize(vec3((uv - 0.5) * vec2(0.55, 0.35), 1.0));
            vec3 refDir = reflect(-viewDir, normal);

            //  Sample studio chrome environment reflection
            vec3 col = sampleChromeEnv(refDir, uFinish, time);

            //  Fresnel grazing edge brilliance + sweeping diagonal specular glint
            float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 3.0);
            float sweepPos = fract(time * 0.28) * 2.6 - 0.8;
            float diag = uv.x * 0.85 + uv.y * 0.25 + uPointer.x * 0.2;
            float gleam = exp(-pow((diag - sweepPos) * 11.0, 2.0));

            col += vec3(0.75, 0.92, 1.0) * fresnel * 0.62;
            col += vec3(1.0, 0.99, 0.98) * gleam * 0.55;

            //  Subtle dark metallic bevel shading near top/bottom letter edges
            float bevel = 0.86 + 0.26 * sin(uv.y * 3.14159);
            col *= bevel;

            gl_FragColor = vec4(clamp(col, 0.0, 1.25), 1.0);
        }
        `;

        //  Shader covers the 672x147 scaled phaser-large logo cleanly
        this.chromeShader = this.add.shader({
            name: 'LiquidChromeLogoMaskShader',
            fragmentSource: frag,
            initialUniforms: {
                resolution: [ 700, 180 ],
                uPointer: [ 0.2, 0.15 ],
                uPulse: 0.35,
                uFinish: 0.0
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('uPointer', [ this.pointerX, this.pointerY ]);
                setUniform('uPulse', this.ripplePulse);
                setUniform('uFinish', this.finishes[this.finishIndex].index);
            }
        }, 400, 302, 700, 180);

        //  Mask the flowing chrome shader through phaser-large via external filter mask
        this.chromeShader.enableFilters().filters.external.addMask(this.logoMask, false);

        //  Floating silver-cyan specular motes drifting near the chrome logo
        this.sparkEmitter = this.add.particles(400, 302, 'flares', {
            frame: [ 'white', 'blue' ],
            x: { min: -330, max: 330 },
            y: { min: -75, max: 75 },
            speedY: { min: -22, max: 22 },
            speedX: { min: -16, max: 16 },
            scale: { start: 0.16, end: 0.0 },
            alpha: { start: 0.72, end: 0.0 },
            lifespan: { min: 1400, max: 2600 },
            frequency: 95,
            blendMode: 'ADD',
            advance: 1500
        });

        //  Pointer bends the liquid mercury ripples and shifts reflections
        this.input.on('pointermove', (pointer) =>
        {
            this.autoOrbit = false;
            this.targetPointerX = Phaser.Math.Clamp((pointer.x - 400) / 340, -1.0, 1.0);
            this.targetPointerY = Phaser.Math.Clamp(-(pointer.y - 302) / 220, -1.0, 1.0);
        });

        //  Click or SPACE cycles chrome alloy finish and fires a mercury shockwave ripple
        this.input.on('pointerdown', () => this.cycleFinish());

        const spaceKey = this.input.keyboard.addKey('SPACE');
        spaceKey.on('down', () => this.cycleFinish());

        //  Top title, finish readout, and bottom controls hint
        this.add.text(400, 24, 'Liquid Chrome Logo Mask', {
            fontFamily: 'Arial, sans-serif',
            fontSize: '22px',
            fontStyle: 'bold',
            color: '#eef6ff',
            stroke: '#070b14',
            strokeThickness: 5
        }).setOrigin(0.5);

        this.finishText = this.add.text(400, 52, 'Finish: ' + this.finishes[0].name, {
            fontFamily: 'monospace',
            fontSize: '14px',
            color: '#9fd8ff',
            stroke: '#070b14',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.add.text(400, 572, 'Move Pointer: Ripple Mercury  |  Click / SPACE: Cycle Chrome Finish', {
            fontFamily: 'Arial, sans-serif',
            fontSize: '13px',
            color: '#c2dcf5',
            stroke: '#070b14',
            strokeThickness: 4
        }).setOrigin(0.5);
    }

    drawSleekGridBackdrop ()
    {
        const g = this.add.graphics();

        //  Studio dark obsidian gradient bands
        g.fillStyle(0x070a12, 1.0);
        g.fillRect(0, 0, 800, 600);
        g.fillStyle(0x0d1526, 0.72);
        g.fillRect(0, 140, 800, 320);

        //  Soft cyan-indigo studio spotlight glow behind the chrome logo
        g.fillStyle(0x1f4b7a, 0.16);
        g.fillEllipse(400, 302, 740, 310);
        g.fillStyle(0x52a8ff, 0.10);
        g.fillEllipse(400, 302, 540, 175);

        //  Fine sleek dark architectural grid lines
        g.lineStyle(1, 0x264166, 0.34);
        for (let x = 0; x <= 800; x += 40)
        {
            g.lineBetween(x, 0, x, 600);
        }
        for (let y = 0; y <= 600; y += 40)
        {
            g.lineBetween(0, y, 800, y);
        }

        //  Brighter major accent grid dividers and center horizon crosshair
        g.lineStyle(1, 0x4b82b8, 0.36);
        for (let x = 0; x <= 800; x += 160)
        {
            g.lineBetween(x, 0, x, 600);
        }
        for (let y = 140; y <= 460; y += 160)
        {
            g.lineBetween(0, y, 800, y);
        }

        //  Subtle horizon reflection gleam line
        g.lineStyle(2, 0x70c4ff, 0.24);
        g.lineBetween(40, 302, 760, 302);
    }

    cycleFinish ()
    {
        this.finishIndex = (this.finishIndex + 1) % this.finishes.length;
        const finish = this.finishes[this.finishIndex];

        this.finishText.setText('Finish: ' + finish.name);
        this.logoRim.setTint(finish.rimTint);
        this.ripplePulse = 1.0;
        this.sparkEmitter.explode(16, 400, 302);
    }

    update (time, delta)
    {
        const dt = delta * 0.001;
        const t = time * 0.001;

        if (this.autoOrbit)
        {
            this.targetPointerX = Math.sin(t * 0.95) * 0.68;
            this.targetPointerY = Math.cos(t * 0.72) * 0.45;
        }

        this.pointerX = Phaser.Math.Linear(this.pointerX, this.targetPointerX, Math.min(1.0, dt * 6.0));
        this.pointerY = Phaser.Math.Linear(this.pointerY, this.targetPointerY, Math.min(1.0, dt * 6.0));
        this.ripplePulse = Phaser.Math.Linear(this.ripplePulse, 0.24, Math.min(1.0, dt * 2.4));

        //  Gentle synchronized levitation keeping mask and shader locked
        const floatY = 302 + Math.sin(t * 1.8) * 5.0;
        this.logoMask.setPosition(400, floatY);
        this.chromeShader.setPosition(400, floatY);
        this.logoRim.setPosition(400, floatY);
        this.logoShadow.setPosition(400, floatY + 13);
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#070a12',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
