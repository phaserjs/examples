class WorldScene extends Phaser.Scene
{
    constructor ()
    {
        super('WorldScene');
    }

    preload ()
    {
        this.load.image('bg', 'assets/skies/sky1.png');
        this.load.image('ship', 'assets/sprites/shmup-ship2.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 34, 'Scene sleep() & wake() — Preserving Live World State', {
            fontFamily: 'Arial',
            fontSize: '23px',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.ship = this.add.sprite(400, 300, 'ship').setScale(2.4);
        this.orbitAngle = 0;
        this.secondsAlive = 0;

        this.timerText = this.add.text(400, 115, 'World Clock: 0.0s  |  Angle: 0°', {
            fontFamily: 'monospace',
            fontSize: '18px',
            color: '#ffee88'
        }).setOrigin(0.5);

        const switchBtn = this.add.text(400, 520, 'Open Inventory (scene.sleep -> wake)', {
            fontFamily: 'Arial',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#ffffff',
            backgroundColor: '#1d4f7a',
            padding: { x: 22, y: 11 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        switchBtn.on('pointerdown', () =>
        {
            //  Put WorldScene to sleep (preserves all objects & variables!) and wake/launch InventoryScene
            this.scene.sleep();
            if (this.scene.isSleeping('InventoryScene'))
            {
                this.scene.wake('InventoryScene');
            }
            else
            {
                this.scene.launch('InventoryScene');
            }
        });
    }

    update (time, delta)
    {
        this.secondsAlive += delta / 1000;
        this.orbitAngle += 0.0018 * delta;

        this.ship.x = 400 + Math.cos(this.orbitAngle) * 190;
        this.ship.y = 310 + Math.sin(this.orbitAngle) * 110;
        this.ship.rotation = this.orbitAngle + Math.PI / 2;

        const deg = Math.round(Phaser.Math.RadToDeg(this.orbitAngle)) % 360;
        this.timerText.setText(`World Clock: ${this.secondsAlive.toFixed(1)}s  |  Orbit Angle: ${deg}°`);
    }
}

class InventoryScene extends Phaser.Scene
{
    constructor ()
    {
        super('InventoryScene');
    }

    create ()
    {
        this.add.rectangle(400, 300, 800, 600, 0x1a1428);

        this.add.text(400, 120, 'INVENTORY SCENE (WorldScene is Sleeping)', {
            fontFamily: 'Arial',
            fontSize: '26px',
            fontStyle: 'bold',
            color: '#66eeff'
        }).setOrigin(0.5);

        this.add.text(400, 260,
            'WorldScene was put to sleep with this.scene.sleep().\n' +
            'Its ship position, orbit angle, and clock are frozen intact\n' +
            'and will resume right where they stopped when awakened!',
            {
                fontFamily: 'Arial',
                fontSize: '18px',
                color: '#ddeeff',
                align: 'center',
                lineSpacing: 10
            }
        ).setOrigin(0.5);

        const returnBtn = this.add.text(400, 440, 'Return to World (scene.wake)', {
            fontFamily: 'Arial',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#ffffff',
            backgroundColor: '#277a4d',
            padding: { x: 24, y: 12 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        returnBtn.on('pointerdown', () =>
        {
            this.scene.sleep();
            this.scene.wake('WorldScene');
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0e2840',
    parent: 'phaser-example',
    scene: [ WorldScene, InventoryScene ]
};

const game = new Phaser.Game(config);
