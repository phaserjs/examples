class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space2.png');
        this.load.image('orb', 'assets/sprites/orb-green.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 28, 'Matter.js Sensor Trigger Zone (isSensor: true)', {
            fontFamily: 'Arial',
            fontSize: '24px',
            color: '#ffffff'
        }).setOrigin(0.5);

        //  Create a static Matter sensor in the center — detects overlaps without physical blocking!
        this.sensorVisual = this.add.circle(400, 315, 92, 0x33ee88, 0.16).setStrokeStyle(4, 0x55ffaa);
        this.sensorBody = this.matter.add.circle(400, 315, 92, {
            isStatic: true,
            isSensor: true,
            label: 'radarSensor'
        });

        this.insideCount = 0;
        this.countText = this.add.text(400, 315, '0 INSIDE', {
            fontFamily: 'monospace',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5);

        //  Bouncing physics orbs passing freely through the sensor circle
        for (let i = 0; i < 12; i++)
        {
            const x = Phaser.Math.Between(100, 700);
            const y = Phaser.Math.Between(100, 500);
            const orb = this.matter.add.image(x, y, 'orb', null, {
                shape: 'circle',
                restitution: 1,
                friction: 0,
                frictionAir: 0
            }).setScale(1.4);

            orb.setVelocity(Phaser.Math.FloatBetween(-5, 5) || 3, Phaser.Math.FloatBetween(-5, 5) || 3);
        }

        this.matter.world.on('collisionstart', (event) =>
        {
            for (const pair of event.pairs)
            {
                if (pair.bodyA === this.sensorBody || pair.bodyB === this.sensorBody)
                {
                    const other = pair.bodyA === this.sensorBody ? pair.bodyB : pair.bodyA;
                    if (other.gameObject)
                    {
                        other.gameObject.setTint(0xffee44);
                    }
                    this.insideCount++;
                    this.refreshSensor();
                }
            }
        });

        this.matter.world.on('collisionend', (event) =>
        {
            for (const pair of event.pairs)
            {
                if (pair.bodyA === this.sensorBody || pair.bodyB === this.sensorBody)
                {
                    const other = pair.bodyA === this.sensorBody ? pair.bodyB : pair.bodyA;
                    if (other.gameObject)
                    {
                        other.gameObject.clearTint();
                    }
                    this.insideCount = Math.max(0, this.insideCount - 1);
                    this.refreshSensor();
                }
            }
        });

        this.add.text(400, 560, 'Orbs pass freely through the isSensor: true ring while triggering collisionstart / collisionend', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#bbddff'
        }).setOrigin(0.5);
    }

    refreshSensor ()
    {
        this.countText.setText(`${this.insideCount} INSIDE`);
        this.sensorVisual.setFillStyle(this.insideCount > 0 ? 0xffee44 : 0x33ee88, this.insideCount > 0 ? 0.3 : 0.14);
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
            gravity: { y: 0 },
            setBounds: true
        }
    },
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
