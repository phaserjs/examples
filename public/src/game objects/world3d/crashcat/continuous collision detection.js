//  Ported from Crashcat examples (https://crashcat.dev/examples) by Isaac Mason.
//
//  Twin cannons fire high-speed projectiles (95 m/s) at two identical thin
//  destructible brick walls (0.25m thick):
//    - Left lane uses MotionQuality.DISCRETE: projectiles step over the thin
//      wall in a single frame and tunnel straight through to the backstop!
//    - Right lane uses MotionQuality.LINEAR_CAST (CCD): Crashcat sweeps the
//      projectile path, stops it at the wall, and shatters the bricks!
//
//  Auto-fires every 3 seconds. Press SPACE to fire immediately, R to rebuild walls.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/panorama-360/sky-dusk.jpg');

        this.load.setPath('assets/textures/retro-256/');

        this.load.image('floor', 'tech-floor.png');
        this.load.image('brick', 'castle-brick.png');
        this.load.image('concrete', 'industrial-concrete.png');
        this.load.image('metal', 'tech-metal.png');
        this.load.image('hazard', 'tech-hazard.png');
    }

    create ()
    {
        this.label = this.add.text(10, 10, 'Loading Crashcat...', { font: '16px Courier', fill: '#ffffff' })
            .setDepth(1)
            .setShadow(1, 1, '#000000', 2);

        import('./libs/crashcat/crashcat.min.js').then(crashcat =>
        {
            this.createWorld(crashcat);
        });
    }

    createWorld (crashcat)
    {
        crashcat.registerAll();

        const settings = crashcat.createWorldSettings();

        this.MOVING = crashcat.addObjectLayer(settings, crashcat.addBroadphaseLayer(settings));
        this.STATIC = crashcat.addObjectLayer(settings, crashcat.addBroadphaseLayer(settings));

        crashcat.enableCollision(settings, this.MOVING, this.MOVING);
        crashcat.enableCollision(settings, this.MOVING, this.STATIC);

        settings.gravity = [ 0, -9.81, 0 ];

        this.crashcat = crashcat;
        this.settings = settings;
        this.physicsWorld = crashcat.createWorld(settings);

        const world = this.add.world3D(400, 300, 1600, 1200).setScale(0.5);

        world.setSky('sky');
        world.setAmbientColor(0x647084);
        world.setDirectionalLight(-0.45, -1, -0.4, 0xfff0dc, 1.05);
        world.setShadows(38, 1024);
        world.setGlow(2.4, 1.4, 0.25);

        world.camera.setPosition(0, 7.5, 19);

        this.control = world.createOrbitControl({
            target: { x: 0, y: 2.2, z: 0.5 },
            minPitch: 0.08,
            maxPitch: 1.35,
            minDistance: 8,
            maxDistance: 40,
            lerp: 0.12
        });

        this.input.mouse.disableContextMenu();
        this.input.addPointer(1);

        this.world = world;

        //  Floor and thick concrete backstops behind each lane so tunneled shots stop visibly.
        this.addStaticBox(0, -0.5, 0, 32, 1, 32, 'floor', 16, 16);
        this.addStaticBox(-5, 3.2, -9.5, 8.5, 6.4, 1.6, 'concrete', 4, 3, 0xffb4a2);
        this.addStaticBox(5, 3.2, -9.5, 8.5, 6.4, 1.6, 'concrete', 4, 3, 0xa8e6cf);

        //  Visual lane divider and glowing lane status strips (red = DISCRETE, cyan = LINEAR_CAST).
        world.addBox(0, 0.04, 1, 0.25, 0.08, 22, 'hazard').setTextureRepeat(1, 14);
        world.addBox(-5, 0.05, 5.2, 0.2, 0.06, 10, null).setLighting(false).setTint(0xff4040).setGlow(0.8);
        world.addBox(5, 0.05, 5.2, 0.2, 0.06, 10, null).setLighting(false).setTint(0x30e8ff).setGlow(0.8);

        //  Build twin decorative cannons at z = 11.
        this.buildCannon(-5, 0xff4d4d);
        this.buildCannon(5, 0x30e8ff);

        //  Shared shapes for bricks and high-speed projectiles.
        this.brickWidth = 1.05;
        this.brickHeight = 0.58;
        this.brickDepth = 0.25;
        this.brickShape = crashcat.box.create({
            halfExtents: [ this.brickWidth / 2, this.brickHeight / 2, this.brickDepth / 2 ],
            density: 650
        });

        this.projectileSpeed = 95;
        this.projectileRadius = 0.22;
        this.projectileShape = crashcat.sphere.create({
            radius: this.projectileRadius,
            density: 5000
        });

        this.leftBricks = [];
        this.rightBricks = [];
        this.projectiles = [];
        this.volleysFired = 0;

        //  Build both thin destructible brick walls and fire the first volley quickly (0.45s).
        this.rebuildWalls();
        this.autoFireTimer = 0.45;
        this.needsRebuildBeforeAuto = false;

        this.spaceKey = this.input.keyboard.addKey('SPACE');
        this.spaceKey.on('down', () =>
        {
            this.fireVolley();
            this.autoFireTimer = 3.0;
        });

        this.resetKey = this.input.keyboard.addKey('R');
        this.resetKey.on('down', () =>
        {
            this.rebuildWalls();
            this.autoFireTimer = 0.6;
        });
    }

    addStaticBox (x, y, z, w, h, d, texture, repX, repY, tint)
    {
        const mesh = this.world.addBox(x, y, z, w, h, d, texture).setTextureRepeat(repX, repY);

        if (tint !== undefined)
        {
            mesh.setTint(tint);
        }

        this.crashcat.rigidBody.create(this.physicsWorld, {
            shape: this.crashcat.box.create({ halfExtents: [ w / 2, h / 2, d / 2 ] }),
            motionType: this.crashcat.MotionType.STATIC,
            objectLayer: this.STATIC,
            position: [ x, y, z ],
            friction: 0.7,
            restitution: 0.2
        });

        return mesh;
    }

    buildCannon (x, accentColor)
    {
        const world = this.world;

        //  Pedestal and horizontal barrel pointing along -Z toward the brick wall.
        world.addBox(x, 0.9, 11.4, 1.5, 1.8, 1.8, 'metal').setTint(0x8a95a8);
        world.addCylinder(x, 2.05, 10.6, 0.34, 2.4, 'metal', null, 16).setRotation(Math.PI / 2, 0, 0).setTint(0xd0d8e4);
        world.addCylinder(x, 2.05, 9.38, 0.38, 0.22, null, null, 16)
            .setRotation(Math.PI / 2, 0, 0)
            .setLighting(false)
            .setTint(accentColor)
            .setGlow(1);
    }

    clearDynamicList (list)
    {
        for (let i = 0; i < list.length; i++)
        {
            this.crashcat.rigidBody.remove(this.physicsWorld, list[i].body);
            list[i].destroy();
        }

        list.length = 0;
    }

    buildWall (centerX, tint, targetList)
    {
        const crashcat = this.crashcat;
        const cols = 5;
        const rows = 6;
        const gapX = 0.02;

        for (let row = 0; row < rows; row++)
        {
            const stagger = (row % 2 === 1) ? this.brickWidth * 0.35 : 0;

            for (let col = 0; col < cols; col++)
            {
                const x = centerX + (col - (cols - 1) * 0.5) * (this.brickWidth + gapX) + stagger * 0.4;
                const y = this.brickHeight * 0.5 + row * (this.brickHeight + 0.002);
                const z = 0;

                const mesh = this.world.addBox(x, y, z, this.brickWidth, this.brickHeight, this.brickDepth, 'brick').setTint(tint);

                const body = crashcat.rigidBody.create(this.physicsWorld, {
                    shape: this.brickShape,
                    motionType: crashcat.MotionType.DYNAMIC,
                    objectLayer: this.MOVING,
                    position: [ x, y, z ],
                    friction: 0.65,
                    restitution: 0.15,
                    linearDamping: 0.05,
                    angularDamping: 0.05
                });

                mesh.setTransform(body.position, body.quaternion);
                mesh.body = body;
                mesh.startX = x;
                mesh.startY = y;
                mesh.startZ = z;

                targetList.push(mesh);
            }
        }
    }

    rebuildWalls ()
    {
        this.clearDynamicList(this.leftBricks);
        this.clearDynamicList(this.rightBricks);
        this.clearDynamicList(this.projectiles);

        this.buildWall(-5, 0xffc8b8, this.leftBricks);
        this.buildWall(5, 0xc8f4ff, this.rightBricks);

        this.needsRebuildBeforeAuto = false;
    }

    fireProjectile (x, y, motionQuality, color)
    {
        const crashcat = this.crashcat;
        const startZ = 9.2;

        const mesh = this.world.addSphere(x, y, startZ, this.projectileRadius, null, null, 12)
            .setLighting(false)
            .setTint(color)
            .setGlow(1);

        const body = crashcat.rigidBody.create(this.physicsWorld, {
            shape: this.projectileShape,
            motionType: crashcat.MotionType.DYNAMIC,
            objectLayer: this.MOVING,
            position: [ x, y, startZ ],
            motionQuality,
            gravityFactor: 0.12,
            friction: 0.25,
            restitution: 0.35
        });

        crashcat.rigidBody.setLinearVelocity(this.physicsWorld, body, [ 0, 0, -this.projectileSpeed ]);

        mesh.setTransform(body.position, body.quaternion);
        mesh.body = body;
        mesh.age = 0;

        this.projectiles.push(mesh);
    }

    fireVolley ()
    {
        const barrelY = 2.05;

        //  Left lane: DISCRETE (tunnels clean through the 0.25m thin brick wall!).
        this.fireProjectile(-5, barrelY, this.crashcat.MotionQuality.DISCRETE, 0xff4040);

        //  Right lane: LINEAR_CAST CCD (catches the thin wall and shatters it!).
        this.fireProjectile(5, barrelY, this.crashcat.MotionQuality.LINEAR_CAST, 0x30e8ff);

        this.volleysFired++;
        this.needsRebuildBeforeAuto = true;
    }

    countDisplaced (bricks)
    {
        let count = 0;

        for (let i = 0; i < bricks.length; i++)
        {
            const b = bricks[i];
            const pos = b.body.position;
            const dx = pos[0] - b.startX;
            const dy = pos[1] - b.startY;
            const dz = pos[2] - b.startZ;

            if (dx * dx + dy * dy + dz * dz > 0.04)
            {
                count++;
            }
        }

        return count;
    }

    update (time, delta)
    {
        if (!this.physicsWorld)
        {
            return;
        }

        const dt = Math.min(delta, 33) / 1000;

        this.autoFireTimer -= dt;

        if (this.autoFireTimer <= 0)
        {
            if (this.needsRebuildBeforeAuto)
            {
                this.rebuildWalls();
            }

            this.fireVolley();
            this.autoFireTimer = 3.0;
        }

        const start = performance.now();

        this.crashcat.updateWorld(this.physicsWorld, undefined, dt);

        const stepMs = performance.now() - start;

        //  Sync wall bricks.
        for (let i = 0; i < this.leftBricks.length; i++)
        {
            const mesh = this.leftBricks[i];

            if (!mesh.body.sleeping)
            {
                mesh.setTransform(mesh.body.position, mesh.body.quaternion);
            }
        }

        for (let i = 0; i < this.rightBricks.length; i++)
        {
            const mesh = this.rightBricks[i];

            if (!mesh.body.sleeping)
            {
                mesh.setTransform(mesh.body.position, mesh.body.quaternion);
            }
        }

        //  Sync and age out old projectiles.
        for (let i = this.projectiles.length - 1; i >= 0; i--)
        {
            const proj = this.projectiles[i];

            proj.age += dt;
            proj.setTransform(proj.body.position, proj.body.quaternion);

            if (proj.age > 4.5 || proj.body.position[1] < -10)
            {
                this.crashcat.rigidBody.remove(this.physicsWorld, proj.body);
                proj.destroy();
                this.projectiles.splice(i, 1);
            }
        }

        const leftHit = this.countDisplaced(this.leftBricks);
        const rightHit = this.countDisplaced(this.rightBricks);

        this.label.setText([
            'Crashcat: Continuous Collision Detection (CCD)',
            `Speed: ${this.projectileSpeed} m/s | Wall thickness: ${this.brickDepth} m | Volleys: ${this.volleysFired}`,
            `Left (DISCRETE): ${leftHit}/${this.leftBricks.length} bricks moved  |  Right (LINEAR_CAST): ${rightHit}/${this.rightBricks.length} shattered`,
            `Step: ${stepMs.toFixed(2)} ms | SPACE: fire | R: rebuild | Drag: orbit`
        ]);
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    parent: 'phaser-example',
    render: { mipmapFilter: 'LINEAR_MIPMAP_LINEAR' },
    scene: Example
};

const game = new Phaser.Game(config);
