//  Ported from Crashcat examples (https://crashcat.dev/examples) by Isaac Mason.
//
//  A driveable 4-wheel suspension buggy built as a dynamic Crashcat rigid body
//  casting four downward rays (castRay) every step to apply spring, damping,
//  steering, and traction forces while jumping ramps and smashing crates.
//
//  WASD or Arrows to drive, SPACE for handbrake, R to reset. Auto-drives until you press a key.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/panorama-360/sky-day.jpg');

        this.load.setPath('assets/textures/retro-256/');

        this.load.image('grass', 'castle-grass.png');
        this.load.image('floor', 'industrial-floor.png');
        this.load.image('concrete', 'industrial-concrete.png');
        this.load.image('crate', 'tech-crate.png');
        this.load.image('wood', 'castle-wood.png');
        this.load.image('hazard', 'tech-hazard.png');
        this.load.image('panel', 'tech-panel.png');
        this.load.image('metal', 'tech-metal.png');
        this.load.image('tyre', 'industrial-grate.png');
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

        //  Set up World3D with sky, shadows, and FollowControl3D.
        const world = this.add.world3D(400, 300, 1600, 1200).setScale(0.5);

        world.setSky('sky');
        world.setAmbientColor(0x708090);
        world.setDirectionalLight(-0.5, -1, -0.35, 0xfff4dc, 1.15);
        world.setFog(0x9bc4e2, 48, 125);
        world.setShadows(34, 1024);

        this.world = world;
        this.moving = [];
        this.crates = [];
        this.playerDriven = false;
        this.steerAngle = 0;
        this.demoWaypoint = 0;
        this.wheelsGrounded = 0;

        //  Reusable raycast collector and settings for 4-wheel suspension queries.
        this.rayCollector = crashcat.createClosestCastRayCollector();
        this.raySettings = crashcat.createDefaultCastRaySettings();
        this.velTemp = [ 0, 0, 0 ];

        this.buildCourse();
        this.buildVehicle();

        //  Query filter ignoring the vehicle chassis body itself.
        this.wheelFilter = crashcat.filter.create(settings.layers);
        this.wheelFilter.bodyFilter = body => body.id !== this.chassisBody.id;

        this.follow = world.createFollowControl({
            target: this.buggyMesh,
            distance: 10.5,
            height: 4.5,
            lookHeight: 1.2,
            lerp: 0.08,
            minY: 1.6
        });

        world.shadowTarget = this.buggyMesh;

        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys('W,A,S,D');
        this.spaceKey = this.input.keyboard.addKey('SPACE');
        this.resetKey = this.input.keyboard.addKey('R');

        this.resetKey.on('down', () =>
        {
            this.resetVehicleAndCrates();
        });
    }

    buildCourse ()
    {
        const crashcat = this.crashcat;

        //  Wide stunt ground with perimeter concrete barriers.
        this.addStaticBox(0, -0.5, 0, 110, 1, 110, 'grass').setTextureRepeat(36);
        this.addStaticBox(0, 1.2, -54.5, 110, 2.4, 1.0, 'concrete').setTextureRepeat(36, 1);
        this.addStaticBox(0, 1.2, 54.5, 110, 2.4, 1.0, 'concrete').setTextureRepeat(36, 1);
        this.addStaticBox(-54.5, 1.2, 0, 1.0, 2.4, 108, 'concrete').setTextureRepeat(36, 1);
        this.addStaticBox(54.5, 1.2, 0, 1.0, 2.4, 108, 'concrete').setTextureRepeat(36, 1);

        //  Visual concrete stunt strip down the center.
        this.world.addPlane(0, 0.02, 0, 12, 76, 'floor').setTextureRepeat(3, 19);

        //  Helper for angled launch ramps (rotated around local X or Z).
        const addRamp = (x, y, z, w, h, d, pitchX, yawY) =>
        {
            const cy = Math.cos(yawY * 0.5);
            const sy = Math.sin(yawY * 0.5);
            const cx = Math.cos(pitchX * 0.5);
            const sx = Math.sin(pitchX * 0.5);

            //  Quaternion q = qYaw * qPitch
            const quat = [
                cy * sx,
                sy * cx,
                -sy * sx,
                cy * cx
            ];

            const mesh = this.world.addBox(x, y, z, w, h, d, 'hazard').setTextureRepeat(3, 3);
            mesh.setTransform([ x, y, z ], quat);

            mesh.body = crashcat.rigidBody.create(this.physicsWorld, {
                shape: crashcat.box.create({ halfExtents: [ w / 2, h / 2, d / 2 ] }),
                motionType: crashcat.MotionType.STATIC,
                objectLayer: this.STATIC,
                position: [ x, y, z ],
                quaternion: quat,
                friction: 0.75
            });
        };

        //  Main stunt ramp directly ahead of the buggy's starting line.
        addRamp(0, 0.55, 6.5, 7.5, 0.5, 7.2, 0.24, 0);

        //  Opposite return ramp on the far side of the oval circuit.
        addRamp(-20, 0.55, -8.0, 7.5, 0.5, 7.2, 0.24, Math.PI);

        //  Side stunt ramp on the east lane.
        addRamp(20, 0.55, -4.0, 7.5, 0.5, 7.2, 0.24, 0);

        //  Suspension test speed bumps along the south-west stretch.
        for (let i = 0; i < 4; i++)
        {
            const bz = 14 + i * 3.4;
            this.addStaticBox(-20, 0.16, bz, 6.5, 0.32, 0.75, 'concrete').setTextureRepeat(4, 1);
        }

        //  Crate pyramids positioned past the jump ramps for dramatic smashes.
        this.crateSpawns = [];

        const addPyramid = (cx, cz, rows) =>
        {
            for (let y = 0; y < rows; y++)
            {
                const count = rows - y;
                const startX = cx - (count - 1) * 0.55;

                for (let i = 0; i < count; i++)
                {
                    this.crateSpawns.push([ startX + i * 1.1, 0.52 + y * 1.02, cz ]);
                }
            }
        };

        addPyramid(0, -6.5, 4);
        addPyramid(-20, 4.5, 3);
        addPyramid(20, -16.5, 3);

        this.crateSpawns.forEach((p, idx) =>
        {
            const mesh = this.world.addBox(p[0], p[1], p[2], 0.96, 0.96, 0.96, (idx % 2 === 0) ? 'crate' : 'wood');

            mesh.body = crashcat.rigidBody.create(this.physicsWorld, {
                shape: crashcat.box.create({ halfExtents: [ 0.48, 0.48, 0.48 ], density: 130 }),
                motionType: crashcat.MotionType.DYNAMIC,
                objectLayer: this.MOVING,
                position: p,
                friction: 0.45,
                restitution: 0.25,
                linearDamping: 0.05,
                angularDamping: 0.08
            });

            this.moving.push(mesh);
            this.crates.push(mesh);
        });

        //  Auto-drive circuit: roar over main ramp -> smash crates -> loop oval -> hit west ramp.
        this.demoWaypoints = [
            { x: 0, z: -18 },
            { x: -16, z: -26 },
            { x: -20, z: -4 },
            { x: -20, z: 26 },
            { x: -4, z: 32 },
            { x: 0, z: 16 }
        ];
    }

    buildVehicle ()
    {
        const crashcat = this.crashcat;
        const world = this.world;

        const startPos = [ 0, 1.15, 22 ];

        //  Chassis body with lowered center of mass for stable high-speed cornering and landings.
        const boxShape = crashcat.box.create({
            halfExtents: [ 0.95, 0.30, 1.85 ],
            density: 280
        });

        const chassisShape = crashcat.offsetCenterOfMass.create({
            shape: boxShape,
            offset: [ 0, -0.35, 0 ]
        });

        const buggy = world.addContainer(startPos[0], startPos[1], startPos[2]);

        buggy.add(world.addBox(0, 0.05, 0, 1.88, 0.5, 3.65, 'panel').setTint(0xff6432));
        buggy.add(world.addBox(0, 0.56, 0.22, 1.46, 0.56, 1.55, 'panel').setTint(0xffccb0));
        buggy.add(world.addBox(0, -0.02, -1.86, 1.9, 0.24, 0.24, 'hazard'));
        buggy.add(world.addBox(0, 0.52, 1.62, 1.78, 0.12, 0.36, 'metal'));

        buggy.body = crashcat.rigidBody.create(this.physicsWorld, {
            shape: chassisShape,
            motionType: crashcat.MotionType.DYNAMIC,
            objectLayer: this.MOVING,
            position: startPos,
            quaternion: [ 0, 0, 0, 1 ],
            friction: 0.3,
            restitution: 0.1,
            linearDamping: 0.08,
            angularDamping: 0.45
        });

        //  Give the buggy immediate forward speed so it hits the ramp within the first second.
        crashcat.rigidBody.setLinearVelocity(this.physicsWorld, buggy.body, [ 0, 0, -13 ]);

        this.buggyMesh = buggy;
        this.chassisBody = buggy.body;
        this.moving.push(buggy);

        //  Four raycast wheel definitions (local attachment point, steering, and visual meshes).
        const wheelSpecs = [
            { x: -1.04, y: -0.08, z: -1.24, steerable: true },
            { x: 1.04, y: -0.08, z: -1.24, steerable: true },
            { x: -1.04, y: -0.08, z: 1.24, steerable: false },
            { x: 1.04, y: -0.08, z: 1.24, steerable: false }
        ];

        this.wheelRadius = 0.42;
        this.restLength = 0.64;
        this.maxRayDist = this.restLength + this.wheelRadius;
        this.stiffness = 15500;
        this.damping = 2400;
        this.wheels = [];

        wheelSpecs.forEach(spec =>
        {
            const steerPivot = world.addContainer(spec.x, spec.y - this.restLength * 0.65, spec.z);
            const spinPivot = world.addContainer(0, 0, 0);

            spinPivot.add(world.addCylinder(0, 0, 0, this.wheelRadius, 0.36, 'tyre', null, 14).setRotation(0, 0, Math.PI / 2));
            steerPivot.add(spinPivot);
            buggy.add(steerPivot);

            this.wheels.push({
                localPos: [ spec.x, spec.y, spec.z ],
                steerable: spec.steerable,
                steerPivot,
                spinPivot,
                compression: 0,
                spinAngle: 0
            });
        });
    }

    rotateVecByQuat (v, q)
    {
        const qx = q[0];
        const qy = q[1];
        const qz = q[2];
        const qw = q[3];
        const vx = v[0];
        const vy = v[1];
        const vz = v[2];

        const ix = qw * vx + qy * vz - qz * vy;
        const iy = qw * vy + qz * vx - qx * vz;
        const iz = qw * vz + qx * vy - qy * vx;
        const iw = -qx * vx - qy * vy - qz * vz;

        return [
            ix * qw + iw * -qx + iy * -qz - iz * -qy,
            iy * qw + iw * -qy + iz * -qx - ix * -qz,
            iz * qw + iw * -qz + ix * -qy - iy * -qx
        ];
    }

    resetVehicleAndCrates ()
    {
        const crashcat = this.crashcat;

        crashcat.rigidBody.setPosition(this.physicsWorld, this.chassisBody, [ 0, 1.15, 22 ], true);
        crashcat.rigidBody.setQuaternion(this.physicsWorld, this.chassisBody, [ 0, 0, 0, 1 ], true);
        crashcat.rigidBody.setLinearVelocity(this.physicsWorld, this.chassisBody, [ 0, 0, -10 ]);
        crashcat.rigidBody.setAngularVelocity(this.physicsWorld, this.chassisBody, [ 0, 0, 0 ]);

        this.demoWaypoint = 0;
        this.steerAngle = 0;

        this.crates.forEach((mesh, i) =>
        {
            const p = this.crateSpawns[i];

            crashcat.rigidBody.setPosition(this.physicsWorld, mesh.body, p, true);
            crashcat.rigidBody.setQuaternion(this.physicsWorld, mesh.body, [ 0, 0, 0, 1 ], true);
            crashcat.rigidBody.setLinearVelocity(this.physicsWorld, mesh.body, [ 0, 0, 0 ]);
            crashcat.rigidBody.setAngularVelocity(this.physicsWorld, mesh.body, [ 0, 0, 0 ]);
        });
    }

    addStaticBox (x, y, z, w, h, d, key)
    {
        const crashcat = this.crashcat;
        const mesh = this.world.addBox(x, y, z, w, h, d, key);

        mesh.body = crashcat.rigidBody.create(this.physicsWorld, {
            shape: crashcat.box.create({ halfExtents: [ w / 2, h / 2, d / 2 ] }),
            motionType: crashcat.MotionType.STATIC,
            objectLayer: this.STATIC,
            position: [ x, y, z ],
            friction: 0.7
        });

        return mesh;
    }

    update (time, delta)
    {
        if (!this.physicsWorld)
        {
            return;
        }

        const crashcat = this.crashcat;
        const dt = Math.min(delta, 33) / 1000;
        const chassis = this.chassisBody;

        //  Read keyboard controls or run the auto-drive stunt loop until the player presses a key.
        const cursors = this.cursors;
        const wasd = this.wasd;

        const keyFwd = cursors.up.isDown || wasd.W.isDown;
        const keyRev = cursors.down.isDown || wasd.S.isDown;
        const keyLeft = cursors.left.isDown || wasd.A.isDown;
        const keyRight = cursors.right.isDown || wasd.D.isDown;
        const handbrake = this.spaceKey.isDown;

        if (keyFwd || keyRev || keyLeft || keyRight || handbrake)
        {
            this.playerDriven = true;
        }

        const pos = chassis.position;
        const quat = chassis.quaternion;

        //  Chassis world-space basis axes (forward is -Z in World3D).
        const right = this.rotateVecByQuat([ 1, 0, 0 ], quat);
        const up = this.rotateVecByQuat([ 0, 1, 0 ], quat);
        const forward = this.rotateVecByQuat([ 0, 0, -1 ], quat);
        const down = [ -up[0], -up[1], -up[2] ];

        let throttle = 0;
        let steerInput = 0;

        if (this.playerDriven)
        {
            throttle = (keyFwd ? 1 : 0) - (keyRev ? 0.65 : 0);
            steerInput = (keyLeft ? 1 : 0) - (keyRight ? 1 : 0);
        }
        else
        {
            const wp = this.demoWaypoints[this.demoWaypoint];
            const dx = wp.x - pos[0];
            const dz = wp.z - pos[2];
            const dist = Math.hypot(dx, dz);

            if (dist < 6.0)
            {
                this.demoWaypoint = (this.demoWaypoint + 1) % this.demoWaypoints.length;
            }

            const dirX = dx / (dist || 1);
            const dirZ = dz / (dist || 1);
            const rightDot = right[0] * dirX + right[2] * dirZ;
            const fwdDot = forward[0] * dirX + forward[2] * dirZ;

            steerInput = Phaser.Math.Clamp(-rightDot * 2.1, -1, 1);
            throttle = (fwdDot < 0.25) ? 0.45 : 0.9;
        }

        //  Smooth steering angle (left = positive yaw around +Y).
        const targetSteer = steerInput * 0.48;
        this.steerAngle += (targetSteer - this.steerAngle) * Math.min(1, dt * 10);

        const linVel = chassis.motionProperties.linearVelocity;
        const forwardSpeed = linVel[0] * forward[0] + linVel[1] * forward[1] + linVel[2] * forward[2];

        const start = performance.now();

        //  Evaluate 4 downward raycast wheel suspensions and apply spring + damping + traction forces.
        let groundedCount = 0;
        const maxSpeed = 24;

        for (let i = 0; i < this.wheels.length; i++)
        {
            const wheel = this.wheels[i];
            const worldOffset = this.rotateVecByQuat(wheel.localPos, quat);
            const mountWorld = [
                pos[0] + worldOffset[0],
                pos[1] + worldOffset[1],
                pos[2] + worldOffset[2]
            ];

            this.rayCollector.reset();

            crashcat.castRay(
                this.physicsWorld,
                this.rayCollector,
                this.raySettings,
                mountWorld,
                down,
                this.maxRayDist,
                this.wheelFilter
            );

            const steer = (wheel.steerable) ? this.steerAngle : 0;
            const cosS = Math.cos(steer);
            const sinS = Math.sin(steer);

            //  Steered wheel forward and right vectors in world space.
            const wheelFwd = [
                forward[0] * cosS - right[0] * sinS,
                forward[1] * cosS - right[1] * sinS,
                forward[2] * cosS - right[2] * sinS
            ];
            const wheelRight = [
                right[0] * cosS + forward[0] * sinS,
                right[1] * cosS + forward[1] * sinS,
                right[2] * cosS + forward[2] * sinS
            ];

            if (this.rayCollector.hit.status === crashcat.CastRayStatus.COLLIDING)
            {
                groundedCount++;

                const hitDist = this.rayCollector.hit.fraction * this.maxRayDist;
                const suspLen = Phaser.Math.Clamp(hitDist - this.wheelRadius, 0.08, this.restLength);
                const compression = this.restLength - suspLen;

                const contactPoint = [
                    mountWorld[0] + down[0] * hitDist,
                    mountWorld[1] + down[1] * hitDist,
                    mountWorld[2] + down[2] * hitDist
                ];

                //  World velocity of the chassis at the wheel contact patch.
                crashcat.rigidBody.getVelocityAtPoint(this.velTemp, chassis, contactPoint);

                const velUp = this.velTemp[0] * up[0] + this.velTemp[1] * up[1] + this.velTemp[2] * up[2];
                const velLat = this.velTemp[0] * wheelRight[0] + this.velTemp[1] * wheelRight[1] + this.velTemp[2] * wheelRight[2];
                const velLong = this.velTemp[0] * wheelFwd[0] + this.velTemp[1] * wheelFwd[1] + this.velTemp[2] * wheelFwd[2];

                //  Spring + damper suspension force pushing along chassis up.
                const suspForce = Math.max(0, compression * this.stiffness - velUp * this.damping);

                crashcat.rigidBody.addForceAtPosition(
                    this.physicsWorld,
                    chassis,
                    [ up[0] * suspForce, up[1] * suspForce, up[2] * suspForce ],
                    mountWorld,
                    true
                );

                //  Lateral tire grip resisting sideways slip (reduced on handbrake for drifts).
                const latGrip = handbrake ? 600 : 2600;
                const maxLat = Math.max(3200, suspForce * 1.5);
                const latForce = Phaser.Math.Clamp(-velLat * latGrip, -maxLat, maxLat);

                //  Longitudinal drive force + gentle rolling resistance / braking.
                let longForce = 0;

                if (handbrake)
                {
                    longForce = Phaser.Math.Clamp(-velLong * 1800, -4500, 4500);
                }
                else if (Math.abs(throttle) > 0.01)
                {
                    const speedFactor = (throttle > 0 && forwardSpeed > maxSpeed) ? 0 : 1;
                    longForce = throttle * 3100 * speedFactor;
                }
                else
                {
                    longForce = -velLong * 260;
                }

                //  Apply tire traction slightly closer to COM to prevent excessive roll.
                const tractionPoint = [
                    mountWorld[0] + down[0] * (suspLen * 0.35),
                    mountWorld[1] + down[1] * (suspLen * 0.35),
                    mountWorld[2] + down[2] * (suspLen * 0.35)
                ];

                crashcat.rigidBody.addForceAtPosition(
                    this.physicsWorld,
                    chassis,
                    [
                        wheelRight[0] * latForce + wheelFwd[0] * longForce,
                        wheelRight[1] * latForce + wheelFwd[1] * longForce,
                        wheelRight[2] * latForce + wheelFwd[2] * longForce
                    ],
                    tractionPoint,
                    true
                );

                wheel.compression = compression;
                wheel.steerPivot.y = wheel.localPos[1] - suspLen;
                wheel.spinAngle -= (velLong / this.wheelRadius) * dt;
            }
            else
            {
                //  Wheel is airborne: smoothly extend suspension to full travel.
                wheel.compression = 0;
                wheel.steerPivot.y += ((wheel.localPos[1] - this.restLength) - wheel.steerPivot.y) * Math.min(1, dt * 12);
                wheel.spinAngle -= (forwardSpeed / this.wheelRadius) * dt * 0.5;
            }

            wheel.steerPivot.rotationY = steer;
            wheel.spinPivot.rotationX = wheel.spinAngle;
        }

        this.wheelsGrounded = groundedCount;

        //  Auto-right the buggy if it somehow flips upside down.
        if (up[1] < 0.25 && groundedCount === 0)
        {
            crashcat.rigidBody.addTorque(this.physicsWorld, chassis, [ forward[2] * 3000, 0, -forward[0] * 3000 ], true);
        }

        crashcat.updateWorld(this.physicsWorld, undefined, dt);

        const physicsTime = performance.now() - start;

        for (let i = 0; i < this.moving.length; i++)
        {
            const mesh = this.moving[i];
            const body = mesh.body;

            if (!body.sleeping)
            {
                mesh.setTransform(body.position, body.quaternion);
            }
        }

        const kmh = Math.abs(forwardSpeed * 3.6).toFixed(0);
        const modeText = (this.playerDriven) ? 'PLAYER' : 'AUTO-DRIVE';

        this.label.setText([
            'Crashcat Raycast Vehicle (4-Wheel CastRay Suspension)',
            `Mode: ${modeText}  |  ${kmh} km/h  |  Wheels: ${this.wheelsGrounded}/4  |  Step: ${physicsTime.toFixed(2)} ms`,
            'WASD / Arrows: Drive  |  SPACE: Handbrake  |  R: Reset'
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
