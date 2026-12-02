class Example extends Phaser.Scene
{
    create ()
    {
        //  Something to see through the faded objects.
        const background = this.add.graphics();

        for (let y = 0; y < 600; y += 40)
        {
            for (let x = 0; x < 800; x += 40)
            {
                background.fillStyle(((x + y) / 40 % 2) ? 0x1d3557 : 0x14213d);
                background.fillRect(x, y, 40, 40);
            }
        }

        //  The alpha of a Game Object is given to each thing it draws,
        //  so you can see every shape through the ones on top of it.
        const robot1 = this.add.graphics({ x: 200, y: 215 });

        this.drawRobot(robot1);

        robot1.setAlpha(0.5);

        //  With cleanAlpha the whole object is drawn first, and then faded as one image.
        const robot2 = this.add.graphics({ x: 600, y: 215, cleanAlpha: true });

        this.drawRobot(robot2);

        robot2.setAlpha(0.5);

        //  Shapes have it too. The line of a Shape lies half over its fill.
        this.add.rectangle(120, 500, 130, 90, 0x3a86ff).setStrokeStyle(16, 0xffbe0b).setAlpha(0.5);
        this.add.star(290, 500, 5, 28, 62, 0xff006e).setStrokeStyle(12, 0xffffff).setAlpha(0.5);

        this.add.rectangle(520, 500, 130, 90, 0x3a86ff).setStrokeStyle(16, 0xffbe0b).setAlpha(0.5).setCleanAlpha();
        this.add.star(690, 500, 5, 28, 62, 0xff006e).setStrokeStyle(12, 0xffffff).setAlpha(0.5).setCleanAlpha();

        this.add.text(200, 24, 'alpha 0.5', { font: '16px Courier', fill: '#ffffff' }).setOrigin(0.5, 0);
        this.add.text(600, 24, 'alpha 0.5 with cleanAlpha', { font: '16px Courier', fill: '#ffffff' }).setOrigin(0.5, 0);
    }

    drawRobot (graphics)
    {
        //  Antenna
        graphics.lineStyle(8, 0xadb5bd);
        graphics.lineBetween(0, -150, 0, -100);
        graphics.fillStyle(0xe63946);
        graphics.fillCircle(0, -150, 14);

        //  Arms, which go behind the body
        graphics.fillStyle(0x6c757d);
        graphics.fillRoundedRect(-130, 0, 260, 34, 17);

        //  Legs
        graphics.fillRoundedRect(-58, 90, 40, 80, 12);
        graphics.fillRoundedRect(18, 90, 40, 80, 12);

        //  Body
        graphics.fillStyle(0xadb5bd);
        graphics.fillRoundedRect(-75, -30, 150, 140, 20);
        graphics.lineStyle(10, 0x495057);
        graphics.strokeRoundedRect(-75, -30, 150, 140, 20);

        //  Head, which overlaps the body
        graphics.fillStyle(0xdee2e6);
        graphics.fillRoundedRect(-60, -110, 120, 96, 24);
        graphics.strokeRoundedRect(-60, -110, 120, 96, 24);

        //  Eyes
        graphics.fillStyle(0xffffff);
        graphics.fillCircle(-26, -68, 20);
        graphics.fillCircle(26, -68, 20);
        graphics.fillStyle(0x3a86ff);
        graphics.fillCircle(-22, -66, 10);
        graphics.fillCircle(30, -66, 10);

        //  A dial on its chest
        graphics.fillStyle(0xffbe0b);
        graphics.slice(0, 44, 34, Math.PI, 0);
        graphics.fillPath();
        graphics.lineStyle(6, 0xe63946);
        graphics.lineBetween(0, 44, 22, 22);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#14213d',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
