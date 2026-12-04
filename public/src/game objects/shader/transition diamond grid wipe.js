class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.spaceShips = [];
        this.spacePlanet = null;
        this.sunsetLayer = null;
        this.planes = [];
        this.sunsetGlints = [];
        this.maskShader = null;
        this.edgeShader = null;

        this.wipeProgress = 0.48;
        this.wipeTarget = 1.0;
        this.autoCycle = true;
        this.holdTimer = 0;
        this.patternIndex = 0;
        this.densityIndex = 1;
        this.gridCols = 14.0;
        this.statusText = null;
    }

    preload ()
    {
        this.load.image('space3', 'assets/skies/space3.png');
        this.load.image('sunset', 'assets/skies/sunset.png');
        this.load.image('xenonShip', 'assets/sprites/xenon2_ship.png');
        this.load.image('x2kShip', 'assets/sprites/x2kship.png');
        this.load.image('planet3', 'assets/sprites/planet3.png');
        this.load.image('ww2plane', 'assets/sprites/ww2plane.png');
        this.load.image('star', 'assets/sprites/star.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  ====================================================================
        //  SCENE A (Bottom): Space3 Fleet Scene
        //  ====================================================================
        this.add.image(400, 300, 'space3').setDisplaySize(800, 600).setDepth(0);

        this.spacePlanet = this.add.image(625, 195, 'planet3').setScale(0.9).setDepth(1);

        this.add.particles(400, 300, 'flares', {
            frame: [ 'blue', 'white', 'red' ],
            x: { min: -380, max: 380 },
            y: { min: -270, max: 270 },
            scale: { start: 0.16, end: 0.0 },
            alpha: { start: 0.8, end: 0.0 },
            speedY: { min: 25, max: 65 },
            lifespan: 1900,
            frequency: 80,
            blendMode: 'ADD',
            advance: 1400
        }).setDepth(2);

        //  Patrolling starfighters (xenon2_ship & x2kship both face UP)
        const fleetSpecs = [
            { key: 'xenonShip', x: 220, y: 245, scale: 1.55, ampX: 60, ampY: 22, speed: 1.2, phase: 0.0 },
            { key: 'x2kShip', x: 420, y: 390, scale: 1.85, ampX: 85, ampY: 28, speed: 0.95, phase: 1.6 },
            { key: 'xenonShip', x: 610, y: 420, scale: 1.35, ampX: 52, ampY: 20, speed: 1.4, phase: 3.1 }
        ];

        for (let i = 0; i < fleetSpecs.length; i++)
        {
            const fs = fleetSpecs[i];
            const ship = this.add.image(fs.x, fs.y, fs.key).setScale(fs.scale).setDepth(3);
            this.spaceShips.push({ sprite: ship, spec: fs });
        }

        //  ====================================================================
        //  SCENE B (Top Masked Layer): Golden Sunset with Squadron of Planes
        //  ====================================================================
        const sunsetBg = this.add.image(400, 300, 'sunset').setDisplaySize(800, 600);

        //  Warm atmospheric sun disc glow near the horizon
        const sunHalo = this.add.circle(400, 355, 118, 0xffae42, 0.22)
            .setBlendMode(Phaser.BlendModes.ADD);

        const layerChildren = [ sunsetBg, sunHalo ];

        //  Squadron of WW2 planes cruising across the sunset (ww2plane faces UP -> rotate +PI/2)
        const planeSpecs = [
            { x: 165, y: 215, scale: 0.78, speed: 132, bobAmp: 12, phase: 0.2 },
            { x: 355, y: 175, scale: 0.64, speed: 108, bobAmp: 10, phase: 1.5 },
            { x: 525, y: 295, scale: 0.92, speed: 152, bobAmp: 16, phase: 2.8 },
            { x: 680, y: 235, scale: 0.70, speed: 122, bobAmp: 12, phase: 4.1 }
        ];

        for (let i = 0; i < planeSpecs.length; i++)
        {
            const ps = planeSpecs[i];
            const plane = this.add.image(ps.x, ps.y, 'ww2plane')
                .setScale(ps.scale)
                .setRotation(Math.PI * 0.5)
                .setTint(0xffe0c2);

            this.planes.push({ sprite: plane, baseY: ps.y, speed: ps.speed, bobAmp: ps.bobAmp, phase: ps.phase });
            layerChildren.push(plane);
        }

        //  Warm sunset horizon starlight glints
        const glintPos = [
            { x: 250, y: 365 },
            { x: 540, y: 390 }
        ];

        for (let i = 0; i < glintPos.length; i++)
        {
            const g = this.add.image(glintPos[i].x, glintPos[i].y, 'star')
                .setScale(1.15)
                .setTint(0xffd27d);

            this.sunsetGlints.push({ sprite: g, phase: i * 2.2 });
            layerChildren.push(g);
        }

        this.sunsetLayer = this.add.layer(layerChildren).setDepth(10);

        //  ====================================================================
        //  LIVE SHADER MASK: Sweeping Tiled Diamond Grid Curtain
        //  Manhattan-distance diamond cell SDF tiled across aspect-corrected grid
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
        uniform float uCols;
        uniform float uPattern;

        varying vec2 outTexCoord;

        float getSweepDelay (vec2 nc)
        {
            if (uPattern < 0.5)
            {
                //  Diagonal wave sweep from bottom-left to top-right
                return clamp((nc.x + (1.0 - nc.y)) * 0.5, 0.0, 1.0);
            }
            if (uPattern < 1.5)
            {
                //  Left-to-right theatrical curtain sweep
                return nc.x;
            }
            //  Center-outward radial diamond ripple
            return clamp(length(nc - vec2(0.5, 0.5)) * 1.42, 0.0, 1.0);
        }

        void main ()
        {
            vec2 grid = vec2(uCols, uCols * (resolution.y / resolution.x));
            vec2 cellCoord = outTexCoord * grid;
            vec2 cellId = floor(cellCoord);
            vec2 f = fract(cellCoord) - 0.5;

            //  Normalized cell center & wave stagger delay
            vec2 nc = (cellId + 0.5) / grid;
            float delay = getSweepDelay(nc);

            float spread = 0.52;
            float localP = clamp(uProgress * (1.0 + spread) - delay * spread, 0.0, 1.0);

            //  Manhattan diamond distance (0.0 at tile center, 1.0 at tile corners)
            float diamondDist = abs(f.x) + abs(f.y);
            float threshold = localP * 1.12 - 0.06;
            float alpha = 1.0 - smoothstep(threshold - 0.04, threshold + 0.04, diamondDist);

            //  Mask filter reads output alpha
            gl_FragColor = vec4(alpha, alpha, alpha, alpha);
        }
        `;

        this.maskShader = this.make.shader({
            config: {
                name: 'DiamondGridWipeMaskShader',
                fragmentSource: maskFrag,
                initialUniforms: {
                    resolution: [ 800, 600 ],
                    uProgress: this.wipeProgress,
                    uCols: this.gridCols,
                    uPattern: this.patternIndex
                },
                setupUniforms: (setUniform, drawingContext) =>
                {
                    setUniform('time', (this.game.loop.time % 1000000) / 1000);
                    setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                    setUniform('uProgress', this.wipeProgress);
                    setUniform('uCols', this.gridCols);
                    setUniform('uPattern', this.patternIndex);
                }
            },
            x: 400,
            y: 300,
            width: 800,
            height: 600,
            add: false
        });

        this.sunsetLayer.enableFilters().filters.external.addMask(this.maskShader, false);

        //  Shimmering diamond frontier highlight tracing active opening/closing tiles
        const edgeFrag = `
        #ifdef GL_FRAGMENT_PRECISION_HIGH
        precision highp float;
        #else
        precision mediump float;
        #endif

        uniform float time;
        uniform vec2 resolution;
        uniform float uProgress;
        uniform float uCols;
        uniform float uPattern;

        varying vec2 outTexCoord;

        float getSweepDelay (vec2 nc)
        {
            if (uPattern < 0.5)
            {
                return clamp((nc.x + (1.0 - nc.y)) * 0.5, 0.0, 1.0);
            }
            if (uPattern < 1.5)
            {
                return nc.x;
            }
            return clamp(length(nc - vec2(0.5, 0.5)) * 1.42, 0.0, 1.0);
        }

        void main ()
        {
            vec2 grid = vec2(uCols, uCols * (resolution.y / resolution.x));
            vec2 cellCoord = outTexCoord * grid;
            vec2 cellId = floor(cellCoord);
            vec2 f = fract(cellCoord) - 0.5;

            vec2 nc = (cellId + 0.5) / grid;
            float delay = getSweepDelay(nc);

            float spread = 0.52;
            float localP = clamp(uProgress * (1.0 + spread) - delay * spread, 0.0, 1.0);
            float activeTile = smoothstep(0.02, 0.14, localP) * smoothstep(0.98, 0.86, localP);

            float diamondDist = abs(f.x) + abs(f.y);
            float threshold = localP * 1.12 - 0.06;
            float rim = exp(-abs(diamondDist - threshold) * 26.0) * activeTile;

            vec3 warmGold = vec3(1.0, 0.78, 0.32);
            vec3 skyCyan = vec3(0.32, 0.90, 1.0);
            vec3 col = mix(warmGold, skyCyan, localP) * rim * 1.35;

            float alpha = clamp(rim * 0.88, 0.0, 0.92);
            gl_FragColor = vec4(col * alpha, alpha);
        }
        `;

        this.edgeShader = this.add.shader({
            name: 'DiamondGridEdgeGlowShader',
            fragmentSource: edgeFrag,
            initialUniforms: {
                resolution: [ 800, 600 ],
                uProgress: this.wipeProgress,
                uCols: this.gridCols,
                uPattern: this.patternIndex
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('uProgress', this.wipeProgress);
                setUniform('uCols', this.gridCols);
                setUniform('uPattern', this.patternIndex);
            }
        }, 400, 300, 800, 600).setDepth(15);

        //  HUD title, mode readout & bottom control hint
        this.add.text(400, 24, 'Diamond Grid Wipe Transition', {
            fontFamily: 'monospace',
            fontSize: '21px',
            color: '#ffe5a8',
            stroke: '#0c081a',
            strokeThickness: 5
        }).setOrigin(0.5).setDepth(25);

        this.statusText = this.add.text(400, 48, 'Pattern: Diagonal  |  Grid: 14 Cols  |  Auto: ON', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#a8ecff',
            stroke: '#0c081a',
            strokeThickness: 3
        }).setOrigin(0.5).setDepth(25);

        this.add.text(400, 572, 'Click: Wipe Scene  |  SPACE: Sweep Pattern  |  G: Grid Density  |  A: Auto-Cycle', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#e8f4ff',
            stroke: '#0c081a',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(25);

        //  Interactive click & keyboard controls
        this.input.on('pointerdown', () =>
        {
            this.wipeTarget = (this.wipeTarget > 0.5) ? 0.0 : 1.0;
            this.holdTimer = 0;
        });

        this.input.keyboard.addKey('SPACE').on('down', () => this.cyclePattern());
        this.input.keyboard.addKey('G').on('down', () => this.cycleDensity());
        this.input.keyboard.addKey('A').on('down', () => this.toggleAutoCycle());
    }

    cyclePattern ()
    {
        this.patternIndex = (this.patternIndex + 1) % 3;
        this.updateStatusText();
    }

    cycleDensity ()
    {
        const densities = [ 9.0, 14.0, 22.0 ];
        this.densityIndex = (this.densityIndex + 1) % densities.length;
        this.gridCols = densities[this.densityIndex];
        this.updateStatusText();
    }

    toggleAutoCycle ()
    {
        this.autoCycle = !this.autoCycle;
        this.updateStatusText();
    }

    updateStatusText ()
    {
        const patterns = [ 'Diagonal', 'Horizontal', 'Radial' ];
        const autoLabel = this.autoCycle ? 'ON' : 'OFF';
        this.statusText.setText('Pattern: ' + patterns[this.patternIndex] + '  |  Grid: ' + this.gridCols + ' Cols  |  Auto: ' + autoLabel);
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        const t = time / 1000;

        //  Animate wipe progress smoothly with brief pauses at 0% and 100%
        const speed = 0.52;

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
            }
        }

        //  Animate Space3 fleet scene
        this.spacePlanet.setRotation(t * 0.07);

        for (let i = 0; i < this.spaceShips.length; i++)
        {
            const item = this.spaceShips[i];
            const s = item.spec;
            item.sprite.setPosition(
                s.x + Math.sin(t * s.speed + s.phase) * s.ampX,
                s.y + Math.cos(t * s.speed * 1.4 + s.phase) * s.ampY
            );
            item.sprite.setRotation(Math.cos(t * s.speed + s.phase) * 0.16);
        }

        //  Animate Sunset squadron planes
        for (let i = 0; i < this.planes.length; i++)
        {
            const pl = this.planes[i];
            pl.sprite.x += pl.speed * dt;
            pl.sprite.y = pl.baseY + Math.sin(t * 2.2 + pl.phase) * pl.bobAmp;

            if (pl.sprite.x > 875)
            {
                pl.sprite.x = -75;
            }
        }

        for (let i = 0; i < this.sunsetGlints.length; i++)
        {
            const g = this.sunsetGlints[i];
            g.sprite.setRotation(t * 1.4 + g.phase);
            g.sprite.setScale(1.0 + 0.25 * Math.sin(t * 4.5 + g.phase));
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#050614',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
