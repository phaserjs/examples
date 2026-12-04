//  Ported from Crashcat examples (https://crashcat.dev/examples) by Isaac Mason.
//
//  Crashcat sensor bodies (sensor: true) report overlaps via onContactAdded and
//  onContactRemoved without blocking motion. Here, three glowing translucent
//  jump-pad sensors flash bright white on contact and launch rolling balls
//  across the arena into a goal basket.
//
//  Press SPACE to drop a wave of 3 balls, R to reset. Drag to orbit.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/panorama-360/sky-dusk.jpg');

        this.load.setPath('assets/textures/retro-256/');

        this.load.image('floor', 'tech-floor.png');
        this.load.image('panel', 'tech-panel.png');
        this.load.image('hazard', 'tech-hazard.png');
        this.load.image('girder', 'industrial-girder.png');
        this.load.image('metal', 'tech-metal.png');
        this.load.image('marble', 'office-marble.png');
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

        const world = this.add.world3D(400, 300, 800, 600);

        world.setSky('sky');
        world.setAmbientColor(0x525c74);
        world.setDirectionalLight(-0.35, -1, -0.45, 0xffe8d0, 1.0);
        world.setShadows(44, 1024);
        world.setGlow(2.4, 1.4, 0.25);

        world.camera.setPosition(1, 10.5, 17.5);

        this.control = world.createOrbitControl({
            target: { x: 0.8, y: 2.2, z: 0 },
            minPitch: 0.08,
            minDistance: 7,
            maxDistance: 36,
            lerp: 0.12
        });

        world.shadowTarget = this.control.target;

        this.input.mouse.disableContextMenu();
        this.input.addPointer(1);

        this.world = world;
        this.balls = [];
        this.ballMap = new Map();
        this.sensors = [];
        this.sensorMap = new Map();
        this.pendingLaunches = [];
        this.launchCount = 0;
        this.nextLane = 0;
        this.spawnTimer = 0;

        //  Arena floor.
        this.addStaticBox(0, -0.5, 0, 30, 1, 20, 'floor', 15, 10);

        //  Three sloped feeder ramps leading into three glowing translucent jump-pad sensors.
        const lanes = [
            { z: -4.2, color: 0x20e0ff, name: 'Cyan Pad' },
            { z: 0, color: 0xff38c8, name: 'Magenta Pad' },
            { z: 4.2, color: 0x40ff60, name: 'Lime Pad' }
        ];

        const rampAngle = -0.25;
        const rampQuat = [ 0, 0, Math.sin(rampAngle * 0.5), Math.cos(rampAngle * 0.5) ];

        lanes.forEach((lane, idx) =>
        {
            //  Sloped runway feeding toward the sensor pad.
            this.addStaticBox(-6.6, 1.05, lane.z, 7.6, 0.35, 2.2, 'panel', 4, 1, rampQuat);

            //  Low side curbs keeping balls aligned with each pad.
            this.addStaticBox(-6.6, 1.45, lane.z - 1.15, 7.6, 0.55, 0.18, 'hazard', 4, 1, rampQuat);
            this.addStaticBox(-6.6, 1.45, lane.z + 1.15, 7.6, 0.55, 0.18, 'hazard', 4, 1, rampQuat);

            //  Support pillar under the high end of the ramp.
            this.addStaticBox(-9.8, 0.9, lane.z, 0.7, 1.8, 2.0, 'girder', 1, 1);

            //  Base metal frame under the glowing jump-pad sensor.
            world.addBox(-2.0, 0.08, lane.z, 2.5, 0.16, 2.5, 'metal');

            //  Glowing translucent trigger volume (sensor: true).
            const padMesh = world.addBox(-2.0, 0.65, lane.z, 2.3, 1.05, 2.3)
                .setTint(lane.color)
                .setAlpha(0.36)
                .setLighting(false)
                .setGlow(0.85);

            const padLight = world.addLight(-2.0, 1.2, lane.z, 7.5, lane.color, 1.8);

            const sensorBody = crashcat.rigidBody.create(this.physicsWorld, {
                shape: crashcat.box.create({ halfExtents: [ 1.15, 0.525, 1.15 ] }),
                motionType: crashcat.MotionType.STATIC,
                objectLayer: this.STATIC,
                position: [ -2.0, 0.65, lane.z ],
                sensor: true
            });

            const sensorEntry = {
                index: idx,
                name: lane.name,
                z: lane.z,
                baseColor: lane.color,
                mesh: padMesh,
                light: padLight,
                body: sensorBody,
                overlapCount: 0,
                flash: 0
            };

            this.sensors.push(sensorEntry);
            this.sensorMap.set(sensorBody.id, sensorEntry);
        });

        //  Goal basket on the right side of the arena (x = 7.0, z = 0).
        this.basketPos = [ 7.0, 0.5, 0 ];
        const bx = this.basketPos[0];
        const bz = this.basketPos[2];

        //  Basket pedestal and catch walls.
        this.addStaticBox(bx, 0.25, bz, 5.2, 0.5, 6.0, 'hazard', 3, 3);
        this.addStaticBox(bx + 2.5, 1.6, bz, 0.35, 2.7, 6.2, 'girder', 1, 2);
        this.addStaticBox(bx - 2.5, 1.0, bz, 0.35, 1.5, 6.2, 'girder', 1, 1);
        this.addStaticBox(bx, 1.25, bz - 2.95, 5.2, 2.0, 0.35, 'girder', 2, 1);
        this.addStaticBox(bx, 1.25, bz + 2.95, 5.2, 2.0, 0.35, 'girder', 2, 1);

        //  Glowing golden rim around the goal basket.
        world.addBox(bx + 2.5, 3.05, bz, 0.45, 0.2, 6.3).setTint(0xffd840).setLighting(false).setGlow(1.0);
        world.addBox(bx - 2.5, 1.85, bz, 0.45, 0.2, 6.3).setTint(0xffd840).setLighting(false).setGlow(1.0);
        world.addBox(bx, 2.35, bz - 2.95, 5.3, 0.2, 0.45).setTint(0xffd840).setLighting(false).setGlow(1.0);
        world.addBox(bx, 2.35, bz + 2.95, 5.3, 0.2, 0.45).setTint(0xffd840).setLighting(false).setGlow(1.0);
        world.addLight(bx, 2.8, bz, 10, 0xffd040, 2.0);

        //  Contact listener monitoring sensor entry and exit.
        this.contactListener = {
            onContactAdded: (bodyA, bodyB) =>
            {
                const sensor = this.sensorMap.get(bodyA.id) || this.sensorMap.get(bodyB.id);

                if (!sensor)
                {
                    return;
                }

                const other = (sensor.body.id === bodyA.id) ? bodyB : bodyA;

                if (this.ballMap.has(other.id))
                {
                    sensor.overlapCount++;
                    sensor.flash = 1.0;

                    this.pendingLaunches.push({ sensor, ball: this.ballMap.get(other.id) });
                }
            },
            onContactRemoved: (bodyIdA, bodyIdB) =>
            {
                const sensor = this.sensorMap.get(bodyIdA) || this.sensorMap.get(bodyIdB);

                if (sensor && sensor.overlapCount > 0)
                {
                    sensor.overlapCount--;
                }
            }
        };

        //  Pre-populate balls along the ramps and mid-flight so action is immediate.
        this.spawnBallOnLane(0, -3.2, 1.1);
        this.spawnBallOnLane(1, -5.6, 1.8);
        this.spawnBallOnLane(2, -7.8, 2.4);

        const midAirBall = this.spawnBallAt(-1.2, 1.8, 0, 0xffd080);
        crashcat.rigidBody.setLinearVelocity(this.physicsWorld, midAirBall.body, [ 5.8, 7.6, 0 ]);

        //  Controls.
        this.input.keyboard.addKey('SPACE').on('down', () =>
        {
            this.spawnBallOnLane(0);
            this.spawnBallOnLane(1);
            this.spawnBallOnLane(2);
        });

        this.input.keyboard.addKey('R').on('down', () => this.resetBalls());
    }

    addStaticBox (x, y, z, w, h, d, texture, repX, repY, quat)
    {
        const q = quat || [ 0, 0, 0, 1 ];
        const mesh = this.world.addBox(x, y, z, w, h, d, texture).setTextureRepeat(repX, repY);
        mesh.setTransform([ x, y, z ], q);

        mesh.body = this.crashcat.rigidBody.create(this.physicsWorld, {
            shape: this.crashcat.box.create({ halfExtents: [ w / 2, h / 2, d / 2 ] }),
            motionType: this.crashcat.MotionType.STATIC,
            objectLayer: this.STATIC,
            position: [ x, y, z ],
            quaternion: q,
            friction: 0.25,
            restitution: 0.3
        });

        return mesh;
    }

    spawnBallAt (x, y, z, tint)
    {
        const crashcat = this.crashcat;
        const radius = 0.42;

        //  Recycle the oldest ball once we reach 24 active balls.
        if (this.balls.length >= 24)
        {
            const recycled = this.balls.shift();
            this.balls.push(recycled);

            crashcat.rigidBody.setPosition(this.physicsWorld, recycled.body, [ x, y, z ], true);
            crashcat.rigidBody.setLinearVelocity(this.physicsWorld, recycled.body, [ 1.8, 0, 0 ]);
            crashcat.rigidBody.setAngularVelocity(this.physicsWorld, recycled.body, [ 0, 0, 0 ]);
            recycled.mesh.setTint(tint);
            recycled.lastLaunchTime = -10;

            return recycled;
        }

        const mesh = this.world.addSphere(x, y, z, radius, 'marble', null, 14).setTint(tint);

        const body = crashcat.rigidBody.create(this.physicsWorld, {
            shape: crashcat.sphere.create({ radius, density: 1000 }),
            motionType: crashcat.MotionType.DYNAMIC,
            objectLayer: this.MOVING,
            position: [ x, y, z ],
            friction: 0.2,
            restitution: 0.42,
            linearDamping: 0.02
        });

        crashcat.rigidBody.setLinearVelocity(this.physicsWorld, body, [ 1.8, 0, 0 ]);

        const entry = { mesh, body, lastLaunchTime: -10 };
        this.balls.push(entry);
        this.ballMap.set(body.id, entry);

        return entry;
    }

    spawnBallOnLane (laneIndex, customX, customY)
    {
        const lane = this.sensors[laneIndex];
        const tints = [ 0x80f0ff, 0xff90e8, 0x90ff98 ];
        const x = (customX !== undefined) ? customX : -9.4 + (Math.random() - 0.5) * 0.4;
        const y = (customY !== undefined) ? customY : 2.65;
        const z = lane.z + (Math.random() - 0.5) * 0.35;

        return this.spawnBallAt(x, y, z, tints[laneIndex]);
    }

    resetBalls ()
    {
        const crashcat = this.crashcat;

        this.balls.forEach((entry, i) =>
        {
            const lane = this.sensors[i % 3];
            const row = Math.floor(i / 3);
            const x = -4.5 - (row % 3) * 2.0;
            const y = 1.6 + (row % 3) * 0.6 + Math.floor(row / 3) * 1.1;

            crashcat.rigidBody.setPosition(this.physicsWorld, entry.body, [ x, y, lane.z ], true);
            crashcat.rigidBody.setLinearVelocity(this.physicsWorld, entry.body, [ 1.5, 0, 0 ]);
            crashcat.rigidBody.setAngularVelocity(this.physicsWorld, entry.body, [ 0, 0, 0 ]);
            entry.lastLaunchTime = -10;
        });

        this.launchCount = 0;
    }

    update (time, delta)
    {
        if (!this.physicsWorld)
        {
            return;
        }

        const dt = Math.min(delta, 33) / 1000;
        const now = time / 1000;
        const crashcat = this.crashcat;

        //  Periodically roll fresh balls down the three lanes.
        this.spawnTimer += dt;

        if (this.spawnTimer >= 1.15)
        {
            this.spawnTimer = 0;
            this.spawnBallOnLane(this.nextLane);
            this.nextLane = (this.nextLane + 1) % 3;
        }

        //  Step physics with the sensor contact listener.
        crashcat.updateWorld(this.physicsWorld, this.contactListener, dt);

        //  Apply queued parabolic launches safely right after the physics step.
        while (this.pendingLaunches.length > 0)
        {
            const item = this.pendingLaunches.pop();
            const ball = item.ball;

            if (now - ball.lastLaunchTime < 0.35)
            {
                continue;
            }

            ball.lastLaunchTime = now;
            this.launchCount++;

            const p = ball.body.position;
            const flightTime = 1.52;
            const targetX = this.basketPos[0] + (Math.random() - 0.5) * 1.6;
            const targetY = 1.25;
            const targetZ = this.basketPos[2] + (Math.random() - 0.5) * 2.2;

            const vx = (targetX - p[0]) / flightTime;
            const vz = (targetZ - p[2]) / flightTime;
            const vy = (targetY - p[1] + 0.5 * 9.81 * flightTime * flightTime) / flightTime;

            crashcat.rigidBody.wake(this.physicsWorld, ball.body);
            crashcat.rigidBody.setLinearVelocity(this.physicsWorld, ball.body, [ vx, vy, vz ]);
        }

        //  Update glowing sensor pad flash state and count active overlaps.
        let activeSensors = 0;

        for (let i = 0; i < this.sensors.length; i++)
        {
            const s = this.sensors[i];

            if (s.overlapCount > 0)
            {
                activeSensors++;
            }

            if (s.flash > 0)
            {
                s.flash = Math.max(0, s.flash - dt * 2.8);
            }

            if (s.flash > 0.12 || s.overlapCount > 0)
            {
                //  Flash bright white on trigger contact.
                s.mesh.setTint(0xffffff).setAlpha(0.72).setGlow(1.15);
                s.light.setColor(0xffffff).setIntensity(2.4);
            }
            else
            {
                s.mesh.setTint(s.baseColor).setAlpha(0.36).setGlow(0.75);
                s.light.setColor(s.baseColor).setIntensity(1.6);
            }
        }

        //  Sync all dynamic balls to World3D and count how many are inside the goal basket.
        let inBasket = 0;

        for (let i = 0; i < this.balls.length; i++)
        {
            const entry = this.balls[i];
            const p = entry.body.position;

            entry.mesh.setTransform(p, entry.body.quaternion);

            if (p[0] > 4.6 && p[0] < 9.4 && Math.abs(p[2]) < 2.9 && p[1] > 0.2 && p[1] < 3.2)
            {
                inBasket++;
            }
        }

        this.label.setText([
            'Crashcat: Sensors (sensor: true + onContactAdded / onContactRemoved)',
            `Balls: ${this.balls.length} | Launches: ${this.launchCount} | In Basket: ${inBasket} | Active Pads: ${activeSensors}/3`,
            'SPACE: Drop 3 balls | R: Reset | Drag: Orbit'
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
