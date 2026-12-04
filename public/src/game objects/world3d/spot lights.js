//  A spot light is a light which shines in a cone. World3D.addSpotLight makes
//  one, and Light3D.setCone turns any light into one, or back into a point
//  light. It has the angle of its cone, and a softness, which is how much of
//  the cone fades out towards its edge.
//
//  Light3D.lookAt aims a spot light at a position. The four lights on the
//  rig above this stage each chase a point which wanders across the floor.
//
//  A light can follow a mesh, with Light3D.startFollow. The two lamps on the
//  floor are meshes which turn, and each has a spot light which follows it.
//  The light is given a direction with Light3D.setDirection, which is in the
//  space of the mesh it follows, so turning the lamp turns its beam.
//
//  A spot light costs the same as a point light, and counts towards the same
//  World3D.maxLights. They cast no shadows.
//
//  S changes the softness of the cones. Drag to turn the camera.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.setPath('assets/textures/retro-256/');

        this.load.image('floor', [ 'castle-flagstone.png', 'castle-flagstone-n.png' ]);
        this.load.image('wall', [ 'castle-brick.png', 'castle-brick-n.png' ]);
        this.load.image('stone', [ 'castle-stone.png', 'castle-stone-n.png' ]);
        this.load.image('girder', 'industrial-girder.png');
        this.load.image('metal', 'tech-metal.png');
    }

    create ()
    {
        const world = this.add.world3D(400, 300, 1600, 1200).setScale(0.5);

        world.setAmbientColor(0x14141c);
        world.setBackgroundColor(0x000000);
        world.setFog(0x000000, 25, 70);

        world.addPlane(0, 0, 0, 40, 30, 'floor').setTextureRepeat(10, 8);
        world.addBox(0, 5, -10, 40, 10, 0.5, 'wall').setTextureRepeat(10, 3);

        //  Something for the light to fall on.
        world.createLathe('urn', [ 0, 0, 0.5, 0, 0.9, 0.6, 0.95, 1.2, 0.6, 1.9, 0.4, 2.2, 0.6, 2.5, 0, 2.5 ], 20);

        for (let i = 0; i < 5; i++)
        {
            world.addCylinder(-12 + i * 6, 3, -8, 0.7, 6, 'stone', null, 16).setTextureRepeat(3, 3);
            world.addMesh(-9 + i * 4.5, 0, -2 + (i % 2) * 3, 'urn', 'stone').setTextureRepeat(3, 2);
        }

        //  The rig: a girder, with four lamps which hang from it.
        world.addBox(0, 8, 0, 26, 0.4, 0.4, 'girder').setTextureRepeat(16, 1);

        //  A dim point light, so the rig can be seen.
        world.addLight(0, 9.5, 3, 16, 0x8090b0, 0.9);

        const colors = [ 0xff3050, 0x40ff60, 0x4080ff, 0xffc030 ];

        this.rig = colors.map((color, i) =>
        {
            const x = -9 + i * 6;

            //  A cone has its point at the top, so the lamp is one, turned by lookAt to follow its light.
            const lamp = world.addCone(x, 7.6, 0, 0.35, 0.8, 'metal', null, 12);

            world.addSphere(x, 7.3, 0, 0.16).setLighting(false).setTint(color);

            return { light: world.addSpotLight(x, 7.4, 0, 30, color, 7, 0.55, 0.4), lamp: lamp, target: new Phaser.Math.Vector3() };
        });

        //  The lamps on the floor. Each is a container, with a light which follows it.
        this.lamps = [ -14, 14 ].map(x =>
        {
            const lamp = world.addContainer(x, 0.6, 6);

            lamp.add(world.addBox(0, -0.3, 0, 0.9, 0.6, 0.9, 'metal'));
            lamp.add(world.addCylinder(0, 0.1, -0.3, 0.3, 0.8, 'metal', null, 10).setRotation(Math.PI / 2, 0, 0));
            lamp.add(world.addSphere(0, 0.1, -0.72, 0.2).setLighting(false).setTint(0xfff4d0));

            //  The light is at the front of the lamp, and shines the way the lamp faces: along its negative z axis.
            world.addSpotLight(0, 0, 0, 40, 0xfff0d0, 4, 0.5, 0.5).startFollow(lamp, 0, 0.1, -0.8).setDirection(0, 0.1, -1);

            return lamp;
        });

        world.camera.setPosition(0, 7, 20);

        world.createOrbitControl({ target: { x: 0, y: 2.5, z: -2 }, minPitch: 0, minDistance: 6, maxDistance: 34, lerp: 0.12 });

        this.input.mouse.disableContextMenu();
        this.input.addPointer(1);

        this.softness = [ 0.4, 1, 0 ];
        this.soft = 0;

        this.input.keyboard.on('keydown-S', () =>
        {
            this.soft = (this.soft + 1) % this.softness.length;

            this.rig.forEach(entry => entry.light.setCone(0.55, this.softness[this.soft]));
        });

        this.world = world;

        this.label = this.add.text(10, 10, '', { font: '16px Courier', fill: '#ffffff' }).setShadow(1, 1, '#000000', 2);
    }

    update (time)
    {
        this.rig.forEach((entry, i) =>
        {
            const t = time / (1700 + i * 260) + i * 1.9;

            entry.target.set(-9 + i * 6 + Math.sin(t) * 8, 0, -1 + Math.cos(t * 1.3) * 6);

            entry.light.lookAt(entry.target.x, entry.target.y, entry.target.z);

            //  The lamp housing points its tip away from where the light shines.
            entry.lamp.lookAt(entry.target.x, entry.target.y, entry.target.z);
            entry.lamp.rotationX -= Math.PI / 2;
        });

        this.lamps.forEach((lamp, i) =>
        {
            lamp.rotationY = ((i === 0) ? -0.9 : 0.9) + Math.sin(time / 1300 + i * 2) * 0.7;
        });

        this.label.setText([
            'Drag to turn, wheel to zoom',
            `Softness of the cones (S): ${this.softness[this.soft]}`,
            `Lights: ${this.world.lights.length}, of which ${this.world.lights.filter(light => light.spot).length} are spot lights`,
            `Draw calls: ${this.world.drawCalls}`
        ]);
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
