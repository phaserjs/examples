//  Ski Jumps
//  Inspired by "Ski!" by Charles Brannon and E. H. Foerster,
//  COMPUTE!'s First Book of Atari Games (COMPUTE! Publications, 1983), Part 5, pp. 179-190.
//  Reimagined in Phaser 4.3 World3D as a freestyle downhill ski jumping course with 3D ramps,
//  1x-4x tuck speed boosts, mid-air 360 spins, aerial bonus rings, and clean landing scoring.

class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.slopeHalfW = 14;
        this.courseLength = 620;
    }

    preload ()
    {
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        if (this.renderer.type !== Phaser.WEBGL || !this.add.world3D)
        {
            this.add.text(400, 300, 'Ski Jumps 3D requires Phaser 4.3 WebGL World3D.', {
                fontFamily: 'monospace',
                fontSize: '18px',
                color: '#ffffff'
            }).setOrigin(0.5);
            return;
        }

        this.highScore = 0;
        this.demoMode = true;

        this.world = this.add.world3D(400, 300, 1600, 1200).setScale(0.5);
        this.world.setBackgroundColor(0x7cc0f8);
        this.world.setAmbientColor(0x6e8fb0);
        this.world.setDirectionalLight(-0.45, -1.0, -0.35, 0xfff8eb, 1.08);
        this.world.setFog(0xd8ecff, 44, 132);
        this.world.setGlow();

        //  Create wedge ramp geometry once (side-view extrude rotated to slope along -Z)
        this.world.createExtrude('skiRamp', [ 0, 0, 7.5, 0, 7.5, 2.5 ], 5.4, null, false);

        this.buildHud();
        this.setupInput();
        this.startNewRun(true);
    }

    buildHud ()
    {
        const bar = this.add.graphics().setDepth(20);
        bar.fillStyle(0x0b172a, 0.84);
        bar.fillRect(0, 0, 800, 58);
        bar.fillRect(0, 548, 800, 52);
        bar.lineStyle(1.5, 0x7dd3fc, 0.65);
        bar.lineBetween(0, 58, 800, 58);
        bar.lineBetween(0, 548, 800, 548);

        this.add.text(400, 20, 'SKI JUMPS 3D', {
            fontFamily: 'monospace',
            fontSize: '23px',
            fontStyle: 'bold',
            color: '#f8fafc'
        }).setOrigin(0.5).setDepth(25);

        this.scoreText = this.add.text(24, 14, 'SCORE: 0', {
            fontFamily: 'monospace',
            fontSize: '17px',
            fontStyle: 'bold',
            color: '#fde047'
        }).setDepth(25);

        this.highText = this.add.text(24, 37, 'HIGH: 0   LANDINGS: 0', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#bae6fd'
        }).setDepth(25);

        this.tuckText = this.add.text(776, 14, 'TUCK: 3x BOOST', {
            fontFamily: 'monospace',
            fontSize: '15px',
            fontStyle: 'bold',
            color: '#4ade80'
        }).setOrigin(1, 0).setDepth(25);

        this.progressText = this.add.text(776, 37, 'AUTO DEMO', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#f8fafc'
        }).setOrigin(1, 0).setDepth(25);

        this.airBadge = this.add.text(400, 82, '', {
            fontFamily: 'monospace',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#fde047',
            backgroundColor: '#0f172add',
            padding: { x: 14, y: 6 }
        }).setOrigin(0.5).setDepth(25).setVisible(false);

        this.add.text(400, 574, 'Left/Right (A/D) line up jumps  •  Up/Down (W/S) tuck speed  •  Hold SPACE mid-air to spin, release upright to land!  •  R reset', {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#e2e8f0'
        }).setOrigin(0.5).setDepth(25);
    }

    setupInput ()
    {
        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys('W,A,S,D');
        this.keySpace = this.input.keyboard.addKey('SPACE');

        this.input.keyboard.addKey('R').on('down', () => this.startNewRun(false));
        this.keySpace.on('down', () =>
        {
            if (this.finished)
            {
                this.startNewRun(false);
            }
            else if (this.demoMode)
            {
                this.startNewRun(false);
            }
        });
    }

    buildPineTree (x, z)
    {
        const tree = this.world.addContainer(x, 0, z);
        const trunk = this.world.addCylinder(0, 0.5, 0, 0.24, 1.0, null, null, 8).setTint(0x6b4423);
        const c1 = this.world.addCone(0, 1.75, 0, 1.3, 2.1, null, null, 8).setTint(0x166534);
        const c2 = this.world.addCone(0, 2.9, 0, 0.95, 1.7, null, null, 8).setTint(0x15803d);
        const c3 = this.world.addCone(0, 3.85, 0, 0.58, 1.3, null, null, 8).setTint(0xdbeafe);
        tree.add([ trunk, c1, c2, c3 ]);
        return tree;
    }

    buildSkierModel ()
    {
        const skier = this.world.addContainer(0, 0, 0);
        const skiL = this.world.addBox(-0.34, 0.06, 0, 0.16, 0.08, 2.2).setTint(0xef4444);
        const skiR = this.world.addBox(0.34, 0.06, 0, 0.16, 0.08, 2.2).setTint(0xef4444);
        const legL = this.world.addBox(-0.28, 0.56, 0.05, 0.24, 0.85, 0.28).setTint(0x1e293b);
        const legR = this.world.addBox(0.28, 0.56, 0.05, 0.24, 0.85, 0.28).setTint(0x1e293b);
        const torso = this.world.addBox(0, 1.3, 0.02, 0.86, 0.94, 0.52).setTint(0x2563eb);
        const scarf = this.world.addBox(0, 1.7, 0.2, 0.56, 0.2, 0.52).setTint(0xfacc15);
        const head = this.world.addSphere(0, 2.02, -0.04, 0.35, null, null, 12).setTint(0xfef08a);
        skier.add([ skiL, skiR, legL, legR, torso, scarf, head ]);
        return skier;
    }

    buildJumpRamp (x, z, scaleY, tierColor)
    {
        //  Bold cobalt-blue 3D wedge ramp with wooden support sides & glowing takeoff lip
        const ramp = this.world.addMesh(x, 0, z, 'skiRamp')
            .setRotation(0, Math.PI / 2, 0)
            .setScale(1, scaleY, 1)
            .setTint(0x2563eb);

        const lipH = 2.5 * scaleY;

        //  Dark slate side truss rails along both ramp edges for unmistakable 3D silhouette
        this.world.addBox(x - 2.8, lipH * 0.5, z - 5.2, 0.28, lipH, 4.6).setTint(0x1e293b);
        this.world.addBox(x + 2.8, lipH * 0.5, z - 5.2, 0.28, lipH, 4.6).setTint(0x1e293b);

        //  Glowing warning stripes ascending the ramp face + blazing takeoff lip
        for (let s = 1; s <= 3; s++)
        {
            const frac = s / 4;
            this.world.addBox(x, lipH * frac + 0.08, z - 7.5 * frac, 4.4, 0.12, 0.55)
                .setTint(0xfef08a)
                .setLighting(false);
        }

        this.world.addBox(x, lipH + 0.08, z - 7.35, 5.7, 0.24, 0.55)
            .setTint(tierColor)
            .setLighting(false)
            .setGlow(0.95);

        //  Twin side guide flags framing the ramp entrance
        this.world.addCylinder(x - 3.0, 1.6, z, 0.11, 3.2, null, null, 8).setTint(tierColor);
        this.world.addBox(x - 2.55, 2.85, z, 0.85, 0.55, 0.08).setTint(tierColor).setLighting(false);
        this.world.addCylinder(x + 3.0, 1.6, z, 0.11, 3.2, null, null, 8).setTint(tierColor);
        this.world.addBox(x + 2.55, 2.85, z, 0.85, 0.55, 0.08).setTint(tierColor).setLighting(false);

        //  Painted emerald landing zone pad downrange so players aim their touchdown!
        const landZ = z - 21 - scaleY * 7;
        this.world.addPlane(x, 0.05, landZ, 7.6, 13.0)
            .setTint(0x10b981)
            .setAlpha(0.75);
        this.world.addBox(x - 3.9, 0.45, landZ, 0.24, 0.9, 13.0)
            .setTint(0x059669)
            .setLighting(false)
            .setGlow(0.45);
        this.world.addBox(x + 3.9, 0.45, landZ, 0.24, 0.9, 13.0)
            .setTint(0x059669)
            .setLighting(false)
            .setGlow(0.45);

        return { ramp, x, z, lipZ: z - 7.5, lipH, halfW: 2.75, scaleY, landZ, launched: false };
    }

    buildAerialHoop (x, y, z)
    {
        //  Hollow 3D glowing golden freestyle hoop to soar right through!
        const hoop = this.world.addContainer(x, y, z);
        const segs = 12;
        const rad = 1.95;

        for (let i = 0; i < segs; i++)
        {
            const ang = (i / segs) * Math.PI * 2;
            const seg = this.world.addBox(Math.cos(ang) * rad, Math.sin(ang) * rad, 0, 0.34, 0.95, 0.34)
                .setRotation(0, 0, ang)
                .setTint(0xfacc15)
                .setLighting(false)
                .setGlow(0.95);
            hoop.add(seg);
        }

        return hoop;
    }

    startNewRun (asDemo)
    {
        this.world.removeAll();
        this.demoMode = asDemo;
        this.score = 0;
        this.dist = 0;
        this.skierX = 0;
        this.skierY = 0;
        this.skierVy = 0;
        this.airborne = false;
        this.airSpin = 0;
        this.airTime = 0;
        this.airBonusEarned = 0;
        this.cleanLandings = 0;
        this.streak = 0;
        this.tuckLevel = 0.7;
        this.crashInvuln = 0;
        this.popupTimer = 0;
        this.finished = false;
        this.activeJump = null;
        this.airBadge.setVisible(false);

        //  Alpine snow mountain and groomed freestyle jumping piste
        this.world.addPlane(0, 0, -this.courseLength * 0.5 - 30, 92, this.courseLength + 180).setTint(0xc4dcf4);
        this.world.addPlane(0, 0.03, -this.courseLength * 0.5 - 30, this.slopeHalfW * 2 + 1.4, this.courseLength + 180).setTint(0xe8f3ff);
        this.world.addBox(-this.slopeHalfW - 1.4, 0.65, -this.courseLength * 0.5, 2.2, 1.3, this.courseLength + 100).setTint(0x6495cc);
        this.world.addBox(this.slopeHalfW + 1.4, 0.65, -this.courseLength * 0.5, 2.2, 1.3, this.courseLength + 100).setTint(0x6495cc);

        this.jumps = [];
        this.airRings = [];
        this.obstacles = [];

        //  Build 11 big-air ski jumps down the mountain with aerial golden rings along the flight arc!
        let rx = 0;
        for (let i = 0; i < 11; i++)
        {
            const z = -22 - i * 52;
            rx = i === 0 ? 0 : Phaser.Math.Clamp(rx + Phaser.Math.FloatBetween(-7.5, 7.5), -this.slopeHalfW + 5, this.slopeHalfW - 5);
            const scaleY = i % 3 === 2 ? 1.35 : (i % 2 === 1 ? 1.12 : 0.95);
            const lipCol = scaleY > 1.2 ? 0xf43f5e : (scaleY > 1.0 ? 0xf97316 : 0xfacc15);

            const jump = this.buildJumpRamp(rx, z, scaleY, lipCol);
            this.jumps.push(jump);

            //  Floating golden aerial hoop mid-flight above each jump!
            const ringZ = z - 15 - scaleY * 3.5;
            const ringY = 4.6 + scaleY * 2.4;
            const ringMesh = this.buildAerialHoop(rx, ringY, ringZ);
            this.airRings.push({ x: rx, y: ringY, z: ringZ, mesh: ringMesh, taken: false });

            //  Pine trees and boulders framing the slope OUTSIDE ramp corridors & landing zones
            for (let k = 0; k < 5; k++)
            {
                const oz = z + Phaser.Math.FloatBetween(-42, 6);
                const ox = Phaser.Math.FloatBetween(-this.slopeHalfW + 1.2, this.slopeHalfW - 1.2);
                if (Math.abs(ox - rx) < 5.6)
                {
                    continue;
                }
                if (Math.random() < 0.68)
                {
                    this.buildPineTree(ox, oz);
                    this.obstacles.push({ x: ox, z: oz, r: 1.05, hit: false });
                }
                else
                {
                    this.world.addMesh(ox, 0.62, oz, 'sphere6flat').setScale(1.15, 0.8, 0.95).setTint(0x64748b);
                    this.obstacles.push({ x: ox, z: oz, r: 1.0, hit: false });
                }
            }
        }

        //  Finish Lodge Archway
        const fz = -this.courseLength;
        this.world.addCylinder(-8.5, 3.4, fz, 0.28, 6.8, null, null, 10).setTint(0xef4444);
        this.world.addCylinder(8.5, 3.4, fz, 0.28, 6.8, null, null, 10).setTint(0xef4444);
        this.world.addBox(0, 6.1, fz, 17.5, 1.4, 0.45).setTint(0xfacc15).setLighting(false).setGlow(0.8);

        this.skier = this.buildSkierModel();
        this.skierShadow = this.world.addCylinder(0, 0.06, 0, 0.95, 0.04, null, null, 12)
            .setTint(0x1e3a5f)
            .setAlpha(0.36);

        this.snowSpray = this.world.addParticles(0, 0.3, 0, 'flares', {
            frame: [ 'white', 'yellow', 'blue' ],
            lifespan: { min: 250, max: 550 },
            speed: { min: 1.8, max: 5.5 },
            spread: 60,
            size: { start: 0.45, end: 0.05 },
            alpha: { start: 0.95, end: 0 },
            gravityY: -7,
            frequency: 45,
            maxParticles: 70
        });
        this.snowSpray.startFollow(this.skier, 0, 0.2, 0.9);

        this.refreshHud();
    }

    showBanner (msg, color, duration)
    {
        this.airBadge.setText(msg).setColor(color).setVisible(true);
        this.popupTimer = duration || 1300;
    }

    getSpeedMultiplier ()
    {
        if (this.tuckLevel > 0.78)
        {
            return 4;
        }
        if (this.tuckLevel > 0.52)
        {
            return 3;
        }
        if (this.tuckLevel > 0.26)
        {
            return 2;
        }
        return 1;
    }

    refreshHud ()
    {
        const mult = this.getSpeedMultiplier();
        const pct = Math.min(100, Math.round((this.dist / this.courseLength) * 100));
        this.scoreText.setText('SCORE: ' + this.score);
        this.highText.setText('HIGH: ' + this.highScore + '   LANDINGS: ' + this.cleanLandings);
        this.tuckText.setText('TUCK: ' + mult + 'x BOOST').setColor(mult >= 3 ? '#facc15' : '#4ade80');
        this.progressText.setText(this.demoMode ? 'AUTO DEMO (MOVE/SPACE TO PLAY)' : 'COURSE: ' + pct + '%');
    }

    update (time, delta)
    {
        if (!this.world)
        {
            return;
        }

        const dt = Math.min(delta, 40) / 1000;

        if (this.popupTimer > 0)
        {
            this.popupTimer -= delta;
            if (this.popupTimer <= 0 && !this.finished && !this.airborne)
            {
                this.airBadge.setVisible(false);
            }
        }
        if (this.crashInvuln > 0)
        {
            this.crashInvuln -= delta;
        }

        const left = this.cursors.left.isDown || this.wasd.A.isDown;
        const right = this.cursors.right.isDown || this.wasd.D.isDown;
        const up = this.cursors.up.isDown || this.wasd.W.isDown;
        const down = this.cursors.down.isDown || this.wasd.S.isDown;

        if ((left || right || up || down) && this.demoMode)
        {
            this.startNewRun(false);
            return;
        }

        if (!this.finished)
        {
            let steer = 0;
            let spinHeld = false;

            if (this.demoMode)
            {
                //  Auto-demo lines up cleanly with every upcoming ski jump ramp and nails a 360°!
                let nextJump = null;
                for (let i = 0; i < this.jumps.length; i++)
                {
                    if (!this.jumps[i].launched && this.jumps[i].lipZ < -this.dist + 2)
                    {
                        nextJump = this.jumps[i];
                        break;
                    }
                }
                const targetX = nextJump ? nextJump.x : 0;
                steer = Phaser.Math.Clamp((targetX - this.skierX) * 0.42, -1, 1);
                this.tuckLevel = Phaser.Math.Linear(this.tuckLevel, 0.82, 0.05);

                if (this.airborne && this.airSpin < Math.PI * 2 - 0.14)
                {
                    spinHeld = true;
                }
            }
            else
            {
                steer = (right ? 1 : 0) - (left ? 1 : 0);
                if (!this.airborne)
                {
                    const tuckDelta = ((up ? 1 : 0) - (down ? 1 : 0)) * dt * 1.05;
                    this.tuckLevel = Phaser.Math.Clamp(this.tuckLevel + tuckDelta, 0, 1);
                }
                spinHeld = this.keySpace.isDown;
            }

            const mult = this.getSpeedMultiplier();
            const forwardSpeed = 16 + this.tuckLevel * 18;
            const carveSpeed = this.airborne ? 6.5 : (14.5 + this.tuckLevel * 3.0);

            this.dist += forwardSpeed * dt;
            this.skierX = Phaser.Math.Clamp(this.skierX + steer * carveSpeed * dt, -this.slopeHalfW + 1.1, this.slopeHalfW - 1.1);
            const skierZ = -this.dist;

            //  Check ramp ascent and launch physics!
            let onRampHeight = 0;
            if (!this.airborne)
            {
                for (let i = 0; i < this.jumps.length; i++)
                {
                    const j = this.jumps[i];
                    if (Math.abs(this.skierX - j.x) <= j.halfW && skierZ <= j.z && skierZ >= j.lipZ - 1.2)
                    {
                        const progress = Phaser.Math.Clamp((j.z - skierZ) / 7.5, 0, 1);
                        onRampHeight = Math.max(onRampHeight, progress * j.lipH);

                        if (progress >= 0.92 && !j.launched)
                        {
                            j.launched = true;
                            this.airborne = true;
                            this.activeJump = j;
                            this.skierY = j.lipH;
                            this.skierVy = 8.4 + j.scaleY * 3.8 + this.tuckLevel * 4.5;
                            this.airSpin = 0;
                            this.airTime = 0;
                            this.airBonusEarned = 0;
                            this.snowSpray.explode(22, this.skierX, this.skierY, skierZ);
                            this.showBanner('BIG AIR!! HOLD SPACE TO SPIN!', '#7dd3fc', 1600);
                        }
                    }
                }
            }

            if (this.airborne)
            {
                this.airTime += dt;
                this.skierVy -= 17.5 * dt;
                this.skierY += this.skierVy * dt;

                if (spinHeld)
                {
                    this.airSpin += 5.9 * dt;
                    const spins = Math.floor((this.airSpin + 0.35) / (Math.PI * 2));
                    if (spins >= 1)
                    {
                        this.airBadge.setText((spins * 360) + '° SPIN! RELEASE UPRIGHT TO LAND!').setColor('#fde047').setVisible(true);
                    }
                }

                //  Check floating aerial golden rings
                for (let i = 0; i < this.airRings.length; i++)
                {
                    const r = this.airRings[i];
                    if (!r.taken && Math.hypot(this.skierX - r.x, this.skierY - r.y, skierZ - r.z) < 2.9)
                    {
                        r.taken = true;
                        r.mesh.setVisible(false);
                        this.airBonusEarned += 200;
                        this.snowSpray.explode(20, r.x, r.y, r.z);
                    }
                }

                //  Touchdown check!
                if (this.skierY <= 0)
                {
                    this.skierY = 0;
                    this.skierVy = 0;
                    this.airborne = false;

                    //  How close to upright (0 or multiple of 360°) did the skier land?
                    const remainder = Math.abs(Phaser.Math.Angle.Wrap(this.airSpin));
                    const fullSpins = Math.round(this.airSpin / (Math.PI * 2));
                    const cleanAngle = remainder < 0.72;
                    const inPad = this.activeJump && Math.abs(this.skierX - this.activeJump.x) < 4.2 && Math.abs(skierZ - this.activeJump.landZ) < 10.5;

                    if (cleanAngle)
                    {
                        this.cleanLandings++;
                        this.streak++;
                        const airPts = Math.round(this.airTime * 110 * mult);
                        const spinPts = fullSpins * 250;
                        const padBonus = inPad ? 150 : 0;
                        const totalPts = airPts + spinPts + padBonus + this.airBonusEarned;
                        this.score += totalPts;
                        if (this.score > this.highScore && !this.demoMode)
                        {
                            this.highScore = this.score;
                        }
                        const spinLabel = fullSpins > 0 ? (fullSpins * 360) + '° ' : '';
                        const padLabel = inPad ? 'SWEET SPOT! ' : '';
                        this.showBanner(spinLabel + padLabel + 'CLEAN LANDING +' + totalPts + '!', '#4ade80', 1500);
                        this.snowSpray.explode(28, this.skierX, 0.4, skierZ);
                    }
                    else
                    {
                        this.streak = 0;
                        this.score = Math.max(0, this.score - 50);
                        this.tuckLevel = 0.15;
                        this.crashInvuln = 1100;
                        this.showBanner('ROUGH LANDING! -50 PTS (LEVEL OUT BEFORE TOUCHDOWN!)', '#f87171', 1600);
                        this.snowSpray.explode(30, this.skierX, 0.5, skierZ);
                    }

                    this.airSpin = 0;
                    this.activeJump = null;
                }
            }
            else
            {
                this.skierY = onRampHeight;

                //  Ground obstacle check only when skiing on snow (you soar safely OVER obstacles mid-air!)
                if (this.crashInvuln <= 0)
                {
                    for (let i = 0; i < this.obstacles.length; i++)
                    {
                        const ob = this.obstacles[i];
                        if (!ob.hit && Math.hypot(this.skierX - ob.x, skierZ - ob.z) < ob.r + 0.55)
                        {
                            ob.hit = true;
                            this.streak = 0;
                            this.score = Math.max(0, this.score - 50);
                            this.tuckLevel = 0.12;
                            this.crashInvuln = 1100;
                            this.showBanner('CLIPPED OBSTACLE! -50 PTS', '#f87171', 1200);
                            this.snowSpray.explode(24, this.skierX, 0.8, skierZ);
                            break;
                        }
                    }
                }
            }

            //  Rotate aerial bonus rings
            for (let i = 0; i < this.airRings.length; i++)
            {
                if (!this.airRings[i].taken)
                {
                    this.airRings[i].mesh.rotationY += delta * 0.0028;
                }
            }

            //  Position skier + shadow
            this.skier.setPosition(this.skierX, this.skierY, skierZ);
            this.skierShadow.setPosition(this.skierX, 0.06, skierZ);
            const shScale = Math.max(0.35, 1 - this.skierY * 0.06);
            this.skierShadow.setScale(shScale, 1, shScale);

            if (this.airborne)
            {
                this.skier.rotationY = this.airSpin;
                this.skier.rotationX = Phaser.Math.Clamp(this.skierVy * 0.035, -0.32, 0.45);
                this.skier.rotationZ = -steer * 0.22;
            }
            else
            {
                this.skier.rotationY = Phaser.Math.Linear(this.skier.rotationY, -steer * 0.26, 0.18);
                this.skier.rotationZ = Phaser.Math.Linear(this.skier.rotationZ, -steer * 0.34, 0.18);
                this.skier.rotationX = onRampHeight > 0.05 ? 0.32 : -this.tuckLevel * 0.26;
            }

            //  Check finish archway
            if (this.dist >= this.courseLength)
            {
                this.finished = true;
                if (this.score > this.highScore && !this.demoMode)
                {
                    this.highScore = this.score;
                }
                this.showBanner('COURSE COMPLETE! SCORE: ' + this.score + '  (' + this.cleanLandings + ' LANDINGS)  — PRESS R', '#4ade80', 99999);
                if (this.demoMode)
                {
                    this.time.delayedCall(2000, () =>
                    {
                        if (this.demoMode)
                        {
                            this.startNewRun(true);
                        }
                    });
                }
            }

            //  Soaring alpine chase camera tracks height smoothly during big air!
            const camY = 5.4 + this.skierY * 0.72 + (1 - this.tuckLevel) * 1.1;
            const camDist = 10.5 + this.skierY * 0.35;
            this.world.camera.fov = Phaser.Math.Linear(this.world.camera.fov, 60 + this.tuckLevel * 10 + (this.airborne ? 6 : 0), 0.08);
            this.world.camera.setPosition(this.skierX * 0.7, camY, skierZ + camDist).lookAt(this.skierX * 0.8, 1.2 + this.skierY * 0.55, skierZ - 14);
            this.refreshHud();
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#7cc0f8',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
