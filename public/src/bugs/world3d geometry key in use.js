//  World3D.createGeometry, createLathe, createExtrude and createFlatGeometry, given a key the world already has,
//  now log 'Geometry key already in use' and return the geometry which has the key, without making a new one.
//  Before, they put the new geometry under the key in place of the old one, which was left out of the list of
//  geometries the world destroys, so its buffers stayed in the WebGL Renderer after the world was destroyed.
//  The vase on the left is the first lathe made under 'vase', and the one on the right is the second call,
//  so both should be the tall, thin vase.
//  The console shows five 'Geometry key already in use' warnings, which are expected.

class Example extends Phaser.Scene
{
    create ()
    {
        const world = this.add.world3D(400, 300, 800, 600);

        world.setAmbientColor(0x404858);
        world.setDirectionalLight(-0.5, -1, -0.3, 0xfff0d8, 1);
        world.setBackgroundColor(0x202838);
        world.camera.setPosition(0, 1.5, 6).lookAt(0, 1, 0);

        const tall = [ 0, 0, 0.4, 0, 0.6, 0.6, 0.25, 1.6, 0.35, 2, 0, 2 ];
        const wide = [ 0, 0, 1.2, 0, 1.4, 0.4, 0, 0.6 ];

        const lathe = world.createLathe('vase', tall, 16);
        const lathe2 = world.createLathe('vase', wide, 16);

        const triangle = [ 0, 0, 0, 1, 0, 0, 0, 1, 0 ];
        const geometry = world.createGeometry('triangle', triangle);
        const geometry2 = world.createGeometry('triangle', triangle);

        const extrude = world.createExtrude('ramp', [ 0, 0, 4, 0, 4, 2 ], 3);
        const extrude2 = world.createExtrude('ramp', [ 0, 0, 2, 0, 2, 1 ], 3);

        const flat = world.createFlatGeometry('rock', 'sphere8');
        const flat2 = world.createFlatGeometry('rock', 'sphere6');

        //  A built-in shape, once it has been made, keeps its key too
        const box = world.getGeometry('box');
        const box2 = world.createLathe('box', wide, 16);

        world.addMesh(-1.5, 0, 0, lathe).setTint(0xc08060);
        world.addMesh(1.5, 0, 0, lathe2).setTint(0x60a0c0);

        const checks = [
            { label: 'createLathe kept the geometry which had the key', pass: lathe2 === lathe && world.getGeometry('vase') === lathe },
            { label: 'createGeometry kept the geometry which had the key', pass: geometry2 === geometry && world.getGeometry('triangle') === geometry },
            { label: 'createExtrude kept the geometry which had the key', pass: extrude2 === extrude && world.getGeometry('ramp') === extrude },
            { label: 'createFlatGeometry kept the geometry which had the key', pass: flat2 === flat && world.getGeometry('rock') === flat },
            { label: 'a built-in shape kept its key', pass: box2 === box && world.getGeometry('box') === box }
        ];

        const results = checks.map(check => `${check.pass ? 'PASS' : 'FAIL'}: ${check.label}`);

        results.forEach((line, i) =>
        {
            const pass = line.startsWith('PASS');

            this.add.text(20, 20 + i * 30, line, { fontFamily: 'Courier', fontSize: '16px', color: pass ? '#80ff80' : '#ff8080' });
        });

        window.auditResults = results;
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#2d2d66',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
