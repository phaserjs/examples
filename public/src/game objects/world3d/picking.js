//  Finding the mesh under the pointer. World3D.hitTestPointer casts a ray from
//  the camera of the world through the pointer, and returns the nearest mesh
//  it meets, how far away it is, and where it was hit.
//
//  Move the pointer over the shapes to light them up. Click one to remove it.
//
//  The ray is tested against a box around each mesh, or a sphere around a
//  billboard, rather than its triangles.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.atlas('retro', 'assets/atlas/retro-textures.png', 'assets/atlas/retro-textures.json');
        this.load.image('mushroom', 'assets/sprites/mushroom2.png');
    }

    create ()
    {
        const world = this.add.world3D(400, 300, 800, 600);

        world.setBackgroundColor(0x182028);
        world.setAmbientColor(0x707888);
        world.setDirectionalLight(-0.4, -1, -0.5, 0xffffff, 0.8);

        this.floor = world.addPlane(0, 0, 0, 14, 14, 'retro', 'tech-floor').setTextureRepeat(14);

        this.floor.name = 'floor';

        const frames = [ 'tech-crate', 'industrial-girder', 'castle-wood', 'office-server-rack-0', 'tech-console' ];

        for (let z = -2; z <= 2; z++)
        {
            for (let x = -3; x <= 3; x++)
            {
                const kind = (x + z + 10) % 4;
                const frame = frames[(x * 3 + z + 20) % frames.length];
                const height = 0.6 + ((x * 7 + z * 3 + 40) % 5) * 0.3;

                let mesh;

                if (kind === 0)
                {
                    mesh = world.addSphere(x * 1.6, 0.5, z * 1.6, 0.5, 'retro', frame);
                }
                else if (kind === 1)
                {
                    mesh = world.addBillboard(x * 1.6, 0, z * 1.6, 'mushroom');
                }
                else
                {
                    mesh = world.addBox(x * 1.6, height / 2, z * 1.6, 0.9, height, 0.9, 'retro', frame);
                }

                mesh.name = `${(kind === 0) ? 'sphere' : (kind === 1) ? 'billboard' : 'box'} ${x},${z}`;
            }
        }

        //  A marker, to show where the ray hit. Meshes without a texture are plain white, to tint.
        this.marker = world.addSphere(0, 0, 0, 0.08, undefined, undefined, 8).setTint(0xff3030).setLighting(false).setVisible(false);

        world.camera.setPosition(0, 6, 9).lookAt(0, 0, 0);

        this.world = world;
        this.over = null;

        this.input.on('pointerdown', () =>
        {
            if (this.over && this.over !== this.floor)
            {
                this.over.destroy();

                this.over = null;
            }
        });

        this.label = this.add.text(10, 10, '', { font: '16px Courier', fill: '#ffffff' });
    }

    update (time)
    {
        const world = this.world;
        const t = time / 2000;

        world.camera.setPosition(Math.sin(t) * 9, 6, Math.cos(t) * 9).lookAt(0, 0, 0);

        //  Don't test the marker itself.
        const meshes = world.meshes.filter(mesh => mesh !== this.marker);

        const hit = world.hitTestPointer(this.input.activePointer, undefined, meshes);

        if (this.over)
        {
            this.over.setTint(0xffffff);
        }

        this.over = (hit) ? hit.mesh : null;

        if (hit)
        {
            if (hit.mesh !== this.floor)
            {
                hit.mesh.setTint(0xffff40);
            }

            this.marker.setPosition(hit.x, hit.y, hit.z).setVisible(true);

            this.label.setText([
                `Over: ${hit.mesh.name}`,
                `Distance: ${hit.distance.toFixed(2)}`,
                `Hit at: ${hit.x.toFixed(2)}, ${hit.y.toFixed(2)}, ${hit.z.toFixed(2)}`
            ]);
        }
        else
        {
            this.marker.setVisible(false);

            this.label.setText('Over: nothing');
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    parent: 'phaser-example',
    pixelArt: true,
    scene: Example
};

const game = new Phaser.Game(config);
