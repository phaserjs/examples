//  These methods should use the defaults their docs give for the arguments left out. camera.setViewport(x, y, width)
//  and size.resize(width) should use the width as the height, so the second camera shows a square. new Quaternion()
//  should be the identity quaternion, (0, 0, 0, 1). An Ellipse curve and path.ellipseTo() with no radius, and
//  circle.setTo(x, y), should have a radius of 0, and circle.setPosition() should move the circle to 0 x 0.
//  Before the fix, each left the value undefined, so the second camera had no height and showed nothing, the Quaternion
//  was (0, 0, 0, 0) and turned vectors into zeros, and the curves, the Path length and the circle diameter were NaN.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('logo', 'assets/sprites/phaser3-logo.png');
    }

    create ()
    {
        this.add.image(400, 300, 'logo');

        //  A second camera, with no viewport height given
        const cam = this.cameras.add(0, 0, 100, 100);

        cam.setViewport(560, 360, 200);
        cam.setBackgroundColor(0x000000);
        cam.centerOn(400, 300);

        const size = new Phaser.Structs.Size(800, 600);

        size.resize(300);

        const quat = new Phaser.Math.Quaternion();
        const vec = new Phaser.Math.Vector3(1, 2, 3).transformQuat(quat);

        const curve = new Phaser.Curves.Ellipse(100, 100);
        const point = curve.getPoint(0.25);

        const path = new Phaser.Curves.Path(100, 100);

        path.lineTo(200, 100);
        path.ellipseTo();

        const circle = new Phaser.Geom.Circle(50, 60, 70);

        circle.setTo(20, 30);

        const circle2 = new Phaser.Geom.Circle(50, 60, 70);

        circle2.setPosition();

        const checks = [
            { label: 'setViewport(560, 360, 200) gave a height of 200', pass: cam.height === 200 && cam.centerY === 460 },
            { label: 'size.resize(300) gave a height of 300', pass: size.height === 300 && size.aspectRatio === 1 },
            { label: 'new Quaternion() is (0, 0, 0, 1)', pass: quat.x === 0 && quat.y === 0 && quat.z === 0 && quat.w === 1 },
            { label: 'it leaves a vector (1, 2, 3) as it was', pass: Math.round(vec.x) === 1 && Math.round(vec.y) === 2 && Math.round(vec.z) === 3 },
            { label: 'new Curves.Ellipse(100, 100) has radii of 0', pass: curve.xRadius === 0 && curve.yRadius === 0 },
            { label: 'its points are not NaN', pass: point.x === 100 && point.y === 100 },
            { label: 'path.ellipseTo() kept the Path length at 100', pass: path.getLength() === 100 },
            { label: 'circle.setTo(20, 30) gave a radius of 0', pass: circle.radius === 0 && circle.diameter === 0 },
            { label: 'circle.setPosition() moved it to 0 x 0', pass: circle2.x === 0 && circle2.y === 0 }
        ];

        const results = checks.map(check => `${check.pass ? 'PASS' : 'FAIL'}: ${check.label}`);

        //  Keep the text out of the second camera
        const texts = results.map((line, i) =>
        {
            const pass = line.startsWith('PASS');

            return this.add.text(20, 20 + i * 30, line, { fontFamily: 'Courier', fontSize: '16px', color: pass ? '#80ff80' : '#ff8080' });
        });

        cam.ignore(texts);

        window.auditResults = results;
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#2d2d66',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
