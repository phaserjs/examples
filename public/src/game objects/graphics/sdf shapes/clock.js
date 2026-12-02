class Example extends Phaser.Scene
{
    graphics;

    create ()
    {
        this.graphics = this.add.graphics({ x: 400, y: 300 });
    }

    update ()
    {
        const graphics = this.graphics;
        const now = new Date();

        const seconds = now.getSeconds() + now.getMilliseconds() / 1000;
        const minutes = now.getMinutes() + seconds / 60;
        const hours = (now.getHours() % 12) + minutes / 60;

        graphics.clear();

        //  The case, and the face
        graphics.fillGradientStyle(0x8892a6, 0x596070, 0x596070, 0x2b303b, 1);
        graphics.fillCircle(0, 0, 270);

        graphics.fillGradientStyle(0xffffff, 0xf4f1e8, 0xf4f1e8, 0xd9d3c3, 1);
        graphics.fillCircle(0, 0, 248);

        graphics.lineStyle(2, 0x1c2333, 0.25);
        graphics.strokeCircle(0, 0, 248);

        //  Sixty marks. Every fifth is an hour.
        for (let i = 0; i < 60; i++)
        {
            const hour = (i % 5 === 0);
            const cos = Math.cos(i * Math.PI / 30);
            const sin = Math.sin(i * Math.PI / 30);

            graphics.lineStyle((hour) ? 7 : 2, 0x1c2333, 1);
            graphics.lineBetween(cos * ((hour) ? 196 : 218), sin * ((hour) ? 196 : 218), cos * 232, sin * 232);
        }

        //  The hands are rounded rectangles, turned about the middle of the face
        this.hand(hours * Math.PI / 6, 14, 140, 0x1c2333);
        this.hand(minutes * Math.PI / 30, 9, 205, 0x1c2333);

        //  The second hand is a line, a counterweight and a ring
        const angle = seconds * Math.PI / 30;

        graphics.save();
        graphics.rotateCanvas(angle);
        graphics.lineStyle(3, 0xe63946, 1);
        graphics.lineBetween(0, 50, 0, -216);
        graphics.fillStyle(0xe63946, 1);
        graphics.fillCircle(0, 50, 9);
        graphics.lineStyle(3, 0xe63946, 1);
        graphics.strokeCircle(0, -180, 9);
        graphics.restore();

        graphics.fillStyle(0xe63946, 1);
        graphics.fillCircle(0, 0, 11);
        graphics.fillStyle(0xf4f1e8, 1);
        graphics.fillCircle(0, 0, 4);
    }

    hand (angle, width, length, color)
    {
        const graphics = this.graphics;

        graphics.save();
        graphics.rotateCanvas(angle);
        graphics.fillStyle(color, 1);
        graphics.fillRoundedRect(-width / 2, -length, width, length + 30, width / 2);
        graphics.restore();
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#1c2333',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
