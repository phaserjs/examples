//  World3D.createGeometry makes a shape from your own vertices.
//
//  The crystals are the least you can give: three vertices for each triangle,
//  and nothing else. The normals are worked out, so each face is flat.
//
//  The terrain shares its vertices between triangles, with indices, so its
//  normals are smooth. It also has texture coordinates, and a color for each
//  vertex, which tints the texture.
//
//  A geometry is sent to the GPU once. Every mesh which uses it is drawn in
//  the same draw call.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.atlas('retro', 'assets/atlas/retro-textures.png', 'assets/atlas/retro-textures.json');
    }

    create ()
    {
        const world = this.add.world3D(400, 300, 800, 600);

        world.setBackgroundColor(0x9ad0ec);
        world.setAmbientColor(0x606878);
        world.setDirectionalLight(-0.6, -1, -0.2, 0xfff4e0, 1);
        world.setFog(0x9ad0ec, 30, 70);

        //  The terrain: a grid of 65 by 65 vertices, and two triangles for each square.

        const size = 64;
        const vertices = [];
        const uvs = [];
        const colors = [];
        const indices = [];

        const heightAt = (x, z) => Math.sin(x * 0.21) * Math.cos(z * 0.17) * 2.5 + Math.sin(x * 0.53 + z * 0.37) * 0.8;

        for (let z = 0; z <= size; z++)
        {
            for (let x = 0; x <= size; x++)
            {
                const y = heightAt(x, z);

                vertices.push(x - size / 2, y, z - size / 2);

                uvs.push(x / size, z / size);

                colors.push((y < -1.2) ? 0xd9c47a : (y < 1) ? 0x6fae4a : (y < 2.2) ? 0x8a8478 : 0xffffff);
            }
        }

        for (let z = 0; z < size; z++)
        {
            for (let x = 0; x < size; x++)
            {
                const a = z * (size + 1) + x;
                const b = a + 1;
                const c = a + size + 1;
                const d = c + 1;

                //  The front of a triangle is the side its vertices run counter-clockwise from.
                indices.push(a, c, b, b, c, d);
            }
        }

        const terrain = world.createGeometry('terrain', vertices, uvs, indices, undefined, colors);

        world.addMesh(0, 0, 0, 'terrain', 'retro', 'office-plaster').setTextureRepeat(size);

        //  The crystal: 8 triangles, with no indices, texture coordinates or normals.

        const s = 0.5;

        world.createGeometry('crystal', [
            0, 1, 0, 0, 0, s, s, 0, 0,
            0, 1, 0, s, 0, 0, 0, 0, -s,
            0, 1, 0, 0, 0, -s, -s, 0, 0,
            0, 1, 0, -s, 0, 0, 0, 0, s,
            0, -1, 0, s, 0, 0, 0, 0, s,
            0, -1, 0, 0, 0, -s, s, 0, 0,
            0, -1, 0, -s, 0, 0, 0, 0, -s,
            0, -1, 0, 0, 0, s, -s, 0, 0
        ]);

        const tints = [ 0xff5a5a, 0x5ad1ff, 0xffd95a, 0xb05aff, 0x5aff8a ];

        this.crystals = [];

        for (let i = 0; i < 60; i++)
        {
            const x = Phaser.Math.Between(-28, 28);
            const z = Phaser.Math.Between(-28, 28);

            const crystal = world.addMesh(x, heightAt(x + size / 2, z + size / 2) + 1.6, z, 'crystal').setTint(tints[i % tints.length]);

            crystal.data = { y: crystal.y, phase: i };

            this.crystals.push(crystal);
        }

        this.world = world;

        this.label = this.add.text(10, 10, '', { font: '16px Courier', fill: '#000000' });

        this.info = `Terrain: ${terrain.vertexCount} vertices, ${terrain.indexCount / 3} triangles`;
    }

    update (time)
    {
        const t = time / 1000;

        this.crystals.forEach(crystal =>
        {
            crystal.rotationY = t + crystal.data.phase;
            crystal.y = crystal.data.y + Math.sin(t * 2 + crystal.data.phase) * 0.3;
        });

        this.world.camera.setPosition(Math.cos(t * 0.15) * 26, 9, Math.sin(t * 0.15) * 26).lookAt(0, 0, 0);

        this.label.setText([
            this.info,
            `Crystals: ${this.crystals.length}, of 8 triangles each`,
            `Draw calls: ${this.world.drawCalls}`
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
