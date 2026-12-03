//  A Mesh3D can be the parent of other meshes. Its children move, turn and
//  scale with it, and each can still be turned by itself. So a model is built
//  from shapes, in code, and animated in code.
//
//  This tank is a container, which draws nothing, with a hull, two tracks and
//  a turret as its children. The turret has a gun, which is a container too,
//  so the barrel tips up and down around its end, not its middle. Each turn
//  of the turret is one line: turret.rotationY = angle.
//
//  The turret and the gun aim at the drone, with Mesh3D.getLocalPoint, which
//  takes a position in the world to the space of a mesh. The shell is fired
//  from the end of the barrel, which Mesh3D.getWorldPoint finds, along
//  Mesh3D.getForward. A Phaser tween recoils the barrel.
//
//  The headlights are spot lights which follow the hull, the exhaust is an
//  emitter which follows it, and the other tanks were made by Mesh3D.clone,
//  which copies a mesh and all of its children. Each part of every tank is in
//  one batch with the same part of the others, so six tanks are no more draw
//  calls than one.
//
//  Drag to turn the camera, and use the wheel to zoom. SPACE fires.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/panorama-360/sky-dusk.jpg');
        this.load.image('smoke', 'assets/particles/smoke-puff.png');

        this.load.setPath('assets/textures/retro-256/');

        this.load.image('ground', 'industrial-dirt.png');
        this.load.image('metal', 'tech-metal.png');
        this.load.image('panel', 'tech-panel.png');
        this.load.image('track', 'industrial-grate.png');
        this.load.image('crate', 'tech-crate.png');
    }

    create ()
    {
        const world = this.add.world3D(400, 300, 1600, 1200).setScale(0.5);

        world.setSky('sky');
        world.setAmbientColor(0x4a4660);
        world.setDirectionalLight(0.5, -1, 0.3, 0xffc8a0, 0.9);
        world.setFog(0x6a4a6a, 40, 140);
        world.setShadows(40, 1024);

        world.addPlane(0, 0, 0, 300, 300, 'ground').setTextureRepeat(60);

        this.world = world;

        //  The tank you watch, and five copies of it.
        this.tank = this.createTank(0, 0);

        this.tanks = [ this.tank ];

        for (let i = 1; i < 6; i++)
        {
            const copy = this.tank.clone();

            //  The parts of a copy are found by name, as they are in the first.
            copy.turret = copy.children.find(child => child.name === 'turret');
            copy.gun = copy.turret.children.find(child => child.name === 'gun');
            copy.barrel = copy.gun.children.find(child => child.name === 'barrel');

            this.tanks.push(copy);
        }

        //  Headlights: two spot lights, which follow the hull of the first tank, and turn with it.
        world.addSpotLight(0, 0, 0, 22, 0xfff0c0, 2.4, 0.9, 0.6).startFollow(this.tank, -0.6, 0.7, -1.7).setDirection(-0.05, -0.25, -1);
        world.addSpotLight(0, 0, 0, 22, 0xfff0c0, 2.4, 0.9, 0.6).startFollow(this.tank, 0.6, 0.7, -1.7).setDirection(0.05, -0.25, -1);

        //  The exhaust: an emitter which follows the back of the hull.
        world.addParticles(0, 0, 0, 'smoke', {
            lifespan: { min: 900, max: 1500 },
            frequency: 40,
            speed: { min: 0.4, max: 1 },
            spread: 25,
            size: { start: 0.3, end: 1.5 },
            alpha: { start: 0.5, end: 0 },
            tint: 0x9a9aa8,
            maxParticles: 80
        }).startFollow(this.tank, 0.7, 1.0, 1.7);

        //  A drone for the tanks to aim at.
        this.drone = world.addSphere(0, 6, 0, 0.6, 'crate', null, 12).setLighting(false).setTint(0xff6040);

        //  The shell, and the light it carries.
        this.shell = world.addSphere(0, -10, 0, 0.18).setLighting(false).setTint(0xffe080).setVisible(false);
        this.shellLight = world.addLight(0, 0, 0, 9, 0xffb040, 0).startFollow(this.shell);
        this.velocity = new Phaser.Math.Vector3();
        this.point = new Phaser.Math.Vector3();
        this.bounds = {};

        world.camera.setPosition(10, 7, 14);

        this.control = world.createOrbitControl({ target: { x: 0, y: 1.5, z: 0 }, minPitch: 0.05, minDistance: 5, maxDistance: 50, lerp: 0.12 });

        world.shadowTarget = this.control.target;

        this.input.mouse.disableContextMenu();
        this.input.addPointer(1);
        this.input.keyboard.on('keydown-SPACE', () => this.fire());

        this.time.addEvent({ delay: 2600, loop: true, callback: () => this.fire() });

        this.label = this.add.text(10, 10, '', { font: '16px Courier', fill: '#ffffff' }).setShadow(1, 1, '#000000', 2);
    }

    createTank (x, z)
    {
        const world = this.world;

        //  A container draws nothing. It is the part you move.
        const tank = world.addContainer(x, 0, z);

        const hull = world.addBox(0, 0.75, 0, 2, 0.7, 3.4, 'panel');
        const front = world.addBox(0, 0.85, -1.9, 2, 0.5, 0.8, 'panel').setRotation(0.5, 0, 0);
        const left = world.addBox(-1.15, 0.4, 0, 0.5, 0.8, 3.8, 'track').setTextureRepeat(1, 4);
        const right = world.addBox(1.15, 0.4, 0, 0.5, 0.8, 3.8, 'track').setTextureRepeat(1, 4);

        tank.add([ hull, front, left, right ]);

        //  The turret turns on top of the hull.
        const turret = world.addMesh(0, 1.4, 0.2, 'cylinder8flat', 'metal').setSize(1.7, 0.6, 1.7);

        turret.name = 'turret';

        tank.add(turret);

        //  The gun is a container at the front of the turret, so the barrel tips around that point.
        const gun = world.addContainer(0, 0.05, -0.7);

        gun.name = 'gun';

        turret.add(gun);

        //  A cylinder stands upright, so it is turned to lie along the gun, with its end at the gun.
        const barrel = world.addCylinder(0, 0, -1.1, 0.13, 2.2, 'metal', null, 8).setRotation(Math.PI / 2, 0, 0);

        barrel.name = 'barrel';

        gun.add(barrel);
        gun.add(world.addBox(0, 0, -0.1, 0.5, 0.4, 0.5, 'metal'));

        turret.add(world.addBox(0.5, 0.45, 0.4, 0.5, 0.25, 0.5, 'panel'));
        turret.add(world.addCylinder(-0.6, 0.9, 0.5, 0.02, 1.4).setTint(0x202020));

        tank.turret = turret;
        tank.gun = gun;
        tank.barrel = barrel;

        return tank;
    }

    fire ()
    {
        const tank = this.tank;

        //  The end of the barrel, in the world, and the way the gun points.
        tank.gun.getWorldPoint(0, 0, -2.3, this.point);
        tank.gun.getForward(this.velocity).scale(26);

        this.shell.setPosition(this.point.x, this.point.y, this.point.z).setVisible(true);
        this.shellLight.setIntensity(3);

        //  The barrel kicks back, and slides forward again: a Phaser tween on a property of a mesh.
        this.tweens.add({ targets: tank.barrel, z: -0.7, duration: 60, yoyo: true, hold: 40, ease: 'Quad.easeOut' });
    }

    update (time, delta)
    {
        const seconds = delta / 1000;

        this.drone.setPosition(Math.cos(time / 1900) * 14, 5 + Math.sin(time / 800) * 2.5, Math.sin(time / 2300) * 14);

        this.tanks.forEach((tank, i) =>
        {
            //  Each drives around a circle of its own.
            const angle = time / 6000 + i * 1.05;
            const radius = 5 + i * 3.4;

            tank.setPosition(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
            tank.rotationY = -angle - Math.PI;

            //  Where the drone is, as the hull sees it, turns the turret. As the turret sees it, tips the gun.
            const drone = this.drone;
            const local = tank.getLocalPoint(drone.x, drone.y, drone.z, this.point);

            tank.turret.rotationY = Math.atan2(-local.x, -local.z);

            tank.turret.getLocalPoint(drone.x, drone.y, drone.z, local);

            tank.gun.rotationX = Phaser.Math.Clamp(Math.atan2(local.y, Math.sqrt(local.x * local.x + local.z * local.z)), -0.1, 0.9);
        });

        if (this.shell.visible)
        {
            this.shell.x += this.velocity.x * seconds;
            this.shell.y += this.velocity.y * seconds;
            this.shell.z += this.velocity.z * seconds;

            if (this.shell.y > 40 || this.shell.y < 0)
            {
                this.shell.setVisible(false);
                this.shellLight.setIntensity(0);
            }
        }

        const tank = this.tank;
        const position = tank.barrel.getWorldPosition(this.point);
        const bounds = tank.getBounds(this.bounds);

        this.control.target.x = tank.x;
        this.control.target.z = tank.z;

        this.label.setText([
            'Drag to turn, wheel to zoom, SPACE to fire',
            `Six tanks of ${1 + this.countChildren(tank)} meshes each: ${this.world.drawCalls} draw calls`,
            `Barrel, in the world: ${position.x.toFixed(1)}, ${position.y.toFixed(1)}, ${position.z.toFixed(1)}`,
            `Bounds of the tank: ${(bounds.maxX - bounds.minX).toFixed(1)} by ${(bounds.maxY - bounds.minY).toFixed(1)} by ${(bounds.maxZ - bounds.minZ).toFixed(1)}`
        ]);
    }

    countChildren (mesh)
    {
        return mesh.children.reduce((total, child) => total + 1 + this.countChildren(child), 0);
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#000000',
    parent: 'phaser-example',
    render: { mipmapFilter: 'LINEAR_MIPMAP_LINEAR' },
    scene: Example
};

const game = new Phaser.Game(config);
