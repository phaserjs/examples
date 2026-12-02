//  #7247: A Matter body with a negative scale on one axis should collide the same way
//  as one without. The red dots are the support points of each collision, which
//  should be where the bodies touch, and not clamped to a vertex of the flipped body.
//  The pentagon on the right is flipped on the x axis. Click to drop a box.

class Example extends Phaser.Scene
{
    create ()
    {
        this.matter.world.setBounds(0, 0, 800, 600);

        const left = this.matter.add.polygon(220, 420, 5, 110, { isStatic: true });
        const right = this.matter.add.polygon(580, 420, 5, 110, { isStatic: true });

        //  Flip the pentagon on the right, so it points the other way.
        this.matter.body.scale(right, -1, 1);

        //  A box on the top of each one, near the same edge.
        this.matter.add.rectangle(250, 250, 80, 40);
        this.matter.add.rectangle(550, 250, 80, 40);

        this.input.on('pointerdown', (pointer) =>
        {
            this.matter.add.rectangle(pointer.worldX, pointer.worldY, 60, 40);
        });

        const graphics = this.add.graphics();

        this.matter.world.on('afterupdate', () =>
        {
            graphics.clear();
            graphics.fillStyle(0xff0000);

            const pairs = this.matter.world.engine.pairs.list;

            for (let i = 0; i < pairs.length; i++)
            {
                const collision = pairs[i].collision;

                if (!pairs[i].isActive)
                {
                    continue;
                }

                for (let s = 0; s < collision.supportCount; s++)
                {
                    graphics.fillCircle(collision.supports[s].x, collision.supports[s].y, 5);
                }
            }
        });

        this.add.text(10, 10, 'Red dots: collision supports. Right pentagon has a scaleX of -1. Click to drop a box.', { font: '14px Courier', fill: '#ffffff' });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#204060',
    parent: 'phaser-example',
    physics: {
        default: 'matter',
        matter: {
            debug: true
        }
    },
    scene: Example
};

const game = new Phaser.Game(config);
