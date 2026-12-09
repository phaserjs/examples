//  ============================================================================
//  TANK BATTLE
//  Reimagined in Phaser 4.3 World3D from the 1983 Atari 400/800 BASIC listing
//  "Tank Battle" by Paul Bunn, published in:
//      Games for Your Atari Computer (Dell / Virgin Books, 1983), pp. 56-59.
//
//  Paul Bunn's original pitted two joystick tanks in a timed 14-shot duel.
//  Here the battleground comes alive in Phaser 4.3 World3D with articulated
//  low-poly tanks, tactical cover bunkers, 1-bounce ricochet shells off walls
//  and corners, shadows, and both 1P vs AI and 2P Local modes!
//  ============================================================================

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
        this.load.image('concrete', [ 'assets/textures/retro-256/industrial-concrete.png', 'assets/textures/retro-256/industrial-concrete-n.png' ]);
        this.load.image('wall', [ 'assets/textures/retro-256/industrial-wall.png', 'assets/textures/retro-256/industrial-wall-n.png' ]);
        this.load.image('crate', [ 'assets/textures/retro-256/tech-crate.png', 'assets/textures/retro-256/tech-crate-n.png' ]);
    }

    create ()
    {
        if (this.renderer.type !== Phaser.WEBGL || !this.add.world3D)
        {
            this.add.text(400, 300, 'Tank Battle requires WebGL (Phaser 4.3 World3D)', {
                fontFamily: 'monospace',
                fontSize: '18px',
                color: '#ffffff'
            }).setOrigin(0.5);

            return;
        }

        //  2x supersampled World3D tactical arena
        const world = this.add.world3D(400, 300, 1600, 1200).setScale(0.5);

        world.setBackgroundColor(0x111827);
        world.setAmbientColor(0x4c566a);
        world.setDirectionalLight(-0.45, -1, -0.35, 0xfff5e4, 1.05);
        world.setShadows(26, 1024);
        world.setGlow(2.4, 1.2, 0.25);

        world.camera.setPosition(0, 15.8, 13.6).lookAt(0, 0, 0.4);

        this.world = world;
        this.arenaHalfX = 8.4;
        this.arenaHalfZ = 6.2;

        //  Textured concrete floor + armored perimeter walls
        world.addPlane(0, 0, 0, 19, 15, 'concrete').setTextureRepeat(8, 6);

        const wallH = 1.2;
        world.addBox(0, wallH / 2, -this.arenaHalfZ - 0.5, 18.8, wallH, 0.8, 'wall').setTextureRepeat(10, 1);
        world.addBox(0, wallH / 2, this.arenaHalfZ + 0.5, 18.8, wallH, 0.8, 'wall').setTextureRepeat(10, 1);
        world.addBox(-this.arenaHalfX - 0.5, wallH / 2, 0, 0.8, wallH, 13.8, 'wall').setTextureRepeat(8, 1);
        world.addBox(this.arenaHalfX + 0.5, wallH / 2, 0, 0.8, wallH, 13.8, 'wall').setTextureRepeat(8, 1);

        //  Four tactical cover bunkers (shells bounce once off walls AND crates!)
        this.obstacles = [
            { x: -3.2, z: -2.1, w: 1.8, d: 1.8 },
            { x: 3.2, z: 2.1, w: 1.8, d: 1.8 },
            { x: -3.2, z: 2.3, w: 1.6, d: 1.4 },
            { x: 3.2, z: -2.3, w: 1.6, d: 1.4 }
        ];

        for (const ob of this.obstacles)
        {
            world.addBox(ob.x, 0.7, ob.z, ob.w, 1.4, ob.d, 'crate').setTint(0xd6c7a9);
        }

        //  3D explosion & ricochet spark emitter
        this.boomEmitter = world.addParticles(0, 0.6, 0, 'flares', {
            frame: [ 'yellow', 'red', 'white' ],
            lifespan: { min: 300, max: 700 },
            speed: { min: 2.2, max: 6.5 },
            spread: 180,
            gravityY: -8,
            size: { start: 0.85, end: 0.08 },
            alpha: { start: 1, end: 0 },
            tint: { start: 0xffe066, end: 0xff3b30 },
            blendMode: 'ADD',
            maxParticles: 160,
            frequency: -1
        });

        //  Build both articulated 3D tanks
        this.tanks = [
            this.createTankMesh(0xe63946, 0xff8fa3),
            this.createTankMesh(0x3b82f6, 0x93c5fd)
        ];

        this.projectiles = [];

        //  2D HUD
        this.hudGfx = this.add.graphics().setDepth(10);

        this.p1ScoreText = this.add.text(20, 14, 'P1 RED: 0', {
            fontFamily: 'monospace',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#ff6b6b'
        }).setDepth(12);

        this.timerText = this.add.text(400, 14, 'TIME: 60', {
            fontFamily: 'monospace',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#ffe066'
        }).setOrigin(0.5, 0).setDepth(12);

        this.p2ScoreText = this.add.text(780, 14, 'AI BLUE: 0', {
            fontFamily: 'monospace',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#60a5fa'
        }).setOrigin(1, 0).setDepth(12);

        this.modeBadge = this.add.text(178, 17, 'AUTO-DEMO', {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#0f172a',
            backgroundColor: '#ffe066',
            padding: { x: 6, y: 2 }
        }).setDepth(12);

        this.modeBtnBg = this.add.rectangle(400, 66, 132, 26, 0x1e293b, 0.88)
            .setStrokeStyle(1.5, 0x475569)
            .setDepth(12)
            .setInteractive({ useHandCursor: true });

        this.modeBtnText = this.add.text(400, 66, 'MODE: 1P VS AI', {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#e2e8f0'
        }).setOrigin(0.5).setDepth(13);

        this.modeBtnBg.on('pointerdown', () =>
        {
            this.vsAI = !this.vsAI;
            this.startMatch(false);
        });

        this.bannerText = this.add.text(400, 270, '', {
            fontFamily: 'monospace',
            fontSize: '34px',
            fontStyle: 'bold',
            color: '#ffe066',
            stroke: '#0b1020',
            strokeThickness: 6
        }).setOrigin(0.5).setDepth(14).setVisible(false);

        this.subBannerText = this.add.text(400, 326, '', {
            fontFamily: 'monospace',
            fontSize: '16px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#0b1020',
            strokeThickness: 4,
            align: 'center'
        }).setOrigin(0.5).setDepth(14).setVisible(false);

        this.footerText = this.add.text(400, 576, 'W / UP: Drive   |   A/D or LEFT/RIGHT: Turn   |   SPACE: Fire (1-Bounce Ricochet!)   |   M: 1P/2P   |   R: Reset', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#cbd5e1'
        }).setOrigin(0.5).setDepth(12);

        //  Controls
        this.cursors = this.input.keyboard.createCursorKeys();
        this.keys = this.input.keyboard.addKeys('W,A,S,D,SPACE,ENTER,M,R');

        this.keys.SPACE.on('down', () =>
        {
            if (this.autoDemo || this.matchOver)
            {
                this.startMatch(false);
            }
            else
            {
                this.tryFireTank(0, false);
            }
        });

        this.keys.ENTER.on('down', () =>
        {
            if (this.autoDemo || this.matchOver)
            {
                this.startMatch(false);
            }
            else if (!this.vsAI)
            {
                this.tryFireTank(1, false);
            }
        });

        this.keys.M.on('down', () =>
        {
            this.vsAI = !this.vsAI;
            this.startMatch(false);
        });

        this.keys.R.on('down', () => this.startMatch(false));

        this.input.on('pointerdown', (pointer) =>
        {
            if (pointer.y > 90 && (this.autoDemo || this.matchOver))
            {
                this.startMatch(false);
            }
        });

        this.vsAI = true;
        this.startMatch(true);
    }

    createTankMesh (bodyColor, accentColor)
    {
        const world = this.world;
        const root = world.addContainer(0, 0, 0);

        //  Left and right armored treads
        root.add([
            world.addBox(-0.56, 0.22, 0, 0.24, 0.4, 1.48).setTint(0x1f2937),
            world.addBox(0.56, 0.22, 0, 0.24, 0.4, 1.48).setTint(0x1f2937),
            //  Main chassis body
            world.addBox(0, 0.36, 0, 0.96, 0.36, 1.38).setTint(bodyColor),
            //  Turret dome & glowing beacon
            world.addBox(0, 0.68, 0.05, 0.72, 0.34, 0.78).setTint(bodyColor),
            world.addBox(0, 0.88, 0.08, 0.26, 0.08, 0.26).setTint(accentColor).setLighting(false).setGlow(0.8),
            //  Cannon barrel pointing along negative Z (World3D forward)
            world.addCylinder(0, 0.68, -0.68, 0.09, 0.95, null, null, 10).setRotation(Math.PI / 2, 0, 0).setTint(0x334155)
        ]);

        return {
            root,
            x: 0,
            z: 0,
            angle: 0,
            ammo: 14,
            score: 0,
            cooldown: 0,
            aiTurnTimer: 0,
            aiTurnDir: 1,
            aiAimHold: 0,
            aiStrafeTimer: 0,
            color: bodyColor
        };
    }

    startMatch (isAutoDemo)
    {
        this.autoDemo = isAutoDemo;
        this.modeBadge.setVisible(isAutoDemo);
        this.matchOver = false;
        this.matchTime = 60;
        this.tanks[0].score = 0;
        this.tanks[1].score = 0;

        this.clearProjectiles();
        this.resetRoundPositions();

        this.modeBtnText.setText(this.vsAI ? 'MODE: 1P VS AI' : 'MODE: 2P LOCAL');
        this.footerText.setText(
            this.vsAI
                ? 'W / UP: Drive   |   A/D or LEFT/RIGHT: Turn   |   SPACE: Fire (1-Bounce Ricochet!)   |   M: 1P/2P   |   R: Reset'
                : 'P1: WASD + SPACE   |   P2: ARROWS + ENTER   |   Shells Bounce Once!   |   M: 1P/2P   |   R: Reset'
        );

        this.bannerText.setVisible(false);
        this.subBannerText.setVisible(false);
        this.refreshHudText();
    }

    resetRoundPositions ()
    {
        //  Spawn tanks in opposite quadrants with fresh 14-shot magazines (faithful to F1=14, F2=14)
        this.tanks[0].x = -5.8;
        this.tanks[0].z = 3.6;
        this.tanks[0].angle = -Math.PI * 0.3;
        this.tanks[0].ammo = 14;
        this.tanks[0].cooldown = 0.25;

        this.tanks[1].x = 5.8;
        this.tanks[1].z = -3.6;
        this.tanks[1].angle = Math.PI * 0.7;
        this.tanks[1].ammo = 14;
        this.tanks[1].cooldown = 1.1;
        this.tanks[1].aiAimHold = 0;

        this.syncTankTransforms();
    }

    clearProjectiles ()
    {
        for (const p of this.projectiles)
        {
            p.mesh.destroy();
            this.world.removeLight(p.light);
        }

        this.projectiles = [];
    }

    syncTankTransforms ()
    {
        for (const tank of this.tanks)
        {
            tank.root.setPosition(tank.x, 0, tank.z);
            tank.root.rotationY = tank.angle;
        }
    }

    tryFireTank (index, isAI)
    {
        const tank = this.tanks[index];

        if (tank.cooldown > 0 || tank.ammo <= 0)
        {
            return;
        }

        //  Limit AI active shells so it never fires an overwhelming wall of bullets
        if (isAI)
        {
            const activeOwn = this.projectiles.filter((p) => p.owner === index).length;

            if (activeOwn >= 2)
            {
                return;
            }
        }

        tank.ammo--;
        tank.cooldown = isAI ? Phaser.Math.FloatBetween(1.35, 1.95) : 0.36;

        //  Slight human-like aim spread for the AI so the player can outmaneuver it
        const aimSpread = isAI ? Phaser.Math.FloatBetween(-0.14, 0.14) : 0;
        const fireAngle = tank.angle + aimSpread;

        const fx = -Math.sin(fireAngle);
        const fz = -Math.cos(fireAngle);
        const sx = tank.x + fx * 1.1;
        const sz = tank.z + fz * 1.1;
        const shellColor = (index === 0) ? 0xff7b00 : 0x38e8ff;
        const shellSpeed = isAI ? 9.4 : 10.8;

        const mesh = this.world.addSphere(sx, 0.68, sz, 0.18, null, null, 8)
            .setTint(shellColor)
            .setLighting(false)
            .setGlow(1.6);

        const light = this.world.addLight(sx, 0.85, sz, 4.5, shellColor, 1.8);
        light.startFollow(mesh);

        this.projectiles.push({
            owner: index,
            mesh,
            light,
            x: sx,
            z: sz,
            vx: fx * shellSpeed,
            vz: fz * shellSpeed,
            bouncesLeft: 1,
            life: 2.6
        });
    }

    collidesWithArena (x, z, pad)
    {
        if (Math.abs(x) > this.arenaHalfX - pad || Math.abs(z) > this.arenaHalfZ - pad)
        {
            return true;
        }

        for (const ob of this.obstacles)
        {
            if (Math.abs(x - ob.x) < (ob.w * 0.5 + pad) && Math.abs(z - ob.z) < (ob.d * 0.5 + pad))
            {
                return true;
            }
        }

        return false;
    }

    hasLineOfSight (x1, z1, x2, z2)
    {
        const steps = 14;

        for (let i = 1; i < steps; i++)
        {
            const t = i / steps;
            const px = Phaser.Math.Linear(x1, x2, t);
            const pz = Phaser.Math.Linear(z1, z2, t);

            if (this.collidesWithArena(px, pz, 0.15))
            {
                return false;
            }
        }

        return true;
    }

    update (time, delta)
    {
        if (!this.world)
        {
            return;
        }

        const dt = Math.min(delta, 50) / 1000;

        //  Exit auto-demo when player starts steering
        if (this.autoDemo && (
            this.cursors.up.isDown || this.cursors.left.isDown || this.cursors.right.isDown ||
            this.keys.W.isDown || this.keys.A.isDown || this.keys.D.isDown
        ))
        {
            this.startMatch(false);

            return;
        }

        if (!this.matchOver)
        {
            if (!this.autoDemo)
            {
                this.matchTime = Math.max(0, this.matchTime - dt);

                if (this.matchTime <= 0)
                {
                    this.endMatch();

                    return;
                }
            }

            //  Update Tank 0 (Player 1 or demo AI)
            if (this.autoDemo)
            {
                this.updateTankAI(0, 1, dt);
            }
            else
            {
                const turnL = this.keys.A.isDown || (this.vsAI && this.cursors.left.isDown);
                const turnR = this.keys.D.isDown || (this.vsAI && this.cursors.right.isDown);
                const forward = this.keys.W.isDown || (this.vsAI && this.cursors.up.isDown);
                const reverse = this.keys.S.isDown || (this.vsAI && this.cursors.down.isDown);

                this.driveTank(0, turnL, turnR, forward, reverse, dt, false);
            }

            //  Update Tank 1 (AI or Player 2)
            if (this.autoDemo || this.vsAI)
            {
                this.updateTankAI(1, 0, dt);
            }
            else
            {
                this.driveTank(1, this.cursors.left.isDown, this.cursors.right.isDown, this.cursors.up.isDown, this.cursors.down.isDown, dt, false);
            }

            //  Refill magazines if both tanks run dry so play never deadlocks
            if (this.tanks[0].ammo === 0 && this.tanks[1].ammo === 0 && this.projectiles.length === 0)
            {
                this.tanks[0].ammo = 14;
                this.tanks[1].ammo = 14;
            }

            this.syncTankTransforms();
            this.updateProjectiles(dt);
        }

        this.refreshHudText();
        this.drawHudOverlays();
    }

    driveTank (index, turnLeft, turnRight, forward, reverse, dt, isAI)
    {
        const tank = this.tanks[index];
        tank.cooldown = Math.max(0, tank.cooldown - dt);

        //  Player tanks turn and maneuver slightly crisper than the AI opponent
        const turnSpeed = isAI ? 1.75 : 2.75;
        const fwdSpeed = isAI ? 3.25 : 4.8;
        const revSpeed = isAI ? -1.8 : -2.6;

        if (turnLeft)
        {
            tank.angle += turnSpeed * dt;
        }

        if (turnRight)
        {
            tank.angle -= turnSpeed * dt;
        }

        let move = 0;

        if (forward)
        {
            move = fwdSpeed;
        }
        else if (reverse)
        {
            move = revSpeed;
        }

        if (move !== 0)
        {
            const nx = tank.x - Math.sin(tank.angle) * move * dt;
            const nz = tank.z - Math.cos(tank.angle) * move * dt;
            const other = this.tanks[1 - index];

            if (!this.collidesWithArena(nx, tank.z, 0.78) && Phaser.Math.Distance.Between(nx, tank.z, other.x, other.z) > 1.45)
            {
                tank.x = nx;
            }

            if (!this.collidesWithArena(tank.x, nz, 0.78) && Phaser.Math.Distance.Between(tank.x, nz, other.x, other.z) > 1.45)
            {
                tank.z = nz;
            }
        }
    }

    updateTankAI (index, targetIndex, dt)
    {
        const me = this.tanks[index];
        const foe = this.tanks[targetIndex];

        me.cooldown = Math.max(0, me.cooldown - dt);
        me.aiTurnTimer -= dt;

        //  Angle toward opponent in World3D (forward is -sin(angle), -cos(angle))
        const dx = foe.x - me.x;
        const dz = foe.z - me.z;
        const desiredAngle = Math.atan2(-dx, -dz);
        const angleDiff = Phaser.Math.Angle.Wrap(desiredAngle - me.angle);
        const dist = Math.sqrt(dx * dx + dz * dz);

        const turnL = angleDiff > 0.16;
        const turnR = angleDiff < -0.16;
        const probeX = me.x - Math.sin(me.angle) * 1.45;
        const probeZ = me.z - Math.cos(me.angle) * 1.45;
        const blockedAhead = this.collidesWithArena(probeX, probeZ, 0.75);

        if (blockedAhead)
        {
            if (me.aiTurnTimer <= 0)
            {
                me.aiTurnDir = (Math.random() < 0.5) ? 1 : -1;
                me.aiTurnTimer = 0.85;
            }

            this.driveTank(index, me.aiTurnDir > 0, me.aiTurnDir < 0, false, true, dt, true);
        }
        else
        {
            this.driveTank(index, turnL, turnR, dist > 4.2, false, dt, true);
        }

        //  Require clear line of sight and a brief 0.35s aim lock before firing so the player can react & flank
        const canSee = this.hasLineOfSight(me.x, me.z, foe.x, foe.z);

        if (canSee && Math.abs(angleDiff) < 0.22)
        {
            me.aiAimHold += dt;

            if (me.aiAimHold >= 0.35 && me.cooldown <= 0 && me.ammo > 0)
            {
                me.aiAimHold = 0;
                this.tryFireTank(index, true);
            }
        }
        else
        {
            me.aiAimHold = Math.max(0, me.aiAimHold - dt * 1.5);
        }
    }

    updateProjectiles (dt)
    {
        const pad = 0.17;

        for (let i = this.projectiles.length - 1; i >= 0; i--)
        {
            const p = this.projectiles[i];
            const nextX = p.x + p.vx * dt;
            const nextZ = p.z + p.vz * dt;
            p.life -= dt;

            //  Resolve X and Z wall/crate collisions separately for crisp 1-bounce corner & wall ricochets!
            const hitX = this.collidesWithArena(nextX, p.z, pad);
            const hitZ = this.collidesWithArena(p.x, nextZ, pad);
            const hitDiag = (!hitX && !hitZ) && this.collidesWithArena(nextX, nextZ, pad);

            if (hitX || hitZ || hitDiag)
            {
                if (p.bouncesLeft > 0)
                {
                    p.bouncesLeft--;

                    if (hitX || hitDiag)
                    {
                        p.vx = -p.vx;
                    }

                    if (hitZ || hitDiag)
                    {
                        p.vz = -p.vz;
                    }

                    //  Highlight ricocheted bank shots in bright gold with a crisp spark burst!
                    p.mesh.setTint(0xffe066).setGlow(2.0);
                    p.light.setColor(0xffe066);
                    this.boomEmitter.explode(10, p.x, 0.68, p.z);
                }
                else
                {
                    this.boomEmitter.explode(12, p.x, 0.68, p.z);
                    p.mesh.destroy();
                    this.world.removeLight(p.light);
                    this.projectiles.splice(i, 1);

                    continue;
                }
            }
            else
            {
                p.x = nextX;
                p.z = nextZ;
            }

            p.mesh.setPosition(p.x, 0.68, p.z);

            const targetIndex = 1 - p.owner;
            const target = this.tanks[targetIndex];
            const hitEnemy = Phaser.Math.Distance.Between(p.x, p.z, target.x, target.z) < 0.96;

            if (hitEnemy || p.life <= 0)
            {
                this.boomEmitter.explode(hitEnemy ? 34 : 8, p.x, 0.68, p.z);
                p.mesh.destroy();
                this.world.removeLight(p.light);
                this.projectiles.splice(i, 1);

                if (hitEnemy)
                {
                    this.tanks[p.owner].score++;
                    this.cameras.main.shake(180, 0.01);
                    this.clearProjectiles();
                    this.resetRoundPositions();

                    return;
                }
            }
        }
    }

    endMatch ()
    {
        this.matchOver = true;
        this.clearProjectiles();

        const s0 = this.tanks[0].score;
        const s1 = this.tanks[1].score;
        const p2Label = this.vsAI ? 'AI BLUE' : 'P2 BLUE';

        let headline = 'DRAW MATCH!';

        if (s0 > s1)
        {
            headline = 'P1 RED WINS!';
        }
        else if (s1 > s0)
        {
            headline = `${p2Label} WINS!`;
        }

        this.bannerText.setText(headline).setVisible(true);
        this.subBannerText.setText(`FINAL SCORE: ${s0} - ${s1}\nPRESS SPACE OR CLICK TO PLAY AGAIN`).setVisible(true);
    }

    refreshHudText ()
    {
        this.p1ScoreText.setText(`P1 RED: ${this.tanks[0].score}`);
        this.p2ScoreText.setText(`${this.vsAI ? 'AI BLUE' : 'P2 BLUE'}: ${this.tanks[1].score}`);
        this.timerText.setText(`TIME: ${Math.ceil(this.matchTime)}`);
    }

    drawHudOverlays ()
    {
        const hud = this.hudGfx;
        hud.clear();

        hud.fillStyle(0x0b1020, 0.8);
        hud.fillRect(0, 0, 800, 46);
        hud.fillRect(0, 558, 800, 42);

        //  Draw 14-shot ammo pips for both tanks (matching original lines 270-290)
        for (let i = 0; i < 14; i++)
        {
            hud.fillStyle(i < this.tanks[0].ammo ? 0xff6b6b : 0x334155, 1);
            hud.fillRoundedRect(20 + i * 11, 536, 7, 14, 2);

            hud.fillStyle(i < this.tanks[1].ammo ? 0x60a5fa : 0x334155, 1);
            hud.fillRoundedRect(773 - i * 11, 536, 7, 14, 2);
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#111827',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
