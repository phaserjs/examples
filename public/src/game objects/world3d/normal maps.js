//  A texture which is loaded with a normal map is lit with it in a World3D,
//  with nothing to call. A normal map says which way each pixel of a surface
//  faces, so a flat wall catches the light as if its bricks stood out from it.
//
//  Load the two images together, as Phaser's own lights do:
//
//      this.load.image('brick', [ 'brick.png', 'brick-n.png' ]);
//
//  The left half of this room has its textures loaded that way. The right half
//  has the same textures, loaded without their normal maps. Three lights drift
//  along it, so you can see what the maps add. It costs one more texture read
//  for each pixel of a mesh which has one, and nothing for a mesh which doesn't.
//
//  The normal maps here were worked out from the textures, by a script. Red is
//  to the right, and green is up, which is the OpenGL layout.
//
//  N changes World3D.normalStrength, which is how strong every map is.
//  Drag to look around, and use the wheel to zoom.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.setPath('assets/textures/retro-256/');

        const names = [ 'castle-brick', 'castle-flagstone', 'castle-stone', 'tech-crate', 'industrial-girder' ];

        names.forEach(name =>
        {
            //  With a normal map, and without.
            this.load.image(name, [ name + '.png', name + '-n.png' ]);
            this.load.image(name + '-plain', name + '.png');
        });
    }

    create ()
    {
        const world = this.add.world3D(400, 300, 1600, 1200).setScale(0.5);

        world.setAmbientColor(0x2c2c38);
        world.setFog(0x000000, 20, 60);
        world.setBackgroundColor(0x000000);

        //  The room is built twice: once from x -12 to 0, and once from 0 to 12.
        [ '', '-plain' ].forEach((suffix, i) =>
        {
            const x = (i === 0) ? -6 : 6;

            world.addPlane(x, 0, 0, 12, 12, 'castle-flagstone' + suffix).setTextureRepeat(4);
            world.addBox(x, 3, -6.25, 12, 6, 0.5, 'castle-brick' + suffix).setTextureRepeat(4, 2);

            //  Columns, crates and a girder.
            for (let c = 0; c < 3; c++)
            {
                world.addCylinder(x - 4 + c * 4, 2.2, -4, 0.55, 4.4, 'castle-stone' + suffix, null, 20).setTextureRepeat(3, 3);
            }

            world.addBox(x - 2.4, 0.75, -0.5, 1.5, 1.5, 1.5, 'tech-crate' + suffix).setRotation(0, 0.4, 0);
            world.addBox(x + 2.2, 0.6, 0.8, 1.2, 1.2, 1.2, 'tech-crate' + suffix).setRotation(0, -0.3, 0);
            world.addBox(x, 4.9, -3.2, 12, 0.5, 0.5, 'industrial-girder' + suffix).setTextureRepeat(8, 1);
            world.addSphere(x + 0.2, 1.2, -2, 1, 'castle-stone' + suffix, null, 32).setTextureRepeat(3, 2);
        });

        //  A strip of light on the floor marks the middle.
        world.addBox(0, 0.01, 0, 0.06, 0.02, 12).setLighting(false).setTint(0x4060a0);

        this.lights = [
            world.addLight(0, 2, 0, 12, 0xffa040, 3),
            world.addLight(0, 2, 0, 12, 0x40a0ff, 3),
            world.addLight(0, 2, 0, 12, 0xff4080, 2.8)
        ];

        //  A small ball shows where each light is.
        this.bulbs = this.lights.map(light => world.addSphere(0, 0, 0, 0.12).setLighting(false).setTint(light.color));

        world.camera.setPosition(0, 4, 8.5);

        world.createOrbitControl({ target: { x: 0, y: 2, z: -2 }, minPitch: -0.1, minDistance: 3, maxDistance: 22, lerp: 0.12 });

        this.input.mouse.disableContextMenu();
        this.input.addPointer(1);

        this.strengths = [ 1, 2, 0 ];
        this.strength = 0;

        this.input.keyboard.on('keydown-N', () =>
        {
            this.strength = (this.strength + 1) % this.strengths.length;

            world.normalStrength = this.strengths[this.strength];
        });

        this.world = world;

        this.add.text(200, 570, 'With normal maps', { font: '16px Courier', fill: '#ffffff' }).setOrigin(0.5).setShadow(1, 1, '#000000', 2);
        this.add.text(600, 570, 'Without', { font: '16px Courier', fill: '#ffffff' }).setOrigin(0.5).setShadow(1, 1, '#000000', 2);

        this.label = this.add.text(10, 10, '', { font: '16px Courier', fill: '#ffffff' }).setShadow(1, 1, '#000000', 2);
    }

    update (time)
    {
        this.lights.forEach((light, i) =>
        {
            const t = time / (2600 + i * 700) + i * 2.1;

            light.setPosition(Math.sin(t) * 10.5, 1.3 + Math.sin(t * 1.7 + i) * 0.9 + i * 0.5, -3.2 + Math.cos(t * 0.8) * 2.6);

            this.bulbs[i].setPosition(light.x, light.y, light.z);
        });

        this.label.setText([
            'Drag to turn, wheel to zoom',
            `Normal map strength (N): ${this.world.normalStrength}`,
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
