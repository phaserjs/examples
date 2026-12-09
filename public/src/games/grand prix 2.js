//  ============================================================================
//  GRAND PRIX 2
//  Reimagined in Phaser 4.3 World3D from the 1983 Atari 400/800 BASIC listing
//  "Grand Prix 2" by Paul Bunn, published in:
//      Games for Your Atari Computer (Dell / Virgin Books, 1983), pp. 62-63.
//
//  Keep your Formula 1 car on the winding circuit as it curves ahead! Reach
//  the checkered finish gantry to claim a +1,000 point stage bonus and DOUBLE
//  your step multiplier (5 -> 10 -> 20 -> 40...) for the next faster run!
//  ============================================================================

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        if (this.renderer.type !== Phaser.WEBGL || !this.add.world3D)
        {
            this.add.text(400, 300, 'Grand Prix 2 requires WebGL (Phaser 4.3 World3D)', {
                fontFamily: 'monospace',
                fontSize: '18px',
                color: '#ffffff'
            }).setOrigin(0.5);

            return;
        }

        //  2x supersampled World3D arcade circuit
        const world = this.add.world3D(400, 300, 1600, 1200).setScale(0.5);

        world.setBackgroundColor(0x161b33);
        world.setAmbientColor(0x525c7a);
        world.setDirectionalLight(-0.4, -1, -0.5, 0xffe8c8, 1.05);
        world.setFog(0x161b33, 34, 88);
        world.setGlow(2.2, 1.1, 0.25);

        world.camera.setPosition(0, 4.1, 7.6).lookAt(0, 0.55, -13);

        this.world = world;
        this.trackHalfWidth = 3.6;
        this.curbWidth = 0.72;
        this.trackGenId = 0;
        this.trackContainer = null;

        //  Wide grass meadow beneath the continuous curved circuit
        world.addPlane(0, -0.04, -36, 180, 150).setTint(0x1f5e34);

        //  Sculpted low-poly Formula 1 car
        this.car = this.createFormulaCar();

        //  Crash spark emitter
        this.crashEmitter = world.addParticles(0, 0.6, 0, 'flares', {
            frame: [ 'yellow', 'red', 'white' ],
            lifespan: { min: 400, max: 800 },
            speed: { min: 2.5, max: 7.5 },
            spread: 180,
            gravityY: -9,
            size: { start: 0.9, end: 0.1 },
            alpha: { start: 1, end: 0 },
            tint: { start: 0xffe066, end: 0xff2a55 },
            blendMode: 'ADD',
            maxParticles: 120,
            frequency: -1
        });

        //  2D HUD
        this.hudGfx = this.add.graphics().setDepth(10);

        this.add.text(20, 14, 'GRAND PRIX 2', {
            fontFamily: 'monospace',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#ffe066'
        }).setDepth(12);

        this.modeBadge = this.add.text(184, 17, 'AUTO-DEMO', {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#0f172a',
            backgroundColor: '#ffe066',
            padding: { x: 6, y: 2 }
        }).setDepth(12);

        this.stageText = this.add.text(350, 16, 'STAGE 1', {
            fontFamily: 'monospace',
            fontSize: '17px',
            fontStyle: 'bold',
            color: '#38e8ff'
        }).setOrigin(0.5, 0).setDepth(12);

        this.stepText = this.add.text(500, 16, 'STEP: x5', {
            fontFamily: 'monospace',
            fontSize: '17px',
            fontStyle: 'bold',
            color: '#4ade80'
        }).setOrigin(0.5, 0).setDepth(12);

        this.scoreText = this.add.text(780, 16, 'SCORE: 0', {
            fontFamily: 'monospace',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(1, 0).setDepth(12);

        this.bannerText = this.add.text(400, 232, '', {
            fontFamily: 'monospace',
            fontSize: '34px',
            fontStyle: 'bold',
            color: '#ffe066',
            stroke: '#0b1020',
            strokeThickness: 6
        }).setOrigin(0.5).setDepth(14).setVisible(false);

        this.subBannerText = this.add.text(400, 288, '', {
            fontFamily: 'monospace',
            fontSize: '16px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#0b1020',
            strokeThickness: 4,
            align: 'center'
        }).setOrigin(0.5).setDepth(14).setVisible(false);

        this.add.text(400, 576, 'LEFT / RIGHT or A / D or DRAG: Steer F1 Car   |   Reach Finish to Double Step Value!   |   R: Restart', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#cbd5e1'
        }).setOrigin(0.5).setDepth(12);

        //  Controls
        this.cursors = this.input.keyboard.createCursorKeys();
        this.keys = this.input.keyboard.addKeys('A,D,SPACE,R');

        this.keys.R.on('down', () => this.startRun(false));
        this.keys.SPACE.on('down', () =>
        {
            if (this.autoDemo || this.state === 'crashed')
            {
                this.startRun(false);
            }
        });

        this.input.on('pointerdown', () =>
        {
            if (this.autoDemo || this.state === 'crashed')
            {
                this.startRun(false);
            }
        });

        this.bestScore = 0;
        this.startRun(true);
    }

    createFormulaCar ()
    {
        const world = this.world;
        const car = world.addContainer(0, 0.08, 0);

        car.add([
            //  Main crimson monocoque nose & body
            world.addBox(0, 0.26, 0.1, 0.88, 0.34, 2.2).setTint(0xe63946),
            world.addBox(0, 0.22, -1.25, 0.42, 0.22, 0.9).setTint(0xe63946),
            //  Front & rear aero wings
            world.addBox(0, 0.15, -1.62, 1.56, 0.1, 0.34).setTint(0xf8fafc),
            world.addBox(0, 0.66, 1.05, 1.52, 0.12, 0.4).setTint(0xf8fafc),
            world.addBox(-0.62, 0.46, 1.05, 0.08, 0.42, 0.4).setTint(0xe63946),
            world.addBox(0.62, 0.46, 1.05, 0.08, 0.42, 0.4).setTint(0xe63946),
            //  Driver cockpit & golden helmet
            world.addBox(0, 0.44, 0.05, 0.46, 0.22, 0.72).setTint(0x0f172a),
            world.addSphere(0, 0.62, 0.08, 0.22, null, null, 10).setTint(0xffe066),
            //  Four racing slicks
            world.addCylinder(-0.66, 0.22, -0.95, 0.26, 0.32, null, null, 12).setRotation(0, 0, Math.PI / 2).setTint(0x111827),
            world.addCylinder(0.66, 0.22, -0.95, 0.26, 0.32, null, null, 12).setRotation(0, 0, Math.PI / 2).setTint(0x111827),
            world.addCylinder(-0.72, 0.26, 0.78, 0.3, 0.38, null, null, 12).setRotation(0, 0, Math.PI / 2).setTint(0x111827),
            world.addCylinder(0.72, 0.26, 0.78, 0.3, 0.38, null, null, 12).setRotation(0, 0, Math.PI / 2).setTint(0x111827),
            //  Glowing rain-light / rear brake LED
            world.addBox(0, 0.32, 1.24, 0.22, 0.12, 0.08).setTint(0xff3b30).setLighting(false).setGlow(1.4)
        ]);

        return car;
    }

    startRun (isAutoDemo)
    {
        this.autoDemo = isAutoDemo;
        this.modeBadge.setVisible(isAutoDemo);
        this.score = 0;
        this.stage = 1;
        this.stepValue = 5;
        this.setupStage();
    }

    setupStage ()
    {
        this.state = 'racing';
        this.stageLength = 240 + (this.stage - 1) * 50;
        this.distance = 0;
        this.speed = 24 + (this.stage - 1) * 4.5;
        this.carX = 0;
        this.carBank = 0;
        this.carSteerVel = 0;
        this.stageTimer = 0;
        this.scoreAccum = 0;

        //  Smooth multi-harmonic curve parameters unique to each stage
        const ampScale = Math.min(1.35, 1 + (this.stage - 1) * 0.08);
        this.curveParams = {
            a1: 4.8 * ampScale,
            f1: 0.044 + (this.stage % 3) * 0.004,
            p1: Phaser.Math.FloatBetween(0, Math.PI * 2),
            a2: 2.9 * ampScale,
            f2: 0.092,
            p2: Phaser.Math.FloatBetween(0, Math.PI * 2),
            a3: 1.4 * ampScale,
            f3: 0.145,
            p3: Phaser.Math.FloatBetween(0, Math.PI * 2)
        };

        //  Build one seamless, continuously joined 3D ribbon track mesh for this stage
        this.buildStageTrack();

        this.car.setPosition(0, 0.08, 0);
        this.car.setRotation(0, 0, 0);
        this.car.setVisible(true);

        this.bannerText.setVisible(false);
        this.subBannerText.setVisible(false);
        this.refreshHudText();
    }

    //  Smooth C2 centerline function: straight launch apron, sweeping S-bends, smooth straight into finish
    getTrackCenterAtS (s)
    {
        if (s <= 14)
        {
            return 0;
        }

        const c = this.curveParams;
        const rampIn = Phaser.Math.Clamp((s - 14) / 26, 0, 1);
        const smoothIn = rampIn * rampIn * (3 - 2 * rampIn);

        const raw = Math.sin((s - 14) * c.f1 + c.p1) * c.a1
            + Math.sin((s - 14) * c.f2 + c.p2) * c.a2
            + Math.sin((s - 14) * c.f3 + c.p3) * c.a3;

        const baseOffset = Math.sin(c.p1) * c.a1 + Math.sin(c.p2) * c.a2 + Math.sin(c.p3) * c.a3;

        return (raw - baseOffset) * smoothIn;
    }

    getTrackSlopeAtS (s)
    {
        const eps = 0.25;

        return (this.getTrackCenterAtS(s + eps) - this.getTrackCenterAtS(s - eps)) / (eps * 2);
    }

    buildStageTrack ()
    {
        if (this.trackContainer)
        {
            this.trackContainer.destroy();
            this.trackContainer = null;
        }

        const world = this.world;
        const container = world.addContainer(0, 0, 0);
        const step = 2.0;
        const startS = -14;
        const endS = this.stageLength + 96;
        const totalSteps = Math.ceil((endS - startS) / step);
        const halfW = this.trackHalfWidth;
        const curbW = this.curbWidth;

        //  Precompute station centers and perpendicular right-hand normal vectors
        const stations = [];

        for (let i = 0; i <= totalSteps; i++)
        {
            const s = startS + i * step;
            const cx = this.getTrackCenterAtS(s);
            const cz = -s;
            const slope = this.getTrackSlopeAtS(s);

            //  Forward tangent along increasing s is (slope, -1); right perpendicular is (1, slope) normalized
            const len = Math.hypot(1, slope);
            const rx = 1 / len;
            const rz = slope / len;

            stations.push({ s, cx, cz, rx, rz });
        }

        const vertices = [];
        const indices = [];
        const colors = [];

        //  Helper to append one flat-colored quad (p0=near-left, p1=near-right, p2=far-left, p3=far-right)
        const pushQuad = (x0, y0, z0, x1, y1, z1, x2, y2, z2, x3, y3, z3, col) =>
        {
            const base = vertices.length / 3;

            vertices.push(
                x0, y0, z0,
                x1, y1, z1,
                x2, y2, z2,
                x3, y3, z3
            );

            colors.push(col, col, col, col);

            //  Counter-clockwise upward-facing triangles
            indices.push(base, base + 1, base + 3, base, base + 3, base + 2);
        };

        const yRoad = 0.04;
        const yCurb = 0.11;
        const yBase = -0.03;
        const yMark = 0.058;

        for (let i = 0; i < totalSteps; i++)
        {
            const a = stations[i];
            const b = stations[i + 1];
            const alt = (i % 2 === 0);

            const roadCol = alt ? 0x2a3244 : 0x333c50;
            const curbCol = alt ? 0xe63946 : 0xf8fafc;
            const curbSideCol = alt ? 0xb91c1c : 0xcbd5e1;

            //  Exact cross-section points at station A and station B along perpendicular normals
            const aLOutX = a.cx - a.rx * (halfW + curbW);
            const aLOutZ = a.cz - a.rz * (halfW + curbW);
            const aLInX = a.cx - a.rx * halfW;
            const aLInZ = a.cz - a.rz * halfW;
            const aRInX = a.cx + a.rx * halfW;
            const aRInZ = a.cz + a.rz * halfW;
            const aROutX = a.cx + a.rx * (halfW + curbW);
            const aROutZ = a.cz + a.rz * (halfW + curbW);

            const bLOutX = b.cx - b.rx * (halfW + curbW);
            const bLOutZ = b.cz - b.rz * (halfW + curbW);
            const bLInX = b.cx - b.rx * halfW;
            const bLInZ = b.cz - b.rz * halfW;
            const bRInX = b.cx + b.rx * halfW;
            const bRInZ = b.cz + b.rz * halfW;
            const bROutX = b.cx + b.rx * (halfW + curbW);
            const bROutZ = b.cz + b.rz * (halfW + curbW);

            //  Seamless main asphalt road deck
            pushQuad(aLInX, yRoad, aLInZ, aRInX, yRoad, aRInZ, bLInX, yRoad, bLInZ, bRInX, yRoad, bRInZ, roadCol);

            //  Left raised curb: outer skirt, flush top face, and inner lip
            pushQuad(aLOutX, yBase, aLOutZ, aLOutX, yCurb, aLOutZ, bLOutX, yBase, bLOutZ, bLOutX, yCurb, bLOutZ, curbSideCol);
            pushQuad(aLOutX, yCurb, aLOutZ, aLInX, yCurb, aLInZ, bLOutX, yCurb, bLOutZ, bLInX, yCurb, bLInZ, curbCol);
            pushQuad(aLInX, yCurb, aLInZ, aLInX, yRoad, aLInZ, bLInX, yCurb, bLInZ, bLInX, yRoad, bLInZ, curbSideCol);

            //  Right raised curb: inner lip, flush top face, and outer skirt
            pushQuad(aRInX, yRoad, aRInZ, aRInX, yCurb, aRInZ, bRInX, yRoad, bRInZ, bRInX, yCurb, bRInZ, curbSideCol);
            pushQuad(aRInX, yCurb, aRInZ, aROutX, yCurb, aROutZ, bRInX, yCurb, bRInZ, bROutX, yCurb, bROutZ, curbCol);
            pushQuad(aROutX, yCurb, aROutZ, aROutX, yBase, aROutZ, bROutX, yCurb, bROutZ, bROutX, yBase, bROutZ, curbSideCol);

            //  Center dashed lane stripe aligned cleanly with the curve
            if (alt && Math.abs(a.s - this.stageLength) > 3)
            {
                const mW = 0.11;
                const dStart = 0.2;
                const dEnd = 0.8;
                const s0x = Phaser.Math.Linear(a.cx, b.cx, dStart);
                const s0z = Phaser.Math.Linear(a.cz, b.cz, dStart);
                const s1x = Phaser.Math.Linear(a.cx, b.cx, dEnd);
                const s1z = Phaser.Math.Linear(a.cz, b.cz, dEnd);

                pushQuad(
                    s0x - a.rx * mW, yMark, s0z - a.rz * mW,
                    s0x + a.rx * mW, yMark, s0z + a.rz * mW,
                    s1x - b.rx * mW, yMark, s1z - b.rz * mW,
                    s1x + b.rx * mW, yMark, s1z + b.rz * mW,
                    0xffe066
                );
            }

            //  Checkered finish stripe right at stageLength
            if (a.s <= this.stageLength && b.s > this.stageLength)
            {
                const squares = 8;

                for (let q = 0; q < squares; q++)
                {
                    const t0 = -halfW + (q / squares) * (halfW * 2);
                    const t1 = -halfW + ((q + 1) / squares) * (halfW * 2);
                    const sqCol = (q % 2 === 0) ? 0xffffff : 0x111827;

                    pushQuad(
                        a.cx + a.rx * t0, yMark + 0.005, a.cz + a.rz * t0,
                        a.cx + a.rx * t1, yMark + 0.005, a.cz + a.rz * t1,
                        b.cx + b.rx * t0, yMark + 0.005, b.cz + b.rz * t0,
                        b.cx + b.rx * t1, yMark + 0.005, b.cz + b.rz * t1,
                        sqCol
                    );
                }
            }
        }

        //  Create unique stage track geometry (1 draw call for the entire curved highway!)
        this.trackGenId++;
        const geomKey = `gp2_track_${this.trackGenId}`;
        world.createGeometry(geomKey, vertices, undefined, indices, undefined, colors);

        const trackMesh = world.addMesh(0, 0, 0, geomKey);
        container.add(trackMesh);

        //  Roadside distance pylons spaced neatly outside the outer curbs
        for (let i = 4; i < totalSteps; i += 6)
        {
            const st = stations[i];

            if (Math.abs(st.s - this.stageLength) < 6)
            {
                continue;
            }

            const postOffset = halfW + curbW + 1.35;
            const postCol = ((i / 6) % 2 === 0) ? 0x60a5fa : 0xf59e0b;

            container.add([
                world.addBox(st.cx - st.rx * postOffset, 0.65, st.cz - st.rz * postOffset, 0.22, 1.3, 0.22).setTint(postCol),
                world.addBox(st.cx + st.rx * postOffset, 0.65, st.cz + st.rz * postOffset, 0.22, 1.3, 0.22).setTint(postCol)
            ]);
        }

        //  Checkered finish gantry aligned cleanly with the curve tangent at stageLength
        const fx = this.getTrackCenterAtS(this.stageLength);
        const fSlope = this.getTrackSlopeAtS(this.stageLength);
        const gantry = world.addContainer(fx, 0, -this.stageLength);

        gantry.add([
            world.addBox(-halfW - 0.85, 2.2, 0, 0.42, 4.4, 0.42).setTint(0xe2e8f0),
            world.addBox(halfW + 0.85, 2.2, 0, 0.42, 4.4, 0.42).setTint(0xe2e8f0),
            world.addBox(0, 4.2, 0, halfW * 2 + 2.3, 0.85, 0.45).setTint(0xffe066).setLighting(false).setGlow(0.95)
        ]);
        gantry.rotationY = Math.atan2(-fSlope, 1);
        container.add(gantry);

        this.trackContainer = container;
    }

    update (time, delta)
    {
        if (!this.world)
        {
            return;
        }

        const dt = Math.min(delta, 50) / 1000;

        if (this.autoDemo && (this.cursors.left.isDown || this.cursors.right.isDown || this.keys.A.isDown || this.keys.D.isDown))
        {
            this.startRun(false);

            return;
        }

        if (this.state === 'racing')
        {
            const dz = this.speed * dt;
            this.distance += dz;

            //  Slide the seamless stage track container toward the player car
            this.trackContainer.z = this.distance;

            //  Increment score continuously by stepValue (faithful to line 72: SC = SC + PI)
            this.scoreAccum += dt * 12;

            while (this.scoreAccum >= 1)
            {
                this.scoreAccum -= 1;
                this.score += this.stepValue;
            }

            if (!this.autoDemo)
            {
                this.bestScore = Math.max(this.bestScore, this.score);
            }

            //  Check stage finish line crossing
            if (this.distance >= this.stageLength)
            {
                this.onStageFinished();

                return;
            }

            //  Steer player or auto-demo AI smoothly along the curved spline
            const roadAtCar = this.getTrackCenterAtS(this.distance);
            const roadAhead = this.getTrackCenterAtS(this.distance + 8);

            if (this.autoDemo)
            {
                const aim = this.getTrackCenterAtS(this.distance + 5) - this.carX;
                this.carSteerVel = Phaser.Math.Clamp(aim * 5.2, -12, 12);
            }
            else
            {
                let dir = 0;

                if (this.cursors.left.isDown || this.keys.A.isDown)
                {
                    dir = -1;
                }
                else if (this.cursors.right.isDown || this.keys.D.isDown)
                {
                    dir = 1;
                }
                else if (this.input.activePointer.isDown)
                {
                    dir = Phaser.Math.Clamp((this.input.activePointer.x - 400) / 140, -1, 1);
                }

                this.carSteerVel = Phaser.Math.Linear(this.carSteerVel, dir * 12.5, 0.22);
            }

            this.carX += this.carSteerVel * dt;
            this.carBank = Phaser.Math.Linear(this.carBank, -this.carSteerVel * 0.025, 0.18);

            this.car.setPosition(this.carX, 0.08, 0);
            this.car.setRotation(0, -this.carSteerVel * 0.03, this.carBank);

            //  Camera smoothly tracks behind the car and peers into the upcoming turn
            this.world.camera.setPosition(this.carX * 0.72 + roadAtCar * 0.28, 4.1, 7.6).lookAt(roadAhead * 0.65 + this.carX * 0.35, 0.55, -13);

            //  Check off-track collision against exact curve perpendicular distance
            const slope = this.getTrackSlopeAtS(this.distance);
            const perpDist = Math.abs(this.carX - roadAtCar) / Math.hypot(1, slope);

            if (perpDist > this.trackHalfWidth - 0.45)
            {
                if (this.autoDemo)
                {
                    this.carX = roadAtCar;
                }
                else
                {
                    this.triggerCrash();
                }
            }
        }
        else if (this.state === 'stageclear')
        {
            this.stageTimer -= dt;

            if (this.stageTimer <= 0)
            {
                if (this.autoDemo)
                {
                    this.startRun(true);
                }
                else
                {
                    this.stage++;
                    this.stepValue *= 2;
                    this.setupStage();
                }
            }
        }

        this.refreshHudText();
        this.drawHud();
    }

    onStageFinished ()
    {
        this.state = 'stageclear';
        this.stageTimer = this.autoDemo ? 1.1 : 1.9;
        this.score += 1000;

        if (!this.autoDemo)
        {
            this.bestScore = Math.max(this.bestScore, this.score);
            this.bannerText.setText(`STAGE ${this.stage} FINISHED!`).setColor('#4ade80').setVisible(true);
            this.subBannerText.setText(`+1,000 BONUS!   STEP VALUE DOUBLED TO x${this.stepValue * 2}!`).setVisible(true);
        }
    }

    triggerCrash ()
    {
        this.state = 'crashed';
        this.car.setVisible(false);
        this.cameras.main.shake(260, 0.016);
        this.crashEmitter.explode(42, this.carX, 0.5, 0);

        this.bannerText.setText('YOU CRASHED!').setColor('#ff4d6d').setVisible(true);
        this.subBannerText.setText(`SCORE: ${this.score}   (BEST: ${this.bestScore})\nPRESS SPACE OR CLICK TO RACE AGAIN`).setVisible(true);
    }

    refreshHudText ()
    {
        this.stageText.setText(`STAGE ${this.stage}`);
        this.stepText.setText(`STEP: x${this.stepValue}`);
        this.scoreText.setText(`SCORE: ${this.score}`);
    }

    drawHud ()
    {
        const hud = this.hudGfx;
        hud.clear();

        hud.fillStyle(0x0b0f1e, 0.8);
        hud.fillRect(0, 0, 800, 48);
        hud.fillRect(0, 558, 800, 42);

        //  Stage distance progress bar along top edge below HUD
        const progress = Phaser.Math.Clamp(this.distance / this.stageLength, 0, 1);

        hud.fillStyle(0x1e293b, 0.9);
        hud.fillRoundedRect(240, 54, 320, 8, 4);
        hud.fillLinearGradient(240, 54, 560, 54, [ 0x38e8ff, 0xffe066, 0x4ade80 ]);
        hud.fillRoundedRect(240, 54, Math.max(8, 320 * progress), 8, 4);
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#161b33',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
