class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.spaceStars = null;
        this.planetA = null;
        this.planetB = null;
        this.spaceShip = null;
        this.spaceUfo = null;
        this.sunnyLayer = null;
        this.planes = [];
        this.clouds = [];
        this.sunStars = [];
        this.maskShader = null;
        this.edgeShader = null;

        this.wipeProgress = 0.44;
        this.wipeTarget = 1.0;
        this.wipeCenterX = 0.5;
        this.wipeCenterY = 0.5;
        this.autoCycle = true;
        this.holdTimer = 0;
        this.shapeIndex = 0;
        this.starMix = 1.0;
        this.starPoints = 5.0;
        this.statusText = null;
    }

    preload ()
    {
        this.load.image('deepSpace', 'assets/skies/deep-space.jpg');
        this.load.image('sky4', 'assets/skies/sky4.png');
        this.load.image('planet1', 'assets/sprites/planet1.png');
        this.load.image('planet2', 'assets/sprites/planet2.png');
        this.load.image('shmupShip', 'assets/sprites/shmup-ship.png');
        this.load.image('ufo', 'assets/sprites/ufo.png');
        this.load.image('ww2plane', 'assets/sprites/ww2plane.png');
        this.load.image('star', 'assets/sprites/star.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  ====================================================================
        //  SCENE A (Bottom): Deep Space Scene
        //  ====================================================================
        this.spaceStars = this.add.tileSprite(400, 300, 800, 600, 'deepSpace').setDepth(0);

        this.planetA = this.add.image(155, 190, 'planet1').setScale(0.95).setDepth(1);
        this.planetB = this.add.image(650, 425, 'planet2').setScale(0.85).setDepth(1);

        this.add.particles(400, 300, 'flares', {
            frame: [ 'blue', 'white', 'yellow' ],
            x: { min: -380, max: 380 },
            y: { min: -270, max: 270 },
            scale: { start: 0.16, end: 0.0 },
            alpha: { start: 0.75, end: 0.0 },
            speedY: { min: 15, max: 45 },
            lifespan: 2200,
            frequency: 85,
            blendMode: 'ADD',
            advance: 1500
        }).setDepth(2);

        this.spaceUfo = this.add.image(610, 175, 'ufo').setScale(1.75).setDepth(3);
        this.spaceShip = this.add.image(230, 410, 'shmupShip').setScale(2.5).setDepth(3);

        //  ====================================================================
        //  SCENE B (Top Masked Layer): Sunny Sky4 Scene
        //  ====================================================================
        const sunnyBg = this.add.image(400, 300, 'sky4').setDisplaySize(800, 600);

        //  Radiant sun glow in the upper-right sky
        const sunGlowOuter = this.add.circle(640, 130, 96, 0xfff6a8, 0.25)
            .setBlendMode(Phaser.BlendModes.ADD);
        const sunGlowCore = this.add.circle(640, 130, 44, 0xfffbe0, 0.85);

        const layerChildren = [ sunnyBg, sunGlowOuter, sunGlowCore ];

        //  Soft sunlit clouds drifting across sky4
        const cloudSpecs = [
            { x: 145, y: 155, w: 170, h: 48, speed: 24 },
            { x: 420, y: 120, w: 145, h: 40, speed: 18 },
            { x: 670, y: 245, w: 185, h: 52, speed: 28 },
            { x: 250, y: 455, w: 200, h: 54, speed: 20 }
        ];

        for (let i = 0; i < cloudSpecs.length; i++)
        {
            const cs = cloudSpecs[i];
            const cloud = this.add.ellipse(cs.x, cs.y, cs.w, cs.h, 0xffffff, 0.78);
            this.clouds.push({ sprite: cloud, speed: cs.speed });
            layerChildren.push(cloud);
        }

        //  Soaring WW2 planes (ww2plane.png faces UP -> rotate +PI/2 to fly right)
        const planeSpecs = [
            { x: 210, y: 265, scale: 0.72, speed: 118, bobAmp: 12, phase: 0.4 },
            { x: 465, y: 345, scale: 0.88, speed: 142, bobAmp: 16, phase: 2.1 },
            { x: 645, y: 205, scale: 0.62, speed: 96, bobAmp: 10, phase: 4.0 }
        ];

        for (let i = 0; i < planeSpecs.length; i++)
        {
            const ps = planeSpecs[i];
            const plane = this.add.image(ps.x, ps.y, 'ww2plane')
                .setScale(ps.scale)
                .setRotation(Math.PI * 0.5);

            this.planes.push({ sprite: plane, baseY: ps.y, speed: ps.speed, bobAmp: ps.bobAmp, phase: ps.phase });
            layerChildren.push(plane);
        }

        //  Golden sunlit star glints floating in sky4
        const starPositions = [
            { x: 315, y: 185 },
            { x: 525, y: 415 },
            { x: 180, y: 365 }
        ];

        for (let i = 0; i < starPositions.length; i++)
        {
            const st = this.add.image(starPositions[i].x, starPositions[i].y, 'star')
                .setScale(1.2)
                .setTint(0xfff176);

            this.sunStars.push({ sprite: st, phase: i * 1.7 });
            layerChildren.push(st);
        }

        //  Group the sunny sky4 scene into a Phaser Layer so the live shader masks it cleanly
        this.sunnyLayer = this.add.layer(layerChildren).setDepth(10);

        //  ====================================================================
        //  LIVE SHADER MASK: Animated Star / Circle Radial Iris Wipe
        //  Polar star iris distance inspired by Inigo Quilez 2D polar shapes
        //  ====================================================================
        const maskFrag = `
        #ifdef GL_FRAGMENT_PRECISION_HIGH
        precision highp float;
        #else
        precision mediump float;
        #endif

        uniform float time;
        uniform vec2 resolution;
        uniform float uProgress;
        uniform vec2 uCenter;
        uniform float uStarMix;
        uniform float uPoints;

        varying vec2 outTexCoord;

        void main ()
        {
            float aspect = resolution.x / resolution.y;
            vec2 p = (outTexCoord - uCenter) * vec2(aspect, 1.0);

            float angle = atan(p.y, p.x + 0.00001) + time * 0.55;
            float starWave = 1.0 + uStarMix * 0.28 * cos(angle * uPoints);
            float dist = length(p) / starWave;

            //  Map uProgress (0..1) smoothly across the full screen diagonal
            float maxRadius = 1.65;
            float radius = uProgress * maxRadius - 0.05;
            float feather = 0.025;
            float alpha = 1.0 - smoothstep(radius - feather, radius + feather, dist);

            //  Mask filter reads output alpha (premultiplied white)
            gl_FragColor = vec4(alpha, alpha, alpha, alpha);
        }
        `;

        this.maskShader = this.make.shader({
            config: {
                name: 'RadialIrisWipeMaskShader',
                fragmentSource: maskFrag,
                initialUniforms: {
                    resolution: [ 800, 600 ],
                    uProgress: this.wipeProgress,
                    uCenter: [ this.wipeCenterX, this.wipeCenterY ],
                    uStarMix: this.starMix,
                    uPoints: this.starPoints
                },
                setupUniforms: (setUniform, drawingContext) =>
                {
                    setUniform('time', (this.game.loop.time % 1000000) / 1000);
                    setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                    setUniform('uProgress', this.wipeProgress);
                    setUniform('uCenter', [ this.wipeCenterX, this.wipeCenterY ]);
                    setUniform('uStarMix', this.starMix);
                    setUniform('uPoints', this.starPoints);
                }
            },
            x: 400,
            y: 300,
            width: 800,
            height: 600,
            add: false
        });

        this.sunnyLayer.enableFilters().filters.external.addMask(this.maskShader, false);

        //  Glowing luminous rim tracing the live iris wipe border (premultiplied alpha)
        const edgeFrag = `
        #ifdef GL_FRAGMENT_PRECISION_HIGH
        precision highp float;
        #else
        precision mediump float;
        #endif

        uniform float time;
        uniform vec2 resolution;
        uniform float uProgress;
        uniform vec2 uCenter;
        uniform float uStarMix;
        uniform float uPoints;

        varying vec2 outTexCoord;

        void main ()
        {
            float aspect = resolution.x / resolution.y;
            vec2 p = (outTexCoord - uCenter) * vec2(aspect, 1.0);

            float angle = atan(p.y, p.x + 0.00001) + time * 0.55;
            float starWave = 1.0 + uStarMix * 0.28 * cos(angle * uPoints);
            float dist = length(p) / starWave;

            float radius = uProgress * 1.65 - 0.05;
            float edgeDist = abs(dist - radius);

            float vis = smoothstep(0.01, 0.08, uProgress) * smoothstep(0.99, 0.90, uProgress);
            float ring = exp(-edgeDist * 55.0) * vis;
            float outerGlow = exp(-edgeDist * 14.0) * 0.45 * vis;

            vec3 goldCol = vec3(1.0, 0.92, 0.48);
            vec3 cyanCol = vec3(0.32, 0.94, 1.0);
            vec3 col = mix(goldCol, cyanCol, 0.5 + 0.5 * sin(angle * 3.0 - time * 3.0));
            col = col * (ring * 1.4 + outerGlow) + vec3(1.0) * ring * 0.55;

            float alpha = clamp(ring * 0.95 + outerGlow * 0.65, 0.0, 1.0);
            gl_FragColor = vec4(col * alpha, alpha);
        }
        `;

        this.edgeShader = this.add.shader({
            name: 'RadialIrisEdgeGlowShader',
            fragmentSource: edgeFrag,
            initialUniforms: {
                resolution: [ 800, 600 ],
                uProgress: this.wipeProgress,
                uCenter: [ this.wipeCenterX, this.wipeCenterY ],
                uStarMix: this.starMix,
                uPoints: this.starPoints
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('uProgress', this.wipeProgress);
                setUniform('uCenter', [ this.wipeCenterX, this.wipeCenterY ]);
                setUniform('uStarMix', this.starMix);
                setUniform('uPoints', this.starPoints);
            }
        }, 400, 300, 800, 600).setDepth(15);

        //  HUD title, mode status & bottom control hint
        this.add.text(400, 24, 'Radial Iris Wipe Transition', {
            fontFamily: 'monospace',
            fontSize: '21px',
            color: '#fff6c2',
            stroke: '#0a1026',
            strokeThickness: 5
        }).setOrigin(0.5).setDepth(25);

        this.statusText = this.add.text(400, 48, 'Shape: 5-Point Star  |  Auto-Cycle: ON', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#9ef2ff',
            stroke: '#0a1026',
            strokeThickness: 3
        }).setOrigin(0.5).setDepth(25);

        this.add.text(400, 572, 'Click Anywhere: Wipe from Point  |  SPACE: Star / Circle Shape  |  A: Auto-Cycle', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#dff8ff',
            stroke: '#0a1026',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(25);

        //  Click anywhere to center the iris wipe on the clicked point and toggle reveal
        this.input.on('pointerdown', (pointer) =>
        {
            this.wipeCenterX = Phaser.Math.Clamp(pointer.x / 800, 0.08, 0.92);
            this.wipeCenterY = Phaser.Math.Clamp(1.0 - pointer.y / 600, 0.08, 0.92);
            this.wipeTarget = (this.wipeTarget > 0.5) ? 0.0 : 1.0;
            this.holdTimer = 0;
        });

        this.input.keyboard.addKey('SPACE').on('down', () => this.cycleShape());
        this.input.keyboard.addKey('A').on('down', () => this.toggleAutoCycle());
    }

    cycleShape ()
    {
        this.shapeIndex = (this.shapeIndex + 1) % 3;

        if (this.shapeIndex === 0)
        {
            this.starMix = 1.0;
            this.starPoints = 5.0;
        }
        else if (this.shapeIndex === 1)
        {
            this.starMix = 0.0;
            this.starPoints = 5.0;
        }
        else
        {
            this.starMix = 0.85;
            this.starPoints = 8.0;
        }

        this.updateStatusText();
    }

    toggleAutoCycle ()
    {
        this.autoCycle = !this.autoCycle;
        this.updateStatusText();
    }

    updateStatusText ()
    {
        const shapes = [ '5-Point Star', 'Smooth Circle', '8-Point Starburst' ];
        const mode = this.autoCycle ? 'ON' : 'OFF';
        this.statusText.setText('Shape: ' + shapes[this.shapeIndex] + '  |  Auto-Cycle: ' + mode);
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        const t = time / 1000;

        //  Animate wipe progress smoothly toward target, with auto-cycle hold pauses
        const speed = 0.58;

        if (Math.abs(this.wipeTarget - this.wipeProgress) > 0.002)
        {
            const step = Math.sign(this.wipeTarget - this.wipeProgress) * speed * dt;

            if (Math.abs(step) >= Math.abs(this.wipeTarget - this.wipeProgress))
            {
                this.wipeProgress = this.wipeTarget;
            }
            else
            {
                this.wipeProgress += step;
            }
        }
        else if (this.autoCycle)
        {
            this.holdTimer += delta;

            if (this.holdTimer >= 850)
            {
                this.holdTimer = 0;
                this.wipeTarget = (this.wipeTarget > 0.5) ? 0.0 : 1.0;

                if (this.wipeTarget > 0.5)
                {
                    this.wipeCenterX = Phaser.Math.Linear(this.wipeCenterX, 0.5, 0.5);
                    this.wipeCenterY = Phaser.Math.Linear(this.wipeCenterY, 0.5, 0.5);
                }
            }
        }

        //  Animate Deep Space scene
        this.spaceStars.tilePositionX += 22 * dt;
        this.spaceStars.tilePositionY -= 12 * dt;
        this.planetA.setRotation(t * 0.08);
        this.planetB.setRotation(-t * 0.06);
        this.spaceUfo.setPosition(610 + Math.sin(t * 1.4) * 55, 175 + Math.cos(t * 2.1) * 20);
        this.spaceUfo.setRotation(Math.cos(t * 1.4) * 0.14);
        this.spaceShip.setPosition(230 + Math.sin(t * 1.1) * 65, 410 + Math.cos(t * 1.8) * 28);
        this.spaceShip.setRotation(Math.cos(t * 1.1) * 0.16);

        //  Animate Sunny Sky4 scene
        for (let i = 0; i < this.clouds.length; i++)
        {
            const c = this.clouds[i];
            c.sprite.x -= c.speed * dt;

            if (c.sprite.x < -120)
            {
                c.sprite.x = 920;
            }
        }

        for (let i = 0; i < this.planes.length; i++)
        {
            const pl = this.planes[i];
            pl.sprite.x += pl.speed * dt;
            pl.sprite.y = pl.baseY + Math.sin(t * 2.4 + pl.phase) * pl.bobAmp;

            if (pl.sprite.x > 870)
            {
                pl.sprite.x = -70;
            }
        }

        for (let i = 0; i < this.sunStars.length; i++)
        {
            const st = this.sunStars[i];
            st.sprite.setRotation(t * 1.2 + st.phase);
            st.sprite.setScale(1.1 + 0.2 * Math.sin(t * 4.0 + st.phase));
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#040614',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
