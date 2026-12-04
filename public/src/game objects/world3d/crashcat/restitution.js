//  Ported from Crashcat examples (https://crashcat.dev/examples) by Isaac Mason.
//
//  Six side-by-side drop lanes comparing sphere restitution from 0.0 (dead stop)
//  to 1.0 (elastic rebound) on a level tech-floor, backed by a 1-meter height
//  ruler wall and peak-bounce markers.
//
//  Drag to orbit, wheel to zoom, R or SPACE to drop again (auto-resets every 7.5s).

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/panorama-360/sky-day.jpg');

        this.load.setPath('assets/textures/retro-256/');

        this.load.image('floor', 'tech-floor.png');
        this.load.image('concrete', 'industrial-concrete.png');
        this.load.image('marble', 'office-marble.png');
        this.load.image('panel', 'tech-panel.png');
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
        world.setDirectionalLight(-0.4, -1, -0.5, 0xfff5e4, 1.15);
        world.setFog(0x9bc4e2, 48, 130);
        world.setShadows(32, 1024);

        world.camera.setPosition(0, 5.2, 15.2);

        this.control = world.createOrbitControl({
            target: { x: 0, y: 3.7, z: -0.5 },
            minPitch: 0.05,
            maxPitch: 1.4,
            minDistance: 8,
            maxDistance: 34,
            lerp: 0.12
        });

        world.shadowTarget = this.control.target;

        this.input.mouse.disableContextMenu();
        this.input.addPointer(1);

        this.world = world;
        this.restitutions = [ 0.0, 0.2, 0.4, 0.6, 0.8, 1.0 ];
        this.colors = [ 0x64748b, 0x38bdf8, 0x4ade80, 0xfacc15, 0xfb923c, 0xf43f5e ];
        this.dropHeight = 7.5;
        this.sphereRadius = 0.62;
        this.resetInterval = 7.5;
        this.elapsed = 0;
        this.lanes = [];

        this.createStage();
        this.createSpheres();

        //  Pre-step the first fall so the bounce staircase is immediately active on load.
        this.prewarmBounce(72);

        const keyboard = this.input.keyboard;

        keyboard.on('keydown-R', () =>
        {
            this.resetDrop();
        });

        keyboard.on('keydown-SPACE', () =>
        {
            this.resetDrop();
        });
    }

    createStage ()
    {
        const crashcat = this.crashcat;
        const world = this.world;

        //  Level tech-floor with restitution 0.0 so Crashcat's max(rA, rB) uses each sphere's exact value.
        world.addBox(0, -0.5, 0, 22, 1, 14, 'floor').setTextureRepeat(11, 7);

        crashcat.rigidBody.create(this.physicsWorld, {
            shape: crashcat.box.create({ halfExtents: [ 11, 0.5, 7 ] }),
            motionType: crashcat.MotionType.STATIC,
            objectLayer: this.STATIC,
            position: [ 0, -0.5, 0 ],
            friction: 0.5,
            restitution: 0.0
        });

        //  Backboard height ruler wall behind the 6 drop lanes.
        const wallZ = -3.0;

        world.addBox(0, 4.5, wallZ, 17.5, 9, 0.4, 'concrete').setTextureRepeat(8, 4);

        //  Horizontal ruler bars every 1 meter from y = 1 to y = 8.
        for (let h = 1; h <= 8; h++)
        {
            const major = (h % 2 === 0);
            const barH = major ? 0.09 : 0.04;
            const tint = (h === 8) ? 0xffe066 : (major ? 0xe2e8f0 : 0x64748b);

            world.addBox(0, h, wallZ + 0.22, 16.4, barH, 0.06, 'metal').setLighting(false).setTint(tint);
        }

        //  Drop-line bar marking the initial release height (y = 7.5).
        world.addBox(0, this.dropHeight, wallZ + 0.24, 16.4, 0.08, 0.08, 'metal').setLighting(false).setTint(0x38bdf8);

        //  Vertical lane dividers and color-coded landing pads on the floor.
        for (let i = 0; i <= 6; i++)
        {
            const divX = (i - 3) * 2.5;

            world.addBox(divX, 4.5, wallZ + 0.21, 0.05, 9, 0.05, 'metal').setTint(0x475569);
        }

        for (let i = 0; i < 6; i++)
        {
            const laneX = (i - 2.5) * 2.5;

            world.addBox(laneX, 0.015, 0, 1.8, 0.03, 2.2, 'panel').setTint(this.colors[i]);
        }
    }

    createSpheres ()
    {
        const crashcat = this.crashcat;
        const world = this.world;

        for (let i = 0; i < this.restitutions.length; i++)
        {
            const x = (i - 2.5) * 2.5;
            const r = this.restitutions[i];
            const color = this.colors[i];

            const mesh = world.addSphere(x, this.dropHeight, 0, this.sphereRadius, 'marble', null, 18).setTint(color);

            const body = crashcat.rigidBody.create(this.physicsWorld, {
                shape: crashcat.sphere.create({ radius: this.sphereRadius, density: 1000 }),
                motionType: crashcat.MotionType.DYNAMIC,
                objectLayer: this.MOVING,
                position: [ x, this.dropHeight, 0 ],
                friction: 0.4,
                restitution: r,
                linearDamping: 0,
                angularDamping: 0.05
            });

            //  Colored bar on the ruler wall that tracks this lane's first-bounce peak height.
            const peakMarker = world.addBox(x, this.sphereRadius, -2.72, 1.8, 0.14, 0.12, 'metal')
                .setLighting(false)
                .setTint(color)
                .setVisible(false);

            this.lanes.push({
                x,
                restitution: r,
                mesh,
                body,
                peakMarker,
                hasBounced: false,
                peakHeight: 0
            });
        }
    }

    prewarmBounce (steps)
    {
        const dt = 1 / 60;

        for (let s = 0; s < steps; s++)
        {
            this.crashcat.updateWorld(this.physicsWorld, undefined, dt);
            this.elapsed += dt;
            this.syncLanes();
        }
    }

    syncLanes ()
    {
        const readouts = [];

        for (let i = 0; i < this.lanes.length; i++)
        {
            const lane = this.lanes[i];
            const body = lane.body;

            lane.mesh.setTransform(body.position, body.quaternion);

            const vy = body.motionProperties.linearVelocity[1];
            const y = body.position[1];

            if (!lane.hasBounced && vy > 0.15)
            {
                lane.hasBounced = true;
            }

            if (lane.hasBounced && y > lane.peakHeight)
            {
                lane.peakHeight = y;
                lane.peakMarker.setPosition(lane.x, y, -2.72).setVisible(true);
            }

            readouts.push(`${lane.restitution.toFixed(1)}:${lane.peakHeight.toFixed(1)}m`);
        }

        return readouts;
    }

    resetDrop ()
    {
        const crashcat = this.crashcat;

        this.elapsed = 0;

        for (let i = 0; i < this.lanes.length; i++)
        {
            const lane = this.lanes[i];

            crashcat.rigidBody.setTransform(this.physicsWorld, lane.body, [ lane.x, this.dropHeight, 0 ], [ 0, 0, 0, 1 ], true);
            crashcat.rigidBody.setLinearVelocity(this.physicsWorld, lane.body, [ 0, 0, 0 ]);
            crashcat.rigidBody.setAngularVelocity(this.physicsWorld, lane.body, [ 0, 0, 0 ]);

            lane.mesh.setTransform(lane.body.position, lane.body.quaternion);
            lane.hasBounced = false;
            lane.peakHeight = 0;
            lane.peakMarker.setVisible(false);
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
            this.resetDrop();
        }

        const start = performance.now();

        this.crashcat.updateWorld(this.physicsWorld, undefined, dt);

        const physicsMs = performance.now() - start;
        const readouts = this.syncLanes();

        const countdown = Math.max(0, this.resetInterval - this.elapsed).toFixed(1);

        this.label.setText([
            'Crashcat Restitution (0.0 -> 1.0) | Auto-reset in ' + countdown + 's',
            'Peak bounce: ' + readouts.join('  '),
            `Physics step: ${physicsMs.toFixed(2)} ms | Draw calls: ${this.world.drawCalls}`,
            'Drag: orbit | Wheel: zoom | R or SPACE: drop again'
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
