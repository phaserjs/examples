class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space2.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 28, 'Matter.js Swinging Pendulum & Linked Rope Chain', {
            fontFamily: 'Arial',
            fontSize: '23px',
            color: '#ffffff'
        }).setOrigin(0.5);

        //  Left: Wrecking ball pendulum on a rigid constraint
        const pivotX = 220;
        const pivotY = 120;
        this.add.circle(pivotX, pivotY, 8, 0xffee55);

        const bobShape = this.add.circle(pivotX - 140, pivotY + 190, 32, 0xff5566).setStrokeStyle(3, 0xffffff);
        this.bob = this.matter.add.gameObject(bobShape, {
            shape: { type: 'circle', radius: 32 },
            density: 0.01,
            frictionAir: 0.002
        });

        this.pendulumConstraint = this.matter.add.worldConstraint(this.bob.body, 220, 1, {
            pointA: { x: pivotX, y: pivotY }
        });

        //  Right: 8-link hanging chain using sequential Matter constraints
        const chainX = 560;
        const chainTopY = 120;
        this.add.circle(chainX, chainTopY, 8, 0x66eeff);

        this.links = [];
        let prevBody = null;

        for (let i = 0; i < 8; i++)
        {
            const y = chainTopY + 34 + i * 34;
            const linkRect = this.add.rectangle(chainX + i * 10, y, 16, 30, 0x38bdf8).setStrokeStyle(2, 0xffffff);
            const link = this.matter.add.gameObject(linkRect, {
                frictionAir: 0.01,
                chamfer: { radius: 6 }
            });

            if (i === 0)
            {
                this.matter.add.worldConstraint(link.body, 20, 0.9, {
                    pointA: { x: chainX, y: chainTopY },
                    pointB: { x: 0, y: -12 }
                });
            }
            else
            {
                this.matter.add.constraint(prevBody, link.body, 8, 0.9, {
                    pointA: { x: 0, y: 12 },
                    pointB: { x: 0, y: -12 }
                });
            }

            prevBody = link.body;
            this.links.push(link);
        }

        //  Give the bottom link an initial sideways kick so the chain sways immediately
        this.links[this.links.length - 1].setVelocityX(14);

        this.matter.add.mouseSpring();
        this.ropeGfx = this.add.graphics();

        this.add.text(400, 560, 'Drag the pendulum bob or any chain link with the pointer (matter.add.mouseSpring)', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#bbddff'
        }).setOrigin(0.5);
    }

    update ()
    {
        this.ropeGfx.clear();
        this.ropeGfx.lineStyle(4, 0xffee88, 0.9);
        this.ropeGfx.lineBetween(220, 120, this.bob.x, this.bob.y);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#120820',
    physics: {
        default: 'matter',
        matter: {
            gravity: { y: 1 },
            setBounds: true
        }
    },
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
