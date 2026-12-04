//  Ported from Crashcat examples (https://crashcat.dev/examples) by Isaac Mason.
//
//  Six side-by-side crates sliding down a long 32-degree tilted ramp with
//  friction coefficients from 0.0 (ice-slick) to 1.0 (grippy rubber), showing
//  the exact deceleration spread across lanes.
//
//  Drag to orbit, wheel to zoom, R or SPACE to re-drop (auto-resets every 9s).

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/panorama-360/sky-day.jpg');

        this.load.setPath('assets/textures/retro-256/');

        this.load.image('floor', 'tech-floor.png');
        this.load.image('ramp', 'industrial-floor.png');
        this.load.image('crate', 'office-tiles.png');
        this.load.image('concrete', 'industrial-concrete.png');
        this.load.image('girder', 'industrial-girder.png');
        this.load.image('hazard', 'tech-hazard.png');
        this.load.image('metal', 'tech-metal.png');
    }

    create ()
    {
        this.label = this.add.text(10, 10, 'Loading Crashcat...', { font: '16px Courier', fill: '#ffffff' }).setDepth(1).setShadow(1, 1, '#000000', 2);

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
        world.setAmbientColor(0x6d7a90);
        world.setDirectionalLight(-0.5, -1, -0.35, 0xfff4e0, 1.15);
        world.setFog(0x9bc4e2, 52, 150);
        world.setShadows(44, 1024);

        world.camera.setPosition(15, 13, 17);

        this.control = world.createOrbitControl({
            target: { x: 0, y: 5.8, z: 0.5 },
            minPitch: 0.06,
            maxPitch: 1.4,
            minDistance: 9,
            maxDistance: 46,
            lerp: 0.12
        });

        world.shadowTarget = this.control.target;

        this.input.mouse.disableContextMenu();
        this.input.addPointer(1);

        this.world = world;
        this.frictions = [ 0.0, 0.1, 0.25, 0.45, 0.7, 1.0 ];
        this.colors = [ 0x7dd3fc, 0x60a5fa, 0x4ade80, 0xfacc15, 0xfb923c, 0xf43f5e ];
        this.rampAngle = 32 * Math.PI / 180;
        this.rampQuat = [ Math.sin(this.rampAngle / 2), 0, 0, Math.cos(this.rampAngle / 2) ];
        this.rampCenter = [ 0, 7.2, -1.0 ];
        this.resetInterval = 9.0;
        this.elapsed = 0;
        this.crates = [];

        this.createRampAndArena();
        this.createCrates();

        //  Pre-step briefly so the diagonal friction spread is already visible on load.
        const preDt = 1 / 60;

        for (let s = 0; s < 65; s++)
        {
            crashcat.updateWorld(this.physicsWorld, undefined, preDt);
            this.elapsed += preDt;
        }

        for (let i = 0; i < this.crates.length; i++)
        {
            const entry = this.crates[i];

            entry.mesh.setTransform(entry.body.position, entry.body.quaternion);
        }

        const keyboard = this.input.keyboard;

        keyboard.on('keydown-R', () =>
        {
            this.resetCrates();
        });

        keyboard.on('keydown-SPACE', () =>
        {
            this.resetCrates();
        });
    }

    rampLocalToWorld (lx, ly, lz)
    {
        const cos = Math.cos(this.rampAngle);
        const sin = Math.sin(this.rampAngle);

        return [
            this.rampCenter[0] + lx,
            this.rampCenter[1] + ly * cos - lz * sin,
            this.rampCenter[2] + ly * sin + lz * cos
        ];
    }

    createRampAndArena ()
    {
        const crashcat = this.crashcat;
        const world = this.world;

        //  Level catch floor below the ramp.
        world.addBox(0, -0.5, 6, 44, 1, 52, 'floor').setTextureRepeat(22, 26);

        crashcat.rigidBody.create(this.physicsWorld, {
            shape: crashcat.box.create({ halfExtents: [ 22, 0.5, 26 ] }),
            motionType: crashcat.MotionType.STATIC,
            objectLayer: this.STATIC,
            position: [ 0, -0.5, 6 ],
            friction: 0.5,
            restitution: 0.1
        });

        //  End backstop wall so fast low-friction crates stay in the arena.
        world.addBox(0, 1.25, 25, 22, 2.5, 0.8, 'hazard').setTextureRepeat(14, 1);

        crashcat.rigidBody.create(this.physicsWorld, {
            shape: crashcat.box.create({ halfExtents: [ 11, 1.25, 0.4 ] }),
            motionType: crashcat.MotionType.STATIC,
            objectLayer: this.STATIC,
            position: [ 0, 1.25, 25 ],
            friction: 0.5,
            restitution: 0.2
        });

        //  Main 32-degree tilted ramp (friction 0.5 combined via sqrt(fA * fB) gives full spread).
        const rampW = 16;
        const rampH = 0.6;
        const rampL = 26;

        const rampMesh = world.addBox(0, 0, 0, rampW, rampH, rampL, 'ramp').setTextureRepeat(8, 13);

        const rampBody = crashcat.rigidBody.create(this.physicsWorld, {
            shape: crashcat.box.create({ halfExtents: [ rampW / 2, rampH / 2, rampL / 2 ] }),
            motionType: crashcat.MotionType.STATIC,
            objectLayer: this.STATIC,
            position: this.rampCenter,
            quaternion: this.rampQuat,
            friction: 0.5,
            restitution: 0.05
        });

        rampMesh.setTransform(rampBody.position, rampBody.quaternion);

        //  Side guard rails along the ramp edges.
        const railL = rampL;

        [ -rampW / 2 - 0.25, rampW / 2 + 0.25 ].forEach(sideX =>
        {
            const railPos = this.rampLocalToWorld(sideX, 0.55, 0);
            const railMesh = world.addBox(0, 0, 0, 0.5, 1.1, railL, 'girder').setTextureRepeat(13, 1);

            const railBody = crashcat.rigidBody.create(this.physicsWorld, {
                shape: crashcat.box.create({ halfExtents: [ 0.25, 0.55, railL / 2 ] }),
                motionType: crashcat.MotionType.STATIC,
                objectLayer: this.STATIC,
                position: railPos,
                quaternion: this.rampQuat,
                friction: 0.3
            });

            railMesh.setTransform(railBody.position, railBody.quaternion);
        });

        //  Subtle lane stripe markers on the ramp surface.
        for (let i = 0; i <= 6; i++)
        {
            const laneEdge = (i - 3) * 2.4;
            const stripPos = this.rampLocalToWorld(laneEdge, 0.31, 0);
            const strip = world.addBox(0, 0, 0, 0.07, 0.02, rampL - 0.4, 'metal').setTint(0x94a3b8);

            strip.setTransform(stripPos, this.rampQuat);
        }

        //  Concrete support columns under the raised ramp.
        const supportZs = [ -10, -4, 2 ];

        for (let i = 0; i < supportZs.length; i++)
        {
            const lz = supportZs[i];
            const underside = this.rampLocalToWorld(0, -0.3, lz);
            const colH = Math.max(0.5, underside[1]);

            world.addBox(-6.2, colH / 2, underside[2], 1.1, colH, 1.1, 'concrete').setTextureRepeat(1, Math.ceil(colH / 2));
            world.addBox(6.2, colH / 2, underside[2], 1.1, colH, 1.1, 'concrete').setTextureRepeat(1, Math.ceil(colH / 2));
        }
    }

    createCrates ()
    {
        const crashcat = this.crashcat;
        const size = 1.1;
        const startLocalZ = -10.8;
        const startLocalY = 0.3 + size / 2 + 0.04;

        for (let i = 0; i < this.frictions.length; i++)
        {
            const laneX = (i - 2.5) * 2.4;
            const f = this.frictions[i];
            const startPos = this.rampLocalToWorld(laneX, startLocalY, startLocalZ);

            const mesh = this.world.addBox(startPos[0], startPos[1], startPos[2], size, size, size, 'crate').setTint(this.colors[i]);

            const body = crashcat.rigidBody.create(this.physicsWorld, {
                shape: crashcat.box.create({ halfExtents: [ size / 2, size / 2, size / 2 ], density: 1000 }),
                motionType: crashcat.MotionType.DYNAMIC,
                objectLayer: this.MOVING,
                position: startPos,
                quaternion: this.rampQuat,
                friction: f,
                restitution: 0.02,
                linearDamping: 0,
                angularDamping: 0.05
            });

            mesh.setTransform(body.position, body.quaternion);

            this.crates.push({
                friction: f,
                startPos,
                mesh,
                body
            });
        }
    }

    resetCrates ()
    {
        const crashcat = this.crashcat;

        this.elapsed = 0;

        for (let i = 0; i < this.crates.length; i++)
        {
            const entry = this.crates[i];

            crashcat.rigidBody.setTransform(this.physicsWorld, entry.body, entry.startPos, this.rampQuat, true);
            crashcat.rigidBody.setLinearVelocity(this.physicsWorld, entry.body, [ 0, 0, 0 ]);
            crashcat.rigidBody.setAngularVelocity(this.physicsWorld, entry.body, [ 0, 0, 0 ]);

            entry.mesh.setTransform(entry.body.position, entry.body.quaternion);
        }
    }

    update (time, delta)
    {
        if (!this.physicsWorld)
        {
            return;
        }

        const dt = Math.min(delta, 33) / 1000;

        this.elapsed += dt;

        if (this.elapsed >= this.resetInterval)
        {
            this.resetCrates();
        }

        const start = performance.now();

        this.crashcat.updateWorld(this.physicsWorld, undefined, dt);

        const physicsMs = performance.now() - start;

        const distances = [];

        for (let i = 0; i < this.crates.length; i++)
        {
            const entry = this.crates[i];
            const body = entry.body;

            if (!body.sleeping)
            {
                entry.mesh.setTransform(body.position, body.quaternion);
            }

            const slid = Math.max(0, body.position[2] - entry.startPos[2]);

            distances.push(`${entry.friction}:${slid.toFixed(1)}m`);
        }

        const countdown = Math.max(0, this.resetInterval - this.elapsed).toFixed(1);

        this.label.setText([
            'Crashcat Friction (0.0 ice -> 1.0 rubber) | Reset in ' + countdown + 's',
            'Slide Z: ' + distances.join('  '),
            `Physics step: ${physicsMs.toFixed(2)} ms | Draw calls: ${this.world.drawCalls}`,
            'Drag: orbit | Wheel: zoom | R or SPACE: re-drop'
        ]);
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    parent: 'phaser-example',
    render: {
        mipmapFilter: 'LINEAR_MIPMAP_LINEAR'
    },
    scene: Example
};

const game = new Phaser.Game(config);
