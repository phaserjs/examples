class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.shader = null;
        this.textureKeys = [ 'alienMetal', 'tiles' ];
        this.textureLabels = [ 'alien-metal', 'tiles' ];
        this.textureIndex = 0;
        this.autoMotion = true;
        this.angle = 0.0;
        this.targetAngle = 0.0;
        this.zoom = 1.45;
        this.targetZoom = 1.45;
        this.driftPhase = 0.0;
        this.textureText = null;
    }

    preload ()
    {
        this.load.image('alienMetal', 'assets/textures/alien-metal.jpg');
        this.load.image('tiles', 'assets/textures/tiles.jpg');
    }

    create ()
    {
        //  8-fold symmetric polar kaleidoscope mirror shader sampling alien-metal or tiles via iChannel0.
        //  Uses classic polar sector mirror folding and mirrored UV tiling for seamless WebGL1 sampling.
        const frag = `
        #ifdef GL_FRAGMENT_PRECISION_HIGH
        precision highp float;
        #else
        precision mediump float;
        #endif

        uniform sampler2D iChannel0;
        uniform float time;
        uniform vec2 resolution;
        uniform float uZoom;
        uniform float uAngle;
        uniform float uDrift;

        varying vec2 outTexCoord;

        vec2 mirrorTile (vec2 uv)
        {
            vec2 m = mod(uv, 2.0);
            return 1.0 - abs(m - 1.0);
        }

        void main ()
        {
            vec2 uv = outTexCoord;
            float aspect = resolution.x / resolution.y;
            vec2 p = (uv - 0.5) * vec2(aspect, 1.0);

            float r = length(p);
            float a = atan(p.y, p.x) + uAngle;

            //  8-fold rotational symmetry with alternating mirror reflections
            float segments = 8.0;
            float sector = 6.2831853 / segments;
            float folded = mod(a, sector);
            float seamDist = abs(folded - sector * 0.5);
            float mirrorAngle = seamDist;

            //  Gentle radial breathing + polar-to-Cartesian sample projection
            float radialWarp = r * uZoom * (1.0 + 0.06 * sin(r * 7.0 - time * 1.4));
            vec2 kUv = vec2(cos(mirrorAngle), sin(mirrorAngle)) * radialWarp;

            //  Rotate inner texture frame smoothly so every facet shimmers continuously
            float innerRot = uDrift * 0.42;
            float cs = cos(innerRot);
            float sn = sin(innerRot);
            vec2 rotUv = vec2(kUv.x * cs - kUv.y * sn, kUv.x * sn + kUv.y * cs);
            vec2 sampleUv = rotUv + vec2(0.5 + sin(uDrift * 0.35) * 0.32, 0.5 + cos(uDrift * 0.28) * 0.32);

            //  Subtle prismatic dispersion near outer kaleidoscope facets
            vec2 disp = vec2(cos(mirrorAngle), sin(mirrorAngle)) * (0.008 * r * uZoom);
            float cr = texture2D(iChannel0, mirrorTile(sampleUv + disp)).r;
            float cg = texture2D(iChannel0, mirrorTile(sampleUv)).g;
            float cb = texture2D(iChannel0, mirrorTile(sampleUv - disp)).b;

            vec3 col = vec3(cr, cg, cb);

            //  Enhance jewel-like contrast and warm-cool iridescent tint (Inigo Quilez cosine palette)
            vec3 sheen = 0.5 + 0.5 * cos(vec3(0.0, 2.094, 4.188) + r * 5.2 - time * 0.9 + mirrorAngle * 4.0);
            col = mix(col, col * (0.72 + 0.62 * sheen), 0.38);

            //  Crisp subtle mirror-facet glint along the 8 fold seams and center rosette
            float seamEdge = smoothstep(0.022, 0.0, seamDist * max(r, 0.12));
            float outerSeam = smoothstep(0.022, 0.0, abs(seamDist - sector * 0.5) * max(r, 0.12));
            float centerJewel = exp(-r * 13.0);

            col += vec3(0.75, 0.92, 1.0) * (seamEdge + outerSeam) * 0.18;
            col += vec3(1.0, 0.94, 0.80) * centerJewel * 0.48;

            //  Smooth optical circular aperture vignette
            float vig = 1.0 - smoothstep(0.42, 0.92, r);
            col *= 0.42 + 0.58 * vig;

            gl_FragColor = vec4(col, 1.0);
        }
        `;

        this.shader = this.add.shader({
            name: 'InteractiveKaleidoscopeMirror',
            fragmentSource: frag,
            initialUniforms: {
                iChannel0: 0,
                resolution: [ 800, 600 ],
                uZoom: 1.45,
                uAngle: 0.0,
                uDrift: 0.0
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('uZoom', this.zoom);
                setUniform('uAngle', this.angle);
                setUniform('uDrift', this.driftPhase);
            }
        }, 400, 300, 800, 600, [ this.textureKeys[this.textureIndex] ]).setDepth(0);

        //  Pointer controls rotation angle (X) and zoom level (Y)
        this.input.on('pointermove', (pointer) =>
        {
            this.autoMotion = false;
            this.targetAngle = ((pointer.x / 800) - 0.5) * Math.PI * 2.5;
            this.targetZoom = Phaser.Math.Linear(0.75, 2.85, Phaser.Math.Clamp(pointer.y / 600, 0.0, 1.0));
        });

        //  Click anywhere or press SPACE to swap between alien-metal and tiles
        this.input.on('pointerdown', () =>
        {
            this.swapTexture();
        });

        const spaceKey = this.input.keyboard.addKey('SPACE');
        spaceKey.on('down', () =>
        {
            this.swapTexture();
        });

        const resetKey = this.input.keyboard.addKey('R');
        resetKey.on('down', () =>
        {
            this.autoMotion = true;
        });

        //  Clean HUD
        this.add.text(400, 24, 'Interactive Kaleidoscope Mirror', {
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: '22px',
            fontStyle: 'bold',
            color: '#f2faff',
            stroke: '#080c18',
            strokeThickness: 5
        }).setOrigin(0.5).setDepth(20);

        this.textureText = this.add.text(780, 24, 'TEXTURE: alien-metal', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#a6e4ff',
            stroke: '#080c18',
            strokeThickness: 4
        }).setOrigin(1, 0.5).setDepth(20);

        this.add.text(400, 572, 'Move mouse: Rotate & Zoom  |  Click / SPACE: Swap Texture  |  R: Auto-spin', {
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: '13px',
            color: '#d4ecff',
            stroke: '#080c18',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);
    }

    swapTexture ()
    {
        this.textureIndex = (this.textureIndex + 1) % this.textureKeys.length;
        this.shader.setTextures([ this.textureKeys[this.textureIndex] ]);
        this.textureText.setText('TEXTURE: ' + this.textureLabels[this.textureIndex]);
    }

    update (time, delta)
    {
        const dt = Math.min(delta / 1000, 0.05);
        const t = time / 1000;

        this.driftPhase += dt;

        //  Smooth continuous auto-rotation and zoom pulse until the pointer moves
        if (this.autoMotion)
        {
            this.targetAngle = t * 0.42;
            this.targetZoom = 1.45 + Math.sin(t * 0.78) * 0.52;
        }

        this.angle = Phaser.Math.Linear(this.angle, this.targetAngle, Math.min(1, dt * 6.0));
        this.zoom = Phaser.Math.Linear(this.zoom, this.targetZoom, Math.min(1, dt * 6.0));
    }
}

const config = {
    type: Phaser.WEBGL,
    parent: 'phaser-example',
    width: 800,
    height: 600,
    backgroundColor: '#070a14',
    scene: Example
};

const game = new Phaser.Game(config);
