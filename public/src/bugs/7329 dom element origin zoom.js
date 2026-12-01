//  #7329: DOMElements should stay anchored on their origin when the camera zooms,
//  whether they are rotated or not, and whether they are in a Container or not.
//  The crosshairs mark each element's world position. The text shows how far each
//  element's on-screen center is from where the camera says it should be.

class Example extends Phaser.Scene
{
    elements = [];
    matrix;
    maxError = 0;

    create ()
    {
        const cam = this.cameras.main;

        const style = 'width: 160px; height: 80px; background: rgba(255, 0, 255, 0.6); color: #fff; font: 14px monospace';

        //  Scene level, origin 0.5, no rotation
        const a = this.add.dom(200, 160, 'div', style, 'scene');

        //  Scene level, origin 0.5, rotated
        const b = this.add.dom(600, 160, 'div', style, 'scene rotated');
        b.setAngle(45);

        //  Scene level, origin 0, rotated and scaled
        const c = this.add.dom(520, 380, 'div', style, 'origin 0');
        c.setOrigin(0, 0).setAngle(20).setScale(1.25);

        //  In a rotated Container, child rotated
        const container = this.add.container(220, 440);
        container.setAngle(-15);

        const d = this.add.dom(0, 0, 'div', style, 'container');
        d.setAngle(30);
        container.add(d);

        this.elements = [ a, b, c, d ];

        const graphics = this.add.graphics();

        graphics.lineStyle(2, 0x00ff00);

        this.elements.forEach(element =>
        {
            const m = element.getWorldTransformMatrix();

            graphics.lineBetween(m.tx - 12, m.ty, m.tx + 12, m.ty);
            graphics.lineBetween(m.tx, m.ty - 12, m.tx, m.ty + 12);
        });

        this.matrix = new Phaser.GameObjects.Components.TransformMatrix();

        this.text = this.add.text(10, 10, '').setScrollFactor(0);

        this.tweens.add({
            targets: cam,
            zoom: { from: 0.5, to: 1.5 },
            duration: 3000,
            yoyo: true,
            repeat: -1
        });

        //  Press space to toggle the camera origin between 0.5 and 0
        this.input.keyboard.on('keydown-SPACE', () =>
        {
            cam.setOrigin((cam.originX === 0.5) ? 0 : 0.5);
            this.maxError = 0;
        });
    }

    update ()
    {
        const cam = this.cameras.main;
        const camMatrix = this.matrix;

        camMatrix.copyWithScrollFactorFrom(cam.matrix, cam.scrollX, cam.scrollY, 1, 1);

        const container = this.game.domContainer.getBoundingClientRect();

        const errors = this.elements.map(element =>
        {
            //  The center of the element, in world space
            const world = element.getWorldTransformMatrix().transformPoint(
                element.width * (0.5 - element.originX),
                element.height * (0.5 - element.originY)
            );

            const expected = camMatrix.transformPoint(world.x, world.y);

            const rect = element.node.getBoundingClientRect();

            const x = rect.left + rect.width / 2 - container.left;
            const y = rect.top + rect.height / 2 - container.top;

            return Math.hypot(x - expected.x, y - expected.y);
        });

        //  Skip the first few frames, before the elements have been rendered
        if (this.game.loop.frame > 2)
        {
            this.maxError = Math.max(this.maxError, ...errors);
        }

        this.text.setText([
            'Camera origin: ' + cam.originX + ' (space to toggle)  zoom: ' + cam.zoom.toFixed(2),
            'Error (px): ' + errors.map(e => e.toFixed(2)).join('  '),
            'Max error (px): ' + this.maxError.toFixed(2)
        ]);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#2d2d66',
    parent: 'phaser-example',
    dom: {
        createContainer: true
    },
    scene: Example
};

const game = new Phaser.Game(config);
