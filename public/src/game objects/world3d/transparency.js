//  How a World3D draws see-through meshes.
//
//  A solid mesh is drawn with the depth buffer, and the pixels of its texture
//  with an alpha below 0.5 are left out. The railings and the gates here are
//  solid: they need no sorting, and cost nothing extra.
//
//  A mesh with an alpha below 1, or a blend mode other than NORMAL, or one
//  you call setTransparent on, is drawn afterwards, blended with what is
//  behind it. Those are sorted, from the furthest to the nearest, each frame.
//  The panes of glass and the glowing orbs here are transparent.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.atlas('retro', 'assets/atlas/retro-textures.png', 'assets/atlas/retro-textures.json');
        this.load.image('orb', 'assets/sprites/orb-green.png');
    }

    create ()
    {
        const world = this.add.world3D(400, 300, 800, 600);

        world.setBackgroundColor(0x202830);
        world.setAmbientColor(0x808890);
        world.setDirectionalLight(-0.4, -1, -0.5, 0xffffff, 0.7);

        world.addPlane(0, 0, 0, 16, 16, 'retro', 'office-carpet').setTextureRepeat(16);

        //  Solid, with holes: a fence of railings around the edge. Both sides are drawn.
        world.addWall(-6, -6, 6, -6, 1, 0, 'retro', 'office-railing').setTextureRepeat(12, 1).setDoubleSided();
        world.addWall(-6, 6, 6, 6, 1, 0, 'retro', 'office-railing').setTextureRepeat(12, 1).setDoubleSided();
        world.addWall(-6, -6, -6, 6, 1, 0, 'retro', 'office-railing').setTextureRepeat(12, 1).setDoubleSided();
        world.addWall(6, -6, 6, 6, 1, 0, 'retro', 'office-railing').setTextureRepeat(12, 1).setDoubleSided();

        world.addBox(0, 1, 0, 1.5, 2, 1.5, 'retro', 'castle-gate').setDoubleSided();

        //  Transparent: panes of colored glass, standing in rows. They have no
        //  texture, so they are plain white, tinted, with an alpha of 0.4.
        const tints = [ 0xff6060, 0x60ff60, 0x6090ff, 0xffe060 ];

        this.panes = 0;

        for (let i = 0; i < 4; i++)
        {
            for (let j = -1; j <= 1; j++)
            {
                world.addQuad(j * 2.2, 1, -4.5 + i * 0.8, 2, 2).setTint(tints[i]).setAlpha(0.4).setDoubleSided();
                world.addQuad(j * 2.2, 1, 4.5 - i * 0.8, 2, 2).setTint(tints[i]).setAlpha(0.4).setDoubleSided();

                this.panes += 2;
            }
        }

        //  Transparent: orbs with the ADD blend mode, which pass through the glass.
        this.orbs = [];

        for (let i = 0; i < 40; i++)
        {
            this.orbs.push(world.addBillboard(0, 0, 0, 'orb').setUpright(false).setOrigin(0.5, 0.5).setSize(0.5, 0.5).setLighting(false).setBlendMode(Phaser.BlendModes.ADD));
        }

        this.world = world;

        this.label = this.add.text(10, 10, '', { font: '16px Courier', fill: '#ffffff' });
    }

    update (time)
    {
        const t = time / 1000;
        const world = this.world;

        this.orbs.forEach((orb, i) =>
        {
            const angle = t * 0.6 + i * 0.157;

            orb.setPosition(Math.sin(angle * 1.3 + i) * 4, 1 + Math.sin(t + i) * 0.7, Math.cos(angle) * 5.5);
        });

        world.camera.setPosition(Math.cos(t * 0.25) * 10, 3.5, Math.sin(t * 0.25) * 10).lookAt(0, 1, 0);

        this.label.setText([
            `Transparent: ${this.panes} panes of glass and ${this.orbs.length} orbs, sorted each frame`,
            `Draw calls: ${world.drawCalls} (one for each run of panes, or of orbs, in the sorted order)`
        ]);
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
