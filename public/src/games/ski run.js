//  ============================================================================
//  SKI RUN
//  Reimagined in Phaser 4.3 World3D from the 1983 Atari 400/800 100% Machine
//  Code listing "Ski Run" by Paul Dunning, published in:
//      Games for Your Atari Computer (Dell / Virgin Books, 1983), pp. 92-97.
//
//  Carve down the sunlit alpine mountainside in Phaser 4.3 World3D! Slice
//  through blue slalom flags to score points and dodge evergreen pine trees
//  at all costs. Finish a slope to climb to a steeper, faster mountain!
//  ============================================================================

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('snowflake', 'assets/particles/snowflake.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        if (this.renderer.type !== Phaser.WEBGL || !this.add.world3D)
        {
            this.add.text(400, 300, 'Ski Run requires WebGL (Phaser 4.3 World3D)', {
                fontFamily: 'monospace',
                fontSize: '18px',
                color: '#ffffff'
            }).setOrigin(0.5);

            return;
        }

        //  2x supersampled World3D alpine slope
        const world = this.add.world3D(400, 300, 1600, 1200).setScale(0.5);

        world.setBackgroundColor(0x93c5fd);
        world.setAmbientColor(0x7d92ad);
        world.setDirectionalLight(-0.45, -1, -0.35, 0xfffaf0, 1.05);
        world.setFog(0xdbeafe, 24, 68);
        world.setShadows(34, 1024);
        world.setGlow(1.8, 1.1, 0.25);

        world.camera.setPosition(0, 4.6, 7.6).lookAt(0, 0.8, -12);

        this.world = world;
        this.slopeHalfW = 7.4;

        //  Crisp sunlit snow piste + distant winter border banks
        world.addPlane(0, 0, -28, 140, 120).setTint(0xf1f5f9);
        world.addPlane(0, 0.02, -28, this.slopeHalfW * 2, 120).setTint(0xffffff);

        //  Gently drifting alpine snowfall overhead
        world.addParticles(0, 8, -12, 'snowflake', {
            lifespan: { min: 3200, max: 5200 },
            speed: { min: 0.4, max: 1.0 },
            direction: { x: 0.12, y: -1, z: 0.4 },
            spread: 24,
            zone: { x: 26, y: 2, z: 32 },
            size: { start: 0.22, end: 0.12 },
            alpha: { start: 0.85, end: 0 },
            tint: 0xffffff,
            frequency: 35,
            quantity: 2,
            maxParticles: 240
        });

        //  Snow spray burst on carving & blue flag pickups
        this.sprayEmitter = world.addParticles(0, 0.3, 0, 'flares', {
            frame: [ 'white', 'blue' ],
            lifespan: { min: 300, max: 620 },
            speed: { min: 1.8, max: 5.0 },
            spread: 110,
            gravityY: -9,
            size: { start: 0.55, end: 0.08 },
            alpha: { start: 0.95, end: 0 },
            tint: { start: 0x7dd3fc, end: 0xffffff },
            blendMode: 'ADD',
            maxParticles: 120,
            frequency: -1
        });

        //  Sculpted low-poly 3D Skier
        this.skier = this.createSkierMesh();

        //  Pooled pine trees (border forest + active slalom obstacles)
        this.trees = [];

        for (let i = 0; i < 38; i++)
        {
            const mesh = this.createPineTreeMesh();
            this.trees.push({
                mesh,
                x: 0,
                z: 0,
                isBorder: i < 16
            });
        }

        //  Pooled blue slalom scoring flags (faithful to "run over the blue flags")
        this.flags = [];

        for (let i = 0; i < 12; i++)
        {
            const mesh = this.createBlueFlagMesh();
            this.flags.push({
                mesh,
                x: 0,
                z: 0,
                collected: false
            });
        }

        //  Finish gate arch for completing each mountain run
        this.finishArch = world.addContainer(0, 0, -90);
        this.finishArch.add([
            world.addCylinder(-this.slopeHalfW + 0.4, 2.2, 0, 0.22, 4.4, null, null, 10).setTint(0xe63946),
            world.addCylinder(this.slopeHalfW - 0.4, 2.2, 0, 0.22, 4.4, null, null, 10).setTint(0xe63946),
            world.addBox(0, 4.2, 0, this.slopeHalfW * 2 - 0.4, 0.8, 0.35).setTint(0xffe066).setLighting(false).setGlow(0.8),
            world.addBox(0, 0.04, 0, this.slopeHalfW * 2 - 0.8, 0.03, 0.9).setTint(0xe63946).setLighting(false)
        ]);
        this.finishArch.setVisible(false);

        //  2D HUD
        this.hudGfx = this.add.graphics().setDepth(10);

        this.add.text(20, 14, 'SKI RUN', {
            fontFamily: 'monospace',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#38e8ff'
        }).setDepth(12);

        this.modeBadge = this.add.text(130, 17, 'AUTO-DEMO', {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#0f172a',
            backgroundColor: '#ffe066',
            padding: { x: 6, y: 2 }
        }).setDepth(12);

        this.mountainText = this.add.text(350, 16, 'MOUNTAIN 1', {
            fontFamily: 'monospace',
            fontSize: '17px',
            fontStyle: 'bold',
            color: '#ffe066'
        }).setOrigin(0.5, 0).setDepth(12);

        this.flagsText = this.add.text(530, 16, 'FLAGS: 0', {
            fontFamily: 'monospace',
            fontSize: '17px',
            fontStyle: 'bold',
            color: '#60a5fa'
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
            stroke: '#0f172a',
            strokeThickness: 6
        }).setOrigin(0.5).setDepth(14).setVisible(false);

        this.subBannerText = this.add.text(400, 288, '', {
            fontFamily: 'monospace',
            fontSize: '16px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#0f172a',
            strokeThickness: 4,
            align: 'center'
        }).setOrigin(0.5).setDepth(14).setVisible(false);

        this.add.text(400, 576, 'LEFT / RIGHT or A / D or DRAG: Carve Skier   |   Hit Blue Flags (+100)   |   Avoid Pine Trees!   |   R: Reset', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#e2e8f0'
        }).setOrigin(0.5).setDepth(12);

        //  Controls
        this.cursors = this.input.keyboard.createCursorKeys();
        this.keys = this.input.keyboard.addKeys('A,D,SPACE,R');

        this.keys.R.on('down', () => this.startSession(false));
        this.keys.SPACE.on('down', () =>
        {
            if (this.autoDemo || this.state === 'crashed')
            {
                this.startSession(false);
            }
        });

        this.input.on('pointerdown', () =>
        {
            if (this.autoDemo || this.state === 'crashed')
            {
                this.startSession(false);
            }
        });

        this.bestScore = 0;
        this.startSession(true);
    }

    createSkierMesh ()
    {
        const world = this.world;
        const root = world.addContainer(0, 0, 0);

        root.add([
            //  Twin racing skis
            world.addBox(-0.24, 0.05, 0, 0.12, 0.06, 1.55).setTint(0x1d4ed8),
            world.addBox(0.24, 0.05, 0, 0.12, 0.06, 1.55).setTint(0x1d4ed8),
            //  Ski boots & legs
            world.addBox(-0.22, 0.36, 0.05, 0.18, 0.56, 0.22).setTint(0x1e293b),
            world.addBox(0.22, 0.36, 0.05, 0.18, 0.56, 0.22).setTint(0x1e293b),
            //  Crimson alpine parka torso
            world.addBox(0, 0.88, 0, 0.62, 0.66, 0.36).setTint(0xe63946),
            //  Head & golden ski helmet/beanie
            world.addSphere(0, 1.42, -0.04, 0.22, null, null, 10).setTint(0xfde68a),
            world.addCone(0, 1.62, -0.04, 0.22, 0.24, null, null, 10).setTint(0xffe066),
            //  Angled ski poles
            world.addCylinder(-0.42, 0.58, 0.18, 0.03, 1.0, null, null, 6).setRotation(0.35, 0, 0.2).setTint(0x475569),
            world.addCylinder(0.42, 0.58, 0.18, 0.03, 1.0, null, null, 6).setRotation(0.35, 0, -0.2).setTint(0x475569)
        ]);

        return root;
    }

    createPineTreeMesh ()
    {
        const world = this.world;
        const tree = world.addContainer(0, 0, 0);

        tree.add([
            world.addCylinder(0, 0.45, 0, 0.22, 0.9, null, null, 8).setTint(0x78350f),
            world.addCone(0, 1.35, 0, 1.05, 1.6, null, null, 8).setTint(0x166534),
            world.addCone(0, 2.2, 0, 0.82, 1.4, null, null, 8).setTint(0x15803d),
            world.addCone(0, 2.95, 0, 0.54, 1.05, null, null, 8).setTint(0xe2e8f0)
        ]);

        return tree;
    }

    createBlueFlagMesh ()
    {
        const world = this.world;
        const flag = world.addContainer(0, 0, 0);

        flag.add([
            world.addCylinder(0, 1.05, 0, 0.06, 2.1, null, null, 8).setTint(0xe2e8f0),
            world.addBox(0.45, 1.65, 0, 0.85, 0.55, 0.08).setTint(0x2563eb).setLighting(false).setGlow(0.95),
            world.addSphere(0, 2.15, 0, 0.12, null, null, 8).setTint(0x38e8ff).setLighting(false).setGlow(1.1)
        ]);

        return flag;
    }

    startSession (isAutoDemo)
    {
        this.autoDemo = isAutoDemo;
        this.modeBadge.setVisible(isAutoDemo);
        this.score = 0;
        this.mountain = 1;
        this.flagsHit = 0;
        this.setupMountain();
    }

    setupMountain ()
    {
        this.state = 'skiing';
        this.slopeLength = 210 + (this.mountain - 1) * 45;
        this.distance = 0;
        this.speed = 19 + (this.mountain - 1) * 3.8;
        this.skierX = 0;
        this.skierVx = 0;
        this.skierLean = 0;
        this.stageTimer = 0;
        this.finishSpawned = false;
        this.finishZ = -999;

        this.finishArch.setVisible(false);
        this.skier.setPosition(0, 0, 0);
        this.skier.setRotation(0, 0, 0);

        //  Place border pine trees lining both sides of the alpine chute
        for (let i = 0; i < 16; i++)
        {
            const t = this.trees[i];
            const side = (i % 2 === 0) ? -1 : 1;
            t.x = side * (this.slopeHalfW + 1.4 + (i % 3) * 0.7);
            t.z = -Math.floor(i / 2) * 8.5 + 2;
            t.mesh.setPosition(t.x, 0, t.z);
        }

        //  Place inner obstacle pine trees spread smoothly down the slope (clear start runway!)
        for (let i = 16; i < this.trees.length; i++)
        {
            const t = this.trees[i];
            t.z = -12 - (i - 16) * 2.8;
            t.x = this.pickInnerX(i);
            t.mesh.setPosition(t.x, 0, t.z);
        }

        //  Place glowing blue slalom flags weaving down the slope
        for (let i = 0; i < this.flags.length; i++)
        {
            const f = this.flags[i];
            f.z = -9 - i * 5.6;
            f.x = Math.sin(i * 1.15) * (this.slopeHalfW - 2.2);
            f.collected = false;
            f.mesh.setVisible(true);
            f.mesh.setPosition(f.x, 0, f.z);
        }

        this.bannerText.setVisible(false);
        this.subBannerText.setVisible(false);
        this.refreshHud();
    }

    pickInnerX (seed)
    {
        const candidate = Phaser.Math.FloatBetween(-this.slopeHalfW + 1.1, this.slopeHalfW - 1.1);

        //  Keep immediate spawn path open on first frame
        if (seed === 16 && Math.abs(candidate) < 2.2)
        {
            return candidate < 0 ? -3.2 : 3.2;
        }

        return candidate;
    }

    refreshHud ()
    {
        this.mountainText.setText(`MOUNTAIN ${this.mountain}`);
        this.flagsText.setText(`FLAGS: ${this.flagsHit}`);
        this.scoreText.setText(`SCORE: ${this.score}`);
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
            this.startSession(false);

            return;
        }

        if (this.state === 'skiing')
        {
            const dz = this.speed * dt;
            this.distance += dz;

            //  Steer skier (auto-demo or player)
            if (this.autoDemo)
            {
                this.runAutoSkier();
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

                this.skierVx = Phaser.Math.Linear(this.skierVx, dir * 10.5, 0.22);
            }

            this.skierX = Phaser.Math.Clamp(this.skierX + this.skierVx * dt, -this.slopeHalfW + 0.7, this.slopeHalfW - 0.7);
            this.skierLean = Phaser.Math.Linear(this.skierLean, -this.skierVx * 0.032, 0.2);

            this.skier.setPosition(this.skierX, 0, 0);
            this.skier.setRotation(0.08, -this.skierVx * 0.045, this.skierLean);

            //  Subtle follow camera looking down the alpine slope
            this.world.camera.setPosition(this.skierX * 0.55, 4.6, 7.6).lookAt(this.skierX * 0.3, 0.85, -12);

            //  Move all pine trees toward camera and recycle past z = +7
            const remaining = this.slopeLength - this.distance;

            for (const t of this.trees)
            {
                t.z += dz;

                if (t.z > 7)
                {
                    t.z -= 64;

                    if (!t.isBorder)
                    {
                        //  Stop spawning inner trees right on top of the finish gate
                        if (remaining < 72)
                        {
                            t.x = (Math.random() < 0.5 ? -1 : 1) * (this.slopeHalfW + 2.4);
                        }
                        else
                        {
                            t.x = Phaser.Math.FloatBetween(-this.slopeHalfW + 0.9, this.slopeHalfW - 0.9);
                        }
                    }
                }

                t.mesh.setPosition(t.x, 0, t.z);

                //  Check tree collision!
                if (!t.isBorder && Math.abs(t.z) < 0.75 && Math.abs(t.x - this.skierX) < 0.88)
                {
                    if (this.autoDemo)
                    {
                        t.z = -58;
                    }
                    else
                    {
                        this.triggerWipeout();

                        return;
                    }
                }
            }

            //  Move blue slalom flags and check scoring pickups
            for (const f of this.flags)
            {
                f.z += dz;

                if (f.z > 7)
                {
                    f.z -= 67;
                    f.x = Phaser.Math.FloatBetween(-this.slopeHalfW + 1.4, this.slopeHalfW - 1.4);
                    f.collected = false;
                    f.mesh.setVisible(true);
                }

                f.mesh.setPosition(f.x, 0, f.z);

                if (!f.collected && Math.abs(f.z) < 0.95 && Math.abs(f.x - this.skierX) < 1.15)
                {
                    f.collected = true;
                    f.mesh.setVisible(false);
                    this.flagsHit++;
                    this.score += 100 * this.mountain;

                    if (!this.autoDemo)
                    {
                        this.bestScore = Math.max(this.bestScore, this.score);
                    }

                    this.sprayEmitter.explode(18, f.x, 1.0, 0);
                }
            }

            //  Spawn finish arch near bottom of mountain
            if (!this.finishSpawned && remaining <= 64)
            {
                this.finishSpawned = true;
                this.finishZ = -remaining;
                this.finishArch.setVisible(true);
            }

            if (this.finishSpawned)
            {
                this.finishZ += dz;
                this.finishArch.setPosition(0, 0, this.finishZ);

                if (this.finishZ >= 0)
                {
                    this.onMountainComplete();

                    return;
                }
            }
        }
        else if (this.state === 'cleared')
        {
            this.stageTimer -= dt;

            if (this.stageTimer <= 0)
            {
                if (this.autoDemo)
                {
                    this.startSession(true);
                }
                else
                {
                    this.mountain++;
                    this.setupMountain();
                }
            }
        }

        this.refreshHud();
        this.drawHud();
    }

    runAutoSkier ()
    {
        //  Aim toward nearest upcoming blue flag while dodging any tree directly ahead
        let targetX = 0;
        let nearestFlagZ = -999;

        for (const f of this.flags)
        {
            if (!f.collected && f.z < -1.5 && f.z > nearestFlagZ)
            {
                nearestFlagZ = f.z;
                targetX = f.x;
            }
        }

        for (const t of this.trees)
        {
            if (!t.isBorder && t.z < 0.4 && t.z > -11 && Math.abs(t.x - this.skierX) < 1.9)
            {
                targetX = (this.skierX < t.x) ? t.x - 2.6 : t.x + 2.6;
            }
        }

        targetX = Phaser.Math.Clamp(targetX, -this.slopeHalfW + 1.2, this.slopeHalfW - 1.2);
        this.skierVx = Phaser.Math.Clamp((targetX - this.skierX) * 4.5, -9.5, 9.5);
    }

    onMountainComplete ()
    {
        this.state = 'cleared';
        this.stageTimer = this.autoDemo ? 1.1 : 1.9;
        const bonus = 500 * this.mountain;
        this.score += bonus;

        if (!this.autoDemo)
        {
            this.bestScore = Math.max(this.bestScore, this.score);
            this.sprayEmitter.explode(36, this.skierX, 1.2, 0);
            this.bannerText.setText(`MOUNTAIN ${this.mountain} COMPLETE!`).setColor('#4ade80').setVisible(true);
            this.subBannerText.setText(`+${bonus} SLOPE BONUS!  CLIMBING TO STEEPER MOUNTAIN ${this.mountain + 1}...`).setVisible(true);
        }
    }

    triggerWipeout ()
    {
        this.state = 'crashed';
        this.skier.setRotation(1.2, 0.6, 1.1);
        this.cameras.main.shake(260, 0.015);
        this.sprayEmitter.explode(34, this.skierX, 0.8, 0);

        this.bannerText.setText('TREE WIPEOUT!').setColor('#ff4d6d').setVisible(true);
        this.subBannerText.setText(`SCORE: ${this.score}   (BEST: ${this.bestScore})   •   MOUNTAIN ${this.mountain}\nPRESS SPACE OR CLICK TO HIT THE SLOPES AGAIN`).setVisible(true);
    }

    drawHud ()
    {
        const hud = this.hudGfx;
        hud.clear();

        hud.fillStyle(0x0b162c, 0.82);
        hud.fillRect(0, 0, 800, 48);
        hud.fillRect(0, 558, 800, 42);

        //  Slope progress gauge
        const progress = Phaser.Math.Clamp(this.distance / this.slopeLength, 0, 1);

        hud.fillStyle(0x1e293b, 0.85);
        hud.fillRoundedRect(240, 54, 320, 8, 4);
        hud.fillLinearGradient(240, 54, 560, 54, [ 0x38e8ff, 0x2563eb, 0xffe066 ]);
        hud.fillRoundedRect(240, 54, Math.max(8, 320 * progress), 8, 4);
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#93c5fd',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
